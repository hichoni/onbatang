// 계정 저장: 들여 쓰는 곳이 계정에 그림을 올리고 받는 길(sync)을 주면, 이 기기의 그림과 계정의 그림을 맞춘다.
// 그림은 늘 이 기기에 먼저 저장하고(빠르고 끊겨도 안전하다), 그다음 계정에 올린다. 미니캔은 서버를 직접 부르지 않는다.
//
// sync 는 이런 모양이다(모두 약속을 돌려준다).
//   pull()       → { records: [그림 기록], deleted: [{ id, at }] }   계정의 그림들과, 지운 그림의 이름표·지운 때(ms)
//   push(record, { over }) → 그 그림을 계정에 올린다(같은 이름표면 덮어쓴다). over 를 주면 아래 '덮어쓰기 막기'를 지킨다
//   stamp(id)    → (있으면) 계정에 있는 그 그림의 고친 때만 { updatedAt, deleted? }. 없는 그림이면 null
//   drop(id)     → 그 그림을 계정에서 지운다
//   load(record) → (있으면) 이 기기에 적기 전에 그 기록을 완성한다(예: 계정에 따로 둔 사진을 받아 data 주소로 바꾼다)
//   cover(목록 기록) → (있으면) 목록 기록의 첫 장을 사진까지 채워 돌려준다(첫 화면의 작은 그림). 없으면 이름만 보여 준다.
// pull 이 주는 기록은 사진이 아직 없을 수 있으므로, 이 기기에 적기 직전에 load 를 거쳐 cleanRecord 로 정리한다.
//
// 목록 먼저: pull 은 { listed: true } 를 받는다. 이것을 아는 곳은 이 기기에 없는 그림의 내용을 받지 않고
// listed: [{ id, updatedAt, name, ratio?, size?, source?, fileDeck? }] 로 이름표와 이름만 준다(내용은 load 가 받는다).
// 그러면 첫 화면은 목록부터 보여 주고, 고른 그림만 내려받는다. 모르는 곳은 예전처럼 records 만 주고, 그때는 모두 받는다.
// pull 은 { local } 로 이 기기의 목록도 받는다(store.list 가 준 것 그대로). 이 기기의 그림과 견줘 받을 것을 정하는 곳은
// 이것을 쓰면 이 기기의 그림을 한 번 더 읽지 않아도 된다.
//
// 덮어쓰기 막기: 두 기기에서 같은 그림을 고치면 늦게 저장한 쪽이 다른 쪽을 지웠다. 그래서 이 기기가 계정에서 마지막으로 본 판(고친 때)을
// 장부(createLedger)에 적어 두고, 계정의 것이 그 판이 아니면 다른 기기에서 고친 것으로 안다. stamp 를 주는 곳에서만 한다.
//   push 의 over: 내가 아는 판들의 고친 때(ms) 목록. 계정의 것이 그 가운데 하나이거나, 없거나, 지워졌을 때만 덮는다.
//   아니면 아무것도 바꾸지 않고 code 가 ACCOUNT_NEWER 인 오류를 낸다(묻고 나서 덮지 말고, 서버에서 한 번에 비교하고 덮어야 한다).
//   다시 해도 받아 주지 않을 때(둘 수 있는 수가 찼다 · 너무 크다)는 오류에 refused: true 를 단다. 그래야 그 하나 때문에 다른 자료가 막히지 않는다.
// 양쪽에서 고쳤으면 늦게 고친 것이 그 이름표를 지키고, 다른 것은 사본(twinOf)으로 따로 남긴다. 어느 쪽도 사라지지 않는다.
import { cleanRecord, copyRecord, isDesignId, MAX_NAME } from './designs.js';

export const ACCOUNT_NEWER = 'ACCOUNT_NEWER';
const stampOf = (record) => Math.round(Number(record?.updatedAt) || 0);

const LOCK_WAIT = 15000;      // 다른 창이 같은 그림을 올리는 것을 이만큼까지 기다린다(ms)
const LOCK_ASK = 500;         // 기다리는 동안 이 간격으로 그 창이 살아 있는지 묻고
const LOCK_SILENT = 4;        // 이 횟수만큼 물어도 대답이 없으면 기다리지 않는다(닫힌 창이나 멈춘 창이 줄을 쥐고 있는 일이 있다)
const KNOWN_MAX = 40;         // 한 그림에 적어 두는 판의 수(맞춘 판 하나와 올리려던 판들). 끊긴 채 여러 번 저장해도 답을 받지 못한 판을 잊지 않게 넉넉히 둔다
const localBox = () => { try { return globalThis.localStorage || null; } catch { return null; } };
/**
 * 판 장부: 그림마다 계정과 마지막으로 맞춘 판(base)과, 그 뒤에 올리려던 판들(답을 받지 못했어도 올라갔을 수 있다)을 적어 둔다.
 * 맞춘 적이 없는 그림은 맨 앞에 0 이나 '처음 연 판의 고친 때'를 음수로 적는다: 그때까지의 판은 이 기기가 이어 쓴 것보다 앞의 것이다.
 * 이 브라우저의 창들이 함께 쓰고(localStorage), 적지 못하는 창에서는 그 창이 열려 있는 동안만 기억한다. name: 저장소 이름(계정마다 다르다).
 */
export function createLedger(name, box = localBox(), { wait = LOCK_WAIT, ask = LOCK_ASK, silent = LOCK_SILENT } = {}) {
  const memory = new Map(), key = (id) => `onbatang-account-v1:${name}:${id}`;
  const read = (id) => {
    if (memory.has(id)) return memory.get(id);
    try {
      const list = JSON.parse(box.getItem(key(id)));
      return Array.isArray(list) && list.length && list.every(Number.isFinite) ? list : undefined;
    } catch { return undefined; }
  };
  const write = (id, list) => {
    try { box.setItem(key(id), JSON.stringify(list)); memory.delete(id); } catch { memory.set(id, list); }
  };
  const lines = new Map();
  // 창끼리 묻고 답하는 통로: { ask: 이름표 } 를 받으면, 그 그림을 쥐고 있는 창이 { here: 이름표 } 로 답한다.
  const holding = new Map(), answered = new Map();
  let wire = null;
  function connect() {
    if (wire || typeof BroadcastChannel !== 'function') return;
    try {
      wire = new BroadcastChannel(`onbatang-line:${name}`);
      wire.onmessage = ({ data }) => { if (data?.ask && holding.get(data.ask)) wire.postMessage({ here: data.ask }); else if (data?.here) answered.set(data.here, Date.now()); };
      wire.unref?.();                      // 시험(node)이 끝나지 않고 기다리지 않게
    } catch { wire = null; }
  }
  /**
   * 같은 그림을 올리고 받는 일은 한 번에 하나만 한다(이 브라우저의 모든 창에서). 두 창이 함께 올리면 답이 엇갈려 장부가 계정과 달라진다.
   * 창끼리 줄 세울 수 없는 브라우저에서는 이 창 안에서만, 너무 오래 걸리거나 쥐고 있는 창이 대답하지 않으면 기다리지 않고 한다
   * (기다리지 않아도 글은 사라지지 않는다. 계정이 over 를 비교하고, 어긋나면 사본을 남긴다).
   */
  async function alone(id, work) {
    const locks = globalThis.navigator?.locks;
    if (typeof locks?.request === 'function') {
      let began = false;
      const stop = new AbortController(), since = Date.now();
      connect();
      let asked = 0, misses = 0;           // 시간이 아니라 물은 횟수로 센다: 이 창이 잠깐 멈췄던 것을 저쪽이 대답하지 않은 것으로 알지 않게
      const watch = setInterval(() => {
        const now = Date.now();
        misses = !asked || holding.get(id) || (answered.get(id) || 0) >= asked ? 0 : misses + 1;
        if (now - since >= wait || (wire && misses >= silent)) { stop.abort(); return; }
        asked = now; wire?.postMessage({ ask: id });
      }, ask);
      try {
        return await locks.request(`${key(id)}`, { signal: stop.signal }, async () => {
          began = true; clearInterval(watch);
          holding.set(id, (holding.get(id) || 0) + 1);
          try { return await work(); } finally { const left = holding.get(id) - 1; if (left > 0) holding.set(id, left); else holding.delete(id); }
        });
      } catch (error) { if (began) throw error; } finally { clearInterval(watch); }
      return work();
    }
    const before = lines.get(id), job = (async () => { await before; return work(); })(), end = job.catch(() => {});
    lines.set(id, end);
    end.then(() => { if (lines.get(id) === end) lines.delete(id); });
    return job;
  }
  return {
    alone,
    /** 내가 아는 판들(맨 앞이 맞춘 판). 맞춘 적이 없으면 undefined. */
    get: (id) => read(id)?.slice(),
    /** 계정과 마지막으로 맞춘 판. */
    base: (id) => read(id)?.[0],
    /** 계정에 이 판이 있는 것을 확인했다(받았거나, 올렸거나, 같은 것을 보았다). */
    settle: (id, at) => write(id, [stampOf({ updatedAt: at })]),
    /** 이 판을 올리기 시작했다. 맞춘 판을 모르면 그 자리에 처음 연 판(from)을 음수로 적는다(처음 올리다 답을 받지 못해도, 그다음부터는 모르는 판을 덮지 않는다). */
    trying: (id, at, from = 0) => {
      const list = read(id) || [-stampOf({ updatedAt: from }) || 0], next = stampOf({ updatedAt: at });
      if (!list.includes(next)) write(id, [list[0], ...list.slice(1), next].filter((v, i, all) => i === 0 || i > all.length - KNOWN_MAX));
    },
    forget: (id) => { memory.delete(id); try { box.removeItem(key(id)); } catch { /* 적지 못하는 창 */ } },
  };
}
/** 계정에 있는 판(at)이 내가 아는 판이거나, 맞춘 적이 없는 그림에서 처음 연 판보다 앞의 것인가. */
export const knownIn = (list, at) => !!list && (list.includes(at) || (list[0] <= 0 && at <= -list[0]));
const guardOf = (sync, ledger) => (ledger && typeof sync?.stamp === 'function' ? ledger : null);

/** 따로 남기는 사본: 새 이름표를 주고, 이름 뒤에 어디 것인지 적는다. 고친 때는 그대로 둔다. label: '다른 기기 것' · '이 기기 것' · '다른 창 것' */
export function twinOf(record, label) {
  const tail = ` (${label})`, name = String(record.name || '그림');
  return { ...copyRecord(record), name: `${Array.from(name).slice(0, MAX_NAME - tail.length).join('').trimEnd()}${tail}` };
}
// 서버를 거친 기록은 칸의 차례가 바뀔 수 있어 이름대로 줄 세워 견준다.
const canonical = (value) => JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));
/** 두 기록의 내용(이름 · 모양 · 장 · 이야기 원고)이 같은가. 고친 때와 차례 번호는 보지 않는다. */
export const sameContent = (a, b) => ['name', 'ratio', 'slides', 'story'].every((k) => canonical(a?.[k]) === canonical(b?.[k]));

/** 한 기록을 조각(이름 · 장 · 요소)마다 글로 바꾼다. */
function partsOf(record) {
  const parts = new Map([['', canonical([record?.name, record?.ratio, record?.story])]]);
  for (const { items, ...page } of record?.slides || []) {
    parts.set(page.id, canonical(page));
    for (const { x, y, w, h, rot, ...item } of items || []) parts.set(`${page.id}/${item.id}`, canonical(item));      // 자리와 크기만 다른 것은 같은 것으로 본다
  }
  return parts;
}
/** 두 기록에서 서로 다른 조각만 [열쇠, theirs 의 것, mine 의 것] 으로. 사본을 남길 때 기억해 두면 다음에 온 것이 어느 쪽에서 이어진 것인지 안다. */
export function apartOf(theirs, mine) {
  const a = partsOf(theirs), b = partsOf(mine);
  return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)).map((k) => [k, a.get(k) || '', b.get(k) || '']);
}
/** 두 글이 앞에서 몇 자, 그 나머지가 뒤에서 몇 자 같은가. */
function ends(a, b) {
  const most = Math.min(a.length, b.length);
  let head = 0, tail = 0;
  while (head < most && a[head] === b[head]) head++;
  while (tail < most - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  return [head, tail];
}
/** 두 글이 얼마나 같은가(0~1). */
const near = (a, b) => (a === b ? 1 : ends(a, b).reduce((x, y) => x + y) / Math.max(a.length, b.length));
/**
 * next 가 apart 의 앞쪽(theirs)에서 이어 고친 것이라, 그 자리에 고쳐 적어도 앞의 글을 잃지 않는가. 뒤쪽(mine)을 받아 이어 고쳤거나 알 수 없으면 거짓.
 * 어느 조각도 mine 에 더 가깝지 않고, theirs 에만 있던 글이 모두 남아 있어야 한다
 * (길게 쓴 글이면 마지막 한 자는 눈감아 준다. 한글은 쓰는 중에 마지막 자가 바뀐다: '녀' → '녕'). 짧은 글은 우연히 겹칠 수 있어 그대로여야 한다.
 */
export function follows(next, apart) {
  const now = partsOf(next);
  let some = !apart.length;           // 자리와 크기만 달랐다: 고쳐 적어도 잃을 글이 없다
  for (const [k, theirs, mine] of apart) {
    const at = now.get(k) || '', lean = near(at, theirs) - near(at, mine);
    if (lean < 0) return false;
    if (lean > 0) some = true;
    if (at === theirs) continue;
    const [head, tail] = ends(theirs, mine), own = theirs.slice(head, theirs.length - tail);
    if (!at.includes(own.length > 6 ? own.slice(0, -1) : own)) return false;
  }
  return some;
}

/** 그림 하나를 올리고 장부에 적는다. 계정의 것이 내가 아는 판이 아니면 올리지 않고 ACCOUNT_NEWER 오류를 낸다(덮어쓰기 막기를 지키는 곳에서만). */
async function give(sync, record, ledger, from) {
  const guard = guardOf(sync, ledger);
  guard?.trying(record.id, record.updatedAt, from);
  if (guard) await sync.push(record, { over: guard.get(record.id).filter((at) => at > 0) }); else await sync.push(record);
  guard?.settle(record.id, record.updatedAt);
}

/** A host may keep imported local materials out of an existing account store.
 * This policy is runtime-only; it never rewrites the document/source schema. */
export function syncsRecord(sync, record) {
  if (typeof sync?.accepts !== 'function') return true;
  try { return sync.accepts(record) === true; } catch { return false; }
}

/** 계정에서 그림을 함께 받는 수. 그림 하나도 사진을 여러 장 함께 받는다(들여 쓰는 곳의 load). */
export const PULL_AT_ONCE = 4;
/** items 를 limit 개까지 함께 처리한다. 하나라도 실패하면 새로 시작하지 않고 그 오류로 끝난다(이미 시작한 것은 마친다). */
export async function eachAtOnce(items, limit, work) {
  let next = 0, failed = null;
  const lane = async () => {
    while (!failed && next < items.length) {
      const item = items[next++];
      try { await work(item); } catch (error) { failed ||= { error }; }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, lane));
  if (failed) throw failed.error;
}

/**
 * 이 기기와 계정을 맞춘다.
 * - 계정에만 있거나 계정에서만 바뀌었으면 → 이 기기에 적는다
 * - 이 기기에만 있거나 이 기기에서만 바뀌었으면 → 계정에 올린다
 * - 양쪽에서 바뀌었으면 → 늦게 고친 것이 이름표를 지키고, 다른 것은 사본으로 두 곳에 남긴다(store.ledger 와 sync.stamp 가 있을 때)
 * - 어느 쪽이 바뀌었는지 모르면(장부에 없는 그림 · 장부를 쓰지 않는 곳) → 더 늦게 고친 쪽이 이긴다
 * - 다른 기기에서 지운 그림 → 그 뒤에 이 기기에서 고친 것이 아니면 이 기기에서도 지운다
 * - 계정이 목록으로만 알려 준 그림(listed)이 이 기기에 없으면 → 받지 않는다. 고를 때 takeListed 로 받는다
 * store: { list(), get?(id), put(record, basis), remove(id), got?(그림, 받은 수, 받을 수), cloud?(목록 기록들), ledger?, aside?(사본, 어디 것, 본래 이름표) } (이 기기의 저장소).
 *   list 는 그림 전체가 아니라 가벼운 기록(이름표 · 고친 때 · 이름 …, designs.js cardOf)을 줘도 된다. 그때는 get 이 있어야 한다:
 *   계정에 올릴 그림은 올리기 직전에 get 으로 하나씩 읽는다(모든 그림을 한꺼번에 들고 있지 않게).
 *   put 의 basis: 이 기기에서 방금 읽은 그 그림(없었으면 null). 저장소의 것이 그대로일 때만 적고, 그사이 바뀌었으면 적지 않고 null 을 돌려준다.
 * 돌려주는 것: { got, sent, removed } 개수. 받지 않고 둔 목록 기록이 있으면 cloud 로, 사본을 남겼으면 twins(개수)로 함께 준다.
 */
export async function mergeAccount(sync, store) {
  // 이 기기의 목록은 한 번만 읽어 계정에도 넘겨 준다(그림이 많으면 읽는 데 오래 걸린다).
  const local = await store.list();
  const guard = guardOf(sync, store.ledger);
  // 목록을 받는 사이에 이 창에서 고쳐 올렸으면 받은 목록이 옛것이다. 그런 그림은 이번에 건드리지 않는다(다음에 맞춘다).
  const known = new Map(guard ? local.map((r) => [r.id, guard.base(r.id)]) : []);
  const moved = (id) => known.has(id) && known.get(id) !== guard.base(id);
  const pulled = await sync.pull({ listed: true, local });
  // 계정의 것(r)과 이 기기의 것(here)을 견줘 할 일을 정한다: 같다 · 받는다 · 올린다 · 둘 다 바뀌었다
  const first = new Map(local.map((r) => [r.id, stampOf(r)]));
  const decide = (r, here) => {
    const there = stampOf(r), mine = stampOf(here), base = guard?.base(r.id);
    if (there === mine) return 'same';
    if (base === undefined) {
      // 장부에 없다: 늦게 고친 쪽으로 정한다. 다만 맞추는 사이에 이 기기에서 고쳤으면, 고치기 전의 것과 계정의 것을 본다.
      if (guard && first.get(r.id) !== mine && there > first.get(r.id)) return 'clash';
      return there > mine ? 'take' : 'give';
    }
    if (knownIn(guard.get(r.id), there)) return 'give';
    return mine === base ? 'take' : 'clash';
  };
  // 목록을 읽은 뒤에 이 기기에서 고쳤을 수 있다. 지우거나 덮어쓰기 직전에는 그 그림을 다시 읽어 고친 때를 확인한다(get 이 있을 때).
  const now = async (id, here) => (store.get ? await store.get(id) : here);
  const localOnly = new Set(local.filter(r => !syncsRecord(sync, r)).map(r => r.id));
  const takes = (r) => r && isDesignId(r.id) && Number.isFinite(r.updatedAt) && !localOnly.has(r.id) && syncsRecord(sync, r);
  const full = (Array.isArray(pulled?.records) ? pulled.records : []).filter(takes);
  // 목록으로만 온 그림(내용은 아직 계정에 있다). 같은 그림이 내용째로도 왔으면 그쪽을 쓴다.
  const whole = new Set(full.map((r) => r.id));
  const listed = (Array.isArray(pulled?.listed) ? pulled.listed : []).filter((r) => takes(r) && !whole.has(r.id) && whole.add(r.id));
  const remote = [...full, ...listed];
  const deleted = new Map((Array.isArray(pulled?.deleted) ? pulled.deleted : [])
    .filter((d) => d && typeof d.id === 'string' && Number.isFinite(d.at)).map((d) => [d.id, d.at]));
  const mine = new Map(local.filter(r => syncsRecord(sync, r)).map((r) => [r.id, r]));
  const out = { got: 0, sent: 0, removed: 0 };
  // 지운 뒤에 고쳤거나, 계정에 올린 적이 없는 고친 것이 있으면 지우지 않고 아래에서 다시 올린다.
  // 장부가 있으면 그것으로 정한다(기기마다 시계가 달라, 고친 때로는 지운 뒤에 고친 것인지 알 수 없다).
  const alive = (here, at) => { const base = guard?.base(here.id); return base === undefined ? here.updatedAt > at : stampOf(here) !== base; };
  for (const [id, at] of deleted) {
    const here = mine.get(id);
    if (here && !remote.some((r) => r.id === id)) {
      // 살려 두는 그림의 장부는 그대로 둔다: 올리기가 한 번 실패해도 다음에 또 살린다(지워진 그림은 덮어도 된다).
      if (alive(here, at) || moved(id)) continue;
      const live = await now(id, here);
      if (live && (alive(live, at) || moved(id))) { mine.set(id, { id, updatedAt: live.updatedAt }); continue; }   // 그사이 고쳤다
      await store.remove(id);
      mine.delete(id);
      guard?.forget(id);
      out.removed++;
    }
  }
  const there = new Map(remote.map((r) => [r.id, r]));
  // 같은 판이면 장부에만 적는다(이제부터 어느 쪽이 바뀌었는지 안다).
  if (guard) for (const r of remote) { const here = mine.get(r.id); if (here && !moved(r.id) && decide(r, here) === 'same' && guard.get(r.id)?.length !== 1) guard.settle(r.id, r.updatedAt); }
  // 받을 그림은 몇 개씩 함께 받는다(새 기기에서 수십 개를 하나씩 받으면 사진마다 기다려 아주 오래 걸렸다).
  // store.got(그림 | null, 받은 수, 받을 수): 하나 받을 때마다 알린다(첫 화면이 받는 대로 보여 주고 몇 개째인지 알린다).
  // 목록으로만 온 그림은 이 기기에 없으면 받지 않고 알려만 준다(store.cloud, 돌려주는 cloud). 이 기기에 있던 그림이 계정에서 더 새로우면 받는다.
  const cloud = listed.filter((r) => !mine.has(r.id));
  if (cloud.length) out.cloud = cloud;
  store.cloud?.(cloud);
  const waits = new Set(cloud.map((r) => r.id));
  const wanted = remote.filter((r) => { const here = mine.get(r.id); return !waits.has(r.id) && !moved(r.id) && (!here || ['take', 'clash'].includes(decide(r, here))); });
  // 사본을 이 기기에 먼저 적는다. 적지 못하면 오류로 끝나 어느 쪽도 덮지 않는다. 계정에는 아래에서 올린다.
  const twins = new Map();               // 사본 → 본래 그림
  const aside = async (record, label) => {
    const twin = await store.put(twinOf(record, label));
    mine.set(twin.id, { id: twin.id, updatedAt: twin.updatedAt });
    twins.set(twin.id, record.id);
    out.twins = (out.twins || 0) + 1;
    store.aside?.(twin, label, record.id);
  };
  const alone = guard?.alone || ((id, work) => work());
  let done = 0;
  if (wanted.length) store.got?.(null, 0, wanted.length);
  await eachAtOnce(wanted, PULL_AT_ONCE, async (r) => {
    const full = cleanRecord(sync.load ? await sync.load(r) : r);
    const saved = await alone(r.id, () => place(r, full));
    store.got?.(saved, ++done, wanted.length);
  });
  // 받은 것 하나를 이 기기에 적는다. 적었으면 그것을, 받을 것이 아니었으면 null 을 돌려준다.
  async function place(r, full) {
    // 받는 사이에 이 기기에서 고쳤을 수 있으니 지금 것으로 다시 정한다.
    const live = full && mine.has(r.id) ? await now(r.id, mine.get(r.id)) : null;
    if (moved(r.id)) return null;
    let what = live ? decide(r, live) : 'take';
    if (what === 'clash') {
      const later = stampOf(r) > stampOf(live);
      if (!sameContent(full, live)) await aside(later ? live : full, later ? '이 기기 것' : '다른 기기 것');
      // 이제 장부에는 남긴 쪽의 판을 적는다. 이 뒤에 받은 것을 적지 못해도, 다음에는 사본을 또 만들지 않고 받기만 다시 한다.
      guard.settle(r.id, later ? live.updatedAt : r.updatedAt);
      known.set(r.id, guard.base(r.id));
      what = later ? 'take' : 'give';
    }
    if (what !== 'take') { mine.set(r.id, { id: r.id, updatedAt: live.updatedAt }); return null; }
    const saved = full ? await store.put(full, live) : null;
    // 받은 그림은 이름표와 고친 때만 기억한다(받은 그림들을 끝까지 통째로 들고 있지 않게).
    if (saved) { mine.set(r.id, { id: saved.id, updatedAt: saved.updatedAt }); guard?.settle(r.id, r.updatedAt); out.got++; }
    return saved;
  }
  // 계정에 없는 것(방금 남긴 사본)부터 올린다: 본래 그림을 먼저 올리면 사본이 아직 쓰는 파일이 계정에서 치워질 수 있다.
  // 하나를 올리지 못해도 나머지는 올린다(계정이 받아 주지 않는 자료 하나가 모든 자료를 막지 않게). 처음 난 오류는 끝에 알린다.
  let failed = null;
  const later = new Set();               // 사본을 올리지 못한 본래 그림: 다음에 맞출 때 올린다
  for (const here of [...mine.values()].sort((a, b) => there.has(a.id) - there.has(b.id))) {
    const r = there.get(here.id);
    if (later.has(here.id) || (r && decide(r, here) !== 'give')) continue;
    if (failed && globalThis.navigator?.onLine === false) break;
    try { await alone(here.id, async () => {
      // 올릴 그림은 이 기기에 저장된 것을 지금 읽는다. 그사이 지워졌거나 계정의 것과 같아졌으면 건너뛴다.
      const whole = store.get ? await store.get(here.id) : here;
      if (!whole || (r && stampOf(whole) === stampOf(r))) return;
      // 판을 모르던 옛 그림: 방금 본 계정의 판을 덮는 것으로 적어 둔다(올리다 실패해도 다음에 다른 기기의 것으로 보이지 않게).
      if (r && guard && !(guard.base(r.id) > 0)) guard.settle(r.id, r.updatedAt);
      try { await give(sync, whole, store.ledger); }
      catch (ex) { if (ex?.code !== ACCOUNT_NEWER) throw ex; return; }     // 방금 다른 기기에서 또 올렸다: 덮지 않고 다음에 맞춘다
      out.sent++;
    }); } catch (error) {
      failed ||= { error };
      if (twins.has(here.id) && !error?.refused) later.add(twins.get(here.id));
    }
  }
  if (failed) throw failed.error;
  return out;
}

/**
 * 목록으로만 알던 그림들(한 PPT 의 파트들)을 계정에서 받아 이 기기에 적는다. 몇 개씩 함께 받고, 하나 받을 때마다 step(받은 수, 받을 수)을 부른다.
 * 돌려주는 것: 이 기기에 적은 기록들(rows 차례). 하나라도 못 받으면 그 오류로 끝난다(이미 적은 것은 이 기기에 남는다).
 */
export async function takeListed(sync, store, rows, step = () => {}) {
  const saved = new Map();
  let done = 0;
  await eachAtOnce(rows, PULL_AT_ONCE, async (r) => {
    const full = cleanRecord(sync.load ? await sync.load(r) : r);
    if (!full || full.id !== r.id) throw Error('계정에서 그림을 받지 못했어요.');
    const kept = await store.put(full, null);
    saved.set(r.id, kept);
    if (stampOf(kept) === stampOf(full)) guardOf(sync, store.ledger)?.settle(r.id, full.updatedAt);
    step(++done, rows.length);
  });
  return rows.map((r) => saved.get(r.id));
}

/**
 * 그림마다 올리기를 줄 세운다: 짧은 사이에 여러 번 저장하면 마지막 것만 올리고, 같은 그림을 두 번 겹쳐 올리지 않는다.
 * onDone(id, ok) 은 올리기가 끝날 때마다 불린다(실패하면 retry 뒤에 한 번 더 해 보고, 그래도 안 되면 다음 저장 때 다시 올린다).
 * fresh(id): 이 기기에 지금 저장된 그림을 읽는다(지웠으면 null). 장부를 쓰는 곳에서는 줄 세울 때의 것이 아니라 이것을 올린다: 옛 판이 새 판을 덮지 않는다.
 * from(record): 이 창에서 처음 연 그 그림의 판(고친 때). 장부에 없는 그림에서, 계정의 것이 그 뒤에 다른 기기에서 고친 것인지 가린다.
 * ready(record): 올리기 직전에 부른다(먼저 올려야 할 사본이 있으면 그것부터 올린다). 오류를 내면 이번에는 올리지 않는다.
 * ledger: 판 장부. clash(record): 계정의 것이 내가 아는 판이 아닐 때 부른다. 계정의 것을 따로 남기고 장부에 적으면 그다음에 올린다.
 */
export function createPusher(sync, { delay = 1500, retry = 20000, onDone = () => {}, ledger = null, clash = null, ready = null, fresh = null, from = null } = {}) {
  const waiting = new Map();          // 이름표 → { record, timer }
  const running = new Map();          // 이름표 → 올리는 중인 약속
  const refused = new Set();          // 계정이 받아 주지 않은 그림(다시 해도 안 된다)
  const guard = guardOf(sync, ledger), alone = guard?.alone || ((id, work) => work());
  async function put(job) {
    const read = async () => (guard && fresh ? fresh(job.record.id) : job.record);
    const record = await read();
    if (!record) return;                // 그사이 지웠다
    await ready?.(record);
    try { await give(sync, record, ledger, from?.(record)); }
    catch (ex) {
      if (ex?.code !== ACCOUNT_NEWER || !clash) throw ex;
      await clash(record);
      const again = await read();
      if (again) await give(sync, again, ledger, from?.(again));       // 가리는 사이에 지웠으면 다시 올리지 않는다
    }
  }
  async function send(id) {
    const job = waiting.get(id);
    if (!job) return;
    waiting.delete(id);
    const before = running.get(id);
    const go = (async () => {
      await before;
      try {
        refused.delete(id);
        await alone(id, () => put(job));
        onDone(id, true);
        return true;
      } catch (ex) {
        console.warn(ex);
        if (ex?.refused) refused.add(id);
        onDone(id, false);
        // 뒤이어 올리는 더 새 판이 있으면 다시 하지 않는다(옛 판이 새 판을 덮지 않게).
        if (running.get(id) === go && !waiting.has(id) && !job.retried) waiting.set(id, { record: job.record, retried: true, timer: setTimeout(() => send(id), retry) });
        return false;
      }
    })();
    running.set(id, go);
    const ok = await go;
    if (running.get(id) === go) running.delete(id);
    return ok;
  }
  return {
    /** 그 그림을 곧 올린다(delay 안에 또 부르면 마지막 것만). */
    queue(record) {
      if (!syncsRecord(sync, record)) return;
      const old = waiting.get(record.id);
      if (old) clearTimeout(old.timer);
      waiting.set(record.id, { record, timer: setTimeout(() => send(record.id), delay) });
    },
    /** 기다리는 올리기를 바로 한다(꾸미는 화면을 나갈 때). 올렸으면 참, 올리지 못했으면 거짓, 올릴 것이 없었으면 undefined */
    async flush(id) {
      const job = waiting.get(id);
      if (job) { clearTimeout(job.timer); return send(id); }
      return running.get(id);
    },
    /** 지운 그림: 기다리던 올리기를 그만둔다(지운 뒤에 다시 올라가지 않게). */
    cancel(id) {
      const job = waiting.get(id);
      if (job) { clearTimeout(job.timer); waiting.delete(id); }
    },
    /** 마지막으로 올릴 때 계정이 받아 주지 않았는가(둘 수 있는 수가 찼다 · 너무 크다). */
    refused: (id) => refused.has(id),
    /** 아직 올리지 못한 그림이 있는가. */
    pending: () => waiting.size + running.size > 0,
    /** 그 그림을 올리려고 기다리거나 올리는 중인가. */
    holds: (id) => waiting.has(id) || running.has(id),
  };
}
