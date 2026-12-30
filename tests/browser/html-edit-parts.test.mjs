// HTML 고치기를 나눈 자리(브라우저): 틀 안의 부분(in-….js)과 바깥 도구(tool-….js)가 약속한 이름과 신호를 모두 받는지, 묶은 앱에서도 같은지 본다.
// 시험용 부분과 도구를 in-clip.js 와 tool-clip.js 자리에 끼워 넣는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bundleApp} from '../../tools/bundle-app.mjs';
import {deck, drag, leave, opened, options, save, setup, start, stored} from './html-edit-kit.mjs';

const KIT = ['player', 'post', 'k', 'fit', 'editing', 'typing', 'selected', 'picked', 'pick', 'pieces', 'idOf', 'metaOf', 'editOf', 'cssOf', 'info', 'isSvg', 'seen', 'painted', 'wide', 'hit', 'home', 'ground', 'basis', 'moved', 'shift', 'loose', 'sizeOf', 'own', 'mover', 'round', 'clear', 'hex', 'scaled', 'type', 'finish', 'freeze', 'hold', 'step', 'changes', 'adds', 'twin', 'long', 'movers', 'hasText', 'room', 'carry', 'land', 'unit', 'framed', 'borrow', 'lends', 'OWN', 'inkOf'];
const APP = ['tell', 'edits', 'info', 'many', 'deck', 'editing', 'source', 'filename', 'foot', 'commit', 'put', 'patch', 'style', 'remove', 'newId', 'fonts', 'toast', 'readImage', 'run', 'repaint', 'onChange', 'onSaved', 'onDown', 'say', 'before', 'letter', 'button', 'field', 'number', 'color', 'toggle', 'group', 'art', 'swap', 'trade', 'frame', 'focus', 'over'];
const overlay = new Map([
  ['app/html-edit/in-clip.js', `export function htmlEditClip(kit) { window.kit = kit; window.log = [];
    return { hear: { clip: (m) => window.log.push('clip ' + m.what), apply: () => window.log.push('apply') }, key: (e, mod, key) => key === 'q' && !!window.log.push('key'), press: (e) => e.altKey && !!window.log.push('press'), draw: () => { window.drawn = (window.drawn || 0) + 1; } }; }`],
  ['app/html-edit/tool-clip.js', `export function clipTool(app) { window.app = app; window.got = []; app.clipParts = () => ({});
    return { bar: [app.button('시험 단추', () => app.tell('clip', { what: 'copy' }))], details: (info, many) => [app.group('시험 ' + many.map((i) => i.id === info.id))], overview: () => [app.group('시험 처음')],
      hear: { dropped: (m) => window.got.push(m.why) }, keys: (e) => e.key === 'F9' && !!window.got.push('F9'), step: (by) => window.next?.[by], shown: (on) => window.got.push(on) }; }`],
]);
const ids = page => page.evaluate(() => window.app.edits().map(e => e.id));
const soon = page => page.waitForTimeout(80);

test('나눈 부분과 도구가 약속한 이름을 모두 받고, 하나하나 움직인다', options, async t => {
  const {page, doc, at, press, errors} = await setup(t, deck, undefined, {overlay});
  assert.deepEqual(await doc.evaluate(names => names.filter(n => kit[n] === undefined), KIT), []); assert.deepEqual(await page.evaluate(names => names.filter(n => app[n] === undefined), APP), []);
  // 틀 안: 고르기, 재기, 셈
  assert.deepEqual(await doc.evaluate(() => {
    const one = s => document.querySelector(s), box = one('#box'), title = one('#title'), name = list => list.map(n => n.id || n.localName), near = v => v.map(n => Math.round(n));
    kit.pick([title, kit.idOf(box)]); const out = {picked: name(kit.picked()), selected: kit.selected() === box, pieces: name(kit.pieces()), info: [kit.info().fill, kit.info(title).words], id: kit.metaOf(kit.idOf(box)).sig, none: [kit.editOf('1') ?? null, kit.cssOf('1')]};
    Object.assign(out, {size: kit.sizeOf(box), moved: kit.moved(box), to: near(kit.basis(box).to(15, 30)), own: kit.own(box).x, shift: kit.shift([1, 2], [3, 4]), loose: kit.loose(box), mover: kit.mover(box) === box, home: kit.home().id, ground: kit.ground(document.body),
      hit: kit.hit(200, 500)?.id, seen: kit.seen(box), painted: kit.painted(box), wide: kit.wide(box), svg: kit.isSvg(box), hex: kit.hex('red'), clear: kit.clear('transparent'), round: kit.round(1.239), scaled: kit.scaled('10px', 'w'), state: [kit.fit(), kit.editing(), kit.typing(), kit.player.scene(), kit.player.deck().total, kit.player.state.show]});
    kit.pick([]); out.empty = [kit.selected(), kit.picked().length]; return out;
  }), {picked: ['title', 'box'], selected: true, pieces: ['title', 'box', 'p'], info: ['#ee3333', '처음 제목'], id: 'div|', none: [null, {}], size: [200, 100], moved: [0, 0], to: [10, 20], own: [1, 0], shift: {translate: '4px 6px'}, loose: {}, mover: true, home: 'stage', ground: null,
    hit: 'box', seen: true, painted: true, wide: false, svg: false, hex: '#ff0000', clear: true, round: 1.24, scaled: 'calc(10px*var(--oe-w))', state: ['', true, false, 0, 2, false], empty: [null, 0]});
  assert.ok(Math.abs(await doc.evaluate(() => kit.k()) - (await at('#box')).k) < 0.01);
  // 여러 개를 한 번에 바꾸고 넣는 것은 실행 취소 한 번이다
  const box = await doc.evaluate(() => { const list = ['#box', '#title'].map(s => ({id: kit.idOf(document.querySelector(s)), css: {opacity: '0.5'}})); kit.changes(list); return list[0].id; }); await soon(page);
  assert.equal((await ids(page)).length, 2); assert.equal(await doc.locator('#title').evaluate(n => getComputedStyle(n).opacity), '0.5'); assert.ok((await page.evaluate(() => app.edits()))[0].sig, '어느 요소인지 함께 적는다');
  await page.getByRole('button', {name: '실행 취소'}).click(); await soon(page); assert.deepEqual(await ids(page), []);
  await doc.evaluate(() => { const path = kit.player.pathOf(document.querySelector('#stage'), true); kit.adds(['nqa_0', 'nqa_1'].map(id => ({id, add: {tag: 'div', attrs: {}, path}, html: id, scene: 0, css: {position: 'absolute', left: '0px', top: '0px'}}))); }); await soon(page);
  assert.deepEqual(await ids(page), ['nqa_0', 'nqa_1']); assert.equal(await doc.locator('#stage > [data-oe^="nqa"]').count(), 2); assert.deepEqual(await page.evaluate(() => [app.info().id, app.many().length]), ['nqa_1', 2]);
  await page.getByRole('button', {name: '실행 취소'}).click(); await soon(page); assert.deepEqual(await ids(page), []);
  // 바깥: 셈만 하는 put, 고른 것에 하는 style 과 remove, 번호로 치기 시작하기
  assert.deepEqual(await page.evaluate(id => [app.put([], id, {sig: 'div|'}, {color: 'red'}).length, app.put([], 'all-css', null, {}).length, app.edits().length], box), [1, 0, 0]);
  await press('#box'); await page.evaluate(() => { app.style({opacity: '0.4'}, 'a'); app.style({opacity: '0.3'}, 'a'); }); await soon(page); assert.equal(await doc.locator('#box').evaluate(n => getComputedStyle(n).opacity), '0.3');
  await page.getByRole('button', {name: '실행 취소'}).click(); await soon(page); assert.deepEqual(await ids(page), []); await page.evaluate(() => app.remove()); await soon(page); assert.equal(await doc.locator('#box').isVisible(), false);
  await page.evaluate(id => { app.commit([]); app.tell('type', {id}); app.focus(); }, await doc.evaluate(() => kit.idOf(document.querySelector('#title')))); await soon(page); assert.deepEqual([await doc.evaluate(() => kit.typing()), await page.evaluate(() => app.typing())], [true, true]);
  await page.keyboard.type('번호로 친 글'); await page.keyboard.press('Escape'); await soon(page); assert.equal(await doc.locator('#title').textContent(), '번호로 친 글');
  // 글꼴 바꾸기에 쓰는 이름으로 넣고 뺀다
  const faces = () => doc.evaluate(() => [...document.querySelectorAll('style[data-onba-html-font-as]')].map(n => n.dataset.onbaHtmlFontAs + n.textContent));
  await page.evaluate(() => { app.tell('font', {id: 'jua', as: '원래', css: '/*1*/'}); app.tell('font', {id: 'jua', as: '원래', css: '/*2*/'}); }); await soon(page); assert.deepEqual(await faces(), ['원래/*2*/']);
  await page.evaluate(() => app.tell('font', {id: 'jua', as: '원래', css: ''})); await soon(page); assert.deepEqual(await faces(), []); assert.deepEqual(errors, []);
});

test('도구의 단추, 칸, 글쇠, 장 넘기기, 무대 아래 칸이 제자리에서 돈다', options, async t => {
  const {page, doc, at, press, errors} = await setup(t, deck, undefined, {overlay}), log = () => doc.evaluate(() => window.log.filter(v => v !== 'apply')), got = () => page.evaluate(() => window.got);
  const desk = () => page.evaluate(() => ['.cv-hx-desk', '.cv-hx-foot', '.cv-hx-panel'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }));
  await page.getByRole('button', {name: '시험 단추'}).click(); await soon(page); assert.deepEqual(await log(), ['clip copy']); assert.equal(await page.getByRole('heading', {name: '시험 처음'}).count(), 1);
  await press('#box'); assert.equal(await page.getByRole('heading', {name: '시험 true'}).count(), 1); await page.keyboard.press('q'); const r = await at('#title'); await page.keyboard.down('Alt'); await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2); await page.keyboard.up('Alt'); await soon(page);
  assert.deepEqual(await log(), ['clip copy', 'key', 'press']); assert.equal(await doc.evaluate(() => kit.selected().id), 'box', '맡아서 한 누르기는 고르기로 이어지지 않는다'); assert.ok(await doc.evaluate(() => window.drawn > 5));
  await doc.evaluate(() => kit.post('dropped', {why: '그림이 아니에요'})); await page.getByRole('button', {name: '눌러 보기'}).focus(); await page.keyboard.press('F9'); await page.getByRole('button', {name: '눌러 보기'}).click(); await soon(page);
  assert.equal(await doc.evaluate(() => kit.player.state.show), true); await page.evaluate(id => app.tell('type', {id}), await doc.evaluate(() => kit.idOf(document.querySelector('#title')))); await soon(page); assert.equal(await doc.evaluate(() => kit.typing()), false, '눌러 보기에서는 글을 치지 않는다'); await page.getByRole('button', {name: '고치기', exact: true}).click(); await soon(page); assert.equal(await doc.evaluate(() => kit.player.state.show), false); assert.deepEqual(await got(), ['그림이 아니에요', 'F9', false, true]);
  // 도구가 장 번호를 정하면 그 번호로 간다. 지금 장 그대로면 더 갈 곳이 없는 것이다
  const next = page.getByRole('button', {name: '다음 장'}), prev = page.getByRole('button', {name: '이전 장'}), order = v => page.evaluate(v => { window.next = v; app.repaint(); }, v);
  assert.deepEqual([await prev.isDisabled(), await next.isDisabled()], [true, false]); await order({1: 0, [-1]: 1}); assert.deepEqual([await prev.isDisabled(), await next.isDisabled()], [false, true]);
  await prev.click(); await page.waitForTimeout(150); assert.equal(await page.locator('.cv-hx-page').textContent(), '2 / 2'); await order(null); await prev.click(); await page.waitForTimeout(150); assert.equal(await page.locator('.cv-hx-page').textContent(), '1 / 2');
  // 무대 아래 칸은 비어 있으면 높이가 없고, 무엇을 넣으면 무대만 그만큼 준다(장 목록이 들어 있으므로 비우고 본다)
  for (const size of [{width: 1440, height: 860}, {width: 390, height: 844}]) {
    await page.evaluate(() => app.foot.replaceChildren()); await page.setViewportSize(size); await soon(page); const a = await desk(); assert.equal(a[1][3], 0); await page.evaluate(() => { const n = document.createElement('p'); n.style.cssText = 'height:44px;margin:0'; app.foot.append(n); }); await soon(page);
    const b = await desk(); assert.deepEqual([b[1][3], b[0][3], b[2]], [44, a[0][3] - 44, a[2]], JSON.stringify([size, a, b])); await page.evaluate(() => app.foot.replaceChildren());
  }
  assert.deepEqual(errors, []);
});

test('틀이 보낸 거짓 목록은 버리고, 장 차례는 바깥에서만 적으며 저장본에 남는다', options, async t => {
  const {page, doc, errors} = await setup(t, deck, undefined, {overlay}), send = (type, data) => doc.evaluate(([type, data]) => kit.post(type, data), [type, data]), play = {total: 2, order: [1, 0], hide: []};
  const many = n => Array.from({length: n}, (_, i) => ({id: String(i + 1), css: {opacity: '0.5'}}));
  await send('change', {id: 'all-play', play, css: {}, meta: {play}}); await send('changes', {list: many(301)}); await send('changes', {list: [{id: 'all-play', css: {}, meta: {play}}, {id: 'root', css: {'--main': 'red'}}, null, 5]}); await send('changes', {list: 'x'});
  await send('add', {edit: {id: 'all-play', play}}); await send('adds', {edits: Array.from({length: 101}, (_, i) => ({id: 'nz' + i, css: {}, add: {tag: 'p', attrs: {}, path: {from: '', steps: []}}}))}); await send('adds', {edits: [{id: 'nz', add: {tag: 'script', path: {from: '', steps: []}}}, null], also: [{id: 'all-play', meta: {play}}]});
  await send('toString', {}); await send('__defineGetter__', {}); await send({a: 1}, {}); await soon(page); assert.deepEqual(await ids(page), []); assert.equal(await page.getByRole('button', {name: '실행 취소'}).isDisabled(), true);
  await send('changes', {list: many(300)}); await soon(page); assert.equal((await ids(page)).length, 300); await page.getByRole('button', {name: '실행 취소'}).click();
  await page.evaluate(play => app.patch('all-play', null, {}, {play}), play); await page.evaluate(() => app.patch('all-notes', null, {}, {notes: {total: 2, list: {0: '새 메모'}}})); await soon(page);
  assert.deepEqual(await page.locator('.cv-hx-list li span').allTextContents(), ['발표자 노트', '장 차례와 숨기기']); assert.doesNotMatch(await doc.locator('#onba-html-edits').textContent(), /all-/);
  const html = await save(page), again = await page.evaluate(async html => { const {openSource} = await import('/app/html-edit/source.js'), s = openSource(html), list = s.edits; return [list, s.build([]).includes('all-'), s.inside.bake(s.inside.doc.cloneNode(true), [{id: '2', css: {}, text: '바꾼 제목'}]).getElementById('title').textContent, s.inside.at(s.inside.doc, '2').id]; }, html);
  assert.deepEqual(again, [[{id: 'all-play', css: {}, play}, {id: 'all-notes', css: {}, notes: {total: 2, list: {0: '새 메모'}}}], false, '바꾼 제목', 'title']); assert.equal((await stored(page)).length, 1); assert.deepEqual(errors, []);
});

test('고치던 목록을 받아 이어 열고, 바뀔 때와 저장한 때를 알려 준다', options, async t => {
  const {page, errors} = await start(t);
  await page.evaluate(async html => {
    const {openHtmlEdit} = await import('/app/html-edit/index.js'); window.seen = [];
    window.room = openHtmlEdit({html, save: async made => { window.made = made; return true; }, draft: [{id: '2', sig: 'h1|처음제목', scene: 0, css: {'font-family': '"Onbatang HTML jua"'}, html: '고치던 제목'}, {id: '3', css: {opacity: '0.5'}}, {id: 'all-play', play: 5}, null]}); room.onChange(list => seen.push(list.length)); room.onSaved(list => seen.push('저장 ' + list.length));
  }, deck);
  const {doc, at, press} = await opened(page), state = page.locator('.cv-hx-state'); await soon(page);
  assert.equal(await doc.locator('#title').textContent(), '고치던 제목'); assert.equal(await page.locator('.cv-hx-list li').count(), 2); assert.equal(await page.getByRole('button', {name: '저장', exact: true}).isEnabled(), true, '아직 저장하지 않은 것이다');
  // 고치던 목록에 든 글꼴은 원본 파일에 없다. 다시 불러와 화면과 저장본에 함께 넣는다
  assert.equal(await doc.locator('style[data-onba-html-font="Onbatang HTML jua"]').count(), 1);
  await page.getByRole('button', {name: '실행 취소'}).click(); await soon(page); assert.equal(await doc.locator('#title').textContent(), '처음 제목'); assert.equal(await page.locator('.cv-hx-list li').count(), 0); await page.getByRole('button', {name: '다시 실행'}).click(); await soon(page);
  await press('#box'); const r = await at('#box'); await drag(page, [r.x + r.w / 2, r.y + r.h / 2], [40, 0]); await page.getByRole('button', {name: 'HTML 내려받기'}).click(); await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(() => seen), [0, 2, 2], '내려받기는 저장으로 치지 않는다');
  assert.equal(await state.innerText(), '고치는 중'); await page.evaluate(() => room.say('밖에서 알린 말')); assert.deepEqual(await state.locator('span').allTextContents(), ['고치는 중', '밖에서 알린 말'], '저장한 형편을 지우지 않는다');
  await press('#box'); await page.keyboard.press('ArrowRight'); await soon(page); await page.getByRole('button', {name: '저장', exact: true}).click(); await page.waitForTimeout(300); assert.deepEqual(await page.evaluate(() => seen), [0, 2, 2, 2, '저장 2']); assert.match(await page.evaluate(() => window.made), /@font-face\{font-family:"Onbatang HTML jua"/); await leave(page); assert.deepEqual(errors, []);
});

test('묶은 앱에서도 나눈 일곱 부분이 모두 돌고 고치는 화면이 열린다', {...options, timeout: 180000}, async t => {
  const files = new Proxy({}, {get: (_, path) => { try { return readFileSync(new URL('../../' + path, import.meta.url)); } catch { return undefined; } }}), made = await bundleApp(files, {version: 'test'});
  const before = page => page.addInitScript(() => { try { for (const k of ['editor', 'home', 'news-0.45']) localStorage.setItem('onbatang-tour-seen-v1:' + k, '1'); } catch { /* 격리된 틀 */ } window.types = []; addEventListener('message', e => window.types.push(e.data?.type)); });
  const {page, doc, press, errors} = await setup(t, deck, undefined, {path: '/app/', overlay: new Map([['app/index.html', made.page], ...Object.entries(made.outputs)]), before});
  const types = await page.evaluate(() => window.types); assert.ok(types.includes('hello') && types.includes('ready'), types.join());
  const code = await doc.evaluate(() => [...document.scripts].map(n => n.textContent).join('\n')); for (const name of ['Arrange', 'Deck', 'Words', 'Clip', 'Shape', 'Picture', 'Fit']) assert.ok(code.includes(`function htmlEdit${name}(`), name);
  await press('#box'); assert.equal(await page.locator('.cv-hx-picked b').textContent(), '칸'); assert.deepEqual(errors, []);
});
