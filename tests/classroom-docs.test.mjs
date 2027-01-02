import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, layoutItems, pointsOf } from '../src/model.js';
import { RATIOS, isPaper, ratioOf } from '../app/designs.js';
import { ONBATANG_FONTS } from '../app/fonts.js';
import { CLASSROOM_DOCS } from '../app/docs-more/classroom.js';

const byId = (id) => CLASSROOM_DOCS.find((l) => l.id === `doc-${id}`);
const draw = (l, aspect = ratioOf(l.ratio).aspect) => { configure({ layouts: CLASSROOM_DOCS, aspect, maxItems: 40 }); return layoutItems(l.id); };
const tables = (l) => draw(l).filter((it) => it.t === 'table');
const texts = (l) => draw(l).flatMap((it) => (it.t === 'text' ? [it.text] : it.t === 'table' ? it.cells.map((c) => c.text).filter(Boolean) : []));
const named = (t) => t.cells.filter((c) => c.text === '이름').length;

test('classroom documents: A4, printable type sizes, everything inside the printable area, nothing dropped by the model', () => {
  assert.equal(CLASSROOM_DOCS.length, 13);
  assert.equal(new Set(CLASSROOM_DOCS.map((l) => l.id)).size, 13);
  assert.equal(new Set(CLASSROOM_DOCS.map((l) => l.name)).size, 13);
  assert.ok(CLASSROOM_DOCS.every((l) => l.group === '학교 문서 · 학급 운영' && Array.isArray(l.tags) && l.tags.length >= 5));
  assert.deepEqual([...new Set(CLASSROOM_DOCS.map((l) => l.ratio))].sort(), ['210:297', '297:210']);
  for (const l of CLASSROOM_DOCS) {
    const { aspect } = ratioOf(l.ratio), W = l.ratio === '210:297' ? 210 : 297, H = W / aspect;
    assert.ok(isPaper(aspect), l.id);
    const raw = l.items(aspect), items = draw(l);
    assert.ok(raw.length <= 40, `${l.id}: ${raw.length}`);
    assert.equal(items.length, raw.length, l.id);
    for (const [i, it] of items.entries()) {
      assert.equal(it.t, raw[i].t, l.id);
      assert.ok(Math.abs(it.w - raw[i].w) < 0.06, `${l.id} ${it.text || it.shape || it.t}: the width is kept`);
      if (it.t === 'shape') assert.ok(Math.abs(it.h - raw[i].h * aspect) < 0.06, `${l.id} ${it.shape}: the height is kept`);
      if (it.t !== 'text' && it.t !== 'table') continue;
      assert.ok(Math.abs(it.size - raw[i].size) < 0.06, `${l.id} ${it.text || it.t}: the size is kept`);
      const small = it.t === 'table' ? Math.min(...it.cells.filter((c) => c.text).map((c) => c.z || 1), 1) : 1;
      assert.ok(it.t === 'table' && !it.cells.some((c) => c.text) || pointsOf(it.size * small, aspect) >= 8.9, `${l.id} ${it.text || it.t} ${pointsOf(it.size * small, aspect)}pt`);
      const left = (it.x - it.w / 2) / 100 * W, right = (it.x + it.w / 2) / 100 * W;
      assert.ok(left >= 15 && right <= W - 15, `${l.id} ${it.text || it.t} ${left}..${right}mm`);
      if (it.t !== 'table') continue;
      assert.ok((it.y - it.h / 2) / 100 * H >= 14.95 && (it.y + it.h / 2) / 100 * H <= H - 15, `${l.id} ${(it.y + it.h / 2) / 100 * H}mm`);
      // 합친 칸에 가려 사라진 글이 없다
      assert.deepEqual(it.cells.map((c) => c.text || ''), raw[i].cells.map((c) => c.text || ''), l.id);
    }
  }
});

test('a classroom document put on another page shape shrinks as a whole', () => {
  for (const l of CLASSROOM_DOCS) for (const r of RATIOS) {
    const raw = l.items(r.aspect);
    for (const [i, it] of draw(l, r.aspect).entries()) {
      if (it.t === 'text') assert.ok(Math.abs(it.size - raw[i].size) < 0.06, `${l.id} ${r.id}: ${raw[i].size} -> ${it.size}`);
      if (it.t === 'table') assert.ok(it.y - it.h / 2 >= 0 && it.y + it.h / 2 <= 100 && it.x - it.w / 2 >= 0 && it.x + it.w / 2 <= 100, `${l.id} ${r.id}`);
    }
  }
});

test('boards filled from a class list mark only the cells for a student', () => {
  const count = (id) => tables(byId(id)).map(named).filter(Boolean);
  assert.deepEqual(count('seat-rows'), [30]);
  assert.deepEqual(count('seat-groups'), [26]);
  assert.deepEqual(count('role-list'), [24]);
  assert.deepEqual(count('role-cards'), [24]);
  assert.deepEqual(count('promise'), [24]);
  assert.deepEqual(count('duty'), [5, 12]);
  // 통로는 빈칸이고 바닥과 바탕색이 다르다
  const [seats] = tables(byId('seat-rows')), C = seats.cols.length;
  for (let r = 0; r < seats.rows.length; r++) for (const c of [2, 5]) { const cell = seats.cells[r * C + c]; assert.ok(!cell.text && cell.bgc && cell.bgc !== seats.cells[2 * C].bgc); }
  // 명단으로 채우지 않는 문서에는 '이름'만 적힌 칸이 없다(제목 칸이 학생 이름으로 바뀌지 않게)
  for (const id of ['birthday-cake', 'birthday-seasons', 'month-plan', 'news-paper', 'news-pop', 'unit-quiz', 'student-info']) assert.deepEqual(count(id), [], id);
  // 학생마다 한 장씩 만드는 기초 조사표: 이름, 번호, 학년 반이 따로 된 글상자다
  const own = draw(byId('student-info')).filter((it) => it.t === 'text').map((it) => it.text);
  for (const word of ['김나래', '12번', '3학년 2반']) assert.ok(own.includes(word), word);
});

test('dates and weekdays follow the 2027 calendar', () => {
  const day = (m, d) => '일월화수목금토'[new Date(Date.UTC(2027, m - 1, d)).getUTCDay()], month = { 'doc-news-paper': 4, 'doc-news-pop': 6 };
  let seen = 0;
  for (const l of CLASSROOM_DOCS) for (const text of texts(l)) {
    for (const [all, m, d, a, b] of text.matchAll(/(?:(\d+)월 )?(\d+)일(?:\((.)\)| (.)요일)/g)) {
      assert.ok(m || month[l.id], `${l.id} ${all}`);
      assert.equal(a || b, day(Number(m || month[l.id]), Number(d)), `${l.id} ${all}`);
      seen++;
    }
  }
  assert.ok(seen >= 18, String(seen));
  // 월중행사: 3월 1일(월)부터 31일까지 제 요일 칸에 한 번씩
  const grid = tables(byId('month-plan')).find((t) => t.cols.length === 7), at = new Map();
  grid.cells.forEach((c, i) => { if (/^\d+$/.test(c.text || '')) at.set(Number(c.text), i % 7); });
  assert.equal(at.size, 31);
  for (const [d, c] of at) assert.equal('일월화수목금토'[c], day(3, d), `3월 ${d}일`);
  // 생일판에는 열두 달이 한 번씩 있다
  for (const id of ['birthday-cake', 'birthday-seasons']) assert.deepEqual(texts(byId(id)).filter((t) => /^\d+월$/.test(t)).map((t) => parseInt(t, 10)).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], id);
});

test('each classroom document has its own title font, readable colours and plain wording', () => {
  const fonts = CLASSROOM_DOCS.map((l) => l.items(ratioOf(l.ratio).aspect).filter((it) => it.t === 'text').sort((a, b) => b.size - a.size)[0].font || '');
  assert.equal(new Set(fonts).size, fonts.length, fonts.join(' '));
  for (const f of fonts) assert.ok(ONBATANG_FONTS.some((x) => x.id === f), f);
  const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  for (const l of CLASSROOM_DOCS) {
    for (const t of tables(l)) for (const c of t.cells) if (c.text && c.bgc) assert.ok(contrast(c.color || t.color, c.bgc) >= 4.5, `${l.id} ${c.text} ${contrast(c.color || t.color, c.bgc).toFixed(2)}`);
    for (const t of texts(l)) assert.doesNotMatch(t, / · |—|–/, `${l.id} ${t}`);
  }
});
