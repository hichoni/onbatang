// 창을 떠날 때의 임시본. 창을 닫는 순간의 저장(IndexedDB)은 다 적히기 전에 창이 사라질 수 있어, 곧바로 적히는 localStorage 에도 남긴다.
// 다음에 열 때 이 기기에 적히지 않은 것만 되살린다(recover). 저장소가 꽉 찼거나 그림이 너무 크면 남기지 못한다(그때는 IndexedDB 저장만 믿는다).
//
// 임시본에는 어느 판에 이어 쓴 것인지(after)를 함께 적는다. 그사이 다른 창이나 다른 기기의 것이 들어왔으면 덮지 않고 사본으로 남기려고 쓴다.
// 차례 번호는 기기마다 따로 세므로 그것으로 새것을 가리지 않는다.
// 창마다 따로 적는다(이름표 뒤의 tag): 두 창을 함께 닫아도 서로의 임시본을 덮지 않는다.
import { getDesign, putDesignIf, storageName, sameStamp } from './store.js';
import { sameContent, twinOf } from './sync.js';
import { migrateRecord } from './designs.js';
import { legacyId } from '../src/document.js';

const PREFIX = 'onbatang-draft-v1:';
const stampOf = (r) => ({ updatedAt: r.updatedAt, revision: r.revision });

/**
 * wasKept(record): 이 판이 이 기기에 적힌 적이 있는가(버전 기록에 있는가). 적힌 뒤에 다른 것이 들어온 것이면 사본을 남기지 않는다.
 * box · store: 시험에서 바꿔 끼운다.
 */
export function createLeaveDrafts({ wasKept = async () => false, box = () => localStorage, store = { getDesign, putDesignIf }, name = storageName } = {}) {
  const tag = Math.random().toString(36).slice(2, 8);
  const keyOf = (id) => `${PREFIX}${name()}:${id}~${tag}`;
  const keys = (id = '') => { try { return Object.keys(box()).filter((k) => k.startsWith(`${PREFIX}${name()}:${id}`)); } catch { return []; } };
  const read = (key) => JSON.parse(box().getItem(key));
  const forget = (key) => { try { box().removeItem(key); } catch { /* 기억하지 못하는 창 */ } };

  /** after: 이 임시본이 이어 쓴 판들(마지막으로 적힌 것, 지금 적고 있는 것). 처음 저장하는 그림이면 빈 목록. 남겼으면 참 */
  function keep(record, after = []) {
    try { box().setItem(keyOf(record.id), JSON.stringify({ ...record, after: after.filter(Boolean).map(stampOf) })); return true; } catch { return false; }        // 남기지 못해도 IndexedDB 저장은 그대로 한다
  }
  /** 이 창의 임시본을 지운다(이 기기에 적혔다). upTo: 적힌 판의 고친 때. 그 뒤에 고쳐 아직 줄을 서 있는 저장의 임시본은 둔다. */
  function drop(id, upTo = Infinity) {
    try { if (read(keyOf(id))?.updatedAt > upTo) return; } catch { /* 읽지 못하는 임시본 */ }
    forget(keyOf(id));
  }
  /** record 가 이 기기에 적혀 있다: 그 판의 임시본은 어느 창의 것이든 지운다. */
  function stored(record) {
    for (const key of keys(record.id)) { try { if (sameStamp(read(key), record)) forget(key); } catch { /* 읽지 못한 임시본은 그대로 둔다 */ } }
  }

  // key: 임시본의 자리. 사본의 이름표를 그것으로 정해, 두 창이 함께 시작하거나 되살리다 멈춰도 사본이 하나만 생긴다.
  async function settle(draft, after, key) {
    for (let i = 0; i < 3; i++) {
      const there = await store.getDesign(draft.id);
      if (there && sameContent(there, draft)) return null;
      // after 가 없는 것(0.183 까지의 임시본): 차례 번호와 고친 때가 모두 앞서면 이어 쓴 것, 번호만 앞서면 그사이 다른 기기의 것이 들어온 것으로 본다.
      const ahead = after ? true : (Number(there?.revision) || 0) < (Number(draft.revision) || 0);
      const next = !there || (after ? after.some((a) => sameStamp(a, there)) : ahead && (there.updatedAt || 0) <= (draft.updatedAt || 0));
      if (next) { if (await store.putDesignIf(draft, there)) return null; continue; }      // 그사이 다른 창이 적었으면 다시 읽는다
      if (!ahead || await wasKept(draft)) return null;
      return store.putDesignIf({ ...twinOf(draft, '이 창 것'), id: legacyId('d', `${key}:${draft.updatedAt}:${draft.revision}`) }, null);
    }
    throw Error('STORE_BUSY');
  }
  /** 시작할 때: 남은 임시본 가운데 이 기기에 적히지 않은 것을 적는다. 그사이 다른 것이 들어왔으면 따로 남기고, 그렇게 남긴 사본들을 돌려준다. */
  async function recover() {
    const twins = [];
    for (const key of keys()) {
      try {
        const { after, ...draft } = read(key) || {};
        // 저장소의 것은 정리해 적은 것이라 임시본도 같은 모양으로 정리해 견준다(그대로 견주면 이미 적힌 것을 다른 것으로 본다).
        const twin = draft.id ? await settle(migrateRecord(draft), Array.isArray(after) ? after : null, key) : null;
        if (twin) twins.push(twin);
        forget(key);
      } catch (error) { console.warn(error); }        // 읽거나 적지 못한 임시본은 그대로 둔다(다음에 다시 해 본다)
    }
    return twins;
  }
  return { keep, drop, stored, recover };
}
