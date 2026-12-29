// 고치던 것을 이 기기(브라우저의 IndexedDB '<저장소 이름>-html-edit')에 임시로 적어 두고 되살린다. 서버로는 보내지 않는다.
//   files    칸: 처음 연 HTML. 열쇠는 그 글의 SHA-256
//   pictures 칸: 고치면서 넣은 큰 그림의 자료. 열쇠는 그 자료의 SHA-256. 있는 것은 다시 쓰지 않는다.
//   jobs     칸: 고치던 것 { name, updated, count, edits }. 열쇠는 파일과 같다. 큰 그림이 있던 자리에는 그림의 열쇠(picture)를 적는다.
// 치는 중인 글은 담지 않는다. 치기를 마쳐야 고친 목록에 들어온다.
import { storageName } from '../store.js';

const STORES = ['files', 'pictures', 'jobs'], BIG = 200000, KEEP = 5, DAYS = 14, DAY = 24 * 60 * 60 * 1000, WAIT = 600;
const TROUBLE = '이 기기에 임시로 적지 못하고 있어요';

let dbJob = null, dbName = '';
function open() {
  const name = `${storageName()}-html-edit`;
  if (dbJob && dbName === name) return dbJob;
  dbName = name;
  return (dbJob = new Promise((resolve, reject) => {
    const q = indexedDB.open(name, 1);
    q.onupgradeneeded = () => { for (const s of STORES) q.result.createObjectStore(s); };
    q.onsuccess = () => resolve(q.result);
    q.onerror = () => reject(q.error);
    q.onblocked = () => reject(new Error('blocked'));
  }).catch((error) => { dbJob = null; throw error; }));
}
// 세 칸을 한 거래로 다룬다. hurry: 할 일을 다 건 뒤 바로 마친다(창이 사라져도 이미 마친 쓰기는 남는다).
async function run(mode, work, hurry = false) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES, mode);
    let q;
    tx.oncomplete = () => resolve(q?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('aborted'));
    try { q = work(Object.fromEntries(STORES.map((s) => [s, tx.objectStore(s)]))); } catch (error) { try { tx.abort(); } catch { /* 이미 끝남 */ } reject(error); return; }
    if (hurry) tx.commit?.();
  });
}
const sum = async (blob) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())), (b) => b.toString(16).padStart(2, '0')).join('');

/** 14일이 지난 것, 최근 다섯 개를 넘는 것, gone(열쇠)이 참인 것을 지우고, 어디에도 쓰이지 않는 파일과 그림도 함께 지운다. 남은 것을 최근 차례로 돌려준다. */
async function sweep(gone = () => false) {
  let kept = [];
  await run('readwrite', ({ files, pictures, jobs }) => {
    const keys = jobs.getAllKeys(), all = jobs.getAll(), now = Date.now();
    all.onsuccess = () => {
      kept = all.result.map((job, i) => ({ ...job, key: keys.result[i] })).filter((job) => !gone(job.key) && now - job.updated < DAYS * DAY).sort((a, b) => b.updated - a.updated).slice(0, KEEP);
      const used = new Set(kept.flatMap((job) => [job.key, ...job.edits.map((e) => e.picture)]));
      for (const store of [files, pictures, jobs]) { const names = store.getAllKeys(); names.onsuccess = () => { for (const name of names.result) if (!used.has(name)) store.delete(name); }; }
    };
  });
  return kept;
}

/** 고치던 것들(최근 것부터). html(): 처음 연 HTML, drop(): 버리기. 저장소를 열지 못하면 빈 목록 */
export async function listDrafts() {
  try {
    return (await sweep()).map(({ key, name, updated, count }) => ({
      key, name, updated, count, drop: () => sweep((k) => k === key),
      async html() {
        try { return await (await run('readonly', ({ files }) => files.get(key))).text(); }
        catch (error) { console.warn(error); throw Error('고치던 파일을 이 기기에서 읽지 못했어요. 처음에 연 HTML 파일을 다시 열면 이어서 고칠 수 있어요.'); }
      },
    }));
  } catch (error) { console.warn(error); return []; }
}
export const clearDrafts = () => run('readwrite', (stores) => { for (const store of Object.values(stores)) store.clear(); });

/** 파일 하나의 임시 저장. 연 뒤에 저장소 이름이 바뀌면(계정이 바뀜) 더 적지도 지우지도 않는다. */
export async function openDraft(html, name) {
  const space = storageName(), file = new Blob([html]), key = await sum(file), sums = new Map(), written = new Set();
  let turn = 0;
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
    /** 고친 목록을 적는다. hurry: 창이 숨겨지거나 닫히는 때 */
    async write(edits, hurry = false) {
      const mine = ++turn, big = new Map(), light = [];
      for (const e of edits) {
        if (!(e.src?.length > BIG)) { light.push(e); continue; }
        if (!sums.has(e.src)) sums.set(e.src, await sum(new Blob([e.src])));
        const { src, ...rest } = e, picture = sums.get(src);
        big.set(picture, src); light.push({ ...rest, picture });
      }
      if (mine !== turn || !here()) return;      // 그림을 재는 사이에 더 새 것을 적었거나 지웠다
      await run('readwrite', ({ files, pictures, jobs }) => {
        // 다른 창이 치웠을 수 있어 있는지 보고 쓴다. 급할 때는 묻지 않고 처음 쓰는 것만 쓴다.
        const put = (store, id, value) => {
          if (hurry) { if (!written.has(id)) store.put(value, id); return; }
          const q = store.getKey(id); q.onsuccess = () => { if (q.result === undefined) store.put(value, id); };
        };
        put(files, key, file); for (const [id, src] of big) put(pictures, id, src);
        return jobs.put({ name, updated: Date.now(), count: edits.length, edits: light }, key);
      }, hurry);
      for (const id of [key, ...big.keys()]) written.add(id);
    },
    async drop() { turn++; written.clear(); if (here()) await sweep((k) => k === key); },
  };
}

/**
 * 고치는 화면(room, openHtmlEdit 이 돌려준 것)에서 고칠 때마다 0.6초 모아서 적고, 온바탕에 저장하면 지운다.
 * resumed: 고치던 것을 이어서 연 것이면 참. 돌려주는 함수를 부르면 남은 것을 마저 적고 그만둔다.
 */
export function followDraft(draft, room, resumed) {
  let timer = 0, waiting = false, trouble = false, safe = resumed ? null : room.edits();      // safe: 잃을 것이 없는 목록(처음 연 모습, 저장한 모습)
  async function write(hurry = false) {
    if (!waiting) return; waiting = false; clearTimeout(timer);
    const edits = room.edits();
    try {
      if (!edits.length || edits === safe) await draft.drop(); else await draft.write(edits, hurry);
      if (trouble) { trouble = false; room.say(''); }
    } catch (error) { console.warn(error); trouble = true; room.say(TROUBLE); }
  }
  const hidden = () => { if (document.visibilityState === 'hidden') void write(true); };
  room.onChange(() => { waiting = true; clearTimeout(timer); timer = setTimeout(() => void write(), WAIT); if (trouble) room.say(TROUBLE); });
  room.onSaved((edits) => { safe = edits; waiting = true; void write(); });
  document.addEventListener('visibilitychange', hidden);
  return () => { document.removeEventListener('visibilitychange', hidden); void write(true); };
}
