// 속성 줄과 아래 장 목록(0.175.0): 무엇을 고르든 장이 움직이지 않고, 상태가 바뀌어도 빈 칸이나 잃어버린 장이 없다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {openTool} from './open-tool.mjs';
import {setup, options, rects, stageBox, meets, settle, base} from './canvas-view-setup.mjs';

const button = (page, name) => page.getByRole('button', {name, exact: true});

for (const name of ['확대 시험', '세로 시험']) test(`${name}: 고르고 풀고 여럿 골라도 장은 그대로다`, options, async t => {
  const {page, errors} = await setup(t, {name});
  const items = page.locator('.cv-canvas .fe-card .fi');
  for (const [width, height] of [[900, 700], [1024, 768], [1366, 768], [1920, 950]]) {
    await page.setViewportSize({width, height}); await settle(page);
    const before = await stageBox(page), all = await rects(page), what = `${width}x${height}`;
    for (const other of ['props', 'strip', 'zoom', 'notes', 'undo']) assert.ok(!meets(before, all[other]), `${what}: 장과 ${other}`);
    assert.ok(!meets(all.props, all.steps), `${what}: 속성 줄과 장 넘기기 단추`);
    assert.ok(before.w > (width - 60) * .94 || before.h > (all.canvas.h - 80), `${what}: 남은 자리를 다 쓴다`);
    for (const i of [0, 1, 3]) {
      await items.nth(i).click(); await settle(page);
      assert.deepEqual(await stageBox(page), before, `${what}: ${i}번째 조각`);
      const row = await page.locator('.cv-properties .fe-bar').boundingBox();
      assert.ok(row.height <= 54, `${what}: 한 줄`);
    }
    await items.nth(1).click({modifiers: ['Shift']}); await settle(page);
    assert.deepEqual(await stageBox(page), before, `${what}: 여러 조각`);
    // 돌리기 손잡이가 잘리지 않는다(위쪽 여백 42px)
    const pad = before.y - all.canvas.y;
    assert.ok(pad >= 41, `${what}: 장 위의 자리 ${pad}`);
    await page.locator('.cv-canvas').click({position: {x: 5, y: 5}});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), true, `${what}: 창이 밀리지 않는다`);
  }
  assert.deepEqual(errors, []);
});

test('자르는 중에 줄을 접어도 자르던 것이 남는다', options, async t => {
  const {page, errors} = await setup(t, {width: 900, height: 768});
  await page.locator('.cv-assist-toggle').click(); await settle(page);
  await page.locator('.cv-canvas .fi-image').click();
  const crop = button(page, '이미지 자르기'), more = button(page, '속성 더 보기');
  if (!await crop.isVisible()) await more.click();
  await crop.click(); await page.locator('[data-image-crop]').waitFor();
  assert.equal(await more.isVisible(), true, '좁은 줄이라 더 보기가 있다');
  await more.click(); await button(page, '속성 접기').click(); await settle(page);
  assert.equal(await page.locator('[data-image-crop]').count() > 0, true, '자르기가 이어진다');
  await more.click(); await button(page, '자르기 취소').click();
  assert.equal(await page.locator('.cv-canvas .fe-sel').isVisible(), true);
  assert.deepEqual(errors, []);
});

test('배경 제거를 하는 중에 줄을 접어도 하던 것이 남는다', options, async t => {
  const {page, errors} = await setup(t, {width: 900, height: 768});
  await page.locator('.cv-assist-toggle').click(); await settle(page);
  await page.locator('.cv-canvas .fi-image').click();
  const cut = button(page, '배경 제거'), more = button(page, '속성 더 보기');
  if (!await cut.isVisible()) await more.click();
  await cut.click(); await page.locator('.cv-properties .fe-cut').waitFor();
  if (await more.isVisible()) await more.click();
  await button(page, '속성 접기').click(); await settle(page);
  assert.equal(await page.locator('.cv-properties .fe-cut').isVisible(), true, '하던 배경 제거가 남는다');
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);
});

test('도우미를 연 채 HTML 장으로 가도 빈 칸이 남지 않고, 창을 넓히면 고른 장이 보인다', options, async t => {
  const {page, errors} = await setup(t);
  await page.locator('.cv-back').click(); await page.locator('.cv-home-title').waitFor();
  await page.evaluate(async base => {
    const store = await import(base + '/app/store.js'), {newRecord} = await import(base + '/app/designs.js');
    const r = newRecord('16:9'); r.name = '긴 자료';
    r.slides = Array.from({length: 30}, (_, i) => ({id: 'plongslide' + String(i).padStart(3, '0'), bg: '#fffdf8', items: i === 1 ? [] : [{t: 'text', text: '제목 ' + (i + 1), x: 50, y: 20, w: 60, size: 6, color: '#244c43'}], ...(i === 1 ? {web: {html: '<!doctype html><h1>HTML 원본</h1>', name: '원본.html'}} : {})}));
    await store.putDesign(r);
  }, base);
  await page.reload(); await page.waitForFunction(() => window.ready);
  await button(page, '긴 자료 열기').click(); await page.locator('.cv-canvas .fe-stage').waitFor();
  await page.locator('.cv-assist-toggle').click(); await settle(page);
  assert.ok((await rects(page)).canvas.right < 1366 - 200, '도우미가 오른쪽에 열렸다');
  await page.locator('.cv-slide[data-slide="1"]').click();
  await page.locator('.cv-html-mode').waitFor(); await settle(page);
  const edge = await page.evaluate(() => [document.querySelector('.cv-work').getBoundingClientRect().right, innerWidth]);
  assert.equal(Math.round(edge[0]), edge[1], 'HTML 장은 너비를 다 쓴다');
  await page.locator('.cv-slide[data-slide="2"]').click();
  await page.locator('.cv-assist-toggle').click();
  // 좁은 화면(세로 목록)에서 고른 장이 넓은 화면의 가로 띠에서도 보인다
  await page.setViewportSize({width: 820, height: 1000}); await settle(page);
  await page.locator('.cv-pages-toggle').click(); await page.locator('.cv-slide[data-slide="24"]').click(); await settle(page);
  await page.setViewportSize({width: 1180, height: 820}); await settle(page);
  const seen = await page.evaluate(() => { const l = document.querySelector('.cv-slide-list').getBoundingClientRect(), r = document.querySelector('.cv-slide.on').getBoundingClientRect(); return r.left >= l.left - 1 && r.right <= l.right + 1; });
  assert.equal(seen, true, '고른 장이 띠 안에 있다');
  const shown = () => page.evaluate(() => { const l = document.querySelector('.cv-slide-list').getBoundingClientRect(), r = document.querySelector('.cv-slide.on').getBoundingClientRect(); return r.left >= l.left - 1 && r.right <= l.right + 1; });
  // 목록을 키우거나 도우미를 열어도 보던 장이 남는다
  const sizer = page.getByRole('separator', {name: '장 목록 높이 조절'});
  await sizer.focus(); await page.keyboard.press('End'); await settle(page);
  assert.equal(await shown(), true, '목록을 가장 크게 해도 고른 장이 보인다');
  await page.locator('.cv-assist-toggle').click(); await settle(page);
  assert.equal(await shown(), true, '도우미를 열어도 고른 장이 보인다');
  // AI-G가 만드는 동안에는 펼친 칸이 진행 안내를 덮지 않는다
  await page.locator('.cv-canvas .fe-card .fi').first().click();
  if (!await button(page, '위치').isVisible()) await button(page, '속성 더 보기').click();
  await button(page, '위치').click();
  await page.evaluate(() => document.querySelector('.cv-app').classList.add('ai-working'));
  assert.equal(await page.locator('.cv-properties .fe-pop').evaluate(n => getComputedStyle(n).visibility), 'hidden');
  await page.evaluate(() => document.querySelector('.cv-app').classList.remove('ai-working'));
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.locator('.cv-assist-toggle').click();
  // 접힌 목록에서 아래 글쇠는 높이를 바꾸지 않고, 위 글쇠는 쓰던 높이로 편다
  const tall = Math.round((await page.locator('.cv-strip').boundingBox()).height);
  await sizer.focus(); await page.keyboard.press('Home'); await page.keyboard.press('ArrowDown');
  assert.equal(Math.round((await page.locator('.cv-strip').boundingBox()).height), 36);
  await page.keyboard.press('ArrowUp');
  assert.equal(Math.round((await page.locator('.cv-strip').boundingBox()).height), tall);
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowDown');
  // 끌어서 접어도 전에 쓰던 높이로 다시 펴진다
  const grip = await page.getByRole('separator', {name: '장 목록 높이 조절'}).boundingBox(), height = async () => Math.round((await page.locator('.cv-strip').boundingBox()).height), was = await height();
  await page.mouse.move(600, grip.y + grip.height / 2); await page.mouse.down(); await page.mouse.move(600, grip.y + 90, {steps: 15}); await page.mouse.up();
  assert.equal(await height(), 36);
  await button(page, '장 목록 펼치기').click();
  assert.equal(await height(), was);
  // 가로 띠의 빈 곳에서 휠을 굴리면 옆으로 넘어간다
  await page.locator('.cv-slide-list').evaluate(n => { n.scrollLeft = 0; });
  await page.locator('.cv-slide-list').hover(); await page.mouse.wheel(0, 500);
  await page.waitForFunction(() => document.querySelector('.cv-slide-list').scrollLeft > 0);
  assert.deepEqual(errors, []);
});
