// 왼쪽 도구 칸과 캔버스 확대(app/editor-workspace.js · app/canvas-view.js · app/app.css).
// 도구 칸을 열면 캔버스가 비켜 칸이 장을 가리지 않고, 닫으면 장은 제자리로 온다. 확대한 채로 고친 결과는 맞춤 크기에서 고친 것과 같다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {openTool} from './open-tool.mjs';
import {setup, options, rects, stageBox, meets, near, at, zoomText, settle, persisted, TOOLS} from './canvas-view-setup.mjs';

test('도구 칸은 왼쪽에 열리고 캔버스가 비킨다. 도구를 바꿔도 장은 그대로, 닫으면 제자리로 온다', options, async t => {
  const {page, errors, shot} = await setup(t);
  for (const [width, height] of [[1366, 768], [1440, 900], [1024, 768]]) {
    await page.setViewportSize({width, height});
    await settle(page);
    const before = await stageBox(page);
    let opened = null;
    for (const tool of TOOLS) {
      await openTool(page, tool);
      await page.locator(`.fe-tabbody[data-panel="${tool}"]`).waitFor();
      const now = await rects(page), at = `${tool} ${width}x${height}`;
      opened ||= now.stage;
      assert.deepEqual(now.stage, opened, at + ': 도구를 바꿔도 장의 자리와 크기는 같다');
      assert.ok(now.stage.w >= before.w * .7, at + ': 장이 많이 작아지지 않는다');
      for (const other of ['stage', 'props', 'undo', 'steps', 'zoom', 'strip', 'notes']) assert.ok(!meets(now.shelf, now[other]), `${at}: 칸이 ${other} 을(를) 가리지 않는다`);
      const inside = await page.locator('.fe-tabbody').evaluate(n => ({wide: n.scrollWidth - n.clientWidth, out: [...n.querySelectorAll('button,select,input,summary')].filter(b => b.getClientRects().length && (b.getBoundingClientRect().right > n.getBoundingClientRect().right + 1 || b.scrollWidth > b.clientWidth + 2)).map(b => b.textContent || b.className)}));
      assert.ok(inside.wide <= 0, at + ': 옆으로 넘치지 않는다');
      assert.deepEqual(inside.out, [], at + ': 단추의 글이 넘치지 않는다');
      const close = await page.getByRole('button', {name: '도구 칸 닫기', exact: true}).boundingBox();
      for (const tab of await page.locator('.fe-subtools .fe-tab').all()) { const b = await tab.boundingBox(); assert.ok(b.x + b.width <= close.x + 8, at + ': 닫기 단추와 도구 이름이 겹치지 않는다'); }
      await shot(`shelf-${width}-${tool}`);
    }
    await page.getByRole('button', {name: '도구 칸 닫기', exact: true}).click();
    assert.deepEqual(await stageBox(page), before, '닫아도 그대로');
  }
  assert.deepEqual(errors, []);
});

test('칸을 연 채 제목을 넣고 꾸미고, 이전 · 다음 단추로 장을 넘긴다', options, async t => {
  const {page, errors, saved} = await setup(t);
  await openTool(page, 'text');
  const before = await stageBox(page);
  await page.locator('.fe-textadd.title').click();
  await page.locator('.cv-canvas .fi-text.editing').fill('칸을 닫지 않고');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.fe-tabbody').isVisible(), true, '넣은 뒤에도 칸은 열려 있다');
  await page.locator('.cv-properties').getByRole('button', {name: '굵게', exact: true}).click();
  const props = page.locator('.cv-properties'), added = r => r.slides[0].items.find(it => it.text === '칸을 닫지 않고');
  await props.getByRole('group', {name: '글자 크기'}).getByRole('button').last().click();
  const first = await persisted(page, saved, r => added(r)?.size), colour = added(first).color;
  await props.getByRole('button', {name: /글자색|글자 색/}).first().click();
  await page.locator('.fe-swatches .fe-sw').nth(3).click();
  await persisted(page, saved, r => added(r).color !== colour);
  assert.deepEqual(await stageBox(page), before);
  // Esc: 고른 것이 있으면 고르기만 풀고, 한 번 더 누르면 칸이 닫힌다
  await page.keyboard.press('Escape');
  await page.locator('.cv-canvas .fi-text').last().click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.fe-sel').isVisible(), false);
  assert.equal(await page.locator('.fe-tabbody').isVisible(), true);
  const nav = page.locator('.cv-page-steps'), prev = nav.getByRole('button', {name: '이전 장으로'}), next = nav.getByRole('button', {name: '다음 장으로'});
  assert.equal(await prev.isDisabled(), true);
  await next.click();
  assert.match(await page.locator('.cv-canvas .fi-text').first().innerText(), /제목 2/);
  assert.match(await page.locator('.cv-canvas-label').textContent(), /^2 \/ 5/);
  for (let i = 0; i < 3; i++) await next.click();
  assert.equal(await next.isDisabled(), true);
  await prev.click();
  assert.match(await page.locator('.cv-canvas .fi-text').first().innerText(), /제목 4/);
  assert.equal(await page.locator('.fe-tabbody').isVisible(), true, '장을 넘겨도 칸은 그대로');
  assert.deepEqual(errors, []);
});

test('장 목록을 키우거나 접어 둔 기기에서도 도구 칸이 다른 것을 가리지 않는다', options, async t => {
  for (const rail of [{height: 140, collapsed: false}, {height: 140, collapsed: true}]) {
    const {page, errors, shot} = await setup(t, {rail});
    assert.equal(Math.round((await page.locator('.cv-strip').boundingBox()).height), rail.collapsed ? 36 : 140);
    let opened = null;
    for (const tool of TOOLS) {
      await openTool(page, tool);
      const now = await rects(page);
      opened ||= now.stage;
      assert.deepEqual(now.stage, opened, tool);
      assert.ok(now.shelf.w >= 272);
      for (const other of ['stage', 'props', 'undo', 'steps', 'notes', 'strip', 'zoom']) assert.ok(!meets(now.shelf, now[other]), `${tool}: ${other}`);
    }
    await shot('strip-' + (rail.collapsed ? 'collapsed' : 'tall'));
    assert.deepEqual(errors, []);
  }
  // 높이가 적혀 있지 않거나 이상하면 기본 높이로 연다
  const {page} = await setup(t, {rail: {width: 196, collapsed: false}});
  assert.equal(Math.round((await page.locator('.cv-strip').boundingBox()).height), 80);
});

test('틀 미리보기는 자르지 않고 보이고, 장 목록의 번호와 손잡이는 알아볼 수 있다', options, async t => {
  const {page} = await setup(t, {name: '세로 시험'});
  await openTool(page, 'layout');
  const thumb = await page.locator('.fe-layout-view').first().evaluate(n => { const a = n.getBoundingClientRect(), b = n.firstElementChild.getBoundingClientRect(); return {w: a.width, h: a.height, card: b.height, ratio: b.width / b.height}; });
  near(thumb.ratio, 3 / 4, .02, '세로 틀');
  assert.ok(thumb.card <= thumb.h + 1 && thumb.w > 105, '잘리지 않은 큰 미리보기');
  await page.getByRole('button', {name: '도구 칸 닫기', exact: true}).click();
  const rail = await page.evaluate(() => {
    const slide = document.querySelector('.cv-slide.on'), no = getComputedStyle(slide.querySelector('.cv-slide-no'));
    const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    const [a, b] = [lum(no.color), lum(no.backgroundColor)].sort((x, y) => y - x);
    return {contrast: (a + .05) / (b + .05), grip: getComputedStyle(document.querySelector('.cv-slide:not(.on) .cv-slide-grip')).opacity};
  });
  assert.ok(rail.contrast > 4.5, '고른 장의 번호 대비 ' + rail.contrast);
  assert.equal(rail.grip, '0', '순서 손잡이는 가리킬 때만 보여 미리보기를 가리지 않는다');
  await page.locator('.cv-slide:not(.on):not(.add)').first().hover();
  assert.equal(await page.locator('.cv-slide:not(.on) .cv-slide-grip').first().evaluate(n => getComputedStyle(n).opacity), '1');
  // 도구 이름은 단추의 세로 가운데에 있다
  for (const off of await page.locator('.fe-tool-group').evaluateAll(list => list.map(b => { const r = b.getBoundingClientRect(), s = b.querySelector('span:not(.fe-tab-icon)').getBoundingClientRect(); return (r.top + r.bottom) / 2 - (s.top + s.bottom) / 2; }))) near(off, 0, 1, '도구 이름의 세로 가운데');
});

test('확대: 단추 · 글쇠 · 가리킨 곳을 기준으로 한 Ctrl+휠 · 맞춤', options, async t => {
  const {page, errors, shot, open} = await setup(t);
  const fit = await stageBox(page);
  assert.equal(await zoomText(page), '100%');
  await page.getByRole('button', {name: '크게 보기'}).click();
  assert.equal(await zoomText(page), '125%');
  near((await stageBox(page)).w, fit.w * 1.25, .6, '125%');
  await page.getByRole('button', {name: '화면에 맞추기'}).click();
  assert.deepEqual(await stageBox(page), fit, '맞춤은 처음 자리');
  await page.keyboard.press('Control+Equal'); await page.keyboard.press('Control+Equal');
  assert.equal(await zoomText(page), '150%');
  await page.keyboard.press('Control+Minus');
  assert.equal(await zoomText(page), '125%');
  await page.keyboard.press('Control+0');
  assert.deepEqual(await stageBox(page), fit);
  for (let i = 0; i < 8; i++) await page.keyboard.press('Control+Minus');
  assert.equal(await zoomText(page), '25%');
  assert.equal(await page.getByRole('button', {name: '작게 보기'}).isDisabled(), true);
  const small = await stageBox(page);
  near(small.x + small.w / 2, fit.x + fit.w / 2, 1, '작게 보아도 가운데');
  await page.keyboard.press('Control+0');
  // 가리킨 곳은 여러 번 굴려도 그 자리에 있다(가장자리에서도)
  for (const [fx, fy] of [[.78, .62], [.03, .04], [.97, .95]]) {
    const point = at(fit, fx, fy);
    await page.mouse.move(...point);
    await page.keyboard.down('Control');
    for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -100);
    await settle(page);
    let now = await stageBox(page);
    assert.ok(now.w > fit.w * 2, '커졌다');
    near((point[0] - now.x) / now.w * fit.w, fx * fit.w, 1.5, '가로 기준점'); near((point[1] - now.y) / now.h * fit.h, fy * fit.h, 1.5, '세로 기준점');
    for (let i = 0; i < 20; i++) await page.mouse.wheel(0, -100);
    assert.equal(await zoomText(page), '400%');
    await page.keyboard.up('Control');
    now = await stageBox(page);
    near((point[0] - now.x) / now.w * now.w, fx * now.w, 4, '400% 가로'); near((point[1] - now.y), fy * now.h, 4, '400% 세로');
    await page.keyboard.press('Control+0');
  }
  assert.equal(await page.evaluate(() => window.visualViewport.scale), 1);
  // 크게 본 채 도구 칸을 열어도 장이 칸이나 속성 줄을 덮지 않는다
  await page.keyboard.press('Control+Equal'); await page.keyboard.press('Control+Equal'); await page.keyboard.press('Control+Equal');
  await openTool(page, 'element'); await settle(page);
  const large = await stageBox(page), {canvas, shelf} = await rects(page);
  assert.ok(canvas.x >= shelf.right - 1, '캔버스는 도구 칸의 오른쪽에 있다');
  assert.equal(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y).closest('.fe-tabbody'), [shelf.right - 20, shelf.y + 200]), true);
  assert.ok(large.x < canvas.x && large.right > canvas.right);
  await shot('zoomed');
  // 확대는 저장하지 않는다: 다시 열면 맞춤
  await page.locator('.cv-back').click();
  await page.locator('.cv-home-title').waitFor();
  await open();
  assert.equal(await zoomText(page), '100%');
  assert.deepEqual(errors, []);
});

test('확대한 화면 옮기기: 휠 · 스페이스 끌기 · 가운데 단추 · 막대. 스페이스는 글과 단추를 건드리지 않는다', options, async t => {
  const {page, errors, saved} = await setup(t);
  const spot = async () => { const b = await stageBox(page); return [b.x, b.y]; };
  const original = JSON.stringify((await saved()).slides);
  for (let i = 0; i < 4; i++) await page.keyboard.press('Control+Equal');
  const {canvas} = await rects(page), [cx, cy] = [canvas.x + canvas.w / 2, canvas.y + canvas.h / 2];
  let [x, y] = await spot();
  await page.mouse.move(cx, cy);
  await page.mouse.wheel(0, 120); await settle(page);
  assert.deepEqual(await spot(), [x, y - 120]);
  await page.mouse.wheel(60, 0); await settle(page);
  assert.deepEqual(await spot(), [x - 60, y - 120]);
  await page.keyboard.down('Shift'); await page.mouse.wheel(0, 40); await page.keyboard.up('Shift'); await settle(page);
  assert.deepEqual(await spot(), [x - 100, y - 120]);
  // 조각 위에서 스페이스를 누르고 끌면 조각이 아니라 화면이 간다
  const shape = await page.locator('.cv-canvas .fi-shape').first().boundingBox();
  const from = [Math.max(canvas.x + 30, shape.x + shape.width / 2), Math.min(canvas.bottom - 30, shape.y + shape.height / 2)];
  await page.locator('.cv-canvas .fe-stage').evaluate(n => n.focus({preventScroll: true}));
  [x, y] = await spot();
  await page.keyboard.down('Space');
  assert.equal(await page.locator('.cv-canvas.cv-hand').count(), 1);
  await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(from[0] + 70, from[1] + 50, {steps: 5}); await page.mouse.up();
  await page.keyboard.up('Space');
  assert.deepEqual(await spot(), [x + 70, y + 50]);
  assert.equal(await page.locator('.cv-canvas.cv-hand').count(), 0);
  assert.equal(await page.locator('.fe-sel').isVisible(), false, '조각을 고르지도 않았다');
  await page.mouse.move(cx, cy); await page.mouse.down({button: 'middle'}); await page.mouse.move(cx - 40, cy - 30, {steps: 4}); await page.mouse.up({button: 'middle'});
  assert.deepEqual(await spot(), [x + 30, y + 20]);
  const bar = await page.locator('.cv-pan-bar.x').boundingBox();
  await page.mouse.move(bar.x + bar.width / 2, bar.y + 7); await page.mouse.down(); await page.mouse.move(bar.x + bar.width / 2 + 30, bar.y + 7, {steps: 3}); await page.mouse.up();
  assert.ok((await spot())[0] < x, '막대를 오른쪽으로 끌면 오른쪽이 보인다');
  assert.equal(JSON.stringify((await saved()).slides), original, '화면을 옮긴 것은 자료를 바꾸지 않는다');
  // 끝까지 옮겨도 장을 잃어버리지 않는다
  for (let i = 0; i < 30; i++) await page.mouse.wheel(400, 400);
  const edge = await stageBox(page);
  assert.ok(edge.right > canvas.x + canvas.w / 2 && edge.bottom > canvas.y + canvas.h / 2);
  // 스페이스: 글을 고칠 때는 띄어쓰기, 단추에서는 누르기
  await page.keyboard.press('Control+0');
  await page.locator('.cv-canvas .fi-text').first().dblclick();
  await page.keyboard.press('End'); await page.keyboard.type(' 띄어 쓰기');
  assert.match(await page.locator('.cv-canvas .fi-text.editing').innerText(), /띄어\s쓰기/);
  assert.equal(await page.locator('.cv-canvas.cv-hand').count(), 0);
  await page.keyboard.press('Escape');
  const next = page.locator('.cv-page-steps').getByRole('button', {name: '다음 장으로'});
  await next.focus(); await page.keyboard.press('Space');
  assert.match(await page.locator('.cv-canvas .fi-text').first().innerText(), /제목 2/);
  assert.deepEqual(errors, []);
});

test('확대한 채 끌기 · 크기 · 돌리기 · 모두 고르기 · 자르기의 결과는 맞춤에서 한 것과 같다', options, async t => {
  const {page, errors, saved, shot} = await setup(t);
  const items = page.locator('.cv-canvas .fe-card .fi'), undo = page.locator('.cv-work-head').getByRole('button', {name: '실행 취소', exact: true});
  const original = (await saved()).slides[0].items;
  const centre = async node => { const b = await node.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  async function drag(from, dx, dy, keys = []) {
    const box = await stageBox(page);
    await page.mouse.move(...from); await page.mouse.down();
    for (const key of keys) await page.keyboard.down(key);
    await page.mouse.move(from[0] + dx * box.w, from[1] + dy * box.h, {steps: 8});
    await page.mouse.up();
    for (const key of keys) await page.keyboard.up(key);
  }
  // 되돌리면 처음 자리다(고치며 붙은 기본값은 견주지 않는다)
  const geometry = list => JSON.stringify(list.map(it => ['x', 'y', 'w', 'h'].map(key => Math.round(it[key] * 100) / 100).concat(it.rot || 0, JSON.stringify(it.crop || null))));
  const changed = i => persisted(page, saved, r => geometry([r.slides[0].items[i]]) !== geometry([original[i]])).then(r => r.slides[0].items[i]);
  const back = async () => { await undo.click(); await persisted(page, saved, r => geometry(r.slides[0].items) === geometry(original)); };
  const cancelCrop = page.getByRole('button', {name: '자르기 취소', exact: true});
  async function run(zoomed) {
    // 고른 조각이 화면에 보이도록 그 조각을 기준으로 확대한다
    const look = async i => {
      await page.keyboard.press('Control+0');
      await page.mouse.click(...await centre(items.nth(i)));
      if (zoomed) for (let k = 0; k < 3; k++) await page.keyboard.press('Control+Equal');
      await settle(page);
      assert.equal(await zoomText(page), zoomed ? '200%' : '100%');
    };
    const made = {};
    await look(1);
    await drag(await centre(items.nth(1)), .07, .06, ['Alt']);
    made.move = await changed(1); await back();
    await look(1);
    const grip = page.locator('.fe-sel [data-h=scale][data-corner=se]'), size = await grip.boundingBox();
    made.handle = [size.width, size.height];
    await drag(await centre(grip), .05, .04);
    made.size = await changed(1); await back();
    await look(1);
    const box = await stageBox(page), mid = await centre(items.nth(1)), rot = await centre(page.locator('.fe-sel [data-h=rot]'));
    const far = Math.hypot(rot[0] - mid[0], rot[1] - mid[1]);
    await page.mouse.move(...rot); await page.mouse.down(); await page.mouse.move(mid[0] + far * Math.SQRT1_2, mid[1] - far * Math.SQRT1_2, {steps: 8}); await page.mouse.up();
    made.rot = await changed(1); await back();
    assert.ok(box.w > 0);
    // 네모로 여럿 고르기: 두 도형에 닿게 끈다. 위쪽 가운데는 크기 손잡이의 자리라 그 옆에서 시작한다
    await look(1);
    const a = await items.nth(1).boundingBox(), b = await items.nth(2).boundingBox();
    await page.mouse.move(a.x + a.width * .25, a.y - 12); await page.mouse.down(); await page.mouse.move(b.x + b.width * .3, b.y + b.height * .4, {steps: 8}); await page.mouse.up();
    made.many = await page.locator('.fe-one').count();
    // 자르기: 오른쪽 손잡이를 사진 너비의 20% 안쪽으로
    await look(3);
    await page.locator('.cv-properties').getByRole('button', {name: '이미지 자르기', exact: true}).click();
    await page.locator('[data-image-crop]').waitFor(); await cancelCrop.waitFor();
    const edge = page.locator('.fe-crop-handle[data-corner=e]'); await edge.waitFor();
    if (zoomed) await shot('crop-zoomed');
    await drag(await centre(edge), -.06, 0);
    await page.keyboard.press('Enter');
    made.crop = await changed(3); await back();
    return made;
  }
  const plain = await run(false), zoomed = await run(true);
  for (const kind of ['move', 'size', 'rot', 'crop']) for (const key of ['x', 'y', 'w', 'h', 'rot']) near(zoomed[kind][key] ?? 0, plain[kind][key] ?? 0, key === 'rot' ? 1.5 : .35, `${kind}.${key}`);
  assert.deepEqual(zoomed.handle, plain.handle, '손잡이는 화면에서 같은 크기');
  assert.equal(plain.many, 2); assert.equal(zoomed.many, 2);
  assert.deepEqual(errors, []);
});

test('확대한 채 글 고치기 · 선 잇기 · 오른쪽 단추 메뉴 · 새로 넣은 조각 보이기', options, async t => {
  const {page, errors, saved, shot} = await setup(t);
  const items = page.locator('.cv-canvas .fe-card .fi');
  const click = async (node, opt) => { const b = await node.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, opt); };
  await click(items.nth(1));
  for (let i = 0; i < 4; i++) await page.keyboard.press('Control+Equal');
  // 오른쪽 단추 메뉴는 누른 자리에
  const shape = await items.nth(1).boundingBox(), {canvas} = await rects(page);
  const [mx, my] = [Math.max(shape.x + 20, canvas.x + 20), Math.max(shape.y + 20, canvas.y + 20)];
  await page.mouse.click(mx, my, {button: 'right'});
  const menu = await page.locator('.fe-menu').boundingBox();
  assert.ok(Math.abs(menu.x - mx) < 12, '메뉴가 누른 자리에 열린다');
  await page.keyboard.press('Escape');
  // 이어 그리기: 안내는 보이는 곳에 있고, 두 조각을 눌러 잇는다
  await openTool(page, 'element');
  await page.getByLabel('꾸미기 종류').selectOption('잇기');
  await page.locator('[data-start-link]').click();
  await settle(page);
  const hint = await page.locator('.fe-link-hint').boundingBox();
  assert.ok(hint.x >= canvas.x - 1 && hint.x + hint.width <= canvas.right + 1 && hint.y >= canvas.y - 1 && hint.y + hint.height < canvas.bottom, '잇기 안내가 화면 안에 있다: ' + JSON.stringify(hint));
  await shot('link-zoomed');
  const round = await items.nth(2).boundingBox();
  assert.ok(round.y + 20 < canvas.bottom, '이을 조각의 윗부분이 보인다');
  await page.mouse.click(round.x + round.width / 2, Math.min(round.y + round.height / 2, canvas.bottom - 12));
  const linked = await persisted(page, saved, r => r.slides[0].items.some(it => it.t === 'link'));
  const link = linked.slides[0].items.find(it => it.t === 'link');
  assert.deepEqual([link.from, link.to], ['ecvshape0000', 'ecvround0000']);
  // 화면 밖을 보고 있을 때 넣은 조각은 보이는 곳으로 온다
  await page.mouse.move(canvas.x + canvas.w / 2, canvas.y + canvas.h / 2);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(300, 300);
  await openTool(page, 'text'); await page.locator('.fe-textadd.title').click(); await settle(page);
  const added = await page.locator('.cv-canvas .fi-text.editing').boundingBox();
  assert.ok(added.x + added.width / 2 > canvas.x && added.x + added.width / 2 < canvas.right && added.y > canvas.y && added.y < canvas.bottom, '새 글이 보인다');
  await page.locator('.cv-canvas .fi-text.editing').fill('크게 보며 쓴 글'); await page.keyboard.press('Escape');
  const box = await page.locator('.cv-canvas .fi-text').last().boundingBox();
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await page.keyboard.press('End'); await page.keyboard.type('!'); await page.keyboard.press('Escape');
  await persisted(page, saved, r => r.slides[0].items.some(it => it.text === '크게 보며 쓴 글!'));
  assert.deepEqual(errors, []);
});
