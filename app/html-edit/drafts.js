// 고치던 것을 이 기기(브라우저의 IndexedDB '<저장소 이름>-html-edit')에 임시로 적어 두고 되살린다. 서버로는 보내지 않는다.
//   files    칸: 처음 연 HTML(파일로, 파일을 적지 못하는 창에서는 글로). 열쇠는 그 글의 SHA-256
//   pictures 칸: 고치면서 넣은 큰 그림의 자료. 열쇠는 그 자료의 SHA-256(창이 닫히는 때에 적으면 임의의 이름). 있는 것은 다시 쓰지 않는다.
//   jobs     칸: 고치던 것 { name, updated, count, edits }. 열쇠는 파일과 같다. 큰 그림이 있던 자리에는 그림의 열쇠(picture)를 적는다.
// 치는 중인 글은 담지 않는다. 치기를 마쳐야 고친 목록에 들어온다.
import { storageName } from '../store.js';

const STORES = ['files', 'pictures', 'jobs'], BIG = 200000, KEEP = 5, DAYS = 14, DAY = 24 * 60 * 60 * 1000, WAIT = 600;
const TROUBLE = '임시 저장 안 됨';

const nameOf = (space) => `${space}-html-edit`;
const connect = (name) => new Promise((resolve, reject) => {
  const q = indexedDB.open(name, 1);
  q.onupgradeneeded = () => { for (const s of STORES) q.result.createObjectStore(s); };
  q.onsuccess = () => resolve(q.result);
  q.onerror = () => reject(q.error);
  q.onblocked = () => reject(new Error('blocked'));
});
let dbJob = null, dbName = '';
function open() {
  const name = nameOf(storageName());
  if (dbJob && dbName === name) return dbJob;
  dbName = name;
  return (dbJob = connect(name).catch((error) => { dbJob = null; throw error; }));
}
// 세 칸을 한 거래로 다룬다. hurry: 할 일을 다 건 뒤 바로 마친다(창이 사라져도 이미 마친 쓰기는 남는다).
async function run(mode, work, hurry = false, at = open()) {
  const db = await at;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES, mode);
    let q;
    tx.oncomplete = () => resolve(q?.result);
    tx.onerror = (e) => reject(tx.error || e.target.error);
    tx.onabort = () => reject(tx.error || new Error('aborted'));
    try { q = work(Object.fromEntries(STORES.map((s) => [s, tx.objectStore(s)]))); } catch (error) { try { tx.abort(); } catch { /* 이미 끝남 */ } reject(error); return; }
    if (hurry) tx.commit?.();
  });
}
const sum = async (blob) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())), (b) => b.toString(16).padStart(2, '0')).join('');

/** 14일이 지난 것, 최근 다섯 개를 넘는 것, gone(열쇠)이 참인 것을 지우고, 어디에도 쓰이지 않는 파일과 그림도 함께 지운다. 남은 것을 최근 차례로 돌려준다. */
async function sweep(gone = () => false, at = open()) {
  let kept = [];
  await run('readwrite', ({ files, pictures, jobs }) => {
    const keys = jobs.getAllKeys(), all = jobs.getAll(), now = Date.now();
    all.onsuccess = () => {
      kept = all.result.map((job, i) => ({ ...job, key: keys.result[i] })).filter((job) => !gone(job.key) && now - job.updated < DAYS * DAY).sort((a, b) => b.updated - a.updated).slice(0, KEEP);
      const used = new Set(kept.flatMap((job) => [job.key, ...job.edits.map((e) => e.picture)]));
      for (const store of [files, pictures, jobs]) { const names = store.getAllKeys(); names.onsuccess = () => { for (const name of names.result) if (!used.has(name)) store.delete(name); }; }
    };
  }, false, at);
  return kept;
}

/** 고치던 것들(최근 것부터). html(): 처음 연 HTML, drop(): 버리기. 저장소를 열지 못하면 빈 목록 */
export async function listDrafts() {
  try {
    return (await sweep()).map(({ key, name, updated, count }) => ({
      key, name, updated, count, drop: () => sweep((k) => k === key),
      async html() {
        try { const file = await run('readonly', ({ files }) => files.get(key)); return typeof file === 'string' ? file : await file.text(); }
        catch (error) { console.warn(error); throw Error('고치던 파일을 이 기기에서 읽지 못했어요. 처음에 연 HTML 파일을 다시 열면 이어서 고칠 수 있어요.'); }
      },
    }));
  } catch (error) { console.warn(error); return []; }
}
export const clearDrafts = () => run('readwrite', (stores) => { for (const store of Object.values(stores)) store.clear(); });
/**
 * 고치던 것을 다른 저장소 이름으로 옮기고 옮긴 개수를 돌려준다(로그인하기 전에 고치던 것을 그 계정의 저장소로).
 * 새 저장소에 적힌 것만 앞 저장소에서 지운다. 자리가 모자라면 오류를 던지고, 못 옮긴 것은 앞 저장소에 남는다. 같은 파일이 양쪽에 있으면 나중에 고친 것을 둔다.
 */
export async function moveDrafts(from, to) {
  const spaces = await indexedDB.databases?.(); if (from === to || (spaces && !spaces.some((d) => d.name === nameOf(from)))) return 0;      // 없는 저장소를 만들지 않는다
  const [old, next] = await Promise.all([connect(nameOf(from)), connect(nameOf(to))]); let count = 0;
  try {
    for (const { key, ...job } of (await sweep(undefined, old)).reverse()) {
      const pictures = new Map(), names = job.edits.map((e) => e.picture).filter(Boolean); let file;
      await run('readonly', (stores) => { stores.files.get(key).onsuccess = (e) => { file = e.target.result; }; for (const id of names) stores.pictures.get(id).onsuccess = (e) => pictures.set(id, e.target.result); }, false, old);
      await run('readwrite', (stores) => { stores.jobs.get(key).onsuccess = (e) => { if (e.target.result?.updated >= job.updated) return; stores.files.put(file, key); for (const [id, src] of pictures) stores.pictures.put(src, id); stores.jobs.put(job, key); }; }, false, next);
      await sweep((k) => k === key, old); count++;
    }
  } finally { old.close(); next.close(); }
  return count;
}

/** 파일 하나의 임시 저장. 연 뒤에 저장소 이름이 바뀌면(계정이 바뀜) 더 적지도 지우지도 않는다. */
export async function openDraft(html, name) {
  const space = storageName(), blob = new Blob([html]), key = await sum(blob), sums = new Map(), written = new Set();
  let turn = 0, file = blob;
  const here = () => space === storageName();
  return {
    /** 고치던 것 { name, updated, count, edits }. 없거나 읽지 못하면 null */
    async read() {
      try {
        const job = (await sweep()).find((j) => j.key === key); if (!job) return null;
        const pictures = new Map(), names = job.edits.map((e) => e.picture).filter(Boolean);
        await run('readonly', (stores) => { for (const id of names) { const q = stores.pictures.get(id); q.onsuccess = () => pictures.set(id, q.result); } });
        return { ...job, edits: job.edits.map(({ picture, ...e }) => (picture ? { ...e, src: pictures.get(picture) } : e)) };
      } catch (error) { console.warn(error); return null; }
    },
    /** 아직 재지 않은 큰 그림이 있는지 */
    fresh: (edits) => edits.some((e) => e.src?.length > BIG && !sums.has(e.src)),
    /** 고친 목록을 적는다. hurry: 창이 숨겨지거나 닫히는 때 */
    async write(edits, hurry = false) {
      const mine = ++turn, big = new Map(), light = [];
      for (const e of edits) {
        if (!(e.src?.length > BIG)) { light.push(e); continue; }
        if (!sums.has(e.src)) sums.set(e.src, hurry ? crypto.randomUUID() : await sum(new Blob([e.src])));      // 창이 닫히는 때에는 재는 것을 기다릴 수 없다
        const { src, ...rest } = e, picture = sums.get(src);
        big.set(picture, src); light.push({ ...rest, picture });
      }
      if (mine !== turn || !here()) return;      // 그림을 재는 사이에 더 새 것을 적었거나 지웠다
      const save = () => run('readwrite', ({ files, pictures, jobs }) => {
        // 다른 창이 치웠을 수 있어 있는지 보고 쓴다. 급할 때는 묻지 않고 처음 쓰는 것만 쓴다.
        const put = (store, id, value) => {
          if (hurry) { if (!written.has(id)) store.put(value, id); return; }
          const q = store.getKey(id); q.onsuccess = () => { if (q.result === undefined) store.put(value, id); };
        };
        put(files, key, file); for (const [id, src] of big) put(pictures, id, src);
        return jobs.put({ name, updated: Date.now(), count: edits.length, edits: light }, key);
      }, hurry);
      try { await save(); } catch (error) { if (file !== blob || error?.name !== 'UnknownError') throw error; file = html; await save(); }      // 사파리의 개인 정보 보호 창은 파일을 적지 못한다. 글로 적는다.
      for (const id of [key, ...big.keys()]) written.add(id);
    },
    async drop() { turn++; written.clear(); if (here()) await sweep((k) => k === key); },
  };
}

/**
 * 고치는 화면(room, openHtmlEdit 이 돌려준 것)에서 고칠 때마다 0.6초 모아서 적고, 온바탕에 저장하면 지운다.
 * 큰 그림을 넣으면 모으지 않고 바로 적는다. 창이 닫히는 때에 적기 시작하면 다 넘기지 못할 수 있다.
 * 돌려주는 함수를 부르면 남은 것을 마저 적고 그만둔다.
 */
export function followDraft(draft, room) {
  let timer = 0, waiting = false, writing = 0, trouble = false, safe = room.first;      // safe: 잃을 것이 없는 목록(파일을 처음 연 모습, 저장한 모습)
  room.spare(true);
  async function write(hurry = false) {
    if (!waiting && !(hurry && writing)) return; waiting = false; clearTimeout(timer);      // 적는 중에 창이 닫히면 기다리지 않고 다시 적는다
    const edits = room.edits(); writing++;
    try {
      if (!edits.length || edits === safe) await draft.drop(); else await draft.write(edits, hurry);
      if (trouble) { trouble = false; room.say(''); room.spare(true); }
    } catch (error) { console.warn(error); trouble = true; room.say(TROUBLE); room.spare(false); } finally { writing--; }
  }
  const hidden = () => { if (document.visibilityState === 'hidden') void write(true); };
  room.onChange(() => { waiting = true; clearTimeout(timer); timer = setTimeout(() => void write(), draft.fresh(room.edits()) ? 0 : WAIT); if (trouble) room.say(TROUBLE); });
  room.onSaved((edits) => { safe = edits; waiting = true; void write(); });
  document.addEventListener('visibilitychange', hidden);
  return () => { document.removeEventListener('visibilitychange', hidden); void write(true); };
}
