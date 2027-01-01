// 받은 AI 결과를 잃지 않고, 이미 넣은 결과를 다시 내밀지 않는다: 작업 기록(ai-task.js), 기록 지우기(ai-draft-store.js), 장 비교(ai-edits.js), 장 넣기(ai-insert.js).
// AI 는 시험 안의 것이라 부탁이 나가지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {memoryDB} from './memory-db.mjs';
import {createAiTask} from '../app/ai-task.js';
import {aiDraftStore} from '../app/ai-draft-store.js';
import {editContext, editStamp, samePages, pageStamp, applyEdits, checkEdits} from '../app/ai-edits.js';
import {insertAiPages} from '../app/ai-insert.js';
import {COLLECTIONS, createCollectionSlides} from '../app/design-collections.js';
import {migrateRecord} from '../app/designs.js';
import {cleanDesign} from '../src/model.js';

globalThis.indexedDB = memoryDB();
const until = async (check, what) => { for (let i = 0; i < 400; i++) { if (await check()) return; await new Promise(done => setTimeout(done, 5)); } assert.fail(what); };
const ready = id => ({id, createdAt: 1, state: 'ready', input: {task: 'compose'}, meta: {}, answer: {ops: []}});
/** 같은 자료를 연 창 하나. shown: 이 창이 내민 결과들. */
async function open(t, key, more = {}) {
  const shown = [], task = createAiTask({key, provider: {connect: async () => {}, generate: () => new Promise(() => {})}, result: v => { shown.push(v.id); }, ...more});
  t.after(() => task.destroy());
  await task.ready;
  return {task, shown};
}

test('결과를 넣고 저장한 뒤 기록을 지우기 전에 창이 닫혀도, 다시 열 때 그 결과를 또 내밀지 않는다', async t => {
  const store = aiDraftStore('doc-a.task'), look = () => '넣은 뒤';
  await store.write(ready('one'));
  const first = await open(t, 'doc-a', {look, prepare: async () => { throw Error('창이 닫혔다'); }});
  assert.deepEqual(first.shown, ['one']);
  await assert.rejects(first.task.settle('one'));                       // 자료는 저장됐고 기록은 지우지 못했다
  assert.equal((await store.read()).applied, '넣은 뒤');
  const again = await open(t, 'doc-a', {look});
  assert.deepEqual(again.shown, []);
  assert.equal(again.task.current(), null);
  assert.equal(await store.read(), null);
});

test('저장하지 못했으면 다시 열 때 결과를 그대로 내준다. 저장하면 기록이 지워진다', async t => {
  const store = aiDraftStore('doc-b.task');
  await store.write(ready('two'));
  const first = await open(t, 'doc-b', {look: () => '넣은 뒤', prepare: async () => { throw Error('자리가 없다'); }});
  await assert.rejects(first.task.settle('two'), /자리가 없다/);
  assert.equal(first.task.current().id, 'two');
  assert.deepEqual((await open(t, 'doc-b', {look: () => '넣기 전'})).shown, ['two']);
  // 넣지 않은 채 다른 곳을 고쳐 저장했어도 값을 치른 결과를 말없이 버리지 않는다
  assert.deepEqual((await open(t, 'doc-b', {look: () => '다른 장을 고친 뒤'})).shown, ['two']);
  // 장들의 모습을 잴 수 없을 때도 마찬가지다
  assert.deepEqual((await open(t, 'doc-b', {look: () => { throw Error('잴 수 없다'); }})).shown, ['two']);
  let saved = 0;
  const last = await open(t, 'doc-b', {look: () => '넣은 뒤 2', prepare: async () => { saved++; }});
  await last.task.settle('two');
  assert.equal(saved, 1);
  await until(async () => await store.read() === null, '저장한 다음에는 기록을 지운다');
  assert.equal(last.task.current(), null);
});

test('다른 창이 새로 접수한 작업의 기록은 지우지 않는다: 버릴 때도 넣을 때도', async t => {
  const store = aiDraftStore('doc-c.task');
  await store.write(ready('mine'));
  const here = await open(t, 'doc-c');
  await store.write({...ready('other'), state: 'pending'});
  await here.task.clear('mine');
  assert.equal((await store.read()).id, 'other');
  await store.write(ready('old'));
  const a = await open(t, 'doc-c', {look: () => '넣은 뒤'}), b = await open(t, 'doc-c');
  await b.task.start({task: 'compose'}, {});
  const id = b.task.current().id;
  await a.task.settle('old');
  await new Promise(done => setTimeout(done, 60));
  const kept = await store.read();
  assert.equal(kept?.id, id);
  assert.equal(kept.state, 'pending');
});

test('같은 자료를 연 두 창에서 함께 부탁하면 뒤의 창은 앞의 작업을 이어받고, 부탁은 한 번만 나간다', async t => {
  const sent = [], answers = new Map(), results = [];
  const provider = {connect: async () => {}, generate: (input, {requestId, signal}) => new Promise((yes, no) => { sent.push(requestId); answers.set(requestId, yes); signal.addEventListener('abort', () => no(signal.reason)); })};
  const window = name => open(t, 'doc-d', {provider, result: task => { results.push([name, task.answer]); }});
  const a = await window('첫 창'), b = await window('둘째 창');
  await a.task.start({task: 'compose'}, {});
  const id = a.task.current().id;
  await until(() => sent.length, '첫 창의 부탁이 나간다');
  await assert.rejects(b.task.start({task: 'compose'}, {}), /다른 창에서 접수한/);
  assert.equal(b.task.current().id, id);
  await until(() => sent.length === 2, '둘째 창도 그 작업을 기다린다');
  assert.deepEqual([...new Set(sent)], [id], '같은 작업을 다시 물을 뿐 새로 부탁하지 않는다');
  answers.get(id)('완성');
  await until(() => results.length, '결과를 받는다');
});

// 디자인 묶음의 장은 편집기에서 한 번 열면 빠진 속성이 채워지고 숫자가 반올림된다
test('보기만 한 장이나 저장했다 다시 연 장은 고친 것이 아니다', () => {
  let differ = 0;
  for (const {id} of COLLECTIONS) {
    const stored = migrateRecord({id: 'dcollection1', ratio: '16:9', slides: createCollectionSlides(id)}).slides;
    // 부탁할 때는 첫 장과 넷째 장만 본 뒤였다. 다시 열면 모두 저장된 모양이다
    const visited = stored.map((page, i) => i === 0 || i === 3 ? cleanDesign(page) : structuredClone(page));
    differ += editStamp(visited[3]) !== editStamp(stored[3]);
    assert.equal(samePages(stored, visited), true, id);
    assert.equal(insertAiPages(stored, visited, 3, [cleanDesign({id: 'pmade0000001', bg: '#ffffff', items: []})]).slides.length, stored.length + 1);
    assert.deepEqual(editContext(visited, [0, 3], {}).stale(stored), []);
    // 정말 고친 장과 빠진 장은 전처럼 알아본다
    const changed = structuredClone(stored), item = changed[3].items.find(v => v.t === 'text');
    item.text += ' 고침';
    assert.equal(samePages(changed, visited), false);
    assert.throws(() => insertAiPages(changed, visited, 3, [{id: 'pmade0000001', items: []}]), /바뀌었어요/);
    assert.deepEqual(editContext(visited, [0, 3], {}).stale(changed), [3]);
    assert.deepEqual(editContext(visited, [0, 3], {}).stale(stored.slice(0, 2)), [3]);
  }
  assert.ok(differ > 0, '두 모양이 정말 다른 묶음이 있어야 이 시험에 뜻이 있다');
  assert.equal(samePages(undefined, []), false);
  assert.equal(pageStamp(undefined), '');
  // 정리할 수 없는 장이 섞여 있어도 오류 없이 있는 그대로 비교한다
  const odd = {id: 'podd00000001', bg: 'paper', activity: {kind: '모르는 활동'}, items: []};
  assert.equal(samePages([odd], [structuredClone(odd)]), true);
  assert.equal(samePages([odd], [{...odd, notes: '고침'}]), false);
});

test('보기만 한 장에도 부탁한 대로 고쳐 넣는다', () => {
  for (const {id} of COLLECTIONS) {
    const stored = migrateRecord({id: 'dcollection1', ratio: '16:9', slides: createCollectionSlides(id)}).slides, ctx = editContext(stored, [0, 1, 2], {});
    const checked = checkEdits({ops: [1, 2, 3].map(n => ({op: 'slide', slide: 'p' + n, tr: 'zoomblur', notes: n + '번째 이야기'}))}, ctx, {slides: stored});
    // 결과를 보는 동안 둘째 장과 셋째 장을 눌러 보았다
    const now = stored.map((page, i) => i ? cleanDesign(page) : page), done = applyEdits(now, checked.ops, ctx);
    assert.deepEqual(done.stale, [], id);
    assert.deepEqual(done.changes.map(c => c.index), [0, 1, 2], id);
  }
});
