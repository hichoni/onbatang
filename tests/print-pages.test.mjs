// 인쇄용 문서(app/print.js): 종이 방향이 자료의 비율을 따르고, '여백 없이 꽉 차게'에는 테두리와 쪽 번호가 없다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PRINT_EDGES, PRINT_LAYOUTS, printHtml} from '../app/print.js';

const pages = (...aspects) => aspects.map((aspect, i) => ({url: `blob:https://x/${i}`, aspect, notes: '', number: i + 1}));
const paper = html => /@page \{ size: A4 (\w+); margin: (\w+); \}/.exec(html)?.slice(1);

test('슬라이드 한 장씩: 세로 자료는 세로 종이, 가로 자료는 가로 종이', () => {
  assert.deepEqual(paper(printHtml('t', pages(4 / 5), 'slides')), ['portrait', '10mm']);
  assert.deepEqual(paper(printHtml('t', pages(9 / 16, 9 / 16), 'slides')), ['portrait', '10mm']);
  assert.deepEqual(paper(printHtml('t', pages(16 / 9), 'slides')), ['landscape', '10mm']);
  assert.match(printHtml('t', pages(4 / 5), 'slides'), /\.sheet \{ height: 275mm/);
  assert.match(printHtml('t', pages(16 / 9), 'slides'), /\.sheet \{ height: 188mm/);
  for (const {id} of PRINT_LAYOUTS.filter(v => v.id !== 'slides')) assert.deepEqual(paper(printHtml('t', pages(16 / 9, 4 / 5), id)), ['portrait', '10mm'], `${id} 는 늘 세로`);
});

test('비율이 섞인 자료는 쪽마다 종이 방향을 정하고, 한 가지뿐이면 따로 적지 않는다', () => {
  const html = printHtml('t', pages(16 / 9, 4 / 5, 16 / 9), 'slides');
  assert.deepEqual([...html.matchAll(/class="sheet grid (\w+)"/g)].map(m => m[1]), ['wide', 'tall', 'wide']);
  assert.match(html, /@page tall \{ size: A4 portrait; margin: 10mm; \}/);
  assert.match(html, /@page wide \{ size: A4 landscape; margin: 10mm; \}/);
  assert.doesNotMatch(printHtml('t', pages(4 / 5, 9 / 16), 'slides'), /@page tall|sheet grid tall/);
});

test('여백 없이 꽉 차게: 여백 · 테두리 · 쪽 번호가 없고, 다른 인쇄 모양에는 영향을 주지 않는다', () => {
  assert.deepEqual(PRINT_EDGES.map(v => v.id), ['margin', 'full']);
  const full = printHtml('t', pages(4 / 5, 4 / 5), 'slides', {edge: 'full'});
  assert.deepEqual(paper(full), ['portrait', '0']);
  assert.doesNotMatch(full, /<figcaption/);
  assert.match(full, /\.slide img \{ width: 100%; height: 100%; max-height: none; border: 0; \}/);
  assert.equal(full.match(/<section/g).length, 2);
  assert.match(printHtml('t', pages(4 / 5), 'slides'), /<figcaption>1<\/figcaption>/);
  assert.equal(printHtml('t', pages(4 / 5), 'h2', {edge: 'full'}), printHtml('t', pages(4 / 5), 'h2'));
});
