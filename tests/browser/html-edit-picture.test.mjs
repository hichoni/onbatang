// HTML 고치기의 그림 맞추기(브라우저): 옆 손잡이로 자르기, 채우기와 다 보이기와 늘이기, 보일 곳, 틀의 크기, 그림 바꾸기.
import test from 'node:test';
import assert from 'node:assert/strict';
import {alone, base, drag, engines, leave, opened, openLong, options, save, start, visit} from './html-edit-kit.mjs';

const soon = (page, ms = 150) => page.waitForTimeout(ms), close = (a, b, gap = 1, note = '') => assert.ok(Math.abs(a - b) <= gap, `${note} ${a} / ${b}`);
/** 긴 쪽을 셋으로 나눠 빨강, 초록, 파랑을 칠하고 한가운데에 검은 정사각형을 둔 그림. 눌렸는지와 어느 쪽이 보이는지를 화면의 점으로 알 수 있다. */
const card = (page, w, h) => page.evaluate(([w, h]) => {
  const v = Object.assign(document.createElement('canvas'), {width: w, height: h}), x = v.getContext('2d'), side = Math.min(w, h) * 0.3;
  ['#e03030', '#30b050', '#3050e0'].forEach((c, i) => { x.fillStyle = c; if (w >= h) x.fillRect(w / 3 * i, 0, w / 3 + 1, h); else x.fillRect(0, h / 3 * i, w, h / 3 + 1); });
  x.fillStyle = '#000'; x.fillRect((w - side) / 2, (h - side) / 2, side, side); return v.toDataURL('image/png');
}, [w, h]);
/** 화면에 보이는 그림: 왼쪽, 오른쪽, 위, 아래 끝 가까이의 색과 검은 정사각형의 가로세로 비율 */
const look = async (page, r) => {
  const shot = (await page.screenshot({clip: {x: r.x, y: r.y, width: r.w, height: r.h}})).toString('base64');
  return page.evaluate(async data => {
    const img = new Image(); img.src = `data:image/png;base64,${data}`; await img.decode(); const {width: w, height: h} = img, x = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d'); x.drawImage(img, 0, 0); const all = x.getImageData(0, 0, w, h).data;
    const hue = (a, b) => { const i = (Math.floor(h * b) * w + Math.floor(w * a)) * 4, c = [...all.slice(i, i + 3)]; return Math.min(...c) > 200 ? '빈 곳' : ['빨강', '초록', '파랑'][c.indexOf(Math.max(...c))]; };
    let l = w, r = 0, t = h, b = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = (j * w + i) * 4; if (all[n] + all[n + 1] + all[n + 2] < 60) { l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, j); b = Math.max(b, j); } }
    return {ends: [hue(0.08, 0.3), hue(0.92, 0.3), hue(0.3, 0.08), hue(0.3, 0.92)], mark: r > l ? (r - l + 1) / (b - t + 1) : null};
  }, shot);
};
const open = async (page, html) => { await page.locator('[data-html-edit-input]').setInputFiles({name: '그림.html', mimeType: 'text/html', buffer: Buffer.from(html)}); return opened(page); };
const swap = async (page, url) => { const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', {name: '그림 바꾸기'}).click()]); await chooser.setFiles({name: '새 그림.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64')}); await soon(page, 300); };
const button = (page, name) => page.getByRole('button', {name, exact: true}), field = (page, name) => page.getByLabel(name, {exact: true}), undo = async page => { await button(page, '실행 취소').click(); await soon(page); };
const size = (f, s) => f.locator(s).evaluate(n => { const r = n.getBoundingClientRect(); return [r.width, r.height].map(v => Math.round(v * 10) / 10); }), where = async (page, s) => { const b = await page.locator(s).boundingBox(); return {x: b.x, y: b.y, w: b.width, h: b.height}; };
const kept = html => JSON.parse(/<script id="onba-html-edits-data"[^>]*>([^<]*)</.exec(html)?.[1] || '[]');
const pressed = page => page.locator('.cv-hx-panel [aria-label="그림 맞추기"] [aria-pressed=true]').allTextContents();
const sides = async page => [!!await field(page, '가로로 보일 곳').count(), !!await field(page, '세로로 보일 곳').count()];

test('옆 손잡이로 줄이면 눌리지 않고 잘리며, 밀대로 보일 쪽을 고른다. 저장본과 다시 연 화면도 같다', options, async t => {
  const {page, context, errors} = await start(t), wide = await card(page, 900, 600); let {doc, at, press} = await open(page, base(`<div style="position:absolute;left:0;top:0;width:1280px;height:720px;transform:scale(1.5);transform-origin:0 0"><img id="a" src="${wide}" style="position:absolute;left:100px;top:100px;width:600px"></div>`));
  await press('#a'); assert.deepEqual([await pressed(page), await sides(page)], [[], [false, false]]); assert.deepEqual([await field(page, '너비').inputValue(), await field(page, '높이').inputValue()], ['600', '400']);
  let r = await at('#a'); const first = r; await drag(page, [r.x + r.w, r.y + r.h / 2], [-r.w * 0.65, 0]); r = await at('#a'); close(r.w, first.w * 0.35, 2); close(r.h, first.h, 1); close(r.x, first.x, 1);
  let now = await look(page, r); assert.deepEqual(now.ends.slice(0, 2), ['초록', '초록']); close(now.mark, 1, 0.05, '눌리지 않는다'); assert.deepEqual([await pressed(page), await sides(page)], [['채우기'], [true, false]]);
  // 밀대: 글쇠로 끝까지, 마우스로 끝까지. 미는 동안은 한 번으로 묶이고, 밀대에 초점이 있어도 실행 취소가 된다
  const slide = field(page, '가로로 보일 곳'); await slide.focus(); await page.keyboard.press('Home'); await soon(page); assert.deepEqual((await look(page, r)).ends.slice(0, 2), ['빨강', '빨강']);
  const b = await slide.boundingBox(); await drag(page, [b.x + 8, b.y + b.height / 2], [b.width, 0]); now = await look(page, r); assert.deepEqual(now.ends.slice(0, 2), ['파랑', '파랑']); assert.equal(await slide.inputValue(), '100');
  await page.keyboard.press('Control+z'); await soon(page); assert.deepEqual([(await look(page, r)).ends[0], await field(page, '가로로 보일 곳').inputValue()], ['초록', '50']); assert.equal(await page.evaluate(() => document.activeElement.type), 'range', '초점이 밀대에 남는다'); await page.keyboard.press('Control+y'); await soon(page); assert.equal((await look(page, r)).ends[0], '파랑');
  const html = await save(page), one = await alone(context, html), box = await where(one, '#a'); close(box.w / box.h, r.w / r.h, 0.01); assert.deepEqual((await look(one, box)).ends.slice(0, 2), ['파랑', '파랑']); await one.close();
  await leave(page); ({doc, at, press} = await open(page, html)); await press('#a'); assert.deepEqual([await pressed(page), await field(page, '가로로 보일 곳').inputValue()], [['채우기'], '100']); const again = await at('#a'); close(again.w, r.w, 1); close(again.h, r.h, 1);
  // 아래 손잡이, 그리고 늘이기를 골라 두면 틀을 따라 눌린다
  await button(page, '이 요소를 처음대로').click(); await soon(page); r = await at('#a'); close(r.w, first.w, 1); await drag(page, [r.x + r.w / 2, r.y + r.h], [0, -r.h / 2]); const low = await at('#a'); close(low.w, r.w, 1); close(low.h, r.h / 2, 2); close(low.y, r.y, 1); close((await look(page, low)).mark, 1, 0.05); assert.deepEqual(await sides(page), [false, true]);
  await undo(page); assert.deepEqual(await pressed(page), []); await button(page, '늘이기').click(); await soon(page); r = await at('#a'); await drag(page, [r.x + r.w, r.y + r.h / 2], [-r.w / 2, 0]); r = await at('#a'); close((await look(page, r)).mark, 0.5, 0.05); assert.deepEqual([await pressed(page), await sides(page)], [['늘이기'], [false, false]]); assert.deepEqual(errors, []);
});

test('맞춤을 바꿔도 틀과 옆의 것이 그대로고, 너비와 높이를 글쇠와 숫자로 바꾼다', options, async t => {
  const {page, errors} = await start(t), wide = await card(page, 900, 600), {doc, at, press} = await open(page, base(`<div style="position:absolute;left:100px;top:100px;width:900px;display:flex;gap:20px"><img id="a" src="${wide}" style="min-width:0"><img id="b" src="${wide}" style="min-width:0"></div>
<img id="c" src="${wide}" style="position:absolute;left:1200px;top:100px;width:400px;height:400px;object-fit:contain;scale:1.5;transform-origin:0 0"><img id="d" src="${wide}" style="position:absolute;left:800px;top:600px;width:200px;height:300px"><svg style="position:absolute;left:100px;top:600px" width="600" height="300"><image id="v" href="${wide}" width="450" height="300"/></svg>`));
  const all = () => Promise.all(['#a', '#b'].map(s => size(doc, s))), first = await all(); await press('#d'); assert.deepEqual(await pressed(page), ['늘이기'], '원본에서 눌려 있는 그림'); await press('#a');
  for (const [name, fit] of [['다 보이기', 'contain'], ['늘이기', 'fill'], ['채우기', 'cover']]) { await button(page, name).click(); await soon(page); assert.deepEqual([await pressed(page), await doc.locator('#a').evaluate(n => getComputedStyle(n).objectFit)], [[name], fit]); (await all()).forEach((v, i) => v.forEach((n, j) => close(n, first[i][j], 0.2, name))); }
  for (let i = 0; i < 3; i++) await undo(page); assert.equal(await button(page, '실행 취소').isDisabled(), true);
  // 너비 칸: 적고 Enter, 이어서 화살표. 높이는 그대로고 저마다 한 번에 돌아온다. 다른 묶음은 바로 새 모습이 된다
  const width = field(page, '너비'); await width.focus(); await page.keyboard.press('Control+a'); await page.keyboard.type('300'); await page.keyboard.press('Enter'); await soon(page); let now = await size(doc, '#a'); close(now[0], 300, 0.2); close(now[1], first[0][1], 0.2); assert.deepEqual([await pressed(page), await sides(page)], [['채우기'], [true, false]]);
  await page.keyboard.press('ArrowUp'); await soon(page); now = await size(doc, '#a'); close(now[0], 310, 0.2); assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), '너비'); close((await look(page, await at('#a'))).mark, 1, 0.05); await undo(page); await undo(page); assert.deepEqual(await all(), first); assert.equal(await button(page, '실행 취소').isDisabled(), true);
  // 배율로 키운 그림은 화면에 보이는 크기로 적고, 적은 만큼 보인다
  await press('#c'); assert.deepEqual([await width.inputValue(), await field(page, '높이').inputValue(), await pressed(page)], ['600', '600', ['다 보이기']]); let seen = await look(page, await at('#c')); assert.deepEqual([seen.ends[2], seen.ends[3]], ['빈 곳', '빈 곳']); close(seen.mark, 1, 0.05);
  await field(page, '높이').fill('300'); await page.keyboard.press('Enter'); await soon(page); assert.deepEqual(await size(doc, '#c'), [600, 300]); assert.deepEqual(await pressed(page), ['다 보이기'], '정해 둔 맞춤은 바꾸지 않는다');
  // 벡터 안의 그림과, 여럿을 골랐을 때는 보이지 않는다
  const group = page.getByRole('heading', {name: '그림 맞추기'}); assert.equal(await group.count(), 1); await press('#v'); assert.equal(await page.locator('.cv-hx-picked b').textContent(), '그림'); assert.equal(await group.count(), 0); await press('#a'); assert.equal(await group.count(), 1);
  await page.keyboard.down('Shift'); await press('#b'); await page.keyboard.up('Shift'); assert.equal(await group.count(), 0);
  // 고른 그림의 이름 바로 다음에 보이고, Tab 도 그 차례로 간다
  await press('#a'); const top = name => page.getByRole('heading', {name, exact: true}).evaluate(n => n.getBoundingClientRect().top); assert.ok(await top('그림 맞추기') < await top('그림 틀의 크기') && await top('그림 틀의 크기') < await top('모양')); await button(page, '지우기').focus(); await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => document.activeElement.textContent), '채우기'); assert.deepEqual(errors, []);
});

test('그림을 바꿔도 틀의 크기가 그대로고 눌리지 않으며, 장을 넘기거나 저장해도 같다', options, async t => {
  const {page, context, errors} = await start(t), wide = await card(page, 900, 600), tall = await card(page, 400, 1200), ids = ['#auto', '#attr', '#cover'];
  const html = base(`<style>.s{position:absolute;inset:0;opacity:0;transition:opacity .5s}.s.on{opacity:1}img{position:absolute;top:200px}</style><section class="s on"><img id="auto" src="${wide}" style="left:100px;width:480px"><img id="attr" src="${wide}" width="480" height="320" style="left:640px"><img id="cover" src="${wide}" style="left:1180px;width:480px;height:480px;object-fit:cover"></section><section class="s"><h1>둘째 장</h1></section>
<script>let at=0;const all=[...document.querySelectorAll('.s')];window.onbatangPresentation={getState:()=>({index:at,total:2,title:'',notes:'',cues:[]}),go:i=>{at=i;all.forEach((n,k)=>n.classList.toggle('on',k===i));dispatchEvent(new Event('onbatang:change'))}}</script>`);
  const {doc, at, press} = await open(page, html), all = f => Promise.all(ids.map(s => size(f, s))), first = await all(doc); assert.deepEqual(first, [[480, 320], [480, 320], [480, 480]]);
  await press('#auto'); await swap(page, tall); assert.deepEqual(await all(doc), first); let now = await look(page, await at('#auto')); close(now.mark, 1, 0.05); assert.deepEqual(now.ends, ['초록', '초록', '초록', '초록']); await undo(page); assert.deepEqual(await all(doc), first); assert.equal(await doc.locator('#auto').evaluate((n, url) => n.src === url, wide), true); assert.equal(await button(page, '실행 취소').isDisabled(), true, '실행 취소 한 번');
  await page.getByRole('button', {name: '다시 실행'}).click(); await soon(page); assert.deepEqual(await all(doc), first); await field(page, '세로로 보일 곳').focus(); await page.keyboard.press('End'); await soon(page); assert.equal((await look(page, await at('#auto'))).ends[0], '파랑');
  for (const id of ids.slice(1)) { await press(id); await swap(page, tall); close((await look(page, await at(id))).mark, 1, 0.05, id); } assert.deepEqual(await all(doc), first);
  await button(page, '다음 장').click(); await soon(page, 100); assert.deepEqual(await all(doc), first, '사라지는 동안에도 크기가 그대로다'); await button(page, '이전 장').click(); await soon(page, 700); assert.deepEqual(await all(doc), first);
  const made = await save(page), css = kept(made).map(e => e.css); assert.equal(css.length, 2, '크기와 채우기가 정해진 그림을 바꾸기만 한 것은 목록에 없다'); assert.deepEqual(css.find(v => !v.width), {'object-fit': 'cover'}); assert.equal(css.find(v => v.width).height, '320px');
  const one = await alone(context, made); assert.deepEqual(await all(one), first); assert.equal((await look(one, await where(one, '#auto'))).ends[0], '파랑'); close((await look(one, await where(one, '#attr'))).mark, 1, 0.05); await one.evaluate(() => onbatangPresentation.go(1)); await soon(one, 60); assert.deepEqual(await all(one), first); assert.deepEqual(errors, []);
});

test('아래로 긴 쪽의 그림은 틀을 맞추고 바꾼 뒤에도 좁은 화면에서 너비 안에 들고 눌리지 않는다', options, async t => {
  const {page, context, errors} = await start(t), wide = await card(page, 900, 600), tall = await card(page, 400, 1200);
  const {doc, at, press} = await open(page, base(`<style>main{max-width:1000px;margin:0 auto;padding:20px;box-sizing:border-box}img{max-width:100%}</style><main><p><img id="a" src="${wide}"></p><p><a href="#x"><img id="b" src="${wide}"></a></p><p style="height:2400px">글</p></main>`)), first = await size(doc, '#a');
  const show = s => doc.locator(s).evaluate(n => n.scrollIntoView({block: 'center', behavior: 'instant'})), NEW = 'img[data-oe^="n"]'; await show('#a'); await press('#a'); await swap(page, tall); assert.deepEqual(await size(doc, '#a'), first);
  await show('#b'); await press('#b'); await button(page, '늘이기').click(); await soon(page); assert.deepEqual(await size(doc, '#b'), first);
  await page.locator('.cv-hx-bar input[type=file]').first().setInputFiles({name: '배너.png', mimeType: 'image/png', buffer: Buffer.from(wide.split(',')[1], 'base64')}); await doc.locator(NEW).waitFor(); await soon(page, 200); await field(page, '너비').fill('900'); await page.keyboard.press('Enter'); await soon(page); const [w, h] = await size(doc, NEW); close(w, 900, 1); close(h, 320, 1);
  const one = await alone(context, await save(page)); await one.setViewportSize({width: 1280, height: 720}); await soon(one, 200); for (const s of ['#a', '#b']) (await size(one, s)).forEach((v, i) => close(v, first[i], 1, s)); (await size(one, NEW)).forEach((v, i) => close(v, [w, h][i], 1));
  await one.setViewportSize({width: 390, height: 800}); await soon(one, 200); assert.ok(await one.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '옆으로 밀리지 않는다');
  for (const [s, rate] of [['#a', 1.5], ['#b', 1.5], [NEW, 900 / 320]]) { await one.locator(s).evaluate(n => { document.querySelectorAll('img').forEach(v => { v.style.visibility = v === n ? '' : 'hidden'; }); n.scrollIntoView({block: 'center'}); }); const r = await where(one, s); assert.ok(r.x >= 0 && r.x + r.w <= 390 && r.w > 300, `${s} ${JSON.stringify(r)}`); close(r.w / r.h, rate, rate * 0.13, s); close((await look(one, r)).mark, 1, 0.13, s); } assert.deepEqual(errors, []);
});

test('글 옆에 놓인 사진의 높이를 바꿔도 휴대폰 너비에서 옆으로 넘치지 않는다', options, async t => {
  const {page, errors} = await start(t), wide = await card(page, 900, 600);
  const {press} = await openLong(page, base(`<style>main{max-width:1000px;margin:0 auto;padding:20px;box-sizing:border-box;font-size:24px}#row{display:flex;gap:24px;align-items:center}#a{width:360px;border-radius:12px}@media(max-width:600px){#row{flex-direction:column}}</style><main><div id="row"><img id="a" src="${wide}"><div>사진 옆에 적은 글이에요. 줄이 바뀔 만큼 길게 적어 두어서 사진의 자리가 좁아질 수 있어요. 사진은 정해 둔 너비를 지켜야 해요. 그래서 글이 여러 줄이 돼요.</div></div><p style="height:2400px">글</p></main>`));
  await press('#a'); await field(page, '높이').fill('140'); await page.keyboard.press('Enter'); await soon(page); const html = await save(page);
  for (const [name, browser] of await engines(t)) for (const width of [390, 1280]) { const s = await visit(t, browser, html, 'page', {viewport: {width, height: 800}}); assert.equal(await s.frame.evaluate(() => document.documentElement.scrollWidth), width, `${name} ${width}`); const [w, h] = await size(s.frame, '#a'); if (width > 600) { close(w, 360, 1, name); close(h, 140, 1, name); } else assert.ok(w > 300 && w <= 350, `${name} ${w}`); await s.close(); }
  assert.deepEqual(errors, []);
});
