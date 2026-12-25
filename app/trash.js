// 휴지통: 지운 그림을 이 기기(브라우저의 IndexedDB '<저장소 이름>-trash')에 30일 동안 둔다. 서버로는 보내지 않는다.
// 그림 저장소(store.js)와 따로 둔 까닭: 그 저장소의 판 번호를 올리면 캐시에 남은 예전 화면이 저장소를 열지 못한다.
// 한 번 지운 것이 한 줄이다. 한 PPT 의 파트들을 함께 지우면 한 줄로 담겨 한꺼번에 되살아난다.
//   items   칸: 가벼운 줄 { key, state, name, deletedAt, pages, kind, synced, videos, voices, deck, parts: [{ id, name, updatedAt }] }. 목록은 이것만 읽는다.
//   records 칸: 그림 원본 하나씩('<key>:<차례>'). 되살리거나 작은 그림을 그릴 때 하나씩만 읽는다(여럿을 한꺼번에 읽어 아이폰이 죽던 일이 있었다).
// 차례(state): 'writing'(원본을 옮겨 적는 중) → 'kept'(다 적었고 내 그림에서 지우기 직전) → 'moved'(내 그림에서 지웠다).
// 다 적은 뒤에만 내 그림에서 지우므로 어디에서 멈춰도 그림은 내 그림이나 휴지통 한쪽에 온전히 남는다.
// 딸린 영상 · 녹음 파일과 버전 기록은 제자리에 두고, 휴지통에서 완전히 지울 때 함께 지운다(app.js 의 purge).
import { storageName, readRaw, putDesign, removeDesigns, designIds } from './store.js';
import { newDesignId, createdOf, pagesOf, videosOf, voicesOf } from './designs.js';

export const TRASH_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
const STALE = 10 * 60 * 1000;            // 이만큼 지난 미완성 줄만 치운다(다른 창이 지금 옮기는 중일 수 있다)
const ITEMS = 'items', RECORDS = 'records';

// ---------- 순수 함수(시험에서 바로 쓴다) ----------
/** 완전히 지워질 때까지 남은 날(오늘 지운 것이 30). */
export const daysLeft = (row, now = Date.now()) => Math.max(0, Math.min(TRASH_DAYS, Math.ceil((row.deletedAt + TRASH_DAYS * DAY - now) / DAY)));
export const isExpired = (row, now = Date.now()) => now - row.deletedAt > TRASH_DAYS * DAY;
/** 지울 그림들(카드여도 된다)로 휴지통의 한 줄을 만든다. deck: 여러 파트를 함께 지울 때의 묶음 { title, pageOrder? }. */
export function trashRow(records, { now = Date.now(), synced = false, name = '', deck = null, rand = Math.random() } = {}) {
  const kind = records[0].source?.kind;
  return {
    key: `t${now.toString(36)}${Math.floor(rand * 36 ** 6).toString(36).padStart(6, '0')}`, state: 'writing',
    name: name || records[0].name || '그림', deletedAt: now, synced: !!synced,
    pages: records.reduce((n, r) => n + pagesOf(r), 0), kind: kind === 'pdf' ? 'PDF' : kind === 'pptx' || records.length > 1 ? 'PPT' : '',
    videos: [...new Set(records.flatMap(videosOf))], voices: [...new Set(records.flatMap(voicesOf))],
    deck: records.length > 1 ? { title: deck?.title || name || '', ...(Array.isArray(deck?.pageOrder) ? { pageOrder: [...deck.pageOrder] } : {}) } : null,
    parts: records.map((r) => ({ id: r.id, name: r.name || '', updatedAt: r.updatedAt || 0 })),
  };
}
/** 휴지통 목록에 보일 줄: 내 그림에 아직 있는 것(옮기다 만 것)은 뺀다. 최근에 지운 것부터. */
export function shownRows(rows, live, now = Date.now()) {
  const here = new Set(live);
  return rows.filter((r) => !isExpired(r, now) && (r.state === 'moved' || (r.state === 'kept' && !r.parts.some((p) => here.has(p.id)))))
    .sort((a, b) => b.deletedAt - a.deletedAt || a.key.localeCompare(b.key));
}
/** 앱을 켤 때 할 일: purge(30일이 지나 딸린 파일까지 지울 줄) · drop(옮기다 만 사본만 지울 줄) · settle('moved' 로 고쳐 적을 줄). */
export function sweepPlan(rows, live, now = Date.now()) {
  const here = new Set(live), plan = { purge: [], drop: [], settle: [] };
  for (const row of rows) {
    const left = row.state !== 'moved' && row.parts.some((p) => here.has(p.id));   // 내 그림에 원본이 그대로 있다
    if (row.state === 'writing' || left) { if (now - row.deletedAt > STALE) plan.drop.push(row); }
    else if (isExpired(row, now)) plan.purge.push(row);
    else if (row.state === 'kept') plan.settle.push(row);
  }
  return plan;
}
/**
 * 되살릴 때 쓸 이름표들. 본디 이름표를 쓰되, 계정에서 지운 그림(지웠다는 표시가 남아 다음에 맞출 때 도로 지워진다)이나
 * 같은 이름표의 그림이 이미 있으면 모두 새로 만든다. 만든 때는 이름표에 들어 있으므로 그대로 물려준다.
 */
export function restoreIds(parts, live, fresh = false, make = newDesignId) {
  const here = new Set(live);
  if (!fresh && !parts.some((p) => here.has(p.id))) return parts.map((p) => p.id);
  const made = new Set();
  return parts.map((p) => {
    let id;
    do id = make(createdOf(p) || Date.now()); while (here.has(id) || made.has(id));
    made.add(id);
    return id;
  });
}

// ---------- 이 기기의 저장소 ----------
let dbJob = null, dbName = '';
function open() {
  const name = `${storageName()}-trash`;
  if (dbJob && dbName === name) return dbJob;
  dbName = name;
  return (dbJob = new Promise((resolve, reject) => {
    const q = indexedDB.open(name, 1);
    q.onupgradeneeded = () => {
      const db = q.result;
      if (!db.objectStoreNames.contains(ITEMS)) db.createObjectStore(ITEMS, { keyPath: 'key' });
      if (!db.objectStoreNames.contains(RECORDS)) db.createObjectStore(RECORDS);
    };
    q.onsuccess = () => resolve(q.result);
    q.onerror = () => reject(q.error);
    q.onblocked = () => reject(new Error('blocked'));
  }).catch((error) => { dbJob = null; throw error; }));
}
// 쓰기는 디스크에 다 적힌 뒤에 끝났다고 알게 한다(strict): 바로 다음에 원본을 지운다.
async function run(mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([ITEMS, RECORDS], mode, { durability: 'strict' });
    let q;
    try { q = work(tx.objectStore(ITEMS), tx.objectStore(RECORDS)); } catch (error) { try { tx.abort(); } catch { /* 이미 끝남 */ } reject(error); return; }
    tx.oncomplete = () => resolve(q?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('aborted'));
  });
}
const put = (row) => run('readwrite', (items) => items.put(row));
/** 휴지통의 줄 모두(그림 원본은 읽지 않는다). */
export const listTrash = async () => (await run('readonly', (items) => items.getAll())) || [];
/** 휴지통에 담긴 그림 원본 하나(i: 몇째 파트). 없으면 null. */
export const readTrashed = async (row, i = 0) => (await run('readonly', (_, records) => records.get(`${row.key}:${i}`))) || null;
/** 휴지통에서 줄과 그 원본들을 지운다(딸린 파일은 건드리지 않는다). */
export const dropTrash = (row) => run('readwrite', (items, records) => {
  items.delete(row.key);
  row.parts.forEach((_, i) => records.delete(`${row.key}:${i}`));
});

/**
 * 그림들을 휴지통으로 옮긴다(records: 카드여도 된다. 원본은 저장소에서 하나씩 읽어 옮긴다). 옮긴 줄을 돌려준다.
 * 휴지통에 담지 못하면(저장 공간 부족 등) 담던 것을 치우고 code 가 'TRASH_WRITE' 인 오류를 낸다: 그림은 그대로 있다.
 * 다른 창에서 이미 지운 그림이면 code 가 'TRASH_MISSING' 이다.
 */
export async function moveToTrash(records, options) {
  const row = trashRow(records, options);
  try {
    await put(row);
    for (const [i, record] of records.entries()) {
      const raw = await readRaw(record.id);
      if (!raw) throw new Error('missing');
      await run('readwrite', (_, store) => store.put(raw, `${row.key}:${i}`));
    }
    row.state = 'kept';
    await put(row);
  } catch (error) {
    await dropTrash(row).catch((ex) => console.warn(ex));
    throw Object.assign(new Error('휴지통에 담지 못했어요.', { cause: error }), { code: error?.message === 'missing' ? 'TRASH_MISSING' : 'TRASH_WRITE' });
  }
  try { await removeDesigns(records.map((r) => r.id)); }
  catch (error) { await dropTrash(row).catch((ex) => console.warn(ex)); throw error; }
  row.state = 'moved';
  await put(row).catch((ex) => console.warn(ex));       // 적지 못해도 'kept' 줄은 내 그림에 없으면 그대로 보인다
  return row;
}
/**
 * 한 줄을 내 그림으로 되살린다. 돌려주는 것: { ids: Map(본디 이름표 → 지금 이름표), changed(이름표가 바뀌었는지) }.
 * 하나라도 적지 못하면 이번에 적은 것을 모두 거두고 오류를 낸다: 휴지통의 것은 그대로 남는다. 휴지통에서 빼는 것은 부르는 쪽이 뒷정리를 마친 뒤에 한다(dropTrash).
 */
export async function restoreRecords(row, { fresh = false } = {}) {
  const ids = restoreIds(row.parts, await designIds(), fresh), changed = ids.some((id, i) => id !== row.parts[i].id), done = [];
  try {
    for (const [i, id] of ids.entries()) {
      const raw = await readTrashed(row, i);
      if (!raw) throw new Error('missing');
      // 이름표가 바뀌면 이 기기나 호스트가 이름표로 기억하던 PPT 묶음과 이어지지 않는다. 묶음을 파트마다 새로 적는다(designs.js 의 fileDeck).
      const deck = changed && row.deck ? { fileDeck: { id: `f${ids[0]}`, title: row.deck.title || row.name, part: i, parts: ids.length, ...(row.deck.pageOrder ? { pageOrder: row.deck.pageOrder } : {}) } } : {};
      done.push(id);
      await putDesign({ ...raw, id, ...deck });
    }
  } catch (error) {
    if (done.length) await removeDesigns(done).catch((ex) => console.warn(ex));
    throw error;
  }
  return { ids: new Map(row.parts.map((p, i) => [p.id, ids[i]])), changed };
}
/** 앱을 켤 때의 정리. purge(줄들): 휴지통에서 빼고 딸린 파일까지 지우는 일(app.js). 남은 줄들을 돌려준다. */
export async function sweepTrash(purge, now = Date.now()) {
  const rows = await listTrash();
  if (!rows.length) return rows;
  const plan = sweepPlan(rows, await designIds(), now);
  for (const row of plan.drop) await dropTrash(row);
  for (const row of plan.settle) await put({ ...row, state: 'moved' });
  if (plan.purge.length) await purge(plan.purge);
  return plan.drop.length || plan.purge.length || plan.settle.length ? listTrash() : rows;
}
