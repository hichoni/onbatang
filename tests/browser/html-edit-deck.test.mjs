// HTML 고치기의 장 목록(브라우저): 차례 바꾸기, 숨기기, 메모를 고친 화면과 저장한 파일에서 본다.
// 원본의 장은 그대로 두고 넘기는 차례만 바꾸므로, 발표의 글쇠와 단추, 온바탕의 발표 화면이 모두 정한 차례로 가는지가 중요하다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {alone, base, drag, leave, opened, options, pick, retype, save, setup, start} from './html-edit-kit.mjs';

// 글 하나를 장마다 다시 쓰는 발표. rules: go 의 첫머리에 넣을 글, link: 연결을 적는 앞부분
const names = ['가', '나', '다', '라', '마', '바'];
const reuse = ({rules = '', link = 'window.onbatangPresentation=', cues = "T.map(t=>({title:t+' 장',notes:'메모 '+t}))"} = {}) => base(`<h1 id="t" style="padding:200px"></h1><button id="next" onclick="go(at+1)">다음</button><script>
const T=${JSON.stringify(names)};let at=0,busy=false;const draw=()=>{document.getElementById('t').textContent=T[at];dispatchEvent(new Event('onbatang:change'))};
function go(n){${rules}n=Math.max(0,Math.min(5,n));if(n===at)return;at=n;draw()}
${link}{getState:()=>({index:at,total:6,title:T[at],notes:'메모 '+T[at],cues:${cues}}),go};draw();
addEventListener('keydown',e=>{const b={ArrowRight:1,ArrowLeft:-1}[e.key];if(b)go(at+b);if(e.key==='Home')go(0);if(e.key==='End')go(5)})</script>`);
const play = (order, hide = [], total = order.length) => ({id: 'all-play', css: {}, play: {total, order, hide}});
const memo = list => ({id: 'all-notes', css: {}, notes: {total: 6, list}});
/** 원본에 고친 목록을 넣은 저장본 */
const built = (page, html, list) => page.evaluate(async ([html, list]) => { const {openSource, tidy} = await import('/app/html-edit/source.js'); return openSource(html).build(list.map(tidy)); }, [html, list]);
const sample = (page, id) => page.evaluate(id => fetch(`/app/html-edit/samples/${id}.html`).then(r => r.text()), id);
/** 지금 화면에 보이는 장의 원래 번호. 연결은 감싸져 있으므로 화면에 나온 것을 보고 센다. */
const showing = doc => doc.evaluate(names => { const all = [...document.querySelectorAll('.scene')]; return all.length ? all.findIndex(n => n.classList.contains('on')) : names.indexOf(document.getElementById('t').textContent); }, names);
const chips = page => page.locator('.cv-hx-chips li').evaluateAll(all => all.map(n => [...n.querySelectorAll('.cv-hx-chip > *')].map(v => v.textContent).join(' ') + (n.classList.contains('on') ? ' <' : '')));
const chip = (page, i) => page.locator('.cv-hx-chips li').nth(i).locator('.cv-hx-chip');
const menu = async (page, i, name) => { await page.locator('.cv-hx-chips li').nth(i).locator('.cv-hx-more').click(); await page.locator('.cv-hx-menu').getByRole('button', {name}).click(); await soon(page); };
const soon = (page, ms = 150) => page.waitForTimeout(ms);
const button = (page, name) => page.getByRole('button', {name, exact: true}), number = page => page.locator('.cv-hx-page').textContent();

test('저장본은 글쇠, 단추, Home, End, 번호 어느 것으로 넘겨도 정한 차례로 간다', options, async t => {
  const {page, context, errors} = await start(t), decks = {'숫자로 본 우리 반': await sample(page, 'class-numbers'), '봄 숲 산책': await sample(page, 'spring-walk'), '다시 쓰는 발표': reuse()};
  for (const [name, html] of Object.entries(decks)) for (const [order, hide] of [[[0, 1, 3, 4, 2, 5], [5]], [[1, 0, 5, 2, 3, 4], []], [[2, 0, 1, 3, 4, 5], [0]]]) {
    const v = await alone(context, await built(page, html, [play(order, hide), memo({2: '새 메모'})])), l = order.filter(i => !hide.includes(i)), what = `${name} ${order}`; v.on('pageerror', e => errors.push(`${what} ${e}`));
    const press = async list => { const out = []; for (const k of list) { await v.keyboard.press(k); out.push(await showing(v)); } return out; };
    assert.equal(await showing(v), l[0], `${what} 처음`);
    assert.deepEqual(await press(Array(6).fill('ArrowRight')), [...l.slice(1), ...Array(7 - l.length).fill(l.at(-1))], `${what} 앞으로`);
    assert.deepEqual(await press(Array(6).fill('ArrowLeft')), [...l.slice(0, -1).reverse(), ...Array(7 - l.length).fill(l[0])], `${what} 뒤로`);
    assert.deepEqual(await press(['End', 'ArrowLeft', 'End', 'Home', 'ArrowRight', 'Home']), [l.at(-1), l.at(-2), l.at(-1), l[0], l[1], l[0]], `${what} Home 과 End`);
    // 발표의 단추. 원래 끝 장에서는 발표가 단추를 꺼 두므로 그 자리만 글쇠로 넘긴다
    const seen = []; for (let i = 1; i < l.length; i++) { if (await v.locator('#next').isEnabled() && await showing(v) !== 5) await v.locator('#next').click(); else await v.keyboard.press('ArrowRight'); seen.push(await showing(v)); } assert.deepEqual(seen, l.slice(1), `${what} 단추`);
    assert.deepEqual(await v.evaluate(() => { const out = [], a = window.onbatangPresentation; for (let i = 0; i < a.getState().total; i++) { a.go(i); const s = window.onbatangPresentation.getState(); out.push([s.index, s.total, s.notes === '새 메모', s.cues.length]); } return out; }), l.map((k, i) => [i, l.length, k === 2, name === '다시 쓰는 발표' ? l.length : 0]), `${what} 번호와 메모`);
    await v.close();
  }
  assert.deepEqual(errors, []);
});

test('장 수가 달라진 차례는 무시하고, 고치지 않은 연결은 그대로 두며, 모두 되돌리면 원본과 같다', options, async t => {
  const {page, context, errors} = await start(t), html = reuse(), run = async (source, list) => { const v = await alone(context, await built(page, source, list)); v.on('pageerror', e => errors.push(String(e))); return v; };
  const state = v => v.evaluate(() => { const s = window.onbatangPresentation.getState(); return [s.index, s.total, s.notes, s.cues[2]?.notes]; });
  const other = await run(html, [play([1, 0, 2, 3, 4]), memo({0: '덮은 메모'})]); assert.deepEqual([await showing(other), await state(other)], [0, [0, 6, '덮은 메모', '메모 다']], '차례는 무시하고 메모는 덮는다'); await other.keyboard.press('End'); assert.equal(await showing(other), 5);
  const same = await run(html, [{id: '1', css: {color: 'red'}}]); assert.equal(await same.evaluate(() => Object.getOwnPropertyDescriptor(window, 'onbatangPresentation').value !== undefined), true);
  assert.equal(await page.evaluate(async html => { const {openSource, tidy} = await import('/app/html-edit/source.js'), made = openSource(html).build([{id: 'all-play', css: {}, play: {total: 6, order: [1, 0, 2, 3, 4, 5], hide: [3]}}].map(tidy)), back = openSource(made).build([]), look = v => new DOMParser().parseFromString(v, 'text/html').documentElement.outerHTML; return look(back) === look(html); }, html), true);
  // 넘어가는 움직임 동안 go 를 받지 않는 발표도 정한 장에 닿고, 글을 적는 칸의 글쇠는 빼앗지 않는다
  const slow = await run(reuse({rules: 'if(busy)return;busy=true;setTimeout(()=>{busy=false},300);'}).replace('<button', '<input id="answer"><button'), [play([0, 2, 1, 3, 4, 5], [3])]); await soon(slow, 400);
  await slow.keyboard.press('ArrowRight'); await slow.waitForFunction(() => document.getElementById('t').textContent === '다', null, {timeout: 3000}); await soon(slow, 400);
  await slow.evaluate(() => window.onbatangPresentation.go(99)); assert.equal(await showing(slow), 5); await slow.locator('#answer').fill('답'); await slow.keyboard.press('ArrowLeft'); await slow.keyboard.press('Home'); assert.equal(await slow.locator('#answer').inputValue(), '답');
  // 부드럽게 밀려 가는 동안 지나는 장마다 알리는 발표: 지나는 장에서 되돌아가지 않는다
  const slide = await run(base(`<h1 id="t" style="padding:200px"></h1><script>const T=${JSON.stringify(names)};let at=0,run=0;const draw=()=>{document.getElementById('t').textContent=T[at];dispatchEvent(new Event('onbatang:change'))};
function go(n){clearInterval(run);run=setInterval(()=>{if(at===n){clearInterval(run);return}at+=at<n?1:-1;draw()},60)}window.onbatangPresentation={getState:()=>({index:at,total:6,title:T[at],notes:'',cues:[]}),go};draw();addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(at+1)})</script>`), [play([0, 4, 1, 2, 3, 5])]);
  await slide.keyboard.press('ArrowRight'); await soon(slide, 700); assert.equal(await showing(slide), 4); await slide.keyboard.press('ArrowRight'); await soon(slide, 700); assert.equal(await showing(slide), 1);
  // 화면을 통째로 다시 쓰는 발표(document.open)에서도 이어진다
  const open = await run(base(`<button id="b">들어가기</button><script>document.getElementById('b').onclick=()=>{document.open();document.write(${JSON.stringify(reuse()).replaceAll('</', '<\\/')});document.close()}</script>`), [play([1, 0, 5, 2, 3, 4], [2])]);
  await open.locator('#b').click(); await soon(open); const seen = [await showing(open)]; for (let i = 0; i < 5; i++) { await open.keyboard.press('ArrowRight'); seen.push(await showing(open)); } assert.deepEqual(seen, [1, 0, 5, 3, 4, 4]); assert.deepEqual(errors, []);
});

test('목록에서 눌러 가고, 숨기고, 끌어서 옮기고, 눌러 보기에서는 정한 차례로 넘어간다', options, async t => {
  const {page, doc, press, errors} = await setup(t, reuse()), toast = page.locator('#toast'), next = button(page, '다음 장'), prev = button(page, '이전 장');
  assert.deepEqual(await chips(page), ['1 가 장 <', '2 나 장', '3 다 장', '4 라 장', '5 마 장', '6 바 장']);
  await chip(page, 3).click(); await soon(page); assert.equal(await showing(doc), 3); assert.equal(await number(page), '4 / 6');
  await menu(page, 3, '발표에서 숨기기'); assert.deepEqual(await chips(page), ['1 가 장', '2 나 장', '3 다 장', '숨김 라 장 <', '4 마 장', '5 바 장']); assert.match(await toast.textContent(), /건너뛰어요.*원래 번호/); assert.equal(await number(page), '숨긴 장');
  // 이전과 다음은 숨긴 장을 건너뛰고, 목록에서 누르면 숨긴 장도 고칠 수 있게 열린다
  await next.click(); await soon(page); assert.equal(await showing(doc), 4); await prev.click(); await soon(page); assert.equal(await showing(doc), 2); assert.equal(await number(page), '3 / 5');
  await chip(page, 3).click(); await soon(page); assert.equal(await showing(doc), 3); await retype(page, async s => (await opened(page)).at(s), '#t', '고친 라'); assert.equal(await doc.locator('#t').textContent(), '고친 라');
  // 끌어서 옮긴다. 끌기는 눌러 가기로 이어지지 않는다
  const box = i => chip(page, i).boundingBox(), a = await box(5), b = await box(1); await drag(page, [a.x + 20, a.y + 15], [b.x + 4 - a.x - 20, 0]); await soon(page);
  assert.deepEqual(await chips(page), ['1 가 장', '2 바 장', '3 나 장', '4 다 장', '숨김 라 장 <', '5 마 장']); assert.equal(await doc.locator('#t').textContent(), '고친 라');
  // 글쇠와 메뉴로 옮긴다
  await chip(page, 1).focus(); await page.keyboard.press('Alt+ArrowLeft'); await soon(page); assert.equal((await chips(page))[0], '1 바 장'); assert.equal(await page.evaluate(() => document.activeElement.textContent), '1바 장'); await page.keyboard.press('Alt+ArrowRight'); await soon(page); assert.equal((await chips(page))[1], '2 바 장');
  await chip(page, 2).click(); await soon(page); await page.locator('.cv-hx-more').first().click(); await page.keyboard.press('Escape'); assert.equal(await page.locator('.cv-hx-menu').count(), 0); await menu(page, 2, '뒤로 옮기기'); assert.deepEqual((await chips(page)).slice(1, 4), ['2 바 장', '3 다 장', '4 나 장 <']);
  await button(page, '실행 취소').click(); await soon(page); assert.deepEqual((await chips(page)).slice(1, 4), ['2 바 장', '3 나 장 <', '4 다 장']);
  // 발표 화면을 누르고 화살표로 넘겨도 정한 차례다
  await press('body'); await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Escape'); await page.keyboard.press('ArrowLeft'); await soon(page); assert.equal(await showing(doc), 5); await page.keyboard.press('ArrowLeft'); await soon(page); assert.equal(await showing(doc), 0); await page.keyboard.press('ArrowLeft'); await soon(page); assert.equal(await showing(doc), 0); assert.equal(await prev.isDisabled(), true);
  // 눌러 보기: 숨긴 장을 보고 있었으면 다음 장이 열리고, 숨긴 장은 누를 수 없다
  await chip(page, 4).click(); await soon(page); await button(page, '눌러 보기').click(); await soon(page); assert.equal(await showing(doc), 4); assert.equal(await number(page), '5 / 5'); assert.equal(await chip(page, 4).isDisabled(), true); assert.equal(await page.locator('.cv-hx-more').count(), 0);
  const seen = []; await page.locator('.cv-hx-frame').focus(); for (let i = 0; i < 5; i++) { await page.keyboard.press('ArrowLeft'); await soon(page, 60); seen.push(await showing(doc)); } assert.deepEqual(seen, [2, 1, 5, 0, 0]); await next.click(); await soon(page); assert.equal(await showing(doc), 5); await chip(page, 3).click(); await soon(page); assert.equal(await showing(doc), 2);
  // 마지막 하나는 숨길 수 없고, 모두 제자리로 돌리면 고친 곳에서 빠진다
  await button(page, '고치기').click(); await soon(page); for (const i of [0, 1, 2, 5]) { await chip(page, i).click(); await soon(page); await menu(page, i, '발표에서 숨기기'); } await chip(page, 3).click(); await soon(page); await menu(page, 3, '발표에서 숨기기'); assert.match(await toast.textContent(), /마지막 남은/); assert.equal((await chips(page)).filter(v => !v.startsWith('숨김')).length, 1);
  await page.locator('.cv-hx-list li', {hasText: '장 차례와 숨기기'}).getByRole('button', {name: '되돌리기'}).click(); await soon(page); assert.deepEqual(await chips(page), ['1 가 장', '2 나 장', '3 다 장 <', '4 라 장', '5 마 장', '6 바 장']); assert.equal(await page.locator('.cv-hx-list li').count(), 1);
  await chip(page, 0).click(); await soon(page); await menu(page, 0, '뒤로 옮기기'); await menu(page, 1, '앞으로 옮기기'); assert.equal(await page.locator('.cv-hx-list li').count(), 1, '원래 차례로 돌아오면 적지 않는다');
  // 접기
  const height = () => page.locator('.cv-hx-foot').evaluate(n => n.offsetHeight); assert.equal(await height(), 44); await button(page, '접기').click(); assert.equal(await height(), 26); await button(page, '장 목록 펴기').click(); assert.equal(await height(), 44); assert.deepEqual(errors, []);
});

test('메모를 고치고, 고친 곳을 눌러 그 장으로 가고, 온바탕 발표 화면에서 번호와 메모가 맞다', options, async t => {
  const {page, context, errors} = await start(t); await pick(page, 'class-numbers'); const {doc, press} = await opened(page), field = page.locator('.cv-hx-panel textarea'), rows = page.locator('.cv-hx-list li span'); await soon(page);
  const first = await field.inputValue(); assert.match(first, /공 하나가/); await field.fill('새 인사말'); await field.pressSequentially('이에요'); await soon(page);
  // 메모를 적다가 장이 넘어가도 적던 장의 메모로 남는다
  await doc.evaluate(() => window.onbatangPresentation.go(3)); await soon(page); await field.pressSequentially('!'); await chip(page, 3).click(); await soon(page); assert.match(await field.inputValue(), /키는 모두의/); await field.fill(''); await soon(page);
  await chip(page, 0).click(); await soon(page); assert.equal(await field.inputValue(), '새 인사말이에요!'); await field.fill(first); await soon(page); await field.fill('새 인사말'); await soon(page); assert.deepEqual(await rows.allTextContents(), ['발표자 노트']);
  // 다른 장에서 고친 글을 목록에서 누르면 그 장으로 가서 고른다
  await chip(page, 4).click(); await soon(page, 500); await press('#top .title'); await page.keyboard.press('ArrowRight'); await soon(page); await page.keyboard.press('Escape'); await chip(page, 1).click(); await soon(page, 300);
  await page.locator('.cv-hx-go').first().click(); await page.locator('.cv-hx-picked').waitFor(); assert.equal(await showing(doc), 4); assert.equal(await page.locator('.cv-hx-list').count(), 0); await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Escape'); await soon(page);
  await chip(page, 5).click(); await soon(page); await menu(page, 5, '발표에서 숨기기'); await chip(page, 3).focus(); await page.keyboard.press('Alt+ArrowLeft'); await soon(page); await save(page); assert.match(await page.locator('#toast').textContent(), /저장했어요/); await page.waitForFunction(() => /방금 저장한 파일 안에는 숨긴 장도/.test(document.getElementById('toast').textContent), null, {timeout: 6000}); await leave(page);
  // 온바탕에서 발표한다
  await page.locator('.cv-item .cv-thumb').first().click(); await button(page, '발표').first().click(); const count = page.locator('.cv-show-count'), told = v => page.waitForFunction(v => document.querySelector('.cv-show-count')?.textContent === v, v); await told('1 / 5');
  const [notes] = await Promise.all([context.waitForEvent('page'), page.keyboard.press('s')]), said = () => notes.locator('.ost-p-notes').textContent(); await soon(page, 400); assert.equal(await said(), '새 인사말'); const show = page.frames().find(f => f !== page.mainFrame() && f.parentFrame()), seen = [await showing(show)];
  for (let i = 2; i <= 5; i++) { await page.keyboard.press('ArrowRight'); await told(`${i} / 5`); await soon(page, 80); seen.push(await showing(show)); if (seen.at(-1) === 3) assert.match(await said(), /노트가 없어요/, '비운 메모'); if (seen.at(-1) === 2) assert.match(await said(), /어느 달이/); }
  assert.deepEqual(seen, [0, 1, 3, 2, 4]); assert.equal(await count.textContent(), '5 / 5'); assert.deepEqual(errors, []);
});

test('고친 제목이 장 이름과 고친 곳에 보이고, 다른 장의 이름은 그대로다', options, async t => {
  const {page, errors} = await start(t), rows = page.locator('.cv-hx-list li span'), memoOf = () => page.locator('.cv-hx-group', {has: page.getByLabel(/^발표자 노트/)}).locator('p').textContent(); page.on('dialog', d => void d.accept());
  await pick(page, 'spring-walk'); let room = await opened(page); await soon(page, 600); assert.deepEqual((await chips(page)).slice(0, 2), ['1 봄 숲 산책 <', '2 오늘 걷는 길']);
  await retype(page, room.at, '#cover h1', '꽃길'); await page.keyboard.press('Escape'); await soon(page); assert.deepEqual((await chips(page)).slice(0, 2), ['1 꽃길 <', '2 오늘 걷는 길']); assert.equal(await memoOf(), '꽃길'); assert.deepEqual(await rows.allTextContents(), ['글: 꽃길']);
  // 다른 장에 가 있어도 고친 이름이고, 제목이 아닌 글은 이름을 바꾸지 않는다
  await chip(page, 1).click(); await soon(page, 700); assert.equal((await chips(page))[0], '1 꽃길'); await button(page, '실행 취소').click(); await soon(page); assert.equal((await chips(page))[0], '1 봄 숲 산책'); await button(page, '다시 실행').click(); await soon(page); assert.equal((await chips(page))[0], '1 꽃길'); await leave(page);
  // 제목이 두 줄로 나뉜 벡터 글이면 고친 줄만 바뀐다
  await pick(page, 'class-numbers'); room = await opened(page); await soon(page, 600); await room.press('.scene.on text.title'); await page.getByLabel('글 내용').fill('꽃으로 본'); await soon(page); assert.equal((await chips(page))[0], '1 꽃으로 본 우리 반 <');
  await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Escape'); await soon(page); assert.deepEqual(await rows.allTextContents(), ['글: 꽃으로 본']); assert.deepEqual(errors, []);
});

test('목록에서 다른 칸으로 가면 고른 것을 놓고, 장의 메뉴를 열면 알림이 메뉴를 가리지 않는다', options, async t => {
  const {page, errors} = await start(t); page.on('dialog', d => void d.accept());
  await pick(page, 'class-page'); let room = await opened(page); await soon(page, 600); await room.press('h1'); assert.equal(await page.locator('.cv-hx-picked').count(), 1);
  await chip(page, 4).click(); await soon(page, 300); assert.equal(await page.locator('.cv-hx-picked').count(), 0); await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Delete'); await soon(page); assert.equal(await page.locator('.cv-hx-list').count(), 0, '보이지 않는 것이 지워지지 않는다'); await leave(page);
  await pick(page, 'class-numbers'); room = await opened(page); await soon(page, 600); await menu(page, 0, '발표에서 숨기기'); assert.equal(await page.locator('#toast.show').count(), 1);
  await page.locator('.cv-hx-more').last().click(); assert.equal(await page.locator('.cv-hx-menu').count(), 1); assert.equal(await page.locator('#toast.show').count(), 0); assert.deepEqual(errors, []);
});

test('연결이 없는 발표와 길게 내려가는 쪽은 목록에서 눌러 가고, 쪽의 칸은 숨기고 다시 보인다', options, async t => {
  const slides = (rule = '') => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>body{margin:0;overflow:hidden;font-size:60px}.slide{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .2s;background:#fff}.slide.active{opacity:1;visibility:visible}</style></head><body>${names.map((n, i) => `<div class="slide${i ? '' : ' active'}"><h2>${n} 이야기</h2></div>`).join('')}<script>
let n=0;const all=[...document.querySelectorAll('.slide')];function go(to){to=Math.max(0,Math.min(5,to));${rule}all[n].classList.remove('active');all[n=to].classList.add('active')}addEventListener('keydown',e=>{const b={ArrowRight:1,ArrowLeft:-1}[e.key];if(b)go(n+b)})</script></body></html>`;
  const now = doc => doc.evaluate(() => [...document.querySelectorAll('.slide')].findIndex(n => n.classList.contains('active')));
  const {page, doc, errors} = await setup(t, slides('if(to>4)return;')); await soon(page, 600); assert.deepEqual(await chips(page), names.map((n, i) => `${i + 1} ${n} 이야기${i ? '' : ' <'}`)); assert.equal(await page.locator('.cv-hx-more').count(), 0); assert.equal(await page.getByRole('heading', {name: '발표자 노트'}).count(), 0);
  await chip(page, 4).click(); await page.waitForFunction(() => document.querySelector('.cv-hx-page').textContent === '5 / 6', null, {timeout: 5000}); assert.equal(await now(doc), 4); await chip(page, 2).click(); await page.waitForFunction(() => document.querySelector('.cv-hx-page').textContent === '3 / 6', null, {timeout: 5000}); assert.equal(await now(doc), 2);
  await chip(page, 5).click(); await page.waitForFunction(() => /넘어가지 못했어요/.test(document.getElementById('toast')?.textContent), null, {timeout: 6000}); assert.equal(await now(doc), 4); page.once('dialog', d => d.accept()); await leave(page);
  // 길게 내려가는 쪽
  await pick(page, 'class-page'); const call = await opened(page), long = call.doc, top = s => long.locator(s).evaluate(n => Math.round(n.getBoundingClientRect().top)); await soon(page, 600); assert.equal((await chips(page)).length, 7); assert.equal((await chips(page))[3], '4 우리 반 시간표');
  await chip(page, 3).click(); await soon(page, 300); assert.ok(Math.abs(await top('#week')) < 3); assert.match((await chips(page))[3], /<$/); await menu(page, 3, '숨기기'); assert.equal(await long.locator('#week').isVisible(), false); assert.equal((await chips(page))[3], '숨김 우리 반 시간표');
  await page.locator('.cv-hx-go', {hasText: '지운 것'}).click(); await page.locator('.cv-hx-picked').waitFor(); await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Escape'); await soon(page);
  await chip(page, 0).click(); await soon(page, 300); await menu(page, 3, '다시 보이기'); assert.equal(await long.locator('#week').isVisible(), true); assert.equal(await page.locator('.cv-hx-list').count(), 0, '다시 보이면 고친 곳에서도 빠진다');
  await chip(page, 6).click(); await soon(page, 300); await call.press('#call h2'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Escape'); await soon(page); await chip(page, 0).click(); await soon(page, 300); assert.ok(await top('#call h2') > 1500); await page.locator('.cv-hx-go').click(); await page.locator('.cv-hx-picked').waitFor(); assert.ok(await top('#call h2') < 800, '고친 곳을 누르면 그 자리로 내려간다'); assert.deepEqual(errors, []);
});

test('Reveal 발표와 var 로 적은 연결도 목록이 되고, 발표가 보낸 거짓 목록은 추린다', options, async t => {
  const reveal = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>body{margin:0;font-size:60px}section{display:none}.present{display:block;height:100vh}</style></head><body><div class="reveal"><div class="slides"><section class="present"><h2>처음</h2></section><section class="stack"><section><h2>위</h2></section><section><h2>아래</h2></section></section><section><h2>끝</h2></section></div></div><script>
window.Reveal={at:[0,0],getIndices(n){const top=[...document.querySelectorAll('.slides > section')],h=top.findIndex(s=>s.contains(n));return{h,v:[...top[h].children].indexOf(n)<0?0:Math.max(0,[...top[h].querySelectorAll('section')].indexOf(n))}},getCurrentSlide(){return document.querySelector('.present:not(.stack)')},slide(h,v){document.querySelectorAll('section').forEach(s=>s.classList.remove('present'));const s=document.querySelectorAll('.slides > section')[h],k=s.querySelectorAll('section')[v||0];s.classList.add('present');if(k)k.classList.add('present')},next(){},prev(){}}</script></body></html>`;
  const {page, doc, errors} = await setup(t, reveal); await soon(page, 600); assert.deepEqual(await chips(page), ['1 처음 <', '2 위', '3 아래', '4 끝']); await chip(page, 2).click(); await soon(page, 600); assert.equal(await doc.evaluate(() => Reveal.getCurrentSlide().textContent), '아래'); assert.equal((await chips(page))[2], '3 아래 <'); await leave(page);
  // 고치는 화면이 연 뒤에 감싸야 하는데 var 로 적은 연결은 접근자로 바꿀 수 없다
  await page.locator('[data-html-edit-input]').setInputFiles({name: '둘.html', mimeType: 'text/html', buffer: Buffer.from(reuse({link: 'var onbatangPresentation=', cues: '[]'}))}); const two = (await opened(page)).doc; await soon(page);
  assert.deepEqual((await chips(page)).slice(0, 2), ['1 1번째 장 <', '2 2번째 장']); await menu(page, 0, '뒤로 옮기기'); assert.deepEqual((await chips(page)).slice(0, 2), ['1 원래 2번째 장', '2 원래 1번째 장 <']);
  await button(page, '눌러 보기').click(); await page.locator('.cv-hx-frame').focus(); const seen = []; for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowLeft']) { await page.keyboard.press(k); await soon(page, 80); seen.push(await showing(two)); } assert.deepEqual(seen, [2, 0, 1]);
  await button(page, '고치기').click(); await soon(page); 
  const channel = await two.evaluate(() => [...document.scripts].map(n => /,"([\w-]{36})",\[function htmlEdit/.exec(n.textContent)?.[1]).find(Boolean)), forge = async data => { await two.evaluate(([channel, data]) => parent.postMessage({channel, ...data}, '*'), [channel, data]); await soon(page); };
  await forge({type: 'deck', deck: null, slides: {kind: 'scroll', at: 99, list: [{key: 'all-play', title: 1}, {key: '1', title: '<b>가짜</b>'}, {key: '1', title: '겹침'}, {key: '2', title: 'x'.repeat(500)}, null]}}); assert.deepEqual((await chips(page)).map(v => v.slice(0, 20)), ['1 <b>가짜</b> <', `2 ${'x'.repeat(18)}`]); assert.equal(await page.locator('.cv-hx-chips b b').count(), 0);
  await forge({type: 'deck', deck: null, slides: {kind: 'toString', list: 5}}); assert.equal(await page.locator('.cv-hx-foot').evaluate(n => n.offsetHeight), 0); await forge({type: 'missed'}); await forge({type: 'key', key: 'next'}); assert.deepEqual(errors, []);
});
