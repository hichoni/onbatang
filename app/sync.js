// 계정 저장: 들여 쓰는 곳이 계정에 그림을 올리고 받는 길(sync)을 주면, 이 기기의 그림과 계정의 그림을 맞춘다.
// 그림은 늘 이 기기에 먼저 저장하고(빠르고 끊겨도 안전하다), 그다음 계정에 올린다. 미니캔은 서버를 직접 부르지 않는다.
//
// sync 는 이런 모양이다(모두 약속을 돌려준다).
//   pull()       → { records: [그림 기록], deleted: [{ id, at }] }   계정의 그림들과, 지운 그림의 이름표·지운 때(ms)
//   push(record) → 그 그림을 계정에 올린다(같은 이름표면 덮어쓴다)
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
import { cleanRecord, isDesignId } from './designs.js';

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
 * 이 기기와 계정을 맞춘다. 더 늦게 고친 쪽이 이긴다.
 * - 계정에만 있거나 계정 쪽이 더 새것 → 이 기기에 적는다
 * - 이 기기에만 있거나 이 기기 쪽이 더 새것 → 계정에 올린다
 * - 다른 기기에서 지운 그림 → 그 뒤에 이 기기에서 고친 것이 아니면 이 기기에서도 지운다
 * - 계정이 목록으로만 알려 준 그림(listed)이 이 기기에 없으면 → 받지 않는다. 고를 때 takeListed 로 받는다
 * store: { list(), get?(id), put(record), remove(id), got?(그림, 받은 수, 받을 수), cloud?(목록 기록들) } (이 기기의 저장소).
 *   list 는 그림 전체가 아니라 가벼운 기록(이름표 · 고친 때 · 이름 …, designs.js cardOf)을 줘도 된다. 그때는 get 이 있어야 한다:
 *   계정에 올릴 그림은 올리기 직전에 get 으로 하나씩 읽는다(모든 그림을 한꺼번에 들고 있지 않게).
 * 돌려주는 것: { got, sent, removed } 개수. 받지 않고 둔 목록 기록이 있으면 cloud 로 함께 준다.
 */
export async function mergeAccount(sync, store) {
  // 이 기기의 목록은 한 번만 읽어 계정에도 넘겨 준다(그림이 많으면 읽는 데 오래 걸린다).
  const local = await store.list();
  const pulled = await sync.pull({ listed: true, local });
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
  for (const [id, at] of deleted) {
    const here = mine.get(id);
    if (here && here.updatedAt <= at && !remote.some((r) => r.id === id)) {
      const live = await now(id, here);
      if (live && live.updatedAt > at) { mine.set(id, { id, updatedAt: live.updatedAt }); continue; }   // 그사이 고쳤다: 지우지 않고 아래에서 다시 올린다
      await store.remove(id);
      mine.delete(id);
      out.removed++;
    }
  }
  const there = new Map(remote.map((r) => [r.id, r]));
  // 받을 그림은 몇 개씩 함께 받는다(새 기기에서 수십 개를 하나씩 받으면 사진마다 기다려 아주 오래 걸렸다).
  // store.got(그림 | null, 받은 수, 받을 수): 하나 받을 때마다 알린다(첫 화면이 받는 대로 보여 주고 몇 개째인지 알린다).
  // 목록으로만 온 그림은 이 기기에 없으면 받지 않고 알려만 준다(store.cloud, 돌려주는 cloud). 이 기기에 있던 그림이 계정에서 더 새로우면 받는다.
  const cloud = listed.filter((r) => !mine.has(r.id));
  if (cloud.length) out.cloud = cloud;
  store.cloud?.(cloud);
  const waits = new Set(cloud.map((r) => r.id));
  const wanted = remote.filter((r) => { const here = mine.get(r.id); return !waits.has(r.id) && (!here || r.updatedAt > here.updatedAt); });
  let done = 0;
  if (wanted.length) store.got?.(null, 0, wanted.length);
  await eachAtOnce(wanted, PULL_AT_ONCE, async (r) => {
    const full = cleanRecord(sync.load ? await sync.load(r) : r);
    // 받는 사이에 이 기기에서 더 늦게 고쳤으면 덮지 않는다(아래에서 이 기기의 것을 올린다).
    const live = full && mine.has(r.id) ? await now(r.id, null) : null;
    if (live && live.updatedAt >= r.updatedAt) { mine.set(r.id, { id: r.id, updatedAt: live.updatedAt }); store.got?.(null, ++done, wanted.length); return; }
    const saved = full ? await store.put(full) : null;
    // 받은 그림은 이름표와 고친 때만 기억한다(받은 그림들을 끝까지 통째로 들고 있지 않게).
    if (saved) { mine.set(r.id, { id: saved.id, updatedAt: saved.updatedAt }); out.got++; }
    store.got?.(saved, ++done, wanted.length);
  });
  for (const here of mine.values()) {
    const r = there.get(here.id);
    if (!r || here.updatedAt > r.updatedAt) {
      // 올릴 그림은 이 기기에 저장된 것을 지금 읽는다. 그사이 지워졌으면 건너뛴다.
      const whole = store.get ? await store.get(here.id) : here;
      if (!whole) continue;
      await sync.push(whole);
      out.sent++;
    }
  }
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
    saved.set(r.id, await store.put(full));
    step(++done, rows.length);
  });
  return rows.map((r) => saved.get(r.id));
}

/**
 * 그림마다 올리기를 줄 세운다: 짧은 사이에 여러 번 저장하면 마지막 것만 올리고, 같은 그림을 두 번 겹쳐 올리지 않는다.
 * onDone(id, ok) 은 올리기가 끝날 때마다 불린다(실패하면 delay 뒤에 한 번 더 해 보고, 그래도 안 되면 다음 저장 때 다시 올린다).
 */
export function createPusher(sync, { delay = 1500, retry = 20000, onDone = () => {} } = {}) {
  const waiting = new Map();          // 이름표 → { record, timer }
  const running = new Map();          // 이름표 → 올리는 중인 약속
  async function send(id) {
    const job = waiting.get(id);
    if (!job) return;
    waiting.delete(id);
    const before = running.get(id);
    const go = (async () => {
      await before;
      try {
        await sync.push(job.record);
        onDone(id, true);
        return true;
      } catch (ex) {
        console.warn(ex);
        onDone(id, false);
        if (!waiting.has(id) && !job.retried) waiting.set(id, { record: job.record, retried: true, timer: setTimeout(() => send(id), retry) });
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
    /** 아직 올리지 못한 그림이 있는가. */
    pending: () => waiting.size + running.size > 0,
  };
}
