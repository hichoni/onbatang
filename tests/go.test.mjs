import test from 'node:test';
import assert from 'node:assert/strict';
import { canGo, cleanGo, cleanGoSpots, goIndex, goName, goesToPage, moveGo, typedGo } from '../src/go.js';
import { cleanItem, cleanDesign, styleOf, applyStyle } from '../src/model.js';
import { copyRecord, migrateRecord, newRecord, copySlide } from '../app/designs.js';
import { freshSlides, templateSlides } from '../app/my-shelf.js';
import { freshCopy } from '../app/onbatang-file.js';
import { printHtml } from '../app/print.js';

test('저장하는 값: 장을 가리키는 낱말과 이름표, 웹 주소와 메일과 전화만 받는다', () => {
  for (const ok of ['#next', '#prev', '#first', '#last', '#back', '#pmenu000001', 'https://example.com/a?b=1#c', 'http://example.com/', 'mailto:kim@school.kr', 'tel:054-123-4567']) assert.equal(cleanGo(ok), ok);
  for (const no of ['', '#', '#없음', 'javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'data:text/html,x', 'file:///C:/a', 'blob:https://a/b', 'https://', 'https://a b.com', 'https://user:pw@example.com/', '//example.com', 'mailto:a', 'mailto:a@b.kr?bcc=c@d.kr', 'tel:abc', 'https://example.com/"onclick=', 7, null, {}]) assert.equal(cleanGo(no), '', String(no));
  assert.equal(cleanGo(`https://example.com/${'a'.repeat(2100)}`), '');
});
test('사람이 적은 주소를 알아본다', () => {
  assert.equal(typedGo('www.school.kr'), 'https://www.school.kr/');
  assert.equal(typedGo(' example.com/a b '), 'https://example.com/a%20b');
  assert.equal(typedGo('https://example.com/길'), 'https://example.com/%EA%B8%B8');
  assert.equal(typedGo('kim@school.kr'), 'mailto:kim@school.kr');
  assert.equal(typedGo('054-123-4567'), 'tel:054-123-4567');
  assert.equal(typedGo('localhost:8080/a'), 'https://localhost:8080/a');
  assert.equal(typedGo('192.168.0.10'), 'https://192.168.0.10/'); assert.equal(typedGo('010.1234.5678'), 'tel:010.1234.5678');
  assert.deepEqual(['2027.01.02', '2027-1-2', '2027. 1. 2.'].map(typedGo), ['', '', '']);
  for (const no of ['', '안녕하세요', '학교 누리집', 'javascript:alert(1)', 'vbscript:x', '1.5']) assert.equal(typedGo(no) === '' || no === '1.5', true, no);
});
test('갈 장을 찾는다. 갈 수 없으면 -1', () => {
  const ids = ['pa', 'pb', 'pc'];
  assert.deepEqual(['#next', '#prev', '#first', '#last', '#pc', '#back', '#pz'].map((go) => goIndex(go, ids, 1, 0)), [2, 0, 0, 2, 2, 0, -1]);
  assert.equal(goIndex('#next', ids, 2), -1); assert.equal(goIndex('#prev', ids, 0), -1); assert.equal(goIndex('#back', ids, 0), -1);
  assert.equal(goIndex('https://example.com/', ids, 0), -1); assert.equal(goIndex('#first', [], 0), -1);
  assert.equal(goesToPage('#next'), true); assert.equal(goesToPage('https://a.kr/#b'), false);
});
test('읽어 줄 이름', () => {
  const pages = [{ id: 'pquiz000001', name: '2. 퀴즈' }];
  assert.equal(goName('#next'), '다음 장'); assert.equal(goName('#pquiz000001', pages), '2. 퀴즈'); assert.equal(goName('#pgone000001', pages), '지워진 장');
  assert.equal(goName('https://example.com/'), 'example.com'); assert.equal(goName('tel:054-1'), '054-1'); assert.equal(goName(''), '');
});
test('조각에는 값이 있을 때만 적고, 영상과 웹 상자와 연결선에는 적지 않는다', () => {
  const text = { t: 'text', text: '퀴즈', x: 50, y: 50, w: 30, size: 5 };
  assert.equal(cleanItem({ ...text, go: '#next' }).go, '#next');
  assert.equal('go' in cleanItem(text), false); assert.equal('go' in cleanItem({ ...text, go: 'javascript:alert(1)' }), false);
  assert.equal(cleanItem({ t: 'shape', shape: 'rect', x: 50, y: 50, w: 30, h: 20, color: '#3b4cca', go: 'https://example.com' }).go, 'https://example.com/');
  assert.equal(canGo({ t: 'link' }) || canGo({ t: 'yt' }) || canGo({ t: 'web' }) || canGo(null), false);
  // 스타일 복사는 링크를 옮기지 않는다
  const from = cleanItem({ ...text, go: '#next', color: '#e03131' }), to = cleanItem(text);
  assert.equal('go' in applyStyle(to, styleOf(from)), false);
});

const page = (id, items) => ({ id, bg: 'cream', items });
const button = (id, go) => ({ id, t: 'text', text: '가기', x: 50, y: 50, w: 30, size: 5, go });
const gos = (slides) => slides.map((s) => s.items.map((it) => it.go || ''));
const deck = () => migrateRecord({ ...newRecord('16:9'), slides: [page('pmenu000001', [button('ebutton0001', '#pquiz000001'), button('ebutton0002', '#last'), button('ebutton0003', 'https://example.com/')]), page('pquiz000001', [button('ebutton0004', '#pmenu000001'), button('ebutton0005', '#pgone000001')])] });
test('자료를 복사하면 장으로 가는 링크가 사본의 장을 가리킨다', () => {
  const made = copyRecord(deck()), [a, b] = made.slides;
  assert.notEqual(a.id, 'pmenu000001');
  assert.deepEqual(gos(made.slides), [[`#${b.id}`, '#last', 'https://example.com/'], [`#${a.id}`, '#pgone000001']]);
  // 같은 자료 안에서 장을 복제하면 가리키던 장 그대로다
  const [next, at] = copySlide(deck().slides, 0); assert.deepEqual(gos([next[at]]), [['#pquiz000001', '#last', 'https://example.com/']]);
});
test('온바탕 파일을 사본으로 열면 다른 파트의 장으로 가는 링크도 이어진다', () => {
  const r = deck(), one = { ...r, slides: [r.slides[0]] }, two = { ...migrateRecord(newRecord('16:9')), slides: [r.slides[1]] };
  const made = freshCopy({ records: [one, two], deck: null });
  assert.deepEqual(gos(made.records[0].slides), [[`#${made.records[1].slides[0].id}`, '#last', 'https://example.com/']]);
  assert.equal(gos(made.records[1].slides)[0][0], `#${made.records[0].slides[0].id}`);
});
test('내 틀: 함께 담은 장으로 가는 링크는 잇고, 담지 않은 장으로 가는 링크는 뺀다', () => {
  const stored = templateSlides(deck().slides), made = freshSlides(stored);
  assert.equal(stored.some((s) => s.id), false);
  assert.deepEqual(gos(made), [[`#${made[1].id}`, '#last', 'https://example.com/'], [`#${made[0].id}`, '']]);
  assert.equal(made.some((s) => s.origin), false);
  const alone = freshSlides(templateSlides([deck().slides[0]])); assert.deepEqual(gos(alone), [['', '#last', 'https://example.com/']]);
  // 담은 틀에서 한 장만 골라 써도 없는 장을 가리키지 않는다
  assert.deepEqual(gos(freshSlides([stored[0]])), [['', '#last', 'https://example.com/']]);
  // 같은 틀을 두 번 넣어도 저마다 제 장으로 간다
  const again = freshSlides(stored); assert.equal(again[0].items[0].go, `#${again[1].id}`); assert.notEqual(again[1].id, made[1].id);
});
test('moveGo: 바꿀 것이 없으면 받은 목록 그대로', () => {
  const items = [button('e1', '#next'), button('e2', 'https://example.com/')];
  assert.equal(moveGo(items, new Map([['pa', 'pb']])), items); assert.equal(moveGo(items, new Map(), { only: true }), items);
});
test('구운 그림 위의 자리는 알맞은 것만 받는다', () => {
  const ok = { x: 50, y: 50, w: 20, h: 10, rot: 0, go: '#next', label: '다음', extra: 1 };
  assert.deepEqual(cleanGoSpots([ok, { ...ok, go: 'javascript:1' }, { ...ok, w: 0 }, { ...ok, x: NaN }, null]), [{ x: 50, y: 50, w: 20, h: 10, rot: 0, go: '#next', label: '다음' }]);
  assert.deepEqual(cleanGoSpots(undefined), []);
});
test('인쇄: 링크가 있으면 그림 위에 얹고, 없으면 예전 글과 똑같다', () => {
  const spot = (go) => ({ x: 50, y: 60, w: 20, h: 10, rot: 0, go, label: '가기' }), pages = [['pmenu000001', [spot('#pquiz000001'), spot('https://example.com/'), spot('#prev')]], ['pquiz000001', undefined]].map(([id, links], i) => ({ id, url: 'data:image/png;base64,AA==', aspect: 16 / 9, notes: '', number: i + 1, links }));
  const html = printHtml('링크', pages);
  assert.match(html, /<figure class="slide" id="p1"><span class="go" style="width:277mm;height:155\.81mm">/); assert.match(html, /<a href="#p2"/); assert.match(html, /<a href="https:\/\/example\.com\/"/);
  assert.equal((html.match(/<a /g) || []).length, 2, '갈 수 없는 것은 얹지 않는다');
  assert.match(printHtml('링크', pages, 'slides', { edge: 'full' }), /style="width:297mm;height:167\.06mm"/);
  const plain = printHtml('링크', pages.map(({ links, ...p }) => p)); assert.doesNotMatch(plain, /class="go"|id="p1"|\.go /);
  assert.doesNotMatch(printHtml('링크', pages, 'notes'), /<a /);
});
test('장을 정리해도 링크가 남는다', () => { assert.equal(cleanDesign(page('pmenu000001', [button('ebutton0001', '#back')])).items[0].go, '#back'); });
