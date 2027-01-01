// 받은 AI 결과를 잃지 않고, 이미 넣은 결과를 다시 내밀지 않는다: 작업 기록(ai-task.js), 기록 지우기(ai-draft-store.js), 장 비교(ai-edits.js), 장 넣기(ai-insert.js).
// AI 는 시험 안의 것이라 부탁이 나가지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {memoryDB} from './memory-db.mjs';
import {createAiTask} from '../app/ai-task.js';
import {createAiTask as createOtherTask} from '../app/ai-task.js?window=2';       // 모듈을 따로 불러야 정말 다른 창이다(알림 줄을 함께 쓰지 않는다)
import {aiDraftStore} from '../app/ai-draft-store.js';
import {aiDraftStore as otherStore} from '../app/ai-draft-store.js?window=2';
import {editContext, editStamp, samePages, pageStamp, applyEdits, placeEdits, checkEdits} from '../app/ai-edits.js';
import {insertAiPages} from '../app/ai-insert.js';
import {COLLECTIONS, createCollectionSlides} from '../app/design-collections.js';
import {migrateRecord} from '../app/designs.js';
import {cleanDesign} from '../src/model.js';

globalThis.indexedDB = memoryDB();
const until = async (check, what) => { for (let i = 0; i < 400; i++) { if (await check()) return; await new Promise(done => setTimeout(done, 5)); } assert.fail(what); };
const ready = id => ({id, createdAt: 1, state: 'ready', input: {task: 'compose'}, meta: {}, answer: {ops: []}});
/** 같은 자료를 연 창 하나. shown: 이 창이 내민 결과들. */
async function open(t, key, {create = createAiTask, ...more} = {}) {
  const shown = [], lost = [], task = create({key, provider: {connect: async () => {}, generate: () => new Promise(() => {})}, result: v => { shown.push(v.id); }, gone: id => { lost.push(id); }, ...more});
  t.after(() => task.destroy());
  await task.ready;
  return {task, shown, lost};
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

test('한 창에서 결과를 넣거나 버리면, 같은 결과를 보여 주던 다른 창도 거둔다', async t => {
  const store = aiDraftStore('doc-e.task');
  for (const finish of ['settle', 'clear']) {
    await store.write(ready(finish));
    const a = await open(t, 'doc-e'), b = await open(t, 'doc-e', {create: createOtherTask}), far = await open(t, 'doc-f', {create: createOtherTask});
    assert.deepEqual([a.shown, b.shown], [[finish], [finish]]);
    assert.equal(await b.task.handled(finish), false, '아직 아무도 넣지 않았다');
    await a.task[finish](finish);
    await until(() => b.lost.length, '다른 창에 알린다');
    assert.deepEqual([b.lost, b.task.current(), a.lost, far.lost], [[finish], null, [], []], '넣은 창과 다른 자료의 창에는 알리지 않는다');
    a.task.destroy(); b.task.destroy();
  }
});

test('알림이 닿지 않아도 넣기 직전에 기록을 보고 안다. 기록을 읽지 못하면 넣을 수 있게 둔다', async t => {
  const store = aiDraftStore('doc-g.task');
  await store.write(ready('same'));
  const a = await open(t, 'doc-g'), b = await open(t, 'doc-g');      // 같은 모듈이라 서로의 알림을 듣지 못한다
  assert.equal(await b.task.handled('same'), false);
  await a.task.clear('same');
  assert.deepEqual([b.lost, b.task.current().id], [[], 'same']);
  assert.equal(await b.task.handled('same'), true);
  assert.deepEqual([b.lost, b.task.current()], [['same'], null]);      // 이때라도 거둔다
  // 다른 창이 새로 부탁해 앞의 결과의 기록을 덮고, 그것을 넣어 기록이 비었다: 앞의 결과는 아무도 넣지 않았다
  await store.write(ready('kept'));
  const c = await open(t, 'doc-g');
  await store.write(ready('next'));
  const d = await open(t, 'doc-g');
  await d.task.settle('next');
  await until(async () => await store.read() === null, '넣은 결과의 기록은 지운다');
  assert.deepEqual([c.shown, await c.task.handled('kept'), await c.task.handled('next'), await c.task.handled('same')], [['kept'], false, true, true]);
  // 이 창이 새로 부탁한 뒤에 앞의 결과를 넣어도 다른 창이 안다
  await d.task.settle('kept');
  await until(() => c.task.handled('kept'), '앞의 결과도 끝난 것으로 적는다');
  globalThis.indexedDB.broken = true;
  const e = createAiTask({key: 'doc-g', provider: {}}); t.after(() => e.destroy());
  try { assert.deepEqual([await e.handled('same'), await b.task.handled('same')], [false, true]); } finally { globalThis.indexedDB.broken = false; }
  assert.equal(await e.handled('same'), true);
});

test('늦게 답을 받은 창이 지워진 기록을 되살리거나 그 뒤에 접수한 작업의 기록을 덮지 않는다', async t => {
  const answers = new Map(), slow = {connect: async () => {}, generate: (input, {requestId}) => new Promise(yes => answers.set(requestId, yes))};
  for (const [used, next] of [[true, null], [true, {...ready('newer'), state: 'pending'}], [false, {...ready('newer'), state: 'pending'}]]) {
    const key = `doc-h${used}${next?.id}`, store = aiDraftStore(key + '.task');
    await store.write({...ready('late'), state: 'pending', answer: undefined});
    const b = await open(t, key, {provider: slow});
    await until(() => answers.has('late'), '그 작업을 기다린다');
    if (used) await store.finish('late');        // 먼저 답을 받은 창이 넣었다
    if (next) await store.write(next);           // 그리고 새로 부탁했다
    answers.get('late')({ops: []}); answers.delete('late');
    await until(() => b.lost.length + b.shown.length, '답을 받는다');
    assert.equal((await store.read())?.id, next?.id);
    assert.deepEqual([b.shown, b.lost, b.task.current()?.id], used ? [[], ['late'], undefined] : [['late'], [], 'late'], '아무도 넣지 않은 결과는 보여 준다');
    b.task.destroy();
  }
});

test('두 창에서 거의 함께 부탁해도 부탁은 한 번만 나가고, 두 창이 같은 결과를 받는다', async t => {
  const sent = [], provider = {connect: async () => {}, generate: async (input, {requestId}) => { sent.push(requestId); await new Promise(done => setTimeout(done, 30)); return {ops: []}; }};
  const prepare = () => new Promise(done => setTimeout(done, 40));          // 자료를 저장하는 동안 다른 창에서도 눌렀다
  const a = await open(t, 'doc-j', {provider, prepare}), b = await open(t, 'doc-j', {provider, prepare, create: createOtherTask});
  const asked = await Promise.allSettled([a.task.start({task: 'compose'}, {}), b.task.start({task: 'compose'}, {})]);
  assert.deepEqual(asked.map(r => r.status).sort(), ['fulfilled', 'rejected']);
  assert.match(asked.find(r => r.reason).reason.message, /다른 창에서 접수한/);
  await until(() => a.shown.length && b.shown.length, '두 창 모두 결과를 받는다');
  assert.deepEqual([new Set(sent).size, a.shown], [1, b.shown]);
});

test('다른 창에서 받아 둔 결과가 있으면 새 부탁으로 덮지 않고 먼저 보여 준다. 보고 나서 다시 부탁하면 새로 만든다', async t => {
  const store = aiDraftStore('doc-k.task'), sent = [], provider = {connect: async () => {}, generate: async (input, {requestId}) => { sent.push(requestId); return {ops: []}; }};
  const b = await open(t, 'doc-k', {provider});                 // 먼저 열어 두어 그 결과를 모른다
  await store.write(ready('first'));
  await assert.rejects(b.task.start({task: 'compose'}, {}), /다른 창에서 받은 결과가 아직 남아 있어/);
  // 두 번 누른 것의 둘째가 방금 보여 준 결과를 덮지 않는다
  await assert.rejects(b.task.start({task: 'compose'}, {}), /다른 창에서 받은 결과가 아직 남아 있어/);
  assert.deepEqual([b.shown, sent, (await store.read()).id], [['first'], [], 'first']);
  await new Promise(done => setTimeout(done, 1050));
  await b.task.start({task: 'compose'}, {});
  await until(() => b.shown.length === 2, '새로 부탁한 결과를 받는다');
  assert.deepEqual([sent.length, (await store.read()).id], [1, b.shown[1]]);
  // 이미 넣은 표시(applied)가 있는 기록은 덮어도 된다
  await store.write({...ready('used'), applied: '넣은 뒤'});
  await b.task.start({task: 'compose'}, {});
  await until(() => b.shown.length === 3, '바로 부탁한다');
});

test('이어받은 창이 늦게 연결에 실패해도, 다른 창이 먼저 받아 적은 결과를 보여 준다. 그 기록을 기다리는 중으로 되돌리지 않는다', async t => {
  const store = aiDraftStore('doc-l.task');
  let fail;
  await store.write({...ready('joint'), state: 'pending', answer: undefined});
  const b = await open(t, 'doc-l', {provider: {connect: async () => {}, generate: () => new Promise((yes, no) => { fail = no; })}});
  await until(() => fail, '그 작업을 기다린다');
  await store.write(ready('joint'));
  fail(Error('끊겼다'));
  await until(() => !b.task.running(), '연결이 끊긴다');
  await new Promise(done => setTimeout(done, 30));
  assert.deepEqual([(await store.read()).state, b.task.current().state, b.shown], ['ready', 'ready', ['joint']]);
});

test('이어받은 창이 늦게 거절당해도, 먼저 받은 결과를 보여 주고 기록을 실패로 바꾸지 않는다. 받은 답을 보여 줄 수 없을 때는 실패로 적는다', async t => {
  const store = aiDraftStore('doc-m.task'), waiting = {...ready('joint'), state: 'pending', answer: undefined}, refused = () => Object.assign(Error('없는 작업'), {code: 'job_missing'});
  let fail;
  await store.write(waiting);
  const b = await open(t, 'doc-m', {provider: {connect: async () => {}, generate: () => new Promise((yes, no) => { fail = no; })}});
  await until(() => fail, '그 작업을 기다린다');
  await store.write(ready('joint'));
  fail(refused());
  await until(() => !b.task.running(), '거절당한다');
  await new Promise(done => setTimeout(done, 30));
  assert.deepEqual([(await store.read()).state, b.task.current().state, b.shown], ['ready', 'ready', ['joint']]);
  // 이 창이 먼저 거절당하고, 그 뒤에 다른 창이 받아 적었다: 새로 부탁할 때 덮지 않고 보여 준다
  fail = null; await store.write({...waiting, id: 'late'});
  const d = await open(t, 'doc-m', {provider: {connect: async () => {}, generate: () => new Promise((yes, no) => { fail = no; })}});
  await until(() => fail, '그 작업을 기다린다'); fail(refused());
  await until(async () => (await store.read()).state === 'failed', '실패로 적는다');
  const e = aiDraftStore('doc-m.task'); await e.release('late', ready('late'));
  await assert.rejects(d.task.start({task: 'compose'}, {}), /다른 창에서 받은 결과가 아직 남아 있어/);
  assert.deepEqual([d.shown, (await store.read()).id], [['late'], 'late']);
  await store.write({...waiting, id: 'odd'});
  const c = await open(t, 'doc-m', {provider: {connect: async () => {}, generate: async () => ({ops: []})}, result: () => { throw Error('모양이 다르다'); }});
  await until(() => c.task.current()?.state === 'failed', '보여 주지 못한다');
  await until(async () => (await store.read()).state === 'failed', '실패로 적는다');
});

test('다른 창이 답을 받아 적은 뒤에 늦은 진행 소식이나 실패가 와도, 적어 둔 답을 지우지 않는다', async t => {
  const store = aiDraftStore('doc-t.task'); let tell;
  await store.write({...ready('early'), state: 'pending', answer: undefined});
  const a = await open(t, 'doc-t', {provider: {connect: async () => {}, generate: (input, {onProgress}) => new Promise(() => { tell = onProgress; })}});
  await until(() => tell, '기다린다');
  await aiDraftStore('doc-t.task').release('early', ready('early'));
  tell({message: '만들고 있어요.', stage: 'building', jobId: 'job-1'}); await new Promise(done => setTimeout(done, 30));
  assert.deepEqual([(await store.read()).state, !!(await store.read()).answer, a.task.busy()], ['ready', true, true]);
  await store.release('early', {...ready('early'), state: 'failed', answer: undefined});
  assert.equal((await store.read()).state, 'ready');
  await store.release('early', {...ready('early'), applied: 'v'});      // 답이 있는 것으로는 바꿀 수 있다
  assert.equal((await store.read()).applied, 'v');
});

test('부탁 단추를 두 번 눌러도 한 번만 나가고, 그 답을 보여 준다', async t => {
  const store = aiDraftStore('doc-q.task'), sent = [];
  await store.write(ready('before'));
  const a = await open(t, 'doc-q', {provider: {connect: async () => {}, generate: async (input, {requestId}) => { sent.push(requestId); return {ops: []}; }}, crowds: () => true});
  const twice = await Promise.allSettled([a.task.start({task: 'compose'}, {}), a.task.start({task: 'compose'}, {})]);
  assert.deepEqual(twice.map(r => r.status), ['fulfilled', 'rejected']);
  assert.match(twice[1].reason.message, /진행 중인 AI 작업을 먼저/);
  await until(() => a.shown.length === 2, '답을 보여 준다');
  assert.deepEqual([sent.length, a.shown[1], (await store.read()).id, (await store.read()).state], [1, sent[0], sent[0], 'ready']);
});

test('다른 창의 결과를 보여 주는 사이에 또 부탁해도 나가지 않는다', async t => {
  const store = aiDraftStore('doc-u.task'), sent = []; let shown;
  const a = await open(t, 'doc-u', {provider: {connect: async () => {}, generate: async (input, {requestId}) => { sent.push(requestId); return {ops: []}; }}, result: () => new Promise(done => { shown = done; })});
  await store.write(ready('other'));
  const first = a.task.start({task: 'polish'}, {}); first.catch(() => {});
  await until(() => shown, '다른 창의 결과를 보여 준다');
  await assert.rejects(a.task.start({task: 'polish'}, {}), /진행 중인 AI 작업/);
  shown(); await assert.rejects(first, /다른 창에서 받은 결과가 아직 남아 있어/);
  await new Promise(done => setTimeout(done, 30));
  assert.deepEqual([sent, (await store.read()).id], [[], 'other']);
});

test('아직 적지 않은 부탁은 이어받기를 눌러도 나가지 않는다', async t => {
  const sent = []; let saved;
  const a = await open(t, 'doc-r', {prepare: () => new Promise(done => { saved = done; }), provider: {connect: async () => {}, generate: async (input, {requestId}) => { sent.push(requestId); return {ops: []}; }}});
  const job = a.task.start({task: 'compose'}, {});
  await until(() => saved, '자료를 저장한다');
  a.task.retry(); await new Promise(done => setTimeout(done, 20));
  assert.deepEqual([sent, a.task.busy()], [[], true]);
  saved(); await job; await until(() => a.shown.length, '답을 보여 준다');
  assert.equal(sent.length, 1);
});

test('받은 답을 적어 두지 못해도 보여 주고, 창을 닫기 전에 넣으라고 알린다', async t => {
  let answer;
  const a = await open(t, 'doc-s', {provider: {connect: async () => {}, generate: () => new Promise(done => { answer = done; })}});
  await a.task.start({task: 'compose'}, {}); await until(() => answer, '보낸다');
  globalThis.indexedDB.broken = true;
  try { answer({ops: []}); await until(() => a.shown.length, '보여 준다'); } finally { globalThis.indexedDB.broken = false; }
  assert.equal(a.task.current().state, 'ready'); assert.match(a.task.current().message, /창을 닫기 전에 적용해 주세요/);
});

test('이 창에 남아 있는 결과가 밀려날 때는 다른 창의 작업을 이어받지 않는다', async t => {
  const store = aiDraftStore('doc-n.task'), sent = [];
  let full = true;
  await store.write(ready('mine'));
  const a = await open(t, 'doc-n', {provider: {connect: async () => {}, generate: async (input, {requestId}) => { sent.push(requestId); return {ops: []}; }}, crowds: other => full && other.input.task === 'compose'});
  const why = /다른 창에서 부탁한 발표가 아직 남아 있어요\. 그 창에서 먼저/, state = async () => [a.shown, sent, a.task.current()?.id, (await store.read()).id];
  for (const other of [ready('other'), {...ready('other'), state: 'pending', answer: undefined}]) {
    await store.write(other);
    await assert.rejects(a.task.start({task: 'polish'}, {}), why);
    assert.deepEqual(await state(), [['mine'], [], 'mine', 'other']);
  }
  // 저장하는 사이에 다른 창이 먼저 접수했어도 같다
  await store.write(ready('mine'));
  const late = await open(t, 'doc-n', {crowds: () => true, prepare: () => store.write(ready('other'))});
  await assert.rejects(late.task.start({task: 'polish'}, {}), why);
  assert.deepEqual([late.task.current().id, (await store.read()).id], ['mine', 'other']);
  full = false;
  await assert.rejects(a.task.start({task: 'polish'}, {}), /다른 창에서 받은 결과가 아직 남아 있어/);
  assert.deepEqual(a.shown, ['mine', 'other']);
});

test('기다리기만 한 결과를 다른 창이 먼저 넣었는지, 보여 준 결과를 거두는지 가려 알린다', async t => {
  const store = aiDraftStore('doc-o.task'), told = [], gone = (id, unseen) => { told.push([id, unseen]); };
  await store.write({...ready('joint'), state: 'pending', answer: undefined});
  const a = await open(t, 'doc-o', {create: createOtherTask}), waits = await open(t, 'doc-o', {gone});
  let answer;
  const late = await open(t, 'doc-o', {gone: (id, unseen) => { told.push(['late', unseen]); }, provider: {connect: async () => {}, generate: () => new Promise(done => { answer = done; })}});
  await until(() => answer, '답을 기다린다');
  await a.task.clear('joint');
  await until(() => told.length === 2, '두 창이 듣는다');
  assert.deepEqual(told.sort(), [['joint', true], ['late', true]].sort());
  assert.equal(waits.task.current(), null);
  answer({ops: []}); await new Promise(done => setTimeout(done, 30));
  assert.deepEqual([late.shown, told.length], [[], 2]);
  told.length = 0; await store.write(ready('seen'));
  const shows = await open(t, 'doc-o', {gone}); assert.deepEqual(shows.shown, ['seen']);
  await a.task.clear('seen'); await until(() => told.length, '듣는다');
  assert.deepEqual(told.find(v => v[0] === 'seen' && v[1] !== undefined && !v[1]), ['seen', false]);
});

test('초안을 고쳐 적을 때는 그사이 다른 창이 적은 것을 바탕으로 한다', async () => {
  const mine = aiDraftStore('draft-p'), other = otherStore('draft-p');
  for (const late of [0, 1, 3, 8]) {
    await mine.write({prompt: '옛 글', proposal: {taskId: 'one'}});
    await Promise.all([mine.amend(row => row?.proposal?.taskId === 'one' ? {...row, proposal: null} : undefined), new Promise(done => setTimeout(done, late)).then(() => other.write({prompt: '새 글', proposal: null}))]);
    assert.deepEqual(await mine.read(), {prompt: '새 글', proposal: null}, String(late));
  }
  await mine.amend(() => undefined);
  assert.deepEqual(await mine.read(), {prompt: '새 글', proposal: null});
});

test('기록 지우기와 다른 창의 새 접수가 겹쳐도 새 기록이 남는다', async () => {
  const here = aiDraftStore('doc-i.task'), there = otherStore('doc-i.task');
  for (let i = 0; i < 5; i++) {
    await here.write(ready('old'));
    const release = here.release('old');
    for (let n = 0; n < i; n++) await Promise.resolve();
    await Promise.all([release, there.write(ready('new'))]);
    assert.equal((await here.read())?.id, 'new');
    assert.deepEqual([await here.release('old'), await here.release('new')], [false, true], '바꿨는지 돌려준다');
  }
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

test('장을 눌러 보아 끊긴 연결선이 빠졌어도, 고치라고 한 조각을 고친다', () => {
  const text = (id, x, words) => ({id, t: 'text', x, y: 50, w: 20, size: 4, color: '#111111', text: words});
  const first = cleanDesign({id: 'plink0000001', bg: '#ffffff', items: []}), link = {id: 'elink0000001', t: 'link', from: 'eaaaaaaaaaaa', to: 'ebbbbbbbbbbb'};
  const stored = {id: 'plink0000002', bg: '#ffffff', items: [text('eaaaaaaaaaaa', 20, 'A'), link, text('eccccccccccc', 50, 'C'), text('eddddddddddd', 80, 'D')]};
  const seen = cleanDesign(stored), base = [first, stored], now = [first, seen];
  assert.deepEqual(seen.items.map(it => it.text), ['A', 'C', 'D'], '끊긴 선이 빠지는 장이어야 이 시험에 뜻이 있다');
  const ctx = editContext(base, [1], {}), at = ctx.request.slides[0].items.find(it => it.text === 'C').key;
  const checked = checkEdits({ops: [{op: 'text', item: at, text: 'C 고침'}]}, ctx, {slides: base});
  const words = slides => cleanDesign(slides[1]).items.map(it => it.text);
  const done = placeEdits(now, applyEdits(base, checked.ops, ctx), ctx);
  assert.deepEqual([words(done.slides), done.changes.map(c => c.index), done.stale], [['A', 'C 고침', 'D'], [1], []]);
  assert.equal(done.slides[0], first, '고치지 않는 장은 그대로 둔다');
  // 정말 고친 장은 건드리지 않는다
  const edited = [first, {...seen, notes: '그사이 적은 원고'}], kept = placeEdits(edited, applyEdits(base, checked.ops, ctx), ctx);
  assert.deepEqual([kept.slides, kept.changes, kept.stale], [edited, [], [1]]);
});
