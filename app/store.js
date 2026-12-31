// 미니캔의 그림들을 이 기기(브라우저의 IndexedDB)에 저장한다. 서버로는 아무것도 보내지 않는다.
// 저장소의 이름은 미니캔을 들여 쓰는 곳이 정할 수 있다(setStorageName). 영상 파일(videos.js)은 그 이름 뒤에 '-videos' 를 붙인 저장소에 둔다.
import { migrateRecord, sortRecords, cardOf, DocumentError } from './designs.js';

let NAME = 'minican';
let dbJob = null;
const STORE = 'designs';
const ORIGINALS = 'originals';
let issues = [];
export const listDesignIssues = () => issues.slice();
/** 한 번에 적기에 너무 커서 난 저장 오류인지. 크롬과 엣지는 약 133MB 까지 적는데, 한글이 하나라도 있으면 글자마다 2바이트라 한글이 든 HTML 은 60MB 쯤이 끝이다. */
export const htmlTooBig = (error) => /too large/i.test(error?.message);
// 아주 옛 모양(schemaVersion 없음)으로 적혀 있는 그림들. 이것을 덮어쓸 때는 원본을 먼저 따로 둔다(putDesign).
const legacy = new Set();
const NAME_RULE = /^[a-z][a-z0-9.-]{0,40}$/;

/** 저장소의 이름을 정한다. 앱을 시작하기 전에 한 번 부른다. */
export function setStorageName(name) {
  if (!NAME_RULE.test(name)) throw new Error('storage name');
  NAME = name;
  dbJob = null;
  wire?.close(); wire = null;
  if (hears.size) connect();
}
export const storageName = () => NAME;

// ---------- 다른 창에 알리기 ----------
// 같은 저장소를 쓰는 다른 창(탭)에 그림을 적었다고 알린다. 같은 그림을 열어 둔 창이 옛 모습으로 덮어쓰지 않게(app.js 의 '같은 자료를 두 곳에서').
// 내용은 보내지 않는다: { id, updatedAt, revision, after }. 받은 쪽이 저장소에서 읽는다. after: 이 판이 어느 판에 이어 쓴 것인가 { updatedAt, revision }(모르면 없다). 알리지 못하는 브라우저에서는 창으로 돌아올 때 견준다.
let wire = null;
const hears = new Set();
function connect() {
  if (wire || typeof BroadcastChannel !== 'function') return wire;
  try {
    wire = new BroadcastChannel(`onbatang-store:${NAME}`);
    wire.onmessage = (event) => { const m = event.data; if (m && typeof m.id === 'string') for (const fn of hears) { try { fn(m); } catch (error) { console.warn(error); } } };
    wire.unref?.();                      // 시험(node)이 끝나지 않고 기다리지 않게
  } catch { wire = null; }
  return wire;
}
const tell = (record, after) => { try { connect()?.postMessage({ id: record.id, updatedAt: record.updatedAt, revision: record.revision, ...(after ? { after: { updatedAt: after.updatedAt, revision: after.revision } } : {}) }); } catch { /* 알리지 못해도 저장은 되었다 */ } };
/** 방금 적은 판(record)이 어느 판(after)을 담거나 따로 남겼는지 다시 알린다. 받은 창은 자기 것을 또 사본으로 남기지 않는다. */
export const tellAgain = (record, after) => tell(record, after);
/** 다른 창이 이 저장소에 그림을 적을 때마다 fn({ id, updatedAt, revision, after }) 을 부른다. 돌려주는 함수로 그만둔다. */
export function onStored(fn) { hears.add(fn); connect(); return () => hears.delete(fn); }

const open = () => (dbJob ||= connectDb());
function connectDb() {
  const job = new Promise((resolve, reject) => {
    const q = indexedDB.open(NAME, 2);
    q.onupgradeneeded = () => {
      if (!q.result.objectStoreNames.contains(STORE)) q.result.createObjectStore(STORE);
      if (!q.result.objectStoreNames.contains(ORIGINALS)) q.result.createObjectStore(ORIGINALS);
    };
    // 브라우저가 연결을 끊으면(사이트 자료를 지웠다) 다음 저장 때 새로 연다. 끊긴 것을 쥐고 있으면 '다시 저장하기'가 새로 고칠 때까지 늘 실패한다.
    q.onsuccess = () => { q.result.onclose = again; resolve(q.result); };
    q.onerror = () => reject(q.error);
    q.onblocked = () => reject(new Error('blocked'));
  }).catch((ex) => { again(); throw ex; });
  function again() { if (dbJob === job) dbJob = null; }
  return job;
}
// commit: 할 일을 다 건 뒤 바로 마친다(창이 사라져도 이미 마친 쓰기는 남는다). 끝을 알리는 곳을 단 다음에 마친다.
const run = async (mode, work, stores = [STORE], { commit = false } = {}) => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const req = work(tx.objectStore(stores[0]), tx);
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = (event) => reject(tx.error || event.target?.error);      // 요청이 실패한 바로 그때는 tx.error 가 아직 비어 있다
    tx.onabort = () => reject(tx.error || new Error('aborted'));
    if (commit) queueMicrotask(() => { try { tx.commit?.(); } catch { /* 이미 끝났거나 멈춘 일 */ } });
  });
};

// 그림 칸을 한 번 읽는다. 실패하면 그 요청의 오류를 돌려준다(실패해도 묶음을 멈추지 않는다).
const read = async (work) => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE], 'readonly'), req = work(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = (event) => { event.preventDefault(); reject(req.error || new Error('read failed')); };
    tx.onabort = () => reject(tx.error || req.error || new Error('aborted'));
  });
};
// 브라우저는 큰 그림을 따로 파일로 둔다. 그 파일이 지워지면(청소 프로그램 등) 그 그림은 읽을 수 없고(NotReadableError),
// 한꺼번에 읽기(getAll)는 그런 그림이 하나만 있어도 통째로 실패해 나머지 그림까지 하나도 보이지 않았다.
const lostFile = (error) => error?.name === 'NotReadableError';
/** 이 기기의 그림들(최근에 고친 것부터). 모양이 이상한 것은 뺀다.
 *  읽을 수 없는 그림도 빼고 listDesignIssues 에 'unreadable' 로 남긴다(지우지 않는다: 계정 맞추기가 계정의 것으로 덮어쓸 수 있다). */
export async function listDesigns() {
  issues = [];
  let all;
  try { all = await read((s) => s.getAll()); }
  catch (error) {
    if (!lostFile(error)) throw error;
    all = [];
    for (const key of await read((s) => s.getAllKeys())) {
      try { all.push(await read((s) => s.get(key))); }
      catch (one) { if (!lostFile(one)) throw one; issues.push({ id: String(key), name: '', code: 'unreadable' }); }
    }
  }
  const records = [];
  for (const raw of all || []) {
    if (raw?.id && raw.schemaVersion === undefined) legacy.add(raw.id);
    try { records.push(migrateRecord(raw)); }
    catch (error) {
      if (!(error instanceof DocumentError)) throw error;
      issues.push({ id: raw?.id, name: raw?.name, code: error.code, path: error.path });
    }
  }
  return sortRecords(records);
}
/**
 * 이 기기의 그림들을 가벼운 기록(카드, designs.js cardOf)으로 돌려준다(최근에 고친 것부터). 첫 화면과 계정 맞추기가 쓴다.
 * 그림을 한 번에 하나씩만 읽어 카드로 줄인다. 한꺼번에 읽으면(listDesigns) 모든 장의 사진과 올린 HTML 원본까지 메모리에 올라,
 * 그림이 많은 기기에서는 기가 단위로 차고 아이폰은 그 전에 탭이 죽었다. 그림 전체가 필요하면 getDesign 으로 하나만 읽는다.
 * 모양이 이상한 것 · 읽을 수 없는 것은 listDesigns 처럼 빼고 listDesignIssues 에 남긴다.
 */
export async function listCards() {
  const found = [], cards = [];
  for (const key of await read((s) => s.getAllKeys())) {
    let raw;
    try { raw = await read((s) => s.get(key)); }
    catch (one) { if (!lostFile(one)) throw one; found.push({ id: String(key), name: '', code: 'unreadable' }); continue; }
    if (raw === undefined) continue;          // 읽는 사이에 지워진 그림
    if (raw?.id && raw.schemaVersion === undefined) legacy.add(raw.id);
    try { cards.push(cardOf(migrateRecord(raw))); }
    catch (error) {
      if (!(error instanceof DocumentError)) throw error;
      found.push({ id: raw?.id, name: raw?.name, code: error.code, path: error.path });
    }
  }
  issues = found;
  return sortRecords(cards);
}
/** 그림 하나(없으면 null). */
export async function getDesign(id) {
  const raw = await run('readonly', (s) => s.get(id));
  if (!raw) return null;
  if (raw.schemaVersion === undefined) legacy.add(id);
  const clean = migrateRecord(raw);
  if (raw.schemaVersion === undefined) await putDesign(clean);
  return clean;
}
/** Raw recovery export: includes fields an older sanitizer did not understand. */
export async function getOriginalDesign(id) {
  return (await run('readonly', s => s.get(id), [ORIGINALS])) ?? await run('readonly', s => s.get(id));
}
/**
 * 저장(같은 이름표면 덮어쓴다).
 * 곧바로 쓰고 바로 마친다(commit): 먼저 읽고 그 결과를 받은 뒤에 쓰면, 그 사이에 창을 새로 고치거나 닫을 때 저장이 버려지고
 * 그 뒤에 줄 선 저장까지 함께 버려진다. 아주 옛 모양(schemaVersion 없음)의 그림만 원본을 먼저 따로 두려고 읽은 뒤에 쓴다.
 * after: 이 판이 이어 쓴 앞의 판(알 때). 다른 창에 함께 알린다.
 * under(덮은 것): 저장소에 after 가 아닌 다른 것이 있었으면 그것을 받는다(다른 창이 방금 적었는데 알림이 아직 오지 않았다).
 *   같은 일(transaction) 안에서 읽기를 먼저 걸어 두므로 저장은 그대로 곧바로 마치고, 덮은 것도 놓치지 않는다.
 */
export async function putDesign(record, after = null, under = null) {
  const clean = migrateRecord(record);
  if (record.schemaVersion !== undefined && !legacy.has(clean.id)) {
    let before = null, unread = false;
    const write = (look) => run('readwrite', (s) => {
      if (look) {
        const q = s.get(clean.id);
        q.onsuccess = () => { before = q.result; };
        q.onerror = (event) => { unread = q.error?.name !== 'AbortError'; event.preventDefault(); event.stopPropagation(); };
      }
      return s.put(clean, clean.id);
    }, [STORE], { commit: true });
    // 앞의 것을 읽지 못해도(저장 파일이 지워졌다) 저장은 한다. 바로 마치면(commit) 저장은 남지만, commit 이 없는 옛 브라우저는 그 일을 통째로 버리므로 읽지 않고 다시 적는다.
    try { await write(!!under); } catch (error) { if (!unread) throw error; before = null; await write(false); }
    tell(clean, after);
    if (before && !sameStamp(before, after)) { try { before = migrateRecord(before); } catch { before = null; } if (before) under(before); }
    return clean;
  }
  await run('readwrite', (s, tx) => {
    const q = s.get(clean.id);
    q.onsuccess = () => {
      try {
      const previous = q.result;
      const original = previous && previous.schemaVersion === undefined ? previous : record.schemaVersion === undefined ? record : null;
      if (original) {
        const originals = tx.objectStore(ORIGINALS), backup = originals.get(clean.id);
        backup.onsuccess = () => { try { if (backup.result === undefined) originals.put(original, clean.id); } catch { tx.abort(); } };
      }
      s.put(clean, clean.id);
      } catch { tx.abort(); }
    };
    return q;
  }, [STORE, ORIGINALS]);
  legacy.delete(clean.id);
  tell(clean, after);
  return clean;
}
/** 두 기록이 같은 판인가(고친 때와 차례 번호). */
export const sameStamp = (a, b) => (a?.updatedAt || 0) === (b?.updatedAt || 0) && (a?.revision || 0) === (b?.revision || 0);
/**
 * 저장소의 것이 아직 basis(방금 읽은 것. 없었으면 null)일 때만 적는다. 그사이 바뀌었으면 적지 않고 null 을 돌려준다.
 * 읽고 비교하고 적는 일을 한 번에 하므로, 다른 창의 저장이 그 사이에 끼어들 수 없다. 읽을 수 없는 그림은 없는 것으로 본다(계정의 것으로 되살린다).
 */
export async function putDesignIf(record, basis) {
  const clean = migrateRecord(record);
  const readable = (raw) => { try { return !!raw && !!migrateRecord(raw); } catch { return false; } };
  let wrote = false, lost = false, failed = null;     // 까닭(자리가 모자람 · 너무 큼)을 그대로 돌려준다: 그만두기(abort)만 하면 이름 없는 오류가 된다
  await run('readwrite', (s, tx) => {
    const write = (previous) => {
      try {
        if (basis ? !previous || !sameStamp(previous, basis) : readable(previous)) return;
        if (previous && previous.schemaVersion === undefined) {
          const originals = tx.objectStore(ORIGINALS), backup = originals.get(clean.id);
          backup.onsuccess = () => { try { if (backup.result === undefined) originals.put(previous, clean.id); } catch (error) { failed = error; tx.abort(); } };
        }
        s.put(clean, clean.id); wrote = true;
      } catch (error) { failed = error; tx.abort(); }
    };
    const q = s.get(clean.id);
    q.onsuccess = () => write(q.result);
    q.onerror = () => { lost = lostFile(q.error); };
    return null;
  }, [STORE, ORIGINALS]).catch((error) => { if (!lost) throw failed || error; });
  // 저장 파일이 지워진 그림을 읽으면 브라우저가 그 일을 통째로 버린다(뒤에 적은 것까지). 그래서 읽지 않는 새 일로 적는다.
  if (lost && !basis) { await run('readwrite', (s) => s.put(clean, clean.id), [STORE], { commit: true }); wrote = true; }
  if (!wrote) return null;
  legacy.delete(clean.id);
  tell(clean, basis);
  return clean;
}
/** Replace a draft only if it is still the snapshot that was pinned. */
export async function replaceDesignIfUnchanged(record, expected) {
  return (await replaceDesignsIfUnchanged([{record,expected}]))[0];
}
/** Commit connected material parts together, or leave every part unchanged. */
export async function replaceDesignsIfUnchanged(plans) {
  if(!plans.length)return [];
  if(new Set(plans.map(p=>p.record.id)).size!==plans.length)throw Error('DUPLICATE_DESIGN');
  const canonical=value=>JSON.stringify(value,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
  const prepared=plans.map(({record,expected})=>({clean:migrateRecord(record),before:expected?migrateRecord(expected):null})),db=await open();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction([STORE,ORIGINALS],'readwrite'),store=tx.objectStore(STORE),result=[];let error;
    prepared.forEach(({clean,before},i)=>{const q=store.get(clean.id);
    q.onsuccess=()=>{try{
      const current=q.result?migrateRecord(q.result):null;
      if(canonical(current)!==canonical(before))throw Error('DRAFT_CHANGED');
      const revision=Math.max(current?.revision||0,clean.revision)+1;
      if(!Number.isSafeInteger(revision))throw Error('REVISION_LIMIT');
      if(q.result&&q.result.schemaVersion===undefined){const originals=tx.objectStore(ORIGINALS),original=q.result,backup=originals.get(clean.id);backup.onsuccess=()=>{if(backup.result===undefined)originals.put(original,clean.id);};}
      result[i]={...clean,revision,updatedAt:Date.now()};
      store.put(result[i],clean.id);
    }catch(ex){error=ex;tx.abort();}};
    });
    tx.oncomplete=()=>{result.forEach((record,i)=>tell(record,prepared[i].before));resolve(result);};
    tx.onerror=tx.onabort=()=>reject(error||tx.error||Error('DRAFT_SAVE_FAILED'));
  });
}
/** 지우기. */
export function removeDesign(id) {
  return run('readwrite', (s) => s.delete(id));
}
/** 여럿을 한 번에 지운다: 모두 지우거나 하나도 지우지 않는다(휴지통, trash.js). */
export function removeDesigns(ids) {
  return run('readwrite', (s) => { for (const id of ids) s.delete(id); });
}
/** 저장된 그대로의 그림(고치거나 정리하지 않은 것). 휴지통으로 옮길 때 쓴다. 없으면 undefined. */
export const readRaw = (id) => read((s) => s.get(id));
/** 이 기기에 있는 그림들의 이름표(내용은 읽지 않는다). */
export const designIds = async () => (await read((s) => s.getAllKeys())).map(String);
