// HTML 고치기의 고친 목록: 발표 전체에 하나씩 두는 것(장 차례, 메모, 글꼴)을 알맞은 모양으로 추리고, 망가진 것은 버리는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {tidy, tidyAll} from '../app/html-edit/source.js';

const play = v => tidy({id: 'all-play', css: {color: 'red'}, html: '<b>', play: v});

test('장 차례와 숨기기: 바른 것은 쓰는 칸만 남기고, 차례가 틀리거나 모두 숨기면 버린다', () => {
  assert.deepEqual(play({total: 6, order: [0, 1, 3, 4, 2, 5], hide: [5, 5, 9], more: 1}), {id: 'all-play', css: {}, play: {total: 6, order: [0, 1, 3, 4, 2, 5], hide: [5]}});
  assert.deepEqual(play({total: 1, order: [0]}), {id: 'all-play', css: {}, play: {total: 1, order: [0], hide: []}});
  const wrong = [undefined, null, 5, {}, {total: 3, order: [0, 1, 1], hide: []}, {total: 3, order: [0, 1], hide: []}, {total: 3, order: [0, 1, 3], hide: []}, {total: 3, order: ['0', '1', '2'], hide: []}, {total: 2, order: [0, 0.5], hide: []}, {total: 1, order: new Array(1), hide: []},
    {total: 3, order: [2, 1, 0], hide: [0, 1, 2]}, {total: 0, order: [], hide: []}, {total: 501, order: Array.from({length: 501}, (_, i) => i), hide: []}];
  for (const v of wrong) assert.equal(play(v), null, JSON.stringify(v)?.slice(0, 80));
  assert.ok(play({total: 500, order: Array.from({length: 500}, (_, i) => 499 - i), hide: []}));
});
test('발표 메모와 글꼴 바꾸기: 쓸 수 없는 줄은 빼고, 길이와 개수를 지킨다', () => {
  const notes = v => tidy({id: 'all-notes', notes: v});
  assert.deepEqual(notes({total: 3, list: {0: '', 2: '가'.repeat(5000), 3: '없는 장', '01': 'x', a: 'x', 1: 5}}), {id: 'all-notes', css: {}, notes: {total: 3, list: {0: '', 2: '가'.repeat(4000)}}});
  for (const v of [undefined, {total: 3}, {total: 0, list: {}}, {total: 3, list: '메모'}]) assert.equal(notes(v), null);
  const fonts = v => tidy({id: 'all-fonts', fonts: v});
  assert.deepEqual(fonts({'Nanum Gothic': 'jua', '나눔고딕': 'noto-sans-kr', 'a"b': 'jua', 'a;b': 'jua', 'a{b': 'jua', ['긴'.repeat(81)]: 'jua', '': 'jua', '없는 글꼴': 'my-font', '글': 3}), {id: 'all-fonts', css: {}, fonts: {'Nanum Gothic': 'jua', '나눔고딕': 'noto-sans-kr'}});
  assert.equal(Object.keys(fonts(Object.fromEntries(Array.from({length: 30}, (_, i) => ['글꼴 ' + i, 'jua']))).fonts).length, 20);
  for (const v of [undefined, {}, {'가': 'my-font'}]) assert.equal(fonts(v), null);
});
test('모르는 번호는 버리고, 같은 번호는 앞의 것만 남긴다', () => {
  for (const id of ['all-', 'all-play2', 'all-css', 'all', 'rooted', 5, null]) assert.equal(tidy({id, css: {}, play: {total: 1, order: [0]}}), null, String(id));
  assert.deepEqual(tidyAll([{id: '3', css: {color: 'red'}}, null, {id: 'all-play', play: {total: 2, order: [1, 0]}}, {id: '3', css: {}}, {id: 'all-play', play: {total: 2, order: [0, 1]}}]).map(e => [e.id, e.play?.order]), [['3', undefined], ['all-play', [1, 0]]]);
  assert.deepEqual(tidyAll('목록'), []);
});
test('자리(path)에 요소를 만들 수 없는 태그 이름이 있으면 버린다', () => {
  const at = tag => ({from: '', steps: [['main', 1], [tag, 1]]});
  for (const tag of ['<bad tag>', 'p q', 'a"b', '1p', '', 'a:', 'a:b:c', 'p>i']) {
    assert.equal(tidy({id: 'g1', sig: 'p|글', path: at(tag), html: '글'}), null, tag);
    assert.equal(tidy({id: 'n1', html: '글', add: {tag: 'div', attrs: {}, path: at(tag)}}), null, tag);
  }
  for (const tag of ['h1', 'my-card', 'my-카드', 'foreignObject', 'svg:g', 'x.y_z']) assert.deepEqual(tidy({id: 'g1', sig: 'p|글', path: at(tag)}).path.steps, [['main', 1], [tag, 1]]);
});
test('같은 장의 조각을 가리는 것(ctx, span, name): 글만 60개까지 남기고, 번호 두 개가 아닌 것과 글이 아닌 이름은 버린다', () => {
  const path = {from: '', steps: [['p', 1]]}, made = v => tidy({id: 'g1', sig: 'p|글', scene: 3, path, ...v});
  assert.deepEqual([made({ctx: ['가', 5, null, '나'], span: [2, 4]}).ctx, made({ctx: Array(80).fill('글')}).ctx.length, made({span: [2, 4]}).span], [['가', '나'], 60, [2, 4]]);
  assert.deepEqual(['plan', '가'.repeat(100), '', 3, null, {}].map(name => made({name}).name?.length), [4, 80, undefined, undefined, undefined, undefined]);
  for (const span of [undefined, 3, '2,4', [2], [2, 4, 6], [2, '4'], [0.5, 1]]) assert.equal('span' in made({span}), false, JSON.stringify(span));
});
