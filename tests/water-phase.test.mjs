// 증발과 응결(조합 효과 waterphase): 웅덩이 · 점무늬 · 물방울이 하나씩 있는 장에서만 한 번 끝까지 도는 움직임.
// 저장 · 다시 열기 · 온바탕 파일을 거쳐도 남고, 영상에서는 끝까지 보일 만큼 그 장이 길어진다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanDesign} from '../src/model.js';
import {COMBOS, hasMotion, planMotion} from '../src/motion.js';
import {filmCells, filmPlan} from '../src/film.js';
import {waterParts, WATER_PHASE, WATER_TIME} from '../src/water-phase.js';
import {migrateRecord} from '../app/designs.js';
import {packOnbatang, readOnbatang} from '../app/onbatang-file.js';

const shape = (id, shape, x, more = {}) => ({id: 'ewater' + id, t: 'shape', shape, x, y: 55, w: 12, h: 8, color: '#58aacc', ...more});
const page = {id: 'pwater0001', bg: '#112233', pa: WATER_PHASE, items: [
  shape('0001', 'blob', 15), shape('0002', 'dots', 50), shape('0003', 'drop', 82),
  {id: 'ewater0004', t: 'text', text: '물의 변화', x: 50, y: 15, w: 80, size: 5, color: '#ffffff'}]};

test('the water process survives editing, reordering, saving and an 온바탕 file', async () => {
  assert.equal(COMBOS.find(c => c.id === WATER_PHASE).name, '증발과 응결');
  const scene = cleanDesign(page), ids = scene.items.map(it => it.id);
  scene.items.reverse(); scene.items[0].text = '다시 만난 물방울'; scene.items[1].x = 71;
  const saved = cleanDesign(JSON.parse(JSON.stringify(scene)));
  assert.equal(saved.pa, WATER_PHASE);
  assert.deepEqual(saved.items.map(it => it.id), ids.reverse());
  assert.equal(waterParts(saved.items).drops[0].x, 71);
  assert.equal(planMotion(saved).ms, WATER_TIME);
  assert.equal(hasMotion(saved), true);
  const record = migrateRecord({id: 'dwater000001', name: '물의 여행', slides: [saved], updatedAt: 1});
  const back = (await readOnbatang(await packOnbatang({title: '물의 여행', records: [record]}))).records[0];
  assert.equal(migrateRecord(back).slides[0].pa, WATER_PHASE);
});

test('ambiguous, missing and click-driven anchors do not silently take over another drawing', () => {
  for (const items of [page.items.slice(1), [...page.items, shape('0009', 'dots', 60)], page.items.map(it => it.shape === 'drop' ? {...it, aw: true} : it)]) {
    assert.equal(waterParts(items), null);
    assert.equal(filmPlan([cleanDesign({...page, items})]).slides[0].water, undefined);
  }
  assert.equal(planMotion({...page, pa: undefined}).ms, 0);
});

test('a video keeps the slide until the process has finished and draws its water apart from the rest', () => {
  const [, water] = filmPlan([{items: []}, cleanDesign({...page, tr: 'fade', items: [...page.items, shape('0005', 'arrow', 33), shape('0006', 'star', 66)]})], {stay: 3}).slides;
  assert.deepEqual(water.water, {start: water.lead});
  assert.equal(water.settle, water.lead + WATER_TIME);
  assert.ok(water.ms > water.settle, 'there is time to look at the finished drops');
  const box = {x: 10, y: 10, w: 40, h: 40};
  const cells = filmCells(cleanDesign({...page, items: [...page.items, shape('0005', 'arrow', 33), shape('0006', 'star', 66)]}), water, Array(6).fill(box), 640, 360);
  assert.deepEqual(cells.map(c => c.i), [-1, 0, 1, 2, -1, 4, -1]);
  // 누를 때 나오는 글은 물이 다 모인 뒤에 나온다. 다른 장의 시간표는 그대로다.
  const late = filmPlan([cleanDesign({...page, items: page.items.map(it => it.t === 'text' ? {...it, aw: true, an: 'fade'} : it)})]).slides[0];
  assert.ok(late.moves[0].start >= late.lead + WATER_TIME);
  assert.deepEqual(filmPlan([cleanDesign({...page, pa: undefined})], {stay: 3}), {slides: [{turn: null, lead: 0, moves: [], settle: 0, ms: 3000}], ms: 3000});
});
