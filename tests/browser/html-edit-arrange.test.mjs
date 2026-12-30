// HTML 고치기에서 여러 개 고르기, 함께 옮기기와 키우기, 정렬, 글쇠(브라우저).
import test from 'node:test';
import assert from 'node:assert/strict';
import {alone, base, drag, leave, opened, options, pick, png, retype, save, setup, start} from './html-edit-kit.mjs';

// 3840x2160 으로 만든 장을 절반으로 줄여 그린 무대. 뒤에는 내용이 든 다른 장이 겹쳐 있다
const box = (id, x, y, w, h, more = '', inner = '') => `<div id="${id}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${more}">${inner}</div>`;
const stage = base(`<div id="stage" style="position:absolute;left:0;top:0;width:3840px;height:2160px;transform:scale(.5);transform-origin:0 0">
<section style="position:absolute;inset:0;background:#eef">${box('behind', 3000, 1500, 400, 300, 'background:#99c')}</section>
<section id="page" style="position:absolute;inset:0;background:#fff">${box('a', 400, 300, 300, 200, 'background:#e55')}${box('b', 1000, 500, 500, 240, 'background:#5a5')}${box('c', 2100, 420, 240, 420, 'background:#55e;transform:rotate(25deg)')}
${box('card', 400, 1100, 900, 600, 'background:#fd8', '<h2 id="name" style="margin:60px">모둠 이름</h2><p id="text" style="margin:60px">모둠 설명</p>')}${box('low', 2000, 1200, 600, 400, 'background:#8df')}${box('high', 2300, 1400, 600, 400, 'background:#f8c')}</section></div>`);
const soon = (page, ms = 90) => page.waitForTimeout(ms);
/** 화면(1920x1080)의 점으로 잰 자리 */
const spots = (doc, ids) => doc.evaluate(ids => ids.map(id => { const r = document.getElementById(id).getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, w: r.width, h: r.height}; }), ids);
const close = (a, b, by = 1, note = '') => assert.ok(Math.abs(a - b) <= by, `${note} ${a} ${b}`);
const names = page => page.locator('.cv-hx-picked b').textContent();
const holding = (page, key, work) => page.keyboard.down(key).then(work).finally(() => page.keyboard.up(key));
const click = async (page, at, id, fx = 0.5, fy = 0.5) => { const r = await at('#' + id); await page.mouse.click(r.x + r.w * fx, r.y + r.h * fy); await soon(page); };
const grab = async (page, at, id, by, fx = 0.5, fy = 0.5) => { const r = await at('#' + id); await drag(page, [r.x + r.w * fx, r.y + r.h * fy], by); };
const undo = async page => { await page.getByRole('button', {name: '실행 취소'}).click(); await soon(page); };

test('Shift로 셋을 골라 끌면 같은 만큼 움직이고 한 번에 되돌아오며, 네모로 감싸고, 안팎을 함께 골라도 두 번 움직이지 않는다', options, async t => {
  const {page, doc, at, errors} = await setup(t, stage), all = ['a', 'b', 'c'], first = await spots(doc, all);
  await click(page, at, 'a'); await holding(page, 'Shift', async () => { await click(page, at, 'b'); await click(page, at, 'c'); }); assert.equal(await names(page), '3개를 골랐어요');
  await holding(page, 'Alt', () => grab(page, at, 'b', [60, 45])); const then = await spots(doc, all), k = (await at('#a')).k;
  then.forEach((r, i) => { close(r.l - first[i].l, 60 / k, 2, all[i]); close(r.t - first[i].t, 45 / k, 2, all[i]); close(r.l - first[i].l, then[0].l - first[0].l, 0.1); }); assert.equal(await names(page), '3개를 골랐어요', '끈 뒤에도 고른 채로 있다');
  await undo(page); (await spots(doc, all)).forEach((r, i) => close(r.l, first[i].l, 0.1)); assert.equal(await page.getByRole('button', {name: '실행 취소'}).isDisabled(), true);
  // 하나를 빼고, 끌지 않고 누르기만 하면 그것 하나만 남는다
  await holding(page, 'Shift', () => click(page, at, 'c')); assert.equal(await names(page), '2개를 골랐어요'); await click(page, at, 'a'); assert.equal(await names(page), '칸');
  // 빈 곳에서 끌면 네모에 닿은 것이 모두 골라진다. 카드와 그 안의 글이 함께 닿으면 카드만 남는다
  const from = await at('#page'), point = (x, y) => [from.x + x * from.k, from.y + y * from.k]; await page.mouse.move(...point(120, 130)); await page.mouse.down(); await page.mouse.move(...point(520, 620), {steps: 4}); await page.waitForTimeout(60);
  assert.equal(await doc.evaluate(() => { const ui = document.querySelector('onba-edit-ui').shadowRoot; return ui.querySelectorAll('.marks i').length + (ui.querySelector('.net').hidden ? 100 : 0); }), 3, '놓기 전에도 닿은 것의 테두리가 보인다'); await page.mouse.up(); await soon(page); assert.equal(await names(page), '3개를 골랐어요');
  const before = await spots(doc, ['a', 'card', 'name', 'c']); await holding(page, 'Shift', () => drag(page, point(150, 900), [-20, -30])); assert.equal(await names(page), '3개를 골랐어요', '닿은 것이 없으면 그대로다');
  await holding(page, 'Alt', () => grab(page, at, 'card', [80, 0], 0.9, 0.9)); const after = await spots(doc, ['a', 'card', 'name', 'c']); for (const i of [0, 1, 2]) close(after[i].l - before[i].l, 80 / k, 2); close(after[3].l, before[3].l, 0.1);
  // 안의 글을 먼저 고르고 카드를 더해도 같다
  await click(page, at, 'name', 0.1); await holding(page, 'Shift', async () => { await click(page, at, 'text', 0.1); await click(page, at, 'card', 0.9, 0.9); }); assert.equal(await names(page), '칸'); assert.deepEqual(errors, []);
});

test('겹친 것: 고른 것이 끌리고, 누르기만 하면 위의 것이, Ctrl을 누르면 아래 것이 골라진다', options, async t => {
  const {page, doc, at, errors} = await setup(t, stage), shape = () => page.locator('input[aria-label="바탕색"]').inputValue(), over = [0.8, 0.8], ids = ['low', 'high', 'page'];
  await click(page, at, 'low', 0.1, 0.1); assert.equal(await shape(), '#88ddff'); const first = await spots(doc, ids); await grab(page, at, 'low', [-30, 0], ...over); let now = await spots(doc, ids);
  assert.ok(now[0].l < first[0].l - 20); assert.equal(now[1].l, first[1].l); await click(page, at, 'low', ...over); assert.equal(await shape(), '#ff88cc');
  await holding(page, 'Control', () => click(page, at, 'low', ...over)); assert.equal(await shape(), '#88ddff'); await holding(page, 'Control', () => click(page, at, 'low', ...over)); assert.equal(await shape(), '#ffffff', '거듭 누르면 더 아래로 간다');
  // 바탕을 고른 채로 끌어도 바탕은 움직이지 않는다
  const from = await at('#page'); await drag(page, [from.x + 20, from.y + 20], [40, 40]); now = await spots(doc, ids); assert.equal(now[2].l, first[2].l);
  // 모두 고르기에는 뒤에 겹친 다른 장의 것이 들지 않는다. 한글로 치는 중에도 된다
  await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Control+a'); await soon(page); assert.equal(await names(page), '6개를 골랐어요');
  await page.keyboard.press('Escape'); await soon(page); assert.equal(await page.locator('.cv-hx-picked').count(), 0); await doc.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', {key: 'ㅁ', code: 'KeyA', ctrlKey: true, cancelable: true}))); await soon(page); assert.equal(await names(page), '6개를 골랐어요');
  await page.keyboard.press('Escape'); await soon(page); await page.getByRole('button', {name: '보이는 것 모두 고르기'}).click(); await soon(page); assert.equal(await names(page), '6개를 골랐어요');
  await page.keyboard.press('Escape'); await soon(page); assert.equal(await page.locator('.cv-hx-picked').count(), 0, '바깥에 초점이 있어도 Esc로 고른 것을 푼다'); assert.deepEqual(errors, []);
});

test('줄인 무대와 돌린 요소에서도 맞추기와 간격이 1px 안에서 맞고, 저장해 다시 열어도 자리가 같다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, stage), ids = ['a', 'b', 'c'], press = async name => { await page.getByRole('button', {name, exact: true}).click(); await soon(page); };
  await click(page, at, 'a'); assert.equal(await page.getByRole('heading', {name: '자리 맞추기'}).count(), 1); await holding(page, 'Shift', () => click(page, at, 'b'));
  assert.equal(await page.getByRole('button', {name: '가로 간격 같게'}).isDisabled(), true); await holding(page, 'Shift', () => click(page, at, 'c'));
  const first = await spots(doc, ids); await press('왼쪽 맞춤'); let now = await spots(doc, ids); for (const r of now) close(r.l, first[0].l); now.forEach((r, i) => close(r.t, first[i].t)); await undo(page);
  await press('아래쪽 맞춤'); now = await spots(doc, ids); for (const r of now) close(r.b, Math.max(...first.map(v => v.b))); await undo(page);
  await press('세로 중간 맞춤'); await press('가로 간격 같게'); now = await spots(doc, ids); for (const r of now) close(r.y, now[0].y); close(now[1].l - now[0].r, now[2].l - now[1].r); close(now[0].l, first[0].l); close(now[2].r, first[2].r);
  // 하나만 고르면 장에 맞춘다
  await click(page, at, 'low', 0.1, 0.1); await press('오른쪽 맞춤'); await press('위쪽 맞춤'); const [low] = await spots(doc, ['low']); close(low.r, 1920); close(low.t, 0);
  const want = await spots(doc, [...ids, 'low']), html = await save(page), shown = await alone(context, html); (await spots(shown, [...ids, 'low'])).forEach((r, i) => { close(r.l, want[i].l, 0.1); close(r.t, want[i].t, 0.1); });
  await leave(page); await page.locator('[data-html-edit-input]').setInputFiles({name: '다시.html', mimeType: 'text/html', buffer: Buffer.from(html)}); (await spots((await opened(page)).doc, [...ids, 'low'])).forEach((r, i) => { close(r.l, want[i].l, 0.1); close(r.t, want[i].t, 0.1); }); assert.deepEqual(errors, []);
});

test('바깥 단추에 초점이 있어도 글쇠가 듣고, 적는 칸에서는 듣지 않으며, Tab으로 조각을 옮겨 다니다 바깥으로 나간다', options, async t => {
  const {page, doc, at, errors} = await setup(t, stage.replace('<div id="stage"', '<button style="position:absolute;left:0;top:0;width:0;height:0;padding:0;border:0">발표의 단추</button><div id="stage"')), left = async id => (await spots(doc, [id]))[0].l, focus = () => page.evaluate(() => document.activeElement.className + '|' + document.activeElement.textContent.slice(0, 20));
  await click(page, at, 'a'); const from = await left('a'), save = page.getByRole('button', {name: 'HTML 내려받기'}); await save.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Shift+ArrowRight'); await page.keyboard.press('ArrowRight'); await soon(page);
  close(await left('a'), from + 12, 0.1); assert.match(await focus(), /HTML 내려받기/, '초점은 그대로다'); await undo(page); close(await left('a'), from, 0.1, '잇달아 누른 것은 한 번에 되돌아온다');
  const size = page.locator('input[aria-label="진하기"]'); await size.focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Backspace'); await soon(page); close(await left('a'), from, 0.1); assert.equal(await doc.locator('#a').isVisible(), true);
  // 치는 중에는 바깥 단추에서 누른 글쇠가 요소를 지우지 않는다
  await click(page, at, 'name', 0.1); await save.focus(); await page.locator('.cv-hx-panel').evaluate(n => { n.tabIndex = -1; n.focus(); }); await page.keyboard.press('Enter'); await soon(page); assert.equal(await doc.locator('#name').getAttribute('contenteditable'), 'true'); await page.keyboard.type('새 이름'); await save.focus(); await page.keyboard.press('Backspace'); await soon(page); assert.equal(await doc.locator('#name').isVisible(), true);
  await click(page, at, 'b'); await save.focus(); await page.keyboard.press('Backspace'); await soon(page); assert.equal(await doc.locator('#b').isVisible(), false); await undo(page);
  // 틀 안: 문서 차례로 옮겨 가고, 끝에서는 다음 바깥 칸으로, 처음에서는 앞 단추로 나간다
  await click(page, at, 'card', 0.9, 0.9); const word = () => page.locator('.cv-hx-picked').innerText(); await page.keyboard.press('Tab'); await soon(page); assert.match(await word(), /새 이름/); await page.keyboard.press('Tab'); await soon(page); assert.match(await word(), /모둠 설명/);
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await soon(page); assert.equal(await page.evaluate(() => document.activeElement.localName), 'iframe'); await page.keyboard.press('Tab'); await soon(page); assert.equal(await page.evaluate(() => !!document.activeElement.closest('.cv-hx-panel,.cv-hx-foot')), true, await focus());
  await click(page, at, 'a'); await page.keyboard.press('Shift+Tab'); await soon(page); assert.equal(await page.evaluate(() => !!document.activeElement.closest('.cv-hx-bar')), true, await focus()); assert.equal(await doc.evaluate(() => document.body.inert), false); assert.deepEqual(errors, []);
});

test('오른쪽 칸에 숫자를 적고 바로 다른 것을 눌러도 듣고, 초점이 남아 다음 글쇠가 고른 것에 쓰이지 않는다', options, async t => {
  const {page, doc, at, errors} = await setup(t, stage), look = (...names) => doc.locator('#name').evaluate((n, names) => names.map(v => getComputedStyle(n)[v]), names), size = page.getByLabel('크기', {exact: true}), button = name => page.getByRole('button', {name, exact: true}), focus = () => page.evaluate(() => { const n = document.activeElement; return n.getAttribute('aria-label') || n.textContent.slice(0, 12); });
  /** 사람처럼 누르고 조금 뒤에 뗀다 */
  const push = async (target, ms = 120) => { const b = await target.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); }, write = async (target, text) => { await push(target, 20); await page.keyboard.press('Control+a'); await page.keyboard.type(text); };
  await click(page, at, 'name', 0.1); await write(size, '60'); await push(button('기울임')); await soon(page); assert.deepEqual(await look('fontSize', 'fontStyle'), ['60px', 'italic']);
  await write(size, '50'); await write(page.getByLabel('글자 사이'), '5'); await page.keyboard.press('Enter'); await soon(page); assert.deepEqual(await look('fontSize', 'letterSpacing'), ['50px', '5px']); assert.equal(await focus(), '글자 사이');
  const fonts = await page.getByLabel('글꼴', {exact: true}).elementHandle(); await write(size, '52'); await push(page.getByLabel('글꼴', {exact: true})); await soon(page); const list = page.locator('.fe-fontwin'); assert.deepEqual([await list.count(), await fonts.evaluate(n => n.isConnected)], [1, true], '글꼴 창이 떠 있는 동안 칸을 새로 그리지 않는다'); await page.keyboard.press('Escape'); assert.deepEqual([await list.count(), await focus()], [0, '글꼴']); await push(page.getByLabel('글꼴', {exact: true})); await list.locator('[data-font=jua]').click(); await page.waitForTimeout(500); assert.deepEqual([(await look('fontSize'))[0], /jua/i.test((await look('fontFamily'))[0])], ['52px', true]);
  // 화살표로 잇달아 올리고, Enter 뒤에 Backspace 를 눌러도 글은 그대로다
  await size.focus(); for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowUp'); await soon(page); assert.deepEqual(await look('fontSize', 'translate'), ['55px', 'none']); assert.equal(await size.inputValue(), '55');
  await write(size, '80'); await page.keyboard.press('Enter'); await soon(page); assert.equal(await button('이 요소를 처음대로').count(), 1); await page.keyboard.press('Backspace'); await soon(page); assert.equal(await doc.locator('#name').isVisible(), true); assert.equal(await size.inputValue(), '8');
  await write(size, '9999'); await page.keyboard.press('Enter'); await soon(page); assert.deepEqual([await size.inputValue(), ...await look('fontSize')], ['600', '600px'], '넘는 수는 끝 값으로 적는다'); await write(size, '48');
  // Tab 은 다음 칸으로 가고, 단추는 글쇠로 눌러도 초점이 남는다
  await page.keyboard.press('Tab'); await soon(page); assert.equal(await focus(), '색'); assert.deepEqual(await look('fontSize'), ['48px']); await button('굵게').focus(); const heavy = await look('fontWeight'); await page.keyboard.press('Space'); await soon(page); assert.equal(await focus(), '굵게'); assert.notDeepEqual(await look('fontWeight'), heavy); await page.keyboard.press('Space'); await soon(page); assert.deepEqual(await look('fontWeight'), heavy);
  await button('가로 가운데 맞춤').focus(); await page.keyboard.press('Enter'); await soon(page); assert.equal(await focus(), '가로 가운데 맞춤'); await page.keyboard.press('Tab'); assert.equal(await focus(), '오른쪽 맞춤');
  // 복제하면 새로 고른 것의 같은 단추에 남고, 지워서 단추가 없어지면 그만이다
  await button('복제').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(250); assert.equal(await focus(), '복제'); await button('지우기').focus(); await page.keyboard.press('Enter'); await soon(page); assert.equal(await page.locator('.cv-hx-picked').count(), 0); assert.equal(await doc.locator('[data-oe^="n"]').count(), 0); assert.deepEqual(errors, []);
});

test('길게 내려가는 쪽은 고른 것이 없을 때 글쇠로 내려가고, 고른 것이 있으면 그것을 옮긴다', options, async t => {
  const {page, doc, at, errors} = await setup(t, base(`<section style="height:900px"><p id="a" style="padding:80px;width:300px">첫 글</p></section>${'<section style="height:900px">칸</section>'.repeat(5)}`)), top = () => doc.evaluate(() => Math.round(scrollY)), press = async key => { await page.keyboard.press(key); await page.waitForTimeout(350); return top(); }; await page.waitForTimeout(500);
  await click(page, at, 'a'); assert.equal(await press('ArrowDown'), 0); assert.ok(await doc.locator('#a').evaluate(n => getComputedStyle(n).translate) !== 'none'); await undo(page); await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Escape'); await soon(page);
  const down = await press('ArrowDown'); assert.ok(down > 0); const next = await press('PageDown'); assert.ok(next > down + 400, `${next}`); const more = await press('Space'); assert.ok(more > next + 400); const end = await press('End'); assert.ok(end > more); assert.ok(await press('PageUp') < end); assert.ok(await press('ArrowUp') < end); assert.equal(await press('Home'), 0); assert.deepEqual(errors, []);
});

test('그림과 도형의 크기를 오른쪽 칸에서 글쇠로 바꾸면 가운데가 그대로고, 모서리로 키운 만큼이 적혀 있다', options, async t => {
  const {page, doc, at, errors} = await setup(t, stage.replace('</section></div>', '<svg id="art" style="position:absolute;left:3000px;top:200px" width="600" height="400"><rect id="shape" x="100" y="100" width="200" height="100" fill="#c33"/></svg></section></div>')), size = page.getByLabel('크기', {exact: true}), ids = ['b', 'c', 'shape'], first = await spots(doc, ids);
  for (const [i, id] of ids.entries()) {
    await click(page, at, id); if (id === 'shape') { const r = await at('#shape'); await page.mouse.dblclick(r.x + r.w / 2, r.y + r.h / 2); await soon(page); } if (id === 'shape') assert.equal(await page.getByLabel('선', {exact: true}).inputValue(), '#ffffff', '선이 없는 도형'); assert.equal(await size.inputValue(), '100'); await size.focus(); await page.keyboard.press('Control+a'); await page.keyboard.type('150'); await page.keyboard.press('Enter'); await soon(page); await page.keyboard.press('ArrowUp'); await soon(page);
    const now = (await spots(doc, ids))[i]; close(now.w / first[i].w, 1.51, 0.01, id); close(now.x, first[i].x, 0.6, id); close(now.y, first[i].y, 0.6, id); await undo(page); await undo(page); close((await spots(doc, ids))[i].w, first[i].w, 0.1, `${id} 취소`);
    assert.equal(await page.getByRole('button', {name: '실행 취소'}).isDisabled(), true); await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Escape'); await soon(page);
  }
  await click(page, at, 'b'); const r = await at('#b'); await drag(page, [r.x + r.w, r.y + r.h], [r.w / 2, r.h / 2]); const rate = (await spots(doc, ['b']))[0].w / first[0].w; close(Number(await size.inputValue()) / 100, rate, 0.02); assert.ok(rate > 1.4);
  // 글에는 글자 크기 칸 하나만 있다
  await click(page, at, 'name', 0.1); assert.equal(await size.count(), 1); assert.equal(await size.inputValue(), '72'); assert.deepEqual(errors, []);
});

test('여럿을 함께 꾸미고, 모서리로 키우고, 복제하고, 지우는 것이 저마다 실행 취소 한 번이다', options, async t => {
  const {page, doc, at, errors} = await setup(t, stage), style = (id, name) => doc.locator('#' + id).evaluate((n, name) => getComputedStyle(n)[name], name), list = () => page.locator('.cv-hx-list li').count();
  await click(page, at, 'name', 0.1); await holding(page, 'Shift', async () => { await click(page, at, 'text', 0.1); await click(page, at, 'a'); await click(page, at, 'b'); }); assert.equal(await names(page), '4개를 골랐어요');
  await page.locator('input[aria-label="바탕색"]').fill('#123456'); await soon(page); assert.deepEqual([await style('a', 'backgroundColor'), await style('b', 'backgroundColor'), await style('name', 'backgroundColor')], ['rgb(18, 52, 86)', 'rgb(18, 52, 86)', 'rgba(0, 0, 0, 0)']);
  await page.locator('input[aria-label="글자색"]').fill('#aa0000'); await soon(page); assert.deepEqual([await style('name', 'color'), await style('text', 'color'), await style('a', 'color')], ['rgb(170, 0, 0)', 'rgb(170, 0, 0)', 'rgb(0, 0, 0)']);
  const big = parseFloat(await style('name', 'fontSize')), small = parseFloat(await style('text', 'fontSize')); await page.getByRole('button', {name: '글자 크게'}).click(); await soon(page); close(parseFloat(await style('name', 'fontSize')), big * 1.1, 0.1); close(parseFloat(await style('text', 'fontSize')), small * 1.1, 0.1);
  await page.locator('select[aria-label="글꼴"]').selectOption({label: '주아'}); await page.waitForTimeout(500); assert.match(await style('text', 'fontFamily'), /jua/i);
  for (let i = 0; i < 4; i++) await undo(page); assert.equal(await page.getByRole('button', {name: '실행 취소'}).isDisabled(), true); assert.equal(await style('a', 'backgroundColor'), 'rgb(238, 85, 85)');
  // 돌린 것이 섞여 있어도 맞은편 모서리는 그 자리에 있고 모두 같은 비율로 커진다
  await page.locator('.cv-hx-frame').focus(); await click(page, at, 'a'); await holding(page, 'Shift', async () => { await click(page, at, 'b'); await click(page, at, 'c'); }); const ids = ['a', 'b', 'c'], first = await spots(doc, ids), k = (await at('#a')).k, frame = await page.locator('.cv-hx-frame').boundingBox();
  const right = Math.max(...first.map(r => r.r)), bottom = Math.max(...first.map(r => r.b)), top = Math.min(...first.map(r => r.t)), left = first[0].l; await drag(page, [frame.x + right * k, frame.y + bottom * k], [(right - left) * 0.3 * k, (bottom - top) * 0.3 * k]); const now = await spots(doc, ids);
  now.forEach((r, i) => { close(r.w / first[i].w, 1.3, 0.02); close(r.x - left, (first[i].x - left) * 1.3, 2); close(r.y - top, (first[i].y - top) * 1.3, 2); }); await undo(page); (await spots(doc, ids)).forEach((r, i) => close(r.w, first[i].w, 0.1));
  // 복제한 것들이 새로 골라져 바로 끌 수 있다
  await page.keyboard.press('Control+d'); await page.waitForTimeout(200); assert.equal(await names(page), '3개를 골랐어요'); const copies = doc.locator('#page > [data-oe^="n"]'); assert.equal(await copies.count(), 3); const twin = await copies.first().evaluate(n => n.getBoundingClientRect().left); assert.ok(twin > left + 10 && twin < left + 60);
  await page.keyboard.press('Shift+ArrowDown'); await soon(page); close(await copies.nth(1).evaluate(n => n.getBoundingClientRect().top) - (await spots(doc, ['b']))[0].t, 24 / k + 10, 1.5); await undo(page); await undo(page); assert.equal(await copies.count(), 0); assert.equal(await page.locator('.cv-hx-picked').count(), 0);
  await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Control+a'); await soon(page); await page.keyboard.press('Delete'); await soon(page); assert.equal(await list(), 6); assert.equal(await doc.locator('#card').isVisible(), false); await undo(page); assert.equal(await list(), 0); assert.equal(await doc.locator('#card').isVisible(), true); assert.deepEqual(errors, []);
});

test('발표가 다시 그려도 고른 것들이 남고, 4:3 무대는 바탕으로 보며, 복제는 100개까지만 한다', options, async t => {
  const narrow = base(`<style>.dot{position:absolute;width:20px;height:20px;background:#39c}</style><div id="room" style="position:absolute;left:240px;top:0;width:1440px;height:1080px;background:#ffe"></div><script>const draw=()=>{document.getElementById('room').innerHTML='<h1 style="position:absolute;left:300px;top:200px">첫 글</h1><p style="position:absolute;left:300px;top:500px">둘째 글</p>'+Array.from({length:110},(_,i)=>'<i class="dot" style="left:'+(40+i%22*60)+'px;top:'+(800+Math.floor(i/22)*40)+'px"></i>').join('')};draw()</script>`);
  const {page, doc, at, errors} = await setup(t, narrow), lefts = () => doc.evaluate(() => ['h1', 'p', '.dot'].map(s => document.querySelector(s).getBoundingClientRect().left)), press = async (s, more) => { const r = await at(s); await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2, more); await soon(page); };
  await press('h1'); await holding(page, 'Shift', () => press('p')); await doc.evaluate(() => draw()); await soon(page); assert.equal(await names(page), '2개를 골랐어요'); const first = await lefts();
  await page.keyboard.press('Shift+ArrowRight'); await soon(page); assert.deepEqual(await lefts(), [first[0] + 10, first[1] + 10, first[2]]); await doc.evaluate(() => draw()); await soon(page); assert.deepEqual(await lefts(), [first[0] + 10, first[1] + 10, first[2]]);
  await press('h1'); await page.getByRole('button', {name: '왼쪽 맞춤', exact: true}).click(); await soon(page); close((await lefts())[0], 240); await undo(page); await undo(page); assert.deepEqual(await lefts(), first);
  // 무대의 빈 곳을 끌면 무대가 아니라 네모에 닿은 것들이 골라진다
  const r = await at('#room'), before = r.x; await drag(page, [r.x + 8, r.y + 700 * r.k], [r.w - 16, 370 * r.k]); assert.equal(await names(page), '110개를 골랐어요'); assert.equal((await at('#room')).x, before);
  await page.keyboard.press('Control+d'); await soon(page); assert.match(await page.locator('#toast').textContent(), /100개까지/); assert.equal(await doc.locator('[data-oe^="n"]').count(), 0);
  // 많이 골라도 끄는 동안 화면이 멈추지 않는다
  const spot = await at('.dot'); await page.mouse.move(spot.x + 5, spot.y + 5); await page.mouse.down(); const from = Date.now(); for (let i = 1; i <= 20; i++) await page.mouse.move(spot.x + 5 + i * 3, spot.y + 5); await page.mouse.up(); await soon(page); assert.ok(Date.now() - from < 6000, `${Date.now() - from}ms`); assert.ok((await lefts())[2] > first[2] + 40); await undo(page); assert.deepEqual(await lefts(), first); assert.deepEqual(errors, []);
});

test('길게 내려가는 쪽에 넣은 글과 그림은 옮기고 넓혀도 좁은 화면에서 너비 안에 머문다', {...options, timeout: 180000}, async t => {
  const {page, context, errors} = await start(t); await pick(page, 'class-page'); const {doc, at} = await opened(page), NEW = '[data-oe^="n"]'; await soon(page, 500); const size = await doc.evaluate(() => ({width: innerWidth, height: innerHeight}));
  const box = f => f.locator(NEW).evaluateAll(list => list.map(n => { const r = n.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height].map(Math.round); }));
  const check = async name => {
    const want = await box(doc), html = await save(page), one = await alone(context, html); await one.setViewportSize(size); await soon(one, 400); const got = await box(one); got.forEach((v, i) => v.forEach((n, j) => assert.ok(Math.abs(n - want[i][j]) <= 2, `${name}: ${got[i]} / ${want[i]}`)));
    for (const width of [1024, 768, 390]) { await one.setViewportSize({width, height: 800}); await soon(one, 300); for (const [left, , w] of await box(one)) assert.ok(left >= 0 && left + w <= width, `${name}, 너비 ${width}: ${left}~${left + w}`); assert.ok(await one.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}, 너비 ${width}: 옆으로 밀리지 않는다`); }
    await one.setViewportSize(page.viewportSize()); await one.close();      // 같은 창의 다른 쪽도 함께 좁아져 있으면 누르기가 닿지 않는다
  };
  await page.getByRole('button', {name: '글 넣기'}).click(); await soon(page, 200); const [first] = await box(doc); assert.ok(Math.abs(first[0] + first[2] / 2 - size.width / 2) < 12, `가운데에 놓인다 ${first}`); await check('넣은 그대로');
  let r = await at(NEW); await drag(page, [r.x + r.w / 2, r.y + r.h / 2], [-380 * r.k, 40]); assert.ok(first[0] - (await box(doc))[0][0] > 350); await check('왼쪽으로 옮긴 뒤');
  r = await at(NEW); await drag(page, [r.x + r.w, r.y + r.h / 2], [200 * r.k, 0]); assert.ok((await box(doc))[0][2] > first[2] + 150); await check('넓힌 뒤');
  await retype(page, at, NEW, '3월 14일 금요일에는 체험 학습을 가요. 도시락과 물, 편한 신발을 챙겨 주세요.'); await check('길게 적은 뒤');
  await page.keyboard.press('Escape'); await page.locator('.cv-hx-bar input[type=file]').first().setInputFiles({name: '우리 반.png', mimeType: 'image/png', buffer: await png(page, '#3aa0a8')}); await doc.locator('img' + NEW).waitFor(); await soon(page, 200);
  r = await at('img' + NEW); await drag(page, [r.x + r.w / 2, r.y + r.h / 2], [300 * r.k, 30]); await check('그림을 넣고 오른쪽으로 옮긴 뒤');
  await page.getByLabel('크기', {exact: true}).fill('160'); await page.keyboard.press('Enter'); await soon(page); await check('그림을 크기 칸으로 키운 뒤'); assert.deepEqual(errors, []);
});

test('제목 줄의 빈 곳에서 끌면 네모로 여럿이 골라지고, 벡터 무대에서도 누르던 것이 그대로 골라진다', options, async t => {
  const letters = [...'봄 숲 산책'].map(c => c === ' ' ? ' ' : `<span style="display:inline-block">${c}</span>`).join('');
  const {page, doc, at, errors} = await setup(t, base(`<section id="page" style="position:absolute;inset:0;background:#fff"><h1 id="title" style="margin:90px 100px 60px;font-size:100px">${letters}</h1><div style="display:flex;gap:60px;margin-left:100px">${['a', 'b', 'c'].map(id => `<div id="${id}" style="width:260px;height:200px;background:#5a5"></div>`).join('')}</div></section>`)), said = () => page.locator('.cv-hx-picked span').textContent(), first = await spots(doc, ['title', 'a']);
  const from = await at('#page'), point = (x, y) => [from.x + x * from.k, from.y + y * from.k], [title] = first;
  await drag(page, point(1500, title.y), [-1200 * from.k, 200 * from.k]); assert.equal(await names(page), '4개를 골랐어요', '제목 오른쪽 빈 곳에서 끌면 제목과 닿은 칸 셋이 골라진다'); assert.deepEqual(await spots(doc, ['title', 'a']), first, '제목이 끌려오지 않는다');
  await page.keyboard.press('Escape'); await soon(page); await click(page, at, 'a'); await holding(page, 'Shift', async () => { await page.mouse.click(...point(1500, title.y)); await soon(page); }); assert.equal(await names(page), '2개를 골랐어요', 'Shift를 누르고 빈 곳을 눌러도 그 글을 더한다');
  // 고른 뒤에는 빈 곳을 끌어도 제목이 움직인다
  await page.keyboard.press('Escape'); await soon(page); await page.mouse.click(...point(1500, title.y)); await soon(page); assert.equal(await said(), '봄 숲 산책'); await holding(page, 'Alt', () => drag(page, point(1500, title.y), [40, 30])); const [now] = await spots(doc, ['title']); close(now.l - title.l, 40 / from.k, 2); assert.deepEqual(errors, []);
});

test('벡터 무대: 글 옆의 빈 곳은 바탕이고, 글과 도형은 누른 것이 골라지며, 바탕을 끌면 네모로 고른다', options, async t => {
  const {page, at, errors} = await setup(t, base(`<svg id="v" viewBox="0 0 1920 1080" width="1920" height="1080" style="position:absolute;left:0;top:0"><g id="all"><rect id="back" width="1920" height="1080" fill="#eef"/><text id="big" x="200" y="300" font-size="120">벡터 제목</text><g id="cards">${[0, 1].map(i => `<rect id="r${i}" x="${200 + i * 500}" y="500" width="400" height="200" fill="#5a5"/><text id="w${i}" x="${240 + i * 500}" y="620" font-size="60">칸 ${i}</text>`).join('')}</g></g></svg>`)), picked = () => page.locator('.cv-hx-picked').innerText();
  const from = await at('#v'), point = (x, y) => [from.x + x * from.k, from.y + y * from.k], tap = async (...p) => { await page.mouse.click(...point(...p)); await soon(page); };
  await tap(300, 270); assert.match(await picked(), /벡터 제목/); await tap(270, 600); assert.match(await picked(), /칸 0/); await tap(580, 520); assert.match(await picked(), /^도형/); await tap(1500, 270); assert.match(await picked(), /^도형/);
  await drag(page, point(1700, 900), [-1650 * from.k, -500 * from.k]); assert.equal(await names(page), '4개를 골랐어요');
  // 장의 것을 모두 묶은 칸은 지우거나 복제하지 않는다
  await tap(580, 520); await page.getByRole('button', {name: '바깥 칸 고르기'}).click(); await soon(page); await page.getByRole('button', {name: '바깥 칸 고르기'}).click(); await soon(page); assert.match(await picked(), /^묶음/); await page.keyboard.press('Control+d'); await soon(page, 200); await page.keyboard.press('Delete'); await soon(page, 200);
  assert.equal(await page.getByRole('button', {name: '실행 취소'}).isDisabled(), true); assert.match(await page.locator('#toast').textContent(), /장/); assert.deepEqual(errors, []);
});

test('세로 가운데로 놓인 사진들의 아래 손잡이를 하나씩 끌어도 윗선이 나란하고, 따로 놓은 것은 붙든 쪽이 그대로다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, base(`<section style="position:absolute;inset:0;background:#fff;display:flex;flex-direction:column;justify-content:center"><div style="display:flex;gap:40px;padding:0 100px;align-items:center">${['a', 'b'].map(id => `<div id="${id}" style="width:500px;height:300px;background:#5a5"></div>`).join('')}</div></section><div id="free" style="position:absolute;left:1400px;top:300px;width:300px;height:200px;background:#e55"></div>`));
  const pull = async (id, by) => { await click(page, at, id); const r = await at('#' + id); await drag(page, [r.x + r.w / 2, r.y + r.h], [0, by]); await soon(page); };
  await pull('a', 60); await pull('b', 60); const [a, b] = await spots(doc, ['a', 'b']); assert.ok(a.h > 380, String(a.h)); close(a.h, b.h, 3); close(a.t, b.t, 2); close(a.y, 540, 2);
  const [was] = await spots(doc, ['free']); await pull('free', 50); const [now] = await spots(doc, ['free']); assert.ok(now.h > was.h + 60); close(now.t, was.t, 0.5);
  const shown = await alone(context, await save(page)), [c, d] = await spots(shown, ['a', 'b']); close(c.t, a.t, 1); close(d.t, b.t, 1); assert.deepEqual(errors, []);
});

test('긴 쪽에서 복제한 것이 화면 밖에 놓이면 그 자리로 데려가고 알려 준다', options, async t => {
  const {page, doc, at, errors} = await setup(t, base(`<section style="padding:40px;background:#fff"><h2>일정</h2><ul id="list">${Array.from({length: 14}, (_, i) => `<li id="i${i}" style="padding:30px;font-size:40px">${i + 1}일 하는 일</li>`).join('')}</ul></section><section style="height:900px;background:#eef"></section>`)), made = () => doc.evaluate(() => { const r = document.querySelector('[data-oe^="n"]').getBoundingClientRect(); return [r.top >= 0, r.bottom <= innerHeight + 1, r.height > 20]; });
  await click(page, at, 'i1', 0.1); await page.keyboard.press('Control+d'); await soon(page, 250); assert.deepEqual(await made(), [true, true, true]); assert.match(await page.locator('#toast').textContent(), /맨 끝에 하나 더/); assert.equal(await doc.locator('#list li').count(), 15);
  await page.getByRole('button', {name: '지우기', exact: true}).click(); await soon(page); assert.equal(await doc.locator('#list li').count(), 14); assert.deepEqual(errors, []);
});
