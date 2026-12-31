// 창을 떠날 때의 임시본(app/leave-drafts.js): 적히지 않은 것만 되살리고, 그사이 들어온 다른 창 · 다른 기기의 것을 덮지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLeaveDrafts } from '../app/leave-drafts.js';
import { newDesignId, migrateRecord, isDesignId } from '../app/designs.js';

const ID = newDesignId(1800000000000, 0.3);
const rec = (text, revision, updatedAt = revision * 1000) => ({ id: ID, schemaVersion: 1, revision, name: '수업 자료', ratio: '16:9', updatedAt, slides: [{ id: 'p1aaaaaaaaaa', bg: 'paper', items: [{ id: 'e1aaaaaaaaaa', t: 'text', x: 50, y: 50, w: 80, text }] }] });
const words = (r) => r.slides[0].items.map((i) => i.text).join('|');
const same = (a, b) => a.updatedAt === b.updatedAt && a.revision === b.revision;
function setup(stored, { kept = [] } = {}) {
  const m = new Map(stored ? [[stored.id, stored]] : []), box = {};
  for (const [name, fn] of [['getItem', (k) => (Object.hasOwn(box, k) ? box[k] : null)], ['setItem', (k, v) => { box[k] = String(v); }], ['removeItem', (k) => { delete box[k]; }]]) Object.defineProperty(box, name, { value: fn });
  const out = { m, box, full: false };
  const full = () => { if (out.full) throw Object.assign(Error('quota'), { name: 'QuotaExceededError' }); };
  const store = { getDesign: async (id) => structuredClone(m.get(id) || null), putDesign: async (r) => { full(); m.set(r.id, r); return r; },
    putDesignIf: async (r, basis) => { const there = m.get(r.id); if (basis ? !there || !same(there, basis) : there) return null; full(); m.set(r.id, r); return r; } };
  out.open = () => createLeaveDrafts({ box: () => box, store, name: () => 'drafts', wasKept: async (r) => kept.some((k) => words(k) === words(r)) });
  out.all = () => [...m.values()].map((r) => [r.name, words(r)]).sort();
  out.left = () => Object.keys(box).length;
  return out;
}
const quiet = async (work) => { const warn = console.warn; console.warn = () => {}; try { return await work(); } finally { console.warn = warn; } };

test('임시본: 닫는 순간의 저장이 적히지 않았으면 되살리고, 적혔으면 조용히 치운다', async () => {
  const s = setup(rec('하나', 1)), a = s.open();
  a.keep(rec('둘', 2), [rec('하나', 1)]);
  assert.deepEqual(await s.open().recover(), []);
  assert.deepEqual(s.all(), [['수업 자료', '둘']]); assert.equal(s.left(), 0);
  a.keep(rec('둘', 2), [rec('하나', 1)]);
  assert.deepEqual(await s.open().recover(), []); assert.deepEqual(s.all(), [['수업 자료', '둘']]); assert.equal(s.left(), 0);
  // 앞의 저장이 아직 적히는 중에 떠났으면 둘 가운데 어느 것이 남아 있어도 이어 쓴 것이다
  a.keep(rec('넷', 4), [rec('둘', 2), rec('셋', 3)]); s.m.set(ID, rec('셋', 3));
  assert.deepEqual(await s.open().recover(), []); assert.deepEqual(s.all(), [['수업 자료', '넷']]);
  // 처음 저장하던 새 자료
  const fresh = setup(null); fresh.open().keep(rec('새 자료', 1), []);
  await fresh.open().recover(); assert.deepEqual(fresh.all(), [['수업 자료', '새 자료']]);
});

test('임시본: 저장하지 못한 채 닫은 뒤 다른 기기의 것을 받았으면, 번호가 더 커도 덮지 않고 따로 남긴다', async () => {
  const s = setup(rec('처음', 5)), school = s.open();
  s.full = true; school.keep(rec('학교에서 쓴 글', 16), [rec('처음', 5)]);
  await quiet(() => s.open().recover()); assert.equal(s.left(), 1, '적지 못한 임시본은 그대로 둔다');
  s.full = false; s.m.set(ID, rec('집에서 쓴 글', 7));
  const [twin] = await s.open().recover();
  assert.equal(twin.name, '수업 자료 (이 창 것)'); assert.notEqual(twin.id, ID);
  assert.deepEqual(s.all(), [['수업 자료 (이 창 것)', '학교에서 쓴 글'], ['수업 자료', '집에서 쓴 글']]); assert.equal(s.left(), 0);
  // 받은 것의 번호가 더 커도 저장하지 못한 글을 버리지 않는다
  const t = setup(rec('집에서 쓴 글', 90)); t.open().keep(rec('학교에서 쓴 글', 16), [rec('처음', 5)]);
  await t.open().recover(); assert.equal(t.all().length, 2);
});

test('임시본: 이 기기에 적혔던 판이면 사본을 만들지 않는다(버전 기록에 있거나, 다른 창이 그 판을 받았다)', async () => {
  const s = setup(rec('집에서 이어 쓴 글', 3), { kept: [rec('둘', 2)] });
  s.open().keep(rec('둘', 2), [rec('하나', 1)]);
  assert.deepEqual(await s.open().recover(), []); assert.deepEqual(s.all(), [['수업 자료', '집에서 이어 쓴 글']]);
  const t = setup(rec('둘', 2)), other = t.open(); t.open().keep(rec('둘', 2), [rec('하나', 1)]);
  other.stored(rec('다른 판', 9)); assert.equal(t.left(), 1);
  other.stored(rec('둘', 2)); assert.equal(t.left(), 0);
});

test('임시본: 두 창을 함께 닫아도 서로의 것을 덮지 않고, 거듭 떠나도 쌓이지 않는다', async () => {
  const s = setup(rec('처음', 1)), a = s.open(), b = s.open();
  for (let i = 0; i < 4; i++) a.keep(rec('창 하나의 글', 2 + i), [rec('처음', 1)]);
  b.keep(rec('창 둘의 글', 2, 2500), [rec('처음', 1)]);
  assert.equal(s.left(), 2);
  await s.open().recover();
  assert.deepEqual(s.all().map((r) => r[1]).sort(), ['창 둘의 글', '창 하나의 글']);
  a.keep(rec('또 고침', 9), []); a.drop(ID); assert.equal(s.left(), 0);
});

test('임시본: 앞 저장이 끝나도 뒤에 줄 선 저장의 임시본은 지우지 않고, 남기지 못하면 알려 준다', async () => {
  const s = setup(rec('하나', 1)), a = s.open();
  assert.equal(a.keep(rec('셋', 3), [rec('하나', 1)]), true);
  a.drop(ID, 2000); assert.equal(s.left(), 1, '둘째 판이 적혔다고 셋째 판의 임시본을 지우지 않는다');
  a.drop(ID, 3000); assert.equal(s.left(), 0);
  const full = createLeaveDrafts({ box: () => ({ setItem: () => { throw Object.assign(Error('quota'), { name: 'QuotaExceededError' }); } }), name: () => 'drafts' });
  assert.equal(full.keep(rec('넷', 4), []), false);
});

test('임시본: 이미 적힌 것이면 저장하며 정리된 칸이 있어도 사본을 만들지 않는다', async () => {
  const drawn = (text) => { const r = rec(text, 2); r.name = '수업 자료 '; r.slides[0].items.push({ id: 'e2aaaaaaaaaa', t: 'text', x: 75, y: 50, w: 20, text: '둘' }, { id: 'e3aaaaaaaaaa', t: 'link', from: 'e1aaaaaaaaaa', to: 'e2aaaaaaaaaa', head: 'end', pts: [[50, 50], [75, 50]], vh: 56 }); return r; };
  const s = setup(migrateRecord(drawn('둘'))); s.open().keep(drawn('둘'), [rec('하나', 1)]);
  assert.deepEqual(await s.open().recover(), []); assert.equal(s.m.size, 1); assert.equal(s.left(), 0);
});

test('임시본: 두 창이 함께 시작하거나 되살리다 멈춰도 사본은 하나만 생긴다', async () => {
  const s = setup(rec('집에서 쓴 글', 7)); s.open().keep(rec('학교에서 쓴 글', 16), [rec('처음', 5)]);
  const found = (await Promise.all([s.open().recover(), s.open().recover()])).flat();
  assert.equal(found.length, 1, '한 창에서만 알린다'); assert.equal(s.m.size, 2); assert.ok(isDesignId(found[0].id));
  s.box.setItem(`onbatang-draft-v1:drafts:${ID}~zzz`, JSON.stringify({ ...rec('또 하나', 17), after: [] }));
  const key = Object.keys(s.box)[0], left = s.box.getItem(key);
  await s.open().recover(); s.box.setItem(key, left);                 // 사본을 적고 임시본을 지우기 전에 창이 사라졌다
  await s.open().recover(); assert.equal(s.m.size, 3);
});

test('임시본: 0.183 까지의 임시본(어느 판에 이어 썼는지 없다)은 예전처럼 번호로 가린다', async () => {
  const s = setup(rec('하나', 1)); s.box.setItem(`onbatang-draft-v1:drafts:${ID}`, JSON.stringify(rec('둘', 2)));
  await s.open().recover(); assert.deepEqual(s.all(), [['수업 자료', '둘']]); assert.equal(s.left(), 0);
  s.box.setItem(`onbatang-draft-v1:drafts:${ID}`, JSON.stringify(rec('하나', 1)));
  await s.open().recover(); assert.deepEqual(s.all(), [['수업 자료', '둘']]); assert.equal(s.left(), 0);
  // 번호는 앞서도 그 뒤에 고친 것이 들어와 있으면 덮지 않는다
  const t = setup(rec('집에서 쓴 글', 7, 90000)); t.box.setItem(`onbatang-draft-v1:drafts:${ID}`, JSON.stringify(rec('학교에서 쓴 글', 16, 16000)));
  await t.open().recover(); assert.deepEqual(t.all().map((r) => r[1]).sort(), ['집에서 쓴 글', '학교에서 쓴 글']);
});
