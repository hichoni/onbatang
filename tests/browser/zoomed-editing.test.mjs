// 실제로 확대한 화면(app/canvas-view.js)에서 맞춤선 · 숫자 칸 · 파일 놓기 · 긴 글 붙여넣기가 맞춤 크기와 똑같이 되는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {openTool} from './open-tool.mjs';
import {setup, options, stageBox, near, zoomText, settle, persisted, unchanged, at, rects, meets} from './canvas-view-setup.mjs';

const SHAPE = 1, ROUND = 2;                       // canvas-view-setup 의 조각 차례: 글 · 네모(25,60 18×24) · 동그라미(48,78 10×16) · 사진
const piece = (page, n) => page.locator('.cv-canvas .fe-card .fi').nth(n);
const zoomTo = async (page, times) => { for (let i = 0; i < times; i++) await page.getByRole('button', {name: '크게 보기', exact: true}).click(); await settle(page); };
const lines = page => page.locator('.cv-canvas .fe-line').count();
const first = r => r.slides[0].items;
const dropPicture = (page, x, y) => page.evaluate(async ([x, y]) => {
  const c = document.createElement('canvas'); c.width = 300; c.height = 200; const p = c.getContext('2d'); p.fillStyle = '#36c'; p.fillRect(0, 0, 300, 200);
  const file = new File([await new Promise(done => c.toBlob(done))], '사진.png', {type: 'image/png'});
  for (const type of ['dragenter', 'dragover', 'drop']) {
    const dataTransfer = new DataTransfer(); dataTransfer.items.add(file);
    document.elementFromPoint(x, y).dispatchEvent(new DragEvent(type, {bubbles: true, cancelable: true, dataTransfer, clientX: x, clientY: y}));
  }
}, [x, y]);
const middle = async (page, n) => { const b = await piece(page, n).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

test('확대한 채 끌어도 맞춤선은 화면에서 6px 안일 때 붙고, 끝나면 사라진다', options, async t => {
  const {page, errors, saved, shot} = await setup(t);
  for (const times of [0, 3]) {
    await page.getByRole('button', {name: '화면에 맞추기'}).click();
    await zoomTo(page, times);
    const zoom = await zoomText(page);
    await piece(page, ROUND).scrollIntoViewIfNeeded();
    const [x, y] = await middle(page, ROUND), s = await stageBox(page);
    // 동그라미의 가운데를 네모의 가운데(60%)보다 4px 아래까지 끈다
    const target = s.y + s.h * .6 + 4;
    await page.mouse.move(x, y); await page.mouse.down();
    await page.mouse.move(x + 12, y - 12); await page.mouse.move(x + 23, target, {steps: 5});
    assert.ok(await lines(page) > 0, `${zoom}: 선이 보인다`);
    await shot('zoom-guides-' + times);
    await page.mouse.up();
    assert.equal(await lines(page), 0, `${zoom}: 놓으면 선이 없다`);
    const now = await persisted(page, saved, r => Math.abs(first(r)[ROUND].y - 60) < .06);
    near(first(now)[ROUND].x, 48 + 23 / s.w * 100, 1.2, `${zoom}: 옆으로는 끈 만큼`);
    await page.locator('.cv-work-head').getByRole('button', {name: '실행 취소', exact: true}).click();
    await persisted(page, saved, r => first(r)[ROUND].y === 78);
  }
  assert.deepEqual(errors, []);
});

test('맞춤선이 보이는 채로 두 손가락을 대면 조각과 선이 함께 물러난다', options, async t => {
  const {page, ctx, errors, saved} = await setup(t, {width: 1180, height: 820, hasTouch: true, isMobile: true});
  const cdp = await ctx.newCDPSession(page), original = (await saved()).slides;
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([x, y], id) => ({x, y, id}))});
  const [x, y] = await middle(page, ROUND), s = await stageBox(page), target = s.y + s.h * .6 + 2;
  await touch('touchStart', [x, y]);
  for (let i = 1; i <= 6; i++) await touch('touchMove', [x + i, y + (target - y) * i / 6]);
  assert.ok(await lines(page) > 0);
  await touch('touchStart', [x + 6, target], [x + 80, target]); await settle(page);
  assert.equal(await lines(page), 0);
  assert.equal(await page.locator('.fe-stage.fe-moving').count(), 0);
  await touch('touchEnd');
  near((await middle(page, ROUND))[1], y, .6, '제자리');
  await page.waitForTimeout(700);                    // 저장이 돈 뒤에 본다
  unchanged((await saved()).slides, original);
  assert.deepEqual(errors, []);
});

test('끄는 사이에 저장이 돌았어도 두 손가락을 대면 처음 자리로 다시 저장된다', options, async t => {
  const {page, ctx, errors, saved} = await setup(t, {width: 1180, height: 820, hasTouch: true, isMobile: true});
  const cdp = await ctx.newCDPSession(page), touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([x, y], id) => ({x, y, id}))});
  // 바로 앞에서 고쳐 저장이 예약된 채로 끌기 시작한다
  await piece(page, SHAPE).tap(); await page.locator('.cv-canvas .fe-stage').focus(); await page.keyboard.press('ArrowRight');
  const [x, y] = await middle(page, ROUND);
  await touch('touchStart', [x, y]);
  for (let i = 1; i <= 6; i++) await touch('touchMove', [x + i * 10, y - i * 4]);
  await persisted(page, saved, r => first(r)[ROUND].x > 49);
  await touch('touchStart', [x + 60, y - 24], [x + 130, y - 24]);
  await touch('touchEnd');
  await persisted(page, saved, r => first(r)[ROUND].x === 48 && first(r)[ROUND].y === 78);
  assert.deepEqual(errors, []);
});

test('확대해서 밀어 둔 화면에 놓은 그림은 놓은 자리에 들어간다', options, async t => {
  const {page, errors, saved} = await setup(t);
  await openTool(page, 'text');
  await zoomTo(page, 4);
  const s = await stageBox(page), {canvas} = await rects(page), x = canvas.x + canvas.w * .4, y = canvas.y + canvas.h * .4;
  const want = [(x - s.x) / s.w * 100, (y - s.y) / s.h * 100];
  await dropPicture(page, x, y);
  const now = await persisted(page, saved, r => first(r).filter(i => i.t === 'image').length === 2), put = first(now).at(-1);
  near(put.x, want[0], .6, '가로'); near(put.y, want[1], .6, '세로');
  assert.equal(await page.locator('.fe-tabbody').isVisible(), true, '도구 칸은 그대로 열려 있다');
  // 장이 밑으로 들어간 도구 칸 위에 놓으면 가려진 곳이 아니라 보이는 곳의 가운데에 들어간다
  const {shelf, canvas: desk} = await rects(page), z = await stageBox(page);
  assert.ok(z.x < shelf.right - 40, '장이 도구 칸 밑까지 커져 있다');
  await dropPicture(page, shelf.x + shelf.w / 2, shelf.y + shelf.h * .8);
  const both = await persisted(page, saved, r => first(r).filter(i => i.t === 'image').length === 3), last = first(both).at(-1);
  near(last.x, (desk.x + desk.w / 2 - z.x) / z.w * 100, 3.5, '보이는 곳의 가운데');
  assert.deepEqual(errors, []);
});

test('도구 칸을 연 채 확대해서 숫자로 옮겨도 장은 움직이지 않는다', options, async t => {
  const {page, errors, saved, shot} = await setup(t);
  await openTool(page, 'element');
  await zoomTo(page, 2);
  const before = await stageBox(page);
  await piece(page, SHAPE).click();
  await page.locator('.cv-properties').getByRole('button', {name: /위치/}).first().click();
  const field = page.locator('.fe-frame-input[data-frame="x"]');
  await field.fill('30'); await field.press('Enter');
  await persisted(page, saved, r => Math.abs(first(r)[SHAPE].x - 39) < .06);      // 왼쪽 끝 30 + 너비의 절반 9
  assert.deepEqual(await stageBox(page), before, '장은 움직이지 않는다');
  const {shelf, props, stage} = await rects(page);
  assert.ok(shelf && !meets(shelf, props) && stage);
  await shot('zoom-numbers');
  // 숫자 칸에 초점이 있어도 확대 글쇠는 장을 키운다
  assert.equal(await field.evaluate(n => n === document.activeElement), true);
  const was = await zoomText(page);
  await page.keyboard.press('Control+0'); assert.equal(await zoomText(page), '100%');
  await page.keyboard.press('Control+Equal'); assert.notEqual(await zoomText(page), '100%');
  assert.notEqual(was, '100%');
  // 숫자를 적는 중에 사진이 다 올라와도 적던 값이 사라지지 않는다
  await field.fill('4');
  await dropPicture(page, ...await (async () => { const {canvas: c} = await rects(page); return [c.x + c.w / 2, c.y + c.h / 2]; })());
  await page.waitForTimeout(900);
  assert.equal(await field.inputValue(), '4');
  await field.pressSequentially('0'); await field.press('Enter');
  const done = await persisted(page, saved, r => first(r).length === 5);
  near(first(done)[SHAPE].x, 49, .06, '적던 숫자');
  assert.deepEqual(errors, []);
});

test('확대한 채 긴 글을 붙여 넣으면 장 안에 다 들어가고 처음이 보인다', options, async t => {
  const {page, errors, saved} = await setup(t);
  await zoomTo(page, 3);
  const long = Array.from({length: 40}, (_, i) => `${i + 1}번째 문장은 끝까지 남아 있어야 해요.`).join(' ');
  const s = await stageBox(page);
  await page.mouse.click(...at(s, .5, .4));
  await page.locator('.cv-canvas .fe-stage').focus();
  await page.evaluate(value => { const d = new DataTransfer(); d.setData('text/plain', value); document.querySelector('.cv-canvas .fe-stage').dispatchEvent(new ClipboardEvent('paste', {clipboardData: d, bubbles: true, cancelable: true})); }, long);
  const now = await persisted(page, saved, r => first(r).length === 5);
  assert.equal(first(now).at(-1).text, long);
  const node = await piece(page, 4).boundingBox(), stage = await stageBox(page);
  assert.ok(node.y >= stage.y - 1 && node.y + node.height <= stage.y + stage.h + 1, '장 안에 있다');
  assert.deepEqual(errors, []);
});
