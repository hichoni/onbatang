import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, layoutItems, pointsOf } from '../src/model.js';
import { SHARED_LAYOUTS } from '../app/layouts.js';
import { DOC_LAYOUTS, BLANK_PAPERS } from '../app/doc-layouts.js';
import { RATIOS, cardPaper, isPaper, ratioOf } from '../app/designs.js';
import { copyRecords } from '../app/copy-link.js';

test('school documents: A4, printable type sizes, everything inside the printable area, nothing dropped by the model', () => {
  assert.equal(DOC_LAYOUTS.length, 59);
  assert.equal(new Set(DOC_LAYOUTS.map((l) => l.id)).size, 59);
  assert.equal(new Set(DOC_LAYOUTS.map((l) => l.name)).size, 59, '이름이 같은 틀이 없다');
  // 같은 묶음은 이어서 놓인다(틀 칸의 제목이 두 번 나오지 않는다)
  assert.deepEqual(DOC_LAYOUTS.map((l) => l.group).filter((g, i, all) => g !== all[i - 1]), ['통신문과 안내문', '학습지', '학급 운영', '이름표와 카드', '상장과 임명장', '서식'].map((g) => `학교 문서 · ${g}`));
  for (const l of DOC_LAYOUTS) assert.ok(Array.isArray(l.tags), l.id);
  // 카드의 크기와 여백은 card-docs.test.mjs 가 잰다
  const cards = DOC_LAYOUTS.filter((l) => cardPaper(ratioOf(l.ratio).aspect));
  assert.equal(cards.length, 14);
  for (const l of DOC_LAYOUTS) if (!cards.includes(l)) {
    const { aspect } = ratioOf(l.ratio), W = l.ratio === '210:297' ? 210 : 297, H = W / aspect;
    assert.ok(isPaper(aspect), l.id);
    configure({ layouts: SHARED_LAYOUTS, aspect, maxItems: 40 });
    const raw = l.items(aspect), items = layoutItems(l.id);
    assert.equal(items.length, raw.length, l.id);
    for (const [i, it] of items.entries()) {
      if (it.t !== 'text' && it.t !== 'table') continue;
      // 글이 없는 표는 줄만 긋는 장식이다(신문 같은 소식지의 겹줄)
      assert.ok(it.t === 'table' && !it.cells.some((c) => c.text) || pointsOf(it.size, aspect) >= 8.9, `${l.id} ${it.text || it.t} ${pointsOf(it.size, aspect)}pt`);
      assert.ok(Math.abs(it.size - raw[i].size) < 0.06, `${l.id} ${it.text || it.t}: the size is kept`);
      const left = (it.x - it.w / 2) / 100 * W, right = (it.x + it.w / 2) / 100 * W;
      assert.ok(left >= 15 && right <= W - 15, `${l.id} ${it.text || it.t} ${left}..${right}mm`);
      if (it.t === 'table') assert.ok((it.y + it.h / 2) / 100 * H <= H - 15, l.id);
    }
  }
});

test('a document put on another page shape shrinks as a whole instead of overflowing', () => {
  for (const l of DOC_LAYOUTS) for (const r of RATIOS) for (const it of l.items(r.aspect)) {
    if (it.t !== 'table') continue;
    assert.ok(it.y - it.h / 2 >= 0 && it.y + it.h / 2 <= 100 && it.x - it.w / 2 >= 0 && it.x + it.w / 2 <= 100, `${l.id} ${r.id}`);
  }
  // 줄인 작은 글도 그 크기 그대로 놓인다
  for (const l of DOC_LAYOUTS) for (const r of RATIOS) {
    configure({ layouts: SHARED_LAYOUTS, aspect: r.aspect, maxItems: 40 });
    const raw = l.items(r.aspect);
    for (const [i, it] of layoutItems(l.id).entries()) if (it.t === 'text') assert.ok(Math.abs(it.size - raw[i].size) < 0.06, `${l.id} ${r.id}: ${raw[i].size} -> ${it.size}`);
  }
});

test('the two blank papers are shapes the editor knows', () => {
  for (const p of BLANK_PAPERS) assert.ok(RATIOS.some((r) => r.id === p.ratio && isPaper(r.aspect)));
});

test('a copy link made by a newer version stops with a message instead of losing a part', () => {
  const good = { name: '표', ratio: '16:9', slides: [{ bg: '#ffffff', items: [] }] };
  assert.equal(copyRecords([good]).length, 1);
  assert.throws(() => copyRecords([good, { ...good, slides: [{ bg: '#ffffff', items: [{ id: 'future0001', t: 'hologram', x: 50, y: 50, w: 10 }] }] }]), /copy_newer/);
});
