// HTML 고치기를 손가락으로 쓰는 기기에서(브라우저): 고르기, 두 번 눌러 치기, 끌기, 밀어 내리기, 두 손가락, 도형 넣기, 저장, 임시 저장.
// 엣지에는 진짜 손가락 신호를 보내고(CDP), WebKit 에는 누르는 신호만 보낼 수 있어 고르기와 치기까지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {base, opened, openLong, options, pick, start, stored, words} from './html-edit-kit.mjs';

const wait = (page, ms = 250) => page.waitForTimeout(ms), button = (page, name) => page.getByRole('button', {name, exact: true}), picked = async page => (await page.locator('.cv-hx-picked b').count()) ? page.locator('.cv-hx-picked b').textContent() : '', typing = page => page.locator('.cv-hx.typing').count();
/** 손가락 하나로 누르기, 두 번 누르기(바쁜 컴퓨터에서 두 번의 사이가 벌어지면 다시 누른다), 단추 누르기 */
const hand = page => { const tap = async (x, y) => { await page.touchscreen.tap(x, y); await wait(page, 60); }; return {tap, twice: async (x, y) => { for (let i = 0; i < 5 && !await typing(page); i++) { await Promise.all([page.touchscreen.tap(x, y), page.touchscreen.tap(x, y)]); await wait(page, 500); } }, push: async (locator, ms = 300) => { await locator.tap(); await wait(page, ms); }}; };
/** 손가락을 대고 움직이고 떼기(엣지). 점의 목록 하나가 한 순간이다. */
const slide = async (page, context, ...frames) => { const cdp = await context.newCDPSession(page), send = (type, points) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([x, y], id) => ({x, y, id}))}); let count = 0; for (const f of frames) { await send(f.length > count ? 'touchStart' : 'touchMove', f); count = f.length; await wait(page, 16); } await send('touchEnd', []); await cdp.detach(); await wait(page, 350); };
const line = (from, to, steps = 8) => Array.from({length: steps + 1}, (_, i) => [[from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps]]);
const edited = page => button(page, '실행 취소').isEnabled();

test('태블릿에서 예시를 열어 두 번 눌러 고치고, 끌어 옮기고, 키우고, 도형을 넣어 저장한다', options, async t => {
  const {page, context, errors} = await start(t, {width: 1024, height: 768}, {finger: true}), {tap, twice, push} = hand(page); await pick(page, 'spring-walk'); const {doc, at} = await opened(page), mid = async (s, x = 0.5, y = 0.5) => { const r = await at(s); return [r.x + r.w * x, r.y + r.h * y]; }; await wait(page, 1500);
  await tap(...await mid('#cover h1', 0.22, 0.4)); await wait(page); assert.equal(await picked(page), '글'); assert.equal(await typing(page), 0, '한 번 누르면 고르기만 한다');
  await twice(...await mid('#cover .where')); assert.equal(await typing(page), 1); await page.keyboard.press('Control+a'); await page.keyboard.type('새솔초 3학년'); await tap(...await mid('#cover .when')); await wait(page); assert.equal(await words(doc, '#cover .where'), '새솔초 3학년'); assert.equal(await typing(page), 0);
  // 고르지 않은 것도 바로 끌린다
  const from = await at('#cover .where'), p = await mid('#cover .where'); await slide(page, context, ...line(p, [p[0] + 60, p[1] + 40])); const to = await at('#cover .where'); assert.ok(Math.abs(to.x - from.x - 60) < 9 && Math.abs(to.y - from.y - 40) < 9, `${to.x - from.x} ${to.y - from.y}`);
  await slide(page, context, ...line([to.x + to.w + 10, to.y + to.h + 10], [to.x + to.w + 50, to.y + to.h + 30])); assert.ok((await at('#cover .where')).w > to.w + 15);
  await push(button(page, '도형 넣기')); await push(page.locator('.cv-hx-shapes [data-shape="rect"]')); await twice(...await mid('[data-onba-shape="rect"]')); assert.equal(await typing(page), 1); await page.keyboard.type('같이 걸어요'); await tap(...await mid('#cover .when')); await wait(page);
  await push(button(page, '저장'), 700); const html = (await stored(page))[0]; for (const v of ['새솔초 3학년', '같이 걸어요']) assert.ok(html.includes(v), v); assert.deepEqual(errors, []);
});

const long = base(`<style>section{height:700px;padding:40px}#box{width:300px;height:200px;background:#e33}</style><section><h1 id="a">봄 소식</h1><p id="b">월요일에 만나요</p><div id="box"></div></section>${'<section><p>다음 이야기를 천천히 읽어 보세요</p></section>'.repeat(4)}`);
test('손가락으로 긴 쪽을 밀어 내려도 고르거나 옮기지 않고, 고른 것만 끌린다. 두 손가락으로 벌리면 아무것도 옮기지 않는다', options, async t => {
  const {page, context, errors} = await start(t, {width: 1024, height: 768}, {finger: true}), {tap, twice} = hand(page), {doc, at} = await openLong(page, long), top = () => doc.evaluate(() => scrollY), b = await at('#b');
  await slide(page, context, ...line([b.x + 60, b.y + b.h / 2], [b.x + 60, b.y + b.h / 2 - 90])); await wait(page, 500); assert.ok(await top() > 60, `${await top()}`); assert.equal(await picked(page), ''); assert.equal(await edited(page), false);
  await doc.evaluate(() => scrollTo(0, 0)); await wait(page); const r = await at('#box'), c = [r.x + r.w / 2, r.y + r.h / 2]; await tap(...c); await wait(page); assert.equal(await picked(page), '칸');
  await slide(page, context, ...line(c, [c[0] + 80, c[1]])); const moved = await at('#box'); assert.ok(Math.abs(moved.x - r.x - 80) < 9, `${moved.x - r.x}`); assert.equal(await top(), 0); await page.keyboard.press('Control+z'); await wait(page); assert.equal((await at('#box')).x, r.x);
  // 한 손가락이 고른 것을 끌던 중에 다른 손가락이 닿으면 제자리로 돌아간다
  await slide(page, context, [c], [[c[0] + 15, c[1]]], [[c[0] + 30, c[1]]], [[c[0] + 30, c[1]], [c[0] + 150, c[1] + 60]], [[c[0] + 10, c[1]], [c[0] + 190, c[1] + 90]]); assert.equal((await at('#box')).x, r.x); assert.equal(await edited(page), false);
  await doc.evaluate(() => scrollTo(0, 0)); await wait(page, 500); const a = await at('#a'); await twice(a.x + 30, a.y + a.h / 2); assert.equal(await typing(page), 1); await page.keyboard.press('Control+a'); await page.keyboard.type('여름 소식'); await page.keyboard.press('Escape'); await wait(page); assert.equal(await words(doc, '#a'), '여름 소식'); assert.deepEqual(errors, []);
});

test('WebKit 의 세워 든 태블릿에서도 눌러 고르고 두 번 눌러 고치며, 임시 저장이 남아 이어서 고친다', options, async t => {
  let made; try { made = await start(t, {width: 768, height: 1024}, {finger: true, safari: true}); } catch (error) { if (!/Executable doesn't exist|launch/.test(String(error))) throw error; t.skip(`WebKit 을 열지 못했습니다: ${String(error).split('\n')[0]}`); return; }
  const {page, errors} = made, {tap, twice, push} = hand(page); page.on('dialog', d => void d.accept()); await push(page.locator('[data-home-menu="import"] > summary')); await push(page.locator('[data-html-edit-open]')); await push(page.locator('[data-html-sample="spring-walk"]')); let {doc, at} = await opened(page); await wait(page, 1500);
  const mid = async (s, x = 0.5, y = 0.5) => { const r = await at(s); return [r.x + r.w * x, r.y + r.h * y]; };
  await tap(...await mid('#cover .where')); await wait(page); assert.match(await page.locator('.cv-hx-picked').innerText(), /새솔초등학교 3학년/, '큰 제목의 빈 자리에 덮인 작은 글이 골라진다'); await wait(page, 400);
  assert.equal(await doc.evaluate(() => { const s = getComputedStyle(document.querySelector('onba-edit-ui')); return Math.round(s.getPropertyValue('--h') / s.getPropertyValue('--u') * 100) / 100; }), 1.5, '손잡이만 크고 선은 굵어지지 않는다(굵으면 작은 글을 가린다)');
  await twice(...await mid('#cover .where')); assert.equal(await typing(page), 1); await page.keyboard.press('Control+a'); await page.keyboard.type('새솔초 3학년'); await tap(...await mid('#cover .when')); await wait(page); assert.equal(await words(doc, '#cover .where'), '새솔초 3학년');
  await push(button(page, '도형 넣기')); await push(page.locator('.cv-hx-shapes [data-shape="star"]')); assert.equal(await doc.locator('[data-onba-shape="star"]').count(), 1); await wait(page, 1200); assert.doesNotMatch(await page.locator('.cv-hx-state').innerText(), /임시 저장 안 됨/);
  await page.reload(); await page.waitForFunction(() => window.ready); await push(page.locator('[data-home-menu="import"] > summary')); await push(page.locator('[data-html-edit-open]'), 700); await push(page.getByRole('button', {name: '이어서 하기'})); ({doc, at} = await opened(page)); await wait(page, 800); assert.equal(await words(doc, '#cover .where'), '새솔초 3학년'); assert.equal(await doc.locator('[data-onba-shape="star"]').count(), 1);
  await push(button(page, '저장'), 900); assert.match((await stored(page))[0], /새솔초 3학년/); assert.deepEqual(errors, []);
});
