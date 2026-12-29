// 우리 학교 묶음과 내 틀의 정리(저장소를 쓰지 않는 부분): 이상한 값이 화면까지 오지 않고, 틀로 담은 장을 새 자료에 그대로 다시 쓸 수 있다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_KITS, MAX_TEMPLATES, MAX_TEMPLATE_PAGES, cleanKit, templateSlides, freshSlides, listKits, listTemplates, saveKit, saveTemplate} from '../app/my-shelf.js';
import {migrateRecord, newRecord, recordWeight} from '../app/designs.js';
import {isId, isSlideItem} from '../src/document.js';
import {matchItems} from '../src/motion.js';
import {newQuizActivity} from '../src/quiz.js';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const kit = (over = {}) => ({id: 'kabc123', name: '우리초', colors: {main: '#1f3a8a', accent: '#f2b705'}, titleFont: 'jua', bodyFont: 'gothic', logo: null, place: {corner: 'tr', size: 12, plate: true, skipFirst: true}, updatedAt: 5, ...over});
const text = (id, value, over = {}) => ({id, t: 'text', text: value, x: 50, y: 50, w: 70, size: 6, ...over});

test('한도는 약속한 수 그대로이다', () => assert.deepEqual([MAX_KITS, MAX_TEMPLATES, MAX_TEMPLATE_PAGES], [6, 40, 40]));

test('바른 묶음은 그대로 지나가고 두 번 정리해도 같다', () => {
  const raw = kit({colors: {main: '#ABC', accent: '#F2B705', paper: '#fff'}, logo: {url: PNG, ratio: .5, plate: PNG, plateRatio: .6}}), done = cleanKit(raw);
  assert.deepEqual(done, {...raw, colors: {main: '#aabbcc', accent: '#f2b705', paper: '#ffffff'}});
  assert.deepEqual(cleanKit(done), done);
});

test('묶음의 이상한 값은 하나씩 버리고, 남는 것이 없으면 null 이다', () => {
  for (const bad of [null, undefined, 3, 'x', [], {}, {name: '이름만'}, {colors: {main: 'red', accent: 'url(x)'}, titleFont: 'a b', logo: {url: 'https://x.kr/a.png', ratio: 1}}]) assert.equal(cleanKit(bad), null);
  const odd = cleanKit(kit({id: '../x', name: `\u0000우리\n초\u202e ${'가'.repeat(40)}`, colors: {main: 'javascript:1', accent: '#123456', paper: 7}, titleFont: 'x;}body{', bodyFont: 'a'.repeat(65), place: {corner: 'middle', size: NaN, plate: 'yes'}, updatedAt: 'now'}));
  assert.match(odd.id, /^k[a-z0-9]{5,31}$/);
  assert.equal(odd.name, `우리 초 ${'가'.repeat(19)}`);
  assert.equal(Array.from(odd.name).length, 24);
  assert.deepEqual([odd.colors, odd.titleFont, odd.bodyFont, odd.updatedAt], [{main: '#123456', accent: '#123456'}, '', '', 0]);
  assert.deepEqual(odd.place, {corner: 'auto', size: 9, plate: false, skipFirst: false});
  assert.equal(Array.from(cleanKit(kit({name: '🏫'.repeat(30)})).name).length, 24, '그림 문자를 반으로 자르지 않는다');
  assert.equal(cleanKit(kit({name: ' \n '})).name, '우리 학교');
  assert.equal(cleanKit(kit({colors: null})).colors, null, '색 없이 글꼴만 저장할 수 있다');
  assert.equal(cleanKit(kit({place: {size: 900}})).place.size, 40);
});

test('로고는 안에 담긴 그림만, 알맞은 크기와 비율일 때만 받는다', () => {
  const logo = over => cleanKit(kit({logo: {url: PNG, ratio: 1, ...over}})).logo;
  assert.deepEqual(logo(), {url: PNG, ratio: 1, plate: ''});
  for (const url of ['https://x.kr/a.png', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,AA"onerror=', `data:image/png;base64,${'A'.repeat(3000000)}`, 7]) assert.equal(logo({url}), null);
  for (const ratio of [0, -1, NaN, Infinity, 0.01, 51, '1']) assert.equal(logo({ratio}), null);
  assert.deepEqual(logo({plate: 'x', plateRatio: 1}), {url: PNG, ratio: 1, plate: ''}, '바탕 깐 그림이 이상하면 그것만 뺀다');
});

const deck = () => [
  {id: 'ppageone1', bg: '#ffeecc', source: {kind: 'pdf', pageNumber: 1}, origin: {documentId: 'dsomething'}, tr: 'move', pa: 'fade', notes: '첫인사', topic: '여는 말', dur: 12, voice: {src: 'voice0001', at: 0, ms: 1000}, video: {src: 'video0001', dur: 5},
    items: [text('eaaaaaa1', '제목', {g: 'gone', an: 'fade'}), text('eaaaaaa2', '아래', {g: 'gone', source: {kind: 'pptx', objectId: '7'}, assetRefs: ['asset0001']}), {id: 'eaaaaaa3', t: 'link', from: 'eaaaaaa1', to: 'eaaaaaa2', head: 'end', color: '#111111', line: .5}]},
  {id: 'ppagetwo2', bg: 'paper', hidden: true, activity: newQuizActivity({question: '물은 몇 도에서 끓나요?', choices: ['50', '100'], answer: 1}),
    items: [text('ebbbbbb1', '물은 몇 도에서 끓나요?', {origin: {elementId: 'eaaaaaa1', pageId: 'ppageone1'}}), text('ebbbbbb2', '따로', {origin: {elementId: 'ezzzzzz9', pageId: 'pgone0001'}})]},
];

test('틀로 담으면 이 자료에만 맞는 것은 빠지고 꾸민 모습과 글은 남는다', () => {
  const from = deck(), before = JSON.stringify(from), [one, two] = templateSlides(from);
  assert.equal(JSON.stringify(from), before, '받은 장은 바뀌지 않는다');
  for (const key of ['id', 'origin', 'source', 'voice', 'dur', 'video', 'activity']) assert.ok(!(key in one) && !(key in two), key);
  assert.deepEqual([one.bg, one.tr, one.pa, one.notes, one.topic, two.hidden], ['#ffeecc', 'move', 'fade', '첫인사', '여는 말', true]);
  assert.deepEqual(one.items.map(i => [i.id, i.g]), [['eaaaaaa1', 'gone'], ['eaaaaaa2', 'gone'], ['eaaaaaa3', undefined]]);
  assert.deepEqual([one.items[2].from, one.items[2].to], ['eaaaaaa1', 'eaaaaaa2']);
  assert.ok(!('source' in one.items[1]) && !('assetRefs' in one.items[1]));
  assert.ok(isSlideItem(one.items[1]), 'PPT 에서 온 조각의 크기와 글 한도가 그대로다');
  assert.equal(two.items[0].text, '물은 몇 도에서 끓나요?', '퀴즈 표지에 적은 글은 남는다');
  assert.deepEqual(two.items.map(i => i.origin), [{elementId: 'eaaaaaa1'}, undefined]);
  one.items[0].text = '고침';
  assert.equal(from[0].items[0].text, '제목');
  assert.deepEqual(templateSlides(null), []);
  assert.ok(!('hidden' in templateSlides([from[1]])[0]), '숨긴 장 하나만 담으면 보이는 장이 된다');
});

test('틀을 쓰면 이름표가 모두 새것이고 연결선, 묶음, 이어 움직이는 짝은 그대로 이어진다', () => {
  const saved = templateSlides(deck()), first = freshSlides(saved), second = freshSlides(saved);
  const ids = [...first, ...second].flatMap(p => [p.id, ...p.items.map(i => i.id)]);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(isId));
  const [a, b, arrow] = first[0].items;
  assert.deepEqual([arrow.from, arrow.to], [a.id, b.id]);
  assert.deepEqual([a.g, b.g], ['gone', 'gone']);
  assert.deepEqual(matchItems(first[0].items, first[1].items), [[0, 0]]);
  // 두 번 넣은 자료가 저장할 때의 검사를 통과하고, 연결선도 남는다
  const record = migrateRecord({...newRecord('16:9'), slides: [...first, ...second]});
  assert.equal(record.slides.length, 4);
  assert.equal(record.slides[2].items[2].from, record.slides[2].items[0].id);
  assert.ok(!JSON.stringify(first).includes('eaaaaaa'), '예전 이름표가 남지 않는다');
  assert.equal(saved[0].items[0].id, 'eaaaaaa1', '받은 장은 바뀌지 않는다');
  assert.ok(!('hidden' in freshSlides([saved[1]])[0]), '숨긴 장만 골라 써도 보인다');
  const [quiz] = freshSlides([deck()[1]]);
  assert.notEqual(quiz.activity.id, deck()[1].activity.id);
});

test('저장소를 쓸 수 없으면 멈춰 있지 않고 까닭을 알린다', async () => {
  assert.equal(typeof indexedDB, 'undefined');
  for (const work of [listKits, listTemplates, () => saveKit(kit()), () => saveTemplate({name: 'x', ratio: '16:9', slides: deck()})]) await assert.rejects(work(), {code: 'SHELF_CLOSED'});
});

test('담을 수 없는 틀과 묶음은 저장소를 열기 전에 알린다', async () => {
  const page = {bg: 'paper', items: []};
  await assert.rejects(saveTemplate({name: 'x', ratio: '16:9', slides: Array(41).fill(page)}), {code: 'PAGE_LIMIT'});
  await assert.rejects(saveTemplate({name: 'x', ratio: '16:9', slides: []}), {code: 'TEMPLATE_EMPTY'});
  for (const ratio of ['가로', '0:0', '100:1', undefined]) await assert.rejects(saveTemplate({name: 'x', ratio, slides: [page]}), {code: 'TEMPLATE_RATIO'});
  await assert.rejects(saveTemplate({name: 'x', ratio: '16:9', slides: [{items: [{t: 'unknown'}]}]}), {code: 'UNSUPPORTED_ELEMENT'});
  await assert.rejects(saveKit({name: '이름만'}), {code: 'KIT_EMPTY'});
});

test('한바탕 장을 틀로 담으면 지난 판의 코드가 남지 않는다', () => {
  const page = {id: 'p1', bg: '#fff', activity: {kind: 'wall', code: '123456'}, items: [text('a', '한바탕'), text('b', '123 456')]};
  assert.deepEqual(templateSlides([page])[0].items.map(it => it.text), ['한바탕', '코드']);
  assert.equal(page.items[1].text, '123 456', '받은 장은 그대로다');
});

test('자료의 무게를 잴 때 장마다 똑같은 로고는 한 번만 센다', () => {
  const url = 'data:image/png;base64,' + 'A'.repeat(50000), deck = n => ({slides: Array.from({length: n}, () => ({items: [{t: 'image', url, alt: '우리 학교 로고'}]}))});
  assert.ok(recordWeight(deck(50)) < 60000);
  assert.ok(recordWeight({slides: [{url}, {url}]}) > 100000, '보통 사진은 장마다 센다');
});

test('바탕색만 고른 묶음도 그대로 남는다', () => assert.deepEqual(cleanKit(kit({colors: {paper: '#FAF6EC'}})).colors, {paper: '#faf6ec'}));
