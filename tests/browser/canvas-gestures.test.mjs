// 두 손가락 · 스페이스 끌기 · 자르는 중의 확대(app/canvas-view.js)와 도구 칸이 가리는 곳(app/editor-workspace.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {openTool} from './open-tool.mjs';
import {setup, options, base, rects, stageBox, near, zoomText, settle, persisted, unchanged} from './canvas-view-setup.mjs';

test('두 손가락: 조각 위에서 벌려도 조각은 제자리에 있고 화면만 커진다', options, async t => {
  for (const [width, height] of [[390, 844], [820, 1180], [1180, 820]]) {
    const {page, ctx, errors, saved, shot} = await setup(t, {width, height, hasTouch: true, isMobile: true, deviceScaleFactor: 2});
    const cdp = await ctx.newCDPSession(page), original = (await saved()).slides;
    const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([x, y], id) => ({x, y, id}))});
    const shape = await page.locator('.cv-canvas .fi-shape').first().boundingBox(), fit = await stageBox(page);
    const [x, y] = [shape.x + shape.width / 2, shape.y + shape.height / 2];
    // 첫 손가락이 이미 조각을 끌고 있을 때 둘째 손가락이 닿는다
    await touch('touchStart', [x, y]);
    for (let i = 1; i <= 5; i++) await touch('touchMove', [x + i * 4, y]);
    const dragged = await page.locator('.cv-canvas .fi-shape').first().boundingBox();
    assert.ok(dragged.x > shape.x + 8, '한 손가락은 조각을 끈다');
    await touch('touchStart', [x + 20, y], [x + 60, y]);
    await settle(page);
    const back = await page.locator('.cv-canvas .fi-shape').first().boundingBox();
    near(back.x, shape.x, .6, `${width}: 조각이 제자리로`);
    for (let i = 1; i <= 10; i++) await touch('touchMove', [x + 20 - i * 3, y], [x + 60 + i * 3, y]);
    await settle(page);
    assert.equal(await zoomText(page), '250%');
    const now = await stageBox(page), mid = x + 40;
    near((mid - now.x) / now.w, (mid - fit.x) / fit.w, .01, '두 손가락의 가운데가 기준');
    // 두 손가락을 함께 밀면 화면이 간다
    await touch('touchMove', [x - 10 + 30, y + 24], [x + 90 + 30, y + 24]); await settle(page);
    near((await stageBox(page)).y, now.y + 24, 1.5, '함께 밀기');
    await shot('pinch-' + width);
    await touch('touchEnd');
    await page.waitForTimeout(700);                  // 저장이 돈 뒤에 본다
    unchanged((await saved()).slides, original);
    assert.equal(await page.locator('.cv-work-head').getByRole('button', {name: '실행 취소', exact: true}).isDisabled(), true, '되돌릴 것도 남기지 않는다');
    assert.equal(await page.evaluate(() => window.visualViewport.scale), 1, '페이지 전체는 커지지 않는다');
    // 확대한 뒤 한 손가락으로 조각을 끌 수 있고, 빈 곳을 밀면 화면이 간다
    await page.getByRole('button', {name: '화면에 맞추기'}).tap();
    assert.equal(await zoomText(page), '100%');
    assert.deepEqual(await stageBox(page), fit);
    await page.getByRole('button', {name: '크게 보기'}).tap(); await page.getByRole('button', {name: '크게 보기'}).tap();
    const wide = await stageBox(page), {canvas} = await rects(page);
    const blank = await page.evaluate(() => { const c = document.querySelector('.cv-canvas').getBoundingClientRect(); for (let y = c.top + 60; y < c.bottom - 60; y += 12) for (let x = c.left + 60; x < c.right - 60; x += 12) { const n = document.elementFromPoint(x, y); if (n?.closest('.fe-card') && !n.closest('.fi')) return [x, y]; } });
    assert.ok(blank && canvas.w);
    await touch('touchStart', blank);
    for (let i = 1; i <= 4; i++) await touch('touchMove', [blank[0] - i * 10, blank[1]]);
    await touch('touchEnd'); await settle(page);
    assert.ok((await stageBox(page)).x < wide.x - 15, '빈 곳을 밀면 화면이 간다');
    unchanged((await saved()).slides, original);
    assert.deepEqual(errors, []);
  }
});

test('같이 고치는 사람의 테두리는 확대해도 그 조각에 맞는다', options, async t => {
  const {page, origin} = await setup(t, {name: ''});
  await page.goto(origin + '/blank.html');
  const gap = await page.evaluate(async base => {
    const [{createEditor}, {bindCanvasView}] = await Promise.all([import(base + '/src/index.js'), import(base + '/app/canvas-view.js')]);
    document.body.innerHTML = '<div class="cv-app cv-page-workspace" style="--cv-aspect:1.7778"><section class="cv-work" style="height:600px"><div class="cv-canvas"></div></section></div>';
    const canvas = document.querySelector('.cv-canvas');
    const editor = createEditor({design: {bg: '#ffffff', items: [{id: 'eother0001', t: 'shape', shape: 'rect', x: 40, y: 40, w: 20, h: 20, color: '#336655'}]}});
    const view = bindCanvasView({canvas, stage: editor.stage, cancelGesture: editor.cancelGesture});
    editor.markOthers([{id: 'eother0001', name: '모둠원', color: '#e8590c'}]);
    const frame = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 30))));
    const out = [];
    for (const zoom of [1, 2, 0.5]) {
      view.setZoom(zoom); await frame();
      const a = document.querySelector('.fe-other').getBoundingClientRect(), b = document.querySelector('.fe-card .fi').getBoundingClientRect();
      out.push([zoom, b.width, Math.max(...['left', 'top', 'right', 'bottom'].map(side => Math.abs(a[side] - b[side])))]);
    }
    return out;
  }, base);
  for (const [zoom, width, off] of gap) assert.ok(width > 0 && off < 1.5, `${zoom}배: ${off}`);
  near(gap[1][1], gap[0][1] * 2, 2, '두 배');
});

const mid = b => [b.x + b.width / 2, b.y + b.height / 2];
const items = page => page.locator('.cv-canvas .fe-card .fi');
const button = (page, name) => page.getByRole('button', {name, exact: true});
const touching = async (ctx, page) => { const cdp = await ctx.newCDPSession(page); return (type, ...points) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([x, y, id]) => ({x, y, id}))}); };

test('단추를 마우스로 누른 뒤에도 스페이스+끌기는 조각이 아니라 화면을 옮긴다', options, async t => {
  const {page, errors, saved} = await setup(t);
  const original = JSON.stringify((await saved()).slides);
  const label = () => page.locator('.cv-canvas-label').textContent();
  const steps = {
    '크게 보기': () => button(page, '크게 보기').click(),
    '다음 장으로': () => page.locator('.cv-page-steps').getByRole('button', {name: '다음 장으로'}).click(),
    '장 목록': () => page.locator('.cv-slide[data-slide="1"]').click(),
    '도구 이름': () => openTool(page, 'text'),
  };
  for (const [name, press] of Object.entries(steps)) {
    await press();
    await page.keyboard.press('Control+0');
    for (let i = 0; i < 3; i++) await page.keyboard.press('Control+Equal');
    await settle(page);
    const before = await stageBox(page), style = await items(page).nth(1).getAttribute('style'), where = await label(), zoom = await zoomText(page);
    const {canvas} = await rects(page), shape = await items(page).nth(1).boundingBox();
    const from = [Math.max(canvas.x + 30, shape.x + shape.width - 20), Math.min(canvas.bottom - 40, shape.y + shape.height / 2)];
    assert.ok(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.fi'), from), name + ': 조각 위에서 누른다');
    // 먼저 스페이스를 누르고(마우스는 아직 단추 위) 조각 위로 가서 끈다
    await page.keyboard.down('Space');
    assert.equal(await page.locator('.cv-canvas.cv-hand').count(), 1, name);
    await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(from[0] + 60, from[1] - 30, {steps: 5}); await page.mouse.up();
    await page.keyboard.up('Space'); await settle(page);
    const after = await stageBox(page);
    assert.deepEqual([after.x - before.x, after.y - before.y], [60, -30], name + ': 화면이 갔다');
    assert.equal(await items(page).nth(1).getAttribute('style'), style, name + ': 조각은 그대로');
    assert.deepEqual([await label(), await zoomText(page)], [where, zoom], name + ': 스페이스를 떼어도 단추가 눌리지 않는다');
    // 마우스가 작업대 위에 있으면 끌지 않고 눌렀다 떼어도 단추가 다시 눌리지 않는다
    await page.keyboard.press('Space'); await settle(page);
    assert.deepEqual([await label(), await zoomText(page)], [where, zoom], name);
  }
  await page.waitForTimeout(900);
  assert.equal(JSON.stringify((await saved()).slides), original);
  // Tab 으로 간 단추에서는 스페이스가 누르기다
  await page.keyboard.press('Control+0');
  await button(page, '작게 보기').focus(); await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), '크게 보기');
  await page.keyboard.press('Space');
  assert.equal(await zoomText(page), '125%');
  // 글을 고치다 크기 단추를 눌러도 이어 쓴다
  await page.keyboard.press('Control+0');
  await items(page).first().dblclick(); await page.keyboard.press('End');
  await button(page, '크게 보기').click(); await page.keyboard.type(' 이어 쓰기');
  assert.match(await page.locator('.cv-canvas .fi-text.editing').innerText(), /이어\s쓰기/);
  assert.deepEqual(errors, []);
});

test('자르는 동안 크기 단추 · 두 손가락으로 확대해도 자르기가 이어진다', options, async t => {
  const handles = page => page.locator('.fe-crop-handle').count();
  {
    const {page, errors, saved} = await setup(t);
    const crop = async () => (await saved()).slides[0].items[3].crop;
    await page.mouse.dblclick(...mid(await items(page).nth(3).boundingBox()));
    const edge = page.locator('.fe-crop-handle[data-corner=e]'); await edge.waitFor();
    const from = mid(await edge.boundingBox());
    await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(from[0] - 60, from[1], {steps: 5}); await page.mouse.up();
    await button(page, '크게 보기').click(); await button(page, '크게 보기').click(); await button(page, '작게 보기').click();
    assert.equal(await zoomText(page), '125%');
    await button(page, '화면에 맞추기').click();
    assert.equal(await handles(page), 8, '자르기가 이어진다');
    assert.equal(await crop(), undefined, '아직 적용하지 않았다');
    const canvas = await page.locator('.cv-canvas').boundingBox();
    await page.mouse.click(canvas.x + 12, canvas.y + 12);
    assert.equal(await handles(page), 0, '사진 밖을 누르면 적용');
    await persisted(page, saved, r => r.slides[0].items[3].crop?.w < .95);
    assert.deepEqual(errors, []);
  }
  const {page, ctx, errors, saved} = await setup(t, {width: 1180, height: 820, hasTouch: true, isMobile: true});
  const touch = await touching(ctx, page), original = JSON.stringify((await saved()).slides);
  const photo = await items(page).nth(3).boundingBox();
  await page.touchscreen.tap(...mid(photo)); await page.waitForTimeout(400); await page.touchscreen.tap(...mid(photo));
  await page.locator('.fe-crop-handle').first().waitFor();
  const [x, y] = [photo.x - 60, photo.y + photo.height / 2];
  await touch('touchStart', [x, y, 0]); await touch('touchStart', [x, y, 0], [x + 140, y, 1]);
  await touch('touchMove', [x - 30, y, 0], [x + 190, y, 1]); await touch('touchEnd'); await settle(page);
  assert.equal(await zoomText(page), '157%');
  assert.equal(await handles(page), 8, '첫 손가락이 사진 밖에 닿아도 자르기가 이어진다');
  // 확대한 채 사진 밖을 한 손가락으로 밀면 화면만 간다
  const {canvas} = await rects(page), before = await stageBox(page), blank = [canvas.x + 60, canvas.y + 60];
  await touch('touchStart', [...blank, 0]); for (let i = 1; i <= 5; i++) await touch('touchMove', [blank[0] + i * 10, blank[1], 0]);
  await touch('touchEnd'); await settle(page);
  assert.ok((await stageBox(page)).x > before.x + 15);
  assert.equal(await handles(page), 8);
  assert.equal(JSON.stringify((await saved()).slides), original);
  await page.touchscreen.tap(...blank);
  assert.equal(await handles(page), 0, '그대로 눌렀다 떼면 적용');
  assert.deepEqual(errors, []);
});

test('손가락 셋 가운데 하나를 떼도 크기가 튀지 않고, 그만둔 끌기는 다시 실행을 지우지 않는다', options, async t => {
  const {page, ctx, errors} = await setup(t, {width: 820, height: 1180, hasTouch: true, isMobile: true});
  const touch = await touching(ctx, page), box = await stageBox(page), [x, y] = [box.x + 60, box.y + box.h / 2];
  await touch('touchStart', [x, y, 0]); await touch('touchStart', [x, y, 0], [x + 100, y, 1]);
  await touch('touchMove', [x - 20, y, 0], [x + 110, y, 1]); await settle(page);
  assert.equal(await zoomText(page), '130%');
  await touch('touchStart', [x - 20, y, 0], [x + 110, y, 1], [x + 500, y, 2]);
  await touch('touchEnd', [x - 20, y, 0]);           // 첫 손가락만 뗀다
  await touch('touchMove', [x + 111, y, 1], [x + 501, y, 2]); await settle(page);
  assert.equal(await zoomText(page), '130%');
  await touch('touchMove', [x + 111, y, 1], [x + 306, y, 2]); await settle(page);
  assert.equal(await zoomText(page), '65%', '남은 두 손가락으로 이어서 바꾼다');
  await touch('touchEnd');
  await button(page, '화면에 맞추기').tap();
  // 옮기고 되돌린 뒤, 다시 끌다가 두 손가락으로 바꾸면 다시 실행이 남아 있다
  const head = page.locator('.cv-work-head'), redo = head.getByRole('button', {name: '다시 실행', exact: true});
  const place = () => items(page).nth(1).getAttribute('style');
  const start = await place(), [sx, sy] = mid(await items(page).nth(1).boundingBox());
  const drag = async () => { await touch('touchStart', [sx, sy, 0]); for (let i = 1; i <= 5; i++) await touch('touchMove', [sx + i * 8, sy, 0]); };
  await drag(); await touch('touchEnd'); await settle(page);
  const moved = await place(); assert.notEqual(moved, start);
  await page.waitForTimeout(300);                    // 민 직후의 누르기는 브라우저가 누르기로 치지 않는다
  await head.getByRole('button', {name: '실행 취소', exact: true}).tap(); await page.waitForTimeout(300);
  assert.equal(await place(), start);
  await drag(); await touch('touchStart', [sx + 40, sy, 0], [sx + 140, sy, 1]); await touch('touchEnd'); await settle(page);
  assert.equal(await place(), start);
  assert.equal(await redo.isDisabled(), false);
  await redo.tap(); await page.waitForTimeout(300);
  assert.equal(await place(), moved);
  assert.deepEqual(errors, []);
});

test('확대해도 도구 칸은 열려 있고, 접은 장 목록에서는 칸이 가린 곳을 피해 보여 준다', options, async t => {
  {
    const {page, errors} = await setup(t);
    await openTool(page, 'motion');
    for (let i = 0; i < 2; i++) await page.keyboard.press('Control+Equal');
    await button(page, '이 장 미리 보기').click();
    assert.equal(await page.locator('.fe-tabbody').isVisible(), true, '장을 가리지 않는 칸은 닫지 않는다');
    // 칸에 가려진 장 목록으로는 Tab 이 가지 않는다
    await openTool(page, 'text');
    assert.equal(await page.locator('.cv-strip>[inert]').count(), 3);
    await page.locator('.cv-page-steps').getByRole('button', {name: '다음 장으로'}).click();       // 장을 옮겨도 이어진다
    assert.equal(await page.locator('.cv-strip>:not([inert])').count(), 0);
    await page.locator('.fe-tabbody button').last().focus();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => !!document.activeElement.closest('.cv-strip')), false);
    }
    await button(page, '도구 칸 닫기').click();
    assert.equal(await page.locator('.cv-strip>[inert]').count(), 0);
    await page.locator('.cv-slide.on').click();
    // 칸을 연 채 창을 좁히면 장 목록은 다시 서랍이다
    await openTool(page, 'text'); await page.setViewportSize({width: 820, height: 768}); await settle(page);
    assert.equal(await page.locator('.cv-strip>[inert]').count(), 0);
    await button(page, '도구 칸 닫기').click();
    await page.locator('.cv-pages-toggle').click();
    assert.equal(await page.locator('.cv-slide.on').isVisible(), true, '좁은 화면의 장 목록');
    assert.deepEqual(errors, []);
  }
  const {page, errors} = await setup(t, {rail: {width: 196, collapsed: true}});
  for (let i = 0; i < 3; i++) await page.keyboard.press('Control+Equal');
  await openTool(page, 'layer');
  const {canvas, shelf} = await rects(page);
  await page.mouse.move(canvas.right - 60, canvas.y + 300);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(300, 300);
  await page.locator('.fe-layer').nth(2).click(); await settle(page);
  const picked = await page.locator('.fe-sel').boundingBox();
  assert.ok(picked.x >= shelf.right && picked.x + picked.width <= canvas.right, '칸 밖으로 나온다: ' + JSON.stringify(picked));
  // 넣은 조각의 손잡이를 칸이 가리면 칸을 닫는다. 장은 움직이지 않는다
  await page.keyboard.press('Control+0');
  const before = await stageBox(page);
  await openTool(page, 'text');
  await page.locator('.fe-textadd.title').click(); await settle(page);
  const added = await page.locator('.cv-canvas .fi-text').last().boundingBox();
  assert.equal(await page.locator('.fe-tabbody').isVisible(), added.x - 14 >= shelf.right);
  assert.equal(await page.locator('.fe-tabbody').isVisible(), false);
  assert.equal(await page.locator('.cv-canvas .fi-text.editing').count(), 1, '바로 글을 쓴다');
  assert.deepEqual(await stageBox(page), before);
  assert.deepEqual(errors, []);
});
