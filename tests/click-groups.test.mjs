// 함께 등장할 묶음(awGroup): 누를 때 나타나는 조각 가운데 같은 묶음은 한 번 눌러 함께 나온다. 강조 · 사라지기는 저마다 한 번씩 누른다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanDesign, cleanItem} from '../src/model.js';
import {planMotion} from '../src/motion.js';
import {filmPlan} from '../src/film.js';
import {copyRecord, migrateRecord} from '../app/designs.js';
import {packOnbatang, readOnbatang} from '../app/onbatang-file.js';

const text = (n, y, more = {}) => ({id: 'egroup000' + n, t: 'text', text: '글 ' + n, x: 50, y, w: 50, size: 5, an: 'fade', aw: true, ...more});
const page = {id: 'pgroup0001', bg: '#ffffff', items: [
  text(1, 10, {awGroup: 2, em: 'pulse'}), text(2, 30), text(3, 50, {awGroup: 2}), text(4, 70, {awGroup: 5, ex: 'away'})]};
const beats = design => planMotion(cleanDesign(design)).beats.map(beat => beat.map(a => (a.enter ? 'in' : a.exit ? 'out' : 'em') + a.i));

test('one press brings a whole group in at its first place in the reading order; emphasis and exit keep their own presses', () => {
  assert.deepEqual(beats(page), [['in0', 'in2'], ['em0'], ['in1'], ['in3'], ['out3']]);
  assert.deepEqual(planMotion(cleanDesign(page)).clicks.length, 6, 'the plain list still names every step');
  // 묶음을 정하지 않은 그림은 지금까지처럼 하나씩.
  assert.deepEqual(beats({...page, items: page.items.map(({awGroup, ...it}) => it)}), [['in0'], ['em0'], ['in1'], ['in2'], ['in3'], ['out3']]);
});

test('only a click entrance keeps a group, and only 1 to 12', () => {
  assert.equal(cleanItem(text(1, 10, {awGroup: 12})).awGroup, 12);
  for (const it of [text(1, 10, {awGroup: 0}), text(1, 10, {awGroup: 13}), text(1, 10, {awGroup: 1.5}), text(1, 10, {awGroup: '2'}), text(1, 10, {awGroup: 2, aw: undefined})]) assert.equal('awGroup' in cleanItem(it), false);
});

test('a group survives saving, copying and an 온바탕 file', async () => {
  const groups = record => record.slides[0].items.map(it => it.awGroup);
  const record = migrateRecord({id: 'dgroup000001', name: '묶음', slides: [page], updatedAt: 1});
  assert.deepEqual(groups(record), [2, undefined, 2, 5]);
  assert.deepEqual(groups(copyRecord(record)), [2, undefined, 2, 5]);
  const file = await readOnbatang(await packOnbatang({title: '묶음', records: [record]}));
  assert.deepEqual(groups(migrateRecord(file.records[0])), [2, undefined, 2, 5]);
});

test('a video shows a group at the same moment, also when the presses were recorded', () => {
  const starts = design => { const {moves} = filmPlan([cleanDesign(design)]).slides[0]; return moves.map(m => [m.i, m.start]); };
  const auto = starts(page), at = i => auto.find(([k]) => k === i)[1];
  assert.equal(at(0), at(2)); assert.ok(at(1) > at(0)); assert.ok(at(3) > at(1));
  const voiced = starts({...page, voice: {src: 'rvoicefile1', at: 0, ms: 9000, steps: [1000, 2000, 3000, 4000, 5000]}});
  assert.deepEqual(voiced, [[0, 1000], [2, 1000], [0, 2000], [1, 3000], [3, 4000], [3, 5000]]);
});
