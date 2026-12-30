// HTML 고치기: 복사와 붙여넣기, 바깥에서 온 그림과 글, 그림 파일 놓기, 모양 복사, 그리고 틀이 다른 쪽으로 떠나지 않게 지키는 것.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {alone, base, drag, engines, opened, openLong, options, pick, png, save, setup, start, visit} from './html-edit-kit.mjs';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAFElEQVR42mP8z8Dwn4EIwDiqkL4KAc0eB/0kx8sXAAAAAElFTkSuQmCC';
// 장마다 글자와 칸의 모양을 따로 정해 둔 발표. 첫 장의 것을 둘째 장에 그대로 옮기면 모습이 달라진다.
const two = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>body{margin:0}.slide{position:absolute;inset:0;width:1920px;height:1080px;display:none;background:#fff}.slide.on{display:block}
h2,p{margin:0}.one h2{position:absolute;left:200px;top:120px;width:700px;font-size:72px;color:#aa1133;text-align:right;letter-spacing:2px}.two h2{font-size:30px;color:#00aa55;text-transform:uppercase}
.one .card{position:absolute;left:200px;top:400px;width:500px;padding:30px;background:#ffe9a8;border-radius:24px}.one .card p{font-size:40px;color:#224488}.two .card{background:#eee}.two .card p{font-size:18px;color:#999}
#deep{position:absolute;left:1100px;top:700px;font-size:44px;color:#663399}svg{position:absolute;left:1100px;top:150px}.one text{font-size:40px;fill:#cc5500}#pic{position:absolute;left:1500px;top:700px;width:200px;height:150px}#low{position:absolute;left:300px;top:700px}</style></head><body>
<section class="slide one on"><h2 id="head">첫 장의 제목</h2><div class="card" id="card"><p id="line">카드 안의 글</p></div><div id="deep">이름으로 꾸민 글</div><svg id="chart" viewBox="0 0 400 200" width="800" height="400"><rect id="bar" x="40" y="60" width="80" height="120" fill="#3366cc"/><text id="label" x="40" y="40">벡터 글</text></svg><img id="pic" src="${PNG}"></section>
<section class="slide two"><h2 id="low">다음 장</h2></section>
<script>let at=0;const all=[...document.querySelectorAll('.slide')];window.onbatangPresentation={getState:()=>({index:at,total:2,title:'',notes:'',cues:[]}),go:i=>{at=i;all.forEach((n,k)=>n.classList.toggle('on',k===i));dispatchEvent(new Event('onbatang:change'))}};
addEventListener('keydown',e=>{if(e.key==='ArrowRight')onbatangPresentation.go(Math.min(1,at+1));if(e.key==='ArrowLeft')onbatangPresentation.go(Math.max(0,at-1))});</script></body></html>`;
const wait = (page, ms = 150) => page.waitForTimeout(ms);
const shift = async (page, press, ...selectors) => { await press(selectors[0]); await page.keyboard.down('Shift'); for (const s of selectors.slice(1)) await press(s); await page.keyboard.up('Shift'); };
const go = async (page, name) => { await page.getByRole('button', {name, exact: true}).click(); await wait(page); };
/** 새로 넣은 것들의 모습(문서 차례로) */
const fresh = doc => doc.evaluate(() => [...document.querySelectorAll('[data-oe^="n"]')].filter(n => !n.dataset.oe.includes('-')).map(n => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return {tag: n.localName, text: n.textContent.trim(), at: [r.left, r.top].map(Math.round), size: [r.width, r.height].map(Math.round), font: s.fontSize, color: s.color, align: s.textAlign, fill: s.backgroundColor, shown: r.width > 0}; }));
const look = (doc, selector) => doc.evaluate(s => { const n = document.querySelector(s), r = n.getBoundingClientRect(), c = getComputedStyle(n); return {tag: n.localName, text: n.textContent.trim(), at: [r.left, r.top].map(Math.round), size: [r.width, r.height].map(Math.round), font: c.fontSize, color: c.color, align: c.textAlign, fill: c.backgroundColor, shown: r.width > 0}; }, selector);
const toast = page => page.locator('#toast');
/** 진짜 파일을 끌어다 놓는 신호를 브라우저에 보낸다. */
const dropper = async (context, page) => { const cdp = await context.newCDPSession(page); return async (files, x, y) => { for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', {type, x, y, data: {items: [], files, dragOperationsMask: 1}}); await wait(page, 500); }; };

test('둘을 복사해 다른 장에 붙이면 글자 크기, 색, 너비가 같고, 저장본에서 그 장에만 보인다', options, async t => {
  const {page, context, doc, press, errors} = await setup(t, two), title = await look(doc, '#head'), card = await look(doc, '#card'), line = await look(doc, '#line'), deep = await look(doc, '#deep');
  await shift(page, press, '#deep', '#head', '#card'); assert.equal(await page.locator('.cv-hx-picked b').textContent(), '3개를 골랐어요');
  await page.keyboard.press('Control+c'); await wait(page); await go(page, '다음 장'); await page.keyboard.press('Control+v'); await wait(page, 300);
  const made = await fresh(doc); assert.deepEqual(made, [title, card, deep], JSON.stringify(made)); assert.equal(await page.locator('.cv-hx-picked b').textContent(), '3개를 골랐어요', '붙인 것이 골라져 있다');
  const inner = doc.locator('[data-oe^="n"] > p'); assert.deepEqual(await inner.evaluate(n => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return [[r.left, r.top].map(Math.round), [r.width, r.height].map(Math.round), s.fontSize, s.color]; }), [line.at, line.size, line.font, line.color]);
  // 한 번 더 붙이면 겹치지 않게 비켜 놓이고, 실행 취소 한 번에 하나씩 돌아온다
  await page.keyboard.press('Control+v'); await wait(page, 300); const again = await fresh(doc), step = Math.round(24 / await doc.evaluate(() => 1) / (await page.locator('.cv-hx-frame').evaluate(n => n.getBoundingClientRect().width / 1920)));
  assert.equal(again.length, 6); again.slice(3).forEach((v, i) => { assert.ok(Math.abs(v.at[0] - made[i].at[0] - step) <= 1 && Math.abs(v.at[1] - made[i].at[1] - step) <= 1, JSON.stringify([v.at, made[i].at, step])); });
  await page.keyboard.press('Control+z'); await wait(page); assert.equal((await fresh(doc)).length, 3);
  // 첫 장에는 나오지 않는다. 저장본도 같고, 다시 열어도 같다
  await go(page, '이전 장'); assert.deepEqual((await fresh(doc)).filter(v => v.shown), []); const html = await save(page), copy = await alone(context, html);
  assert.deepEqual((await fresh(copy)).filter(v => v.shown), []); await copy.keyboard.press('ArrowRight'); await wait(copy); assert.deepEqual(await fresh(copy), made); await copy.close();
  assert.deepEqual(errors, []);
});

test('같은 장에서는 비켜 붙고, 잘라 붙이기는 제자리에 붙으며 실행 취소 두 번으로 돌아온다', options, async t => {
  const {page, doc, press, errors} = await setup(t, two), before = await look(doc, '#card'), k = await page.locator('.cv-hx-frame').evaluate(n => n.getBoundingClientRect().width / 1920);
  await press('#deep'); await page.keyboard.press('Control+c'); await page.keyboard.press('Control+v'); await wait(page, 300);
  const [one] = await fresh(doc), from = await look(doc, '#deep'); assert.ok(Math.abs(one.at[0] - from.at[0] - 24 / k) <= 1 && Math.abs(one.at[1] - from.at[1] - 24 / k) <= 1); assert.deepEqual([one.size, one.font, one.color], [from.size, from.font, from.color]);
  await page.keyboard.press('Control+z'); await wait(page); assert.deepEqual(await fresh(doc), []);
  await press('#card'); await page.keyboard.press('Control+x'); await wait(page, 200); assert.equal(await doc.locator('#card').isVisible(), false);
  await page.keyboard.press('Control+v'); await wait(page, 300); assert.deepEqual(await fresh(doc), [before]);
  // 새로 넣은 것을 자르면 목록에서 빠지고, 다른 장에 다시 붙는다
  await page.keyboard.press('Control+x'); await wait(page, 200); assert.deepEqual(await fresh(doc), []); await go(page, '다음 장'); await page.keyboard.press('Control+v'); await wait(page, 300); assert.deepEqual(await fresh(doc), [before]);
  for (let i = 0; i < 2; i++) await page.keyboard.press('Control+z'); await wait(page); await go(page, '이전 장'); assert.deepEqual(await fresh(doc), [before]);
  for (let i = 0; i < 2; i++) await page.keyboard.press('Control+z'); await wait(page); assert.equal(await doc.locator('#card').isVisible(), true); assert.deepEqual(await fresh(doc), []); assert.equal(await page.getByRole('button', {name: '실행 취소'}).isDisabled(), true);
  assert.deepEqual(errors, []);
});

test('길게 내려가는 쪽에서는 보고 있는 곳에 붙고, 가려지지 않으며, 휴대폰 너비 안에 든다', options, async t => {
  const {page, context, errors} = await start(t); await pick(page, 'class-page'); const {doc, press} = await opened(page), roll = top => doc.evaluate(top => scrollTo({top, behavior: 'instant'}), top); await wait(page, 300);
  await press('h1'); await page.keyboard.press('Control+c'); await roll(900); await wait(page, 200); await page.keyboard.press('Control+v'); await wait(page, 300);
  // 첫 화면의 칸은 넘치는 것을 가린다. 그 안에 넣으면 붙인 것이 보이지 않는다
  assert.deepEqual(await doc.evaluate(() => { const n = document.querySelector('[data-oe^="n"]'), r = n.getBoundingClientRect(); return [Math.round(r.top), document.elementsFromPoint(r.left + 60, r.top + r.height / 4).includes(n), document.elementsFromPoint(r.left + 60, r.top + r.height * 0.75).includes(n)]; }), [114, true, true]);
  const phone = await context.newPage(); await phone.setViewportSize({width: 390, height: 800}); await phone.setContent(await save(page)); await wait(phone, 300);
  assert.deepEqual(await phone.evaluate(() => { const r = document.querySelector('[data-oe^="n"]').getBoundingClientRect(); return [document.documentElement.scrollWidth, r.left >= 0, r.right <= 390]; }), [390, true, true]); await phone.close(); assert.deepEqual(errors, []);
});

test('길게 내려가는 쪽에 붙인 표와 넓은 칸은 엣지와 WebKit 모두 좁은 화면에서 너비 안에 든다', options, async t => {
  const {page, errors} = await start(t), {doc, at} = await openLong(page, base(`<style>#one table{width:100%}table{border-collapse:collapse;font-size:24px}td{border:1px solid #999;padding:8px}section{min-height:1300px}</style><main style="max-width:1100px;margin:0 auto"><section id="one"><table id="tb"><tr><td>월</td><td>화</td><td>수</td></tr><tr><td>국어</td><td>수학</td><td>과학</td></tr></table><div id="box" style="background:#eef">넓은 칸</div></section><section id="two"><h2>다음</h2></section></main>`));
  const cell = await at('#tb td'); await page.mouse.click(cell.x + 12, cell.y + cell.h / 2); await wait(page, 80); for (let i = 0; i < 4 && await page.locator('.cv-hx-panel').getAttribute('data-for') !== await doc.evaluate(() => document.querySelector('#tb').dataset.oe); i++) { await page.getByRole('button', {name: '바깥 칸 고르기'}).click(); await wait(page, 80); }
  const paste = async () => { await page.keyboard.press('Control+c'); await doc.evaluate(() => scrollTo(0, 1320)); await wait(page, 150); await page.keyboard.press('Control+v'); await wait(page, 300); await doc.evaluate(() => scrollTo(0, 0)); await wait(page, 150); };
  await paste(); const wide = await at('#box'); await page.mouse.click(wide.x + wide.w - 8, wide.y + wide.h / 2); await wait(page, 80); await paste(); const html = await save(page);
  for (const [name, browser] of await engines(t)) for (const width of [390, 768]) {
    const s = await visit(t, browser, html, 'page', {viewport: {width, height: 800}}); assert.deepEqual(await s.frame.evaluate(() => [document.documentElement.scrollWidth, [...document.querySelectorAll('[data-oe^="n"]:not([data-oe*="-"])')].map(n => { const r = n.getBoundingClientRect(); return [n.localName, r.width > 200, r.left >= 0 && r.right <= innerWidth]; })]), [width, [['table', true, true], ['div', true, true]]], `${name} ${width}`); await s.close();
  }
  assert.deepEqual(errors, []);
});

test('큰 사진이 든 칸이 있어도, 옮길 때마다 사진을 다시 보내거나 다시 읽지 않는다', options, async t => {
  const {page, errors} = await start(t), photo = Buffer.concat([await png(page, '#3aa0a8'), Buffer.alloc(1200000, 7)]).toString('base64');
  await page.locator('[data-html-edit-input]').setInputFiles({name: '큰 사진.html', mimeType: 'text/html', buffer: Buffer.from(two.replace('<p id="line">', `<img alt="" width="60" src="data:image/png;base64,${photo}">$&`))}); const {doc, at} = await opened(page), r = await at('#card');
  await page.mouse.click(r.x + r.w - 8, r.y + r.h - 8); await wait(page, 80); await page.keyboard.press('Control+c'); await go(page, '다음 장'); await page.keyboard.press('Control+v'); await wait(page, 500); assert.deepEqual((await fresh(doc)).map(v => v.at), [[200, 400]]);
  await doc.evaluate(() => { window.sent = window.read = 0; const seen = new WeakSet(), spy = (p, name, fn) => { const d = Object.getOwnPropertyDescriptor(p, name); Object.defineProperty(p, name, {...d, get() { const v = d.get.call(this); fn(this, v); return v; }}); }; spy(Element.prototype, 'innerHTML', (_, v) => { window.read += v.length; }); spy(MessageEvent.prototype, 'data', (e, v) => { if (v?.type === 'apply' && !seen.has(e)) { seen.add(e); window.sent += JSON.stringify(v.edits).length; } }); });
  const [was] = await fresh(doc); for (let i = 0; i < 4; i++) { await page.keyboard.press('ArrowDown'); await wait(page, 60); } assert.equal((await fresh(doc))[0].at[1], was.at[1] + 4); const [sent, read] = await doc.evaluate(() => [window.sent, window.read]); assert.ok(sent > 0 && sent < 400000 && read < 400000, `보낸 글 ${sent}, 읽은 글 ${read}`);
  // 지웠다가 되살려도, 발표가 틀을 새로 열어도 사진이 그대로다
  const drawn = f => f.evaluate(() => document.querySelector('[data-oe^="n"] img')?.naturalWidth); await page.keyboard.press('Delete'); await wait(page); assert.equal(await drawn(doc), undefined); await page.getByRole('button', {name: '실행 취소'}).click(); await wait(page, 300); assert.equal(await drawn(doc), 90);
  await doc.evaluate(() => location.reload()).catch(() => {}); await wait(page, 3000); const next = page.frames().find(f => f !== page.mainFrame()); await next.waitForFunction(() => document.querySelector('[data-oe^="n"] img')?.naturalWidth === 90); assert.deepEqual(errors, []);
});

test('벡터 조각은 벡터가 없는 장에도 같은 자리와 크기로 붙고, 저장본에서도 보인다', options, async t => {
  const {page, context, doc, press, errors} = await setup(t, two), spot = s => doc.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }, s), bar = await spot('#bar'), label = await spot('#label');
  await shift(page, press, '#bar', '#label'); await page.keyboard.press('Control+c'); await go(page, '다음 장'); await page.keyboard.press('Control+v'); await wait(page, 300);
  const look = frame => frame.evaluate(() => [...document.querySelectorAll('[data-oe^="n"] > :is(rect,text)')].map(n => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return [[r.left, r.top, r.width, r.height].map(Math.round), s.fill]; }));
  assert.deepEqual(await look(doc), [[bar, 'rgb(51, 102, 204)'], [label, 'rgb(204, 85, 0)']]);
  await drag(page, await page.locator('.cv-hx-frame').evaluate((n, [x, y, w, h]) => { const r = n.getBoundingClientRect(), k = r.width / 1920; return [r.left + (x + w / 2) * k, r.top + (y + h / 2) * k]; }, bar), [60, 0]); const moved = await look(doc); assert.ok(moved[0][0][0] > bar[0] + 50, '붙인 것은 끌어 옮길 수 있다');
  const copy = await alone(context, await save(page)); await copy.keyboard.press('ArrowRight'); await wait(copy); assert.deepEqual(await look(copy), moved); await copy.close(); assert.deepEqual(errors, []);
});

test('바깥에서 복사한 글과 그림을 붙이고, 단추로도 복사해 붙인다', options, async t => {
  const {page, context, doc, press, errors} = await setup(t, two); await context.grantPermissions(['clipboard-read', 'clipboard-write']); const panel = page.locator('.cv-hx-panel');
  const picture = (await png(page, '#3aa0a8')).toString('base64'), clipboard = parts => page.evaluate(async ({text, image}) => { document.querySelector('.cv-hx-bar .btn').focus(); await navigator.clipboard.write([new ClipboardItem({...(text ? {'text/plain': new Blob([text], {type: 'text/plain'})} : {}), ...(image ? {'image/png': new Blob([Uint8Array.from(atob(image), c => c.charCodeAt(0))], {type: 'image/png'})} : {})})]); }, parts);
  // 단추로 복사하면 컴퓨터 클립보드에도 글이 적히고, 다른 장에서는 오른쪽 칸에 붙여넣기가 보인다
  await press('#head'); await panel.getByRole('button', {name: '복사', exact: true}).click(); await wait(page, 300); assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '첫 장의 제목'); assert.match(await toast(page).textContent(), /붙일 장으로 가서/);
  await go(page, '다음 장'); await page.keyboard.press('Control+v'); await wait(page, 300); assert.deepEqual((await fresh(doc)).map(v => v.text), ['첫 장의 제목'], '바깥 단추에 초점이 있어도 글쇠로 붙는다'); await page.keyboard.press('Control+z'); await wait(page);
  await page.keyboard.press('Escape'); await panel.getByRole('button', {name: '여기에 붙여넣기'}).click(); await wait(page, 300); assert.equal((await fresh(doc))[0].font, '72px'); await page.keyboard.press('Control+z'); await wait(page);
  // 그사이 다른 것을 복사했으면 그것이 붙는다. 글은 글자만, 줄은 그대로
  await clipboard({text: '준비물 <b>실내화</b>\n물통'}); await page.keyboard.press('Control+v'); await wait(page, 300); let [box] = await fresh(doc); assert.deepEqual([box.tag, box.text], ['div', '준비물 <b>실내화</b>물통']); assert.equal(await doc.locator('[data-oe^="n"] br').count(), 1);
  await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Control+z'); await wait(page); await page.keyboard.press('Control+v'); await wait(page, 300); assert.equal((await fresh(doc)).length, 1, '틀 안에 초점이 있어도 같다'); await page.keyboard.press('Control+z'); await wait(page);
  await clipboard({text: '가'.repeat(5001)}); await page.keyboard.press('Control+v'); await wait(page, 300); assert.deepEqual(await fresh(doc), []); assert.match(await toast(page).textContent(), /5,000자까지/);
  // 그림: 고른 것이 없으면 새로 넣고, 그림 하나를 골랐으면 그 그림을 바꾼다. 글이 함께 온 것(문서에서 복사한 글)은 글로 넣는다
  await clipboard({image: picture}); await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Control+v'); await wait(page, 500); [box] = await fresh(doc); assert.deepEqual([box.tag, box.size], ['img', [480, 320]]); await page.keyboard.press('Control+z'); await go(page, '이전 장');
  await press('#pic'); await page.keyboard.press('Control+v'); await wait(page, 500); assert.deepEqual(await fresh(doc), []); assert.equal(await doc.locator('#pic').evaluate(n => n.naturalWidth), 90); await page.keyboard.press('Control+z'); await wait(page); assert.equal(await doc.locator('#pic').getAttribute('src'), PNG);
  await clipboard({text: '표의 글', image: picture}); await page.keyboard.press('Control+v'); await wait(page, 300); assert.deepEqual((await fresh(doc)).map(v => v.text), ['표의 글']); await page.keyboard.press('Control+z');
  // 치는 중에는 글자만 들어가고, 적는 칸에서는 그 칸에 붙는다
  await clipboard({text: '붙인 말'}); await press('#head'); await page.keyboard.press('Enter'); await page.keyboard.press('Control+v'); await page.keyboard.press('Escape'); await wait(page); assert.equal(await doc.locator('#head').textContent(), '붙인 말'); assert.deepEqual(await fresh(doc), []);
  assert.deepEqual(errors, []);
});

test('그림 파일은 놓은 자리에 들어가거나 그 그림을 바꾸고, 틀은 떠나지 않는다', options, async t => {
  const {page, context, doc, at, press, errors} = await setup(t, two), drop = await dropper(context, page), dir = await mkdtemp(join(tmpdir(), 'hx-clip-')); t.after(() => rm(dir, {recursive: true, force: true}));
  const file = async (name, data) => { const path = join(dir, name); await writeFile(path, data); return path; }, small = await file('우리 반.png', await png(page, '#3aa0a8')), other = await file('둘째.png', await png(page, '#dd8833')), big = await file('큰 그림.png', Buffer.alloc(9 * 1024 * 1024)), memo = await file('안내.txt', '글');
  const frame = await page.locator('.cv-hx-frame').boundingBox(), k = frame.width / 1920, on = (x, y) => [frame.x + x * k, frame.y + y * k];
  await drop([small], ...on(900, 900)); let [made] = await fresh(doc); assert.deepEqual([made.tag, made.size], ['img', [480, 320]]); assert.ok(Math.abs(made.at[0] + 240 - 900) <= 2 && Math.abs(made.at[1] + 160 - 900) <= 2, String(made.at)); await page.keyboard.press('Control+z'); await wait(page);
  // 그림 위에 놓으면 그 그림을 바꾼다
  const r = await at('#pic'); await drop([small], r.x + r.w / 2, r.y + r.h / 2); assert.deepEqual(await fresh(doc), []); assert.notEqual(await doc.locator('#pic').getAttribute('src'), PNG); await page.keyboard.press('Control+z'); await wait(page); assert.equal(await doc.locator('#pic').getAttribute('src'), PNG);
  // 여럿은 비켜 놓이고 실행 취소 한 번이다. 넣지 못한 것은 알린다
  await drop([small, other, memo], ...on(900, 800)); made = await fresh(doc); assert.equal(made.length, 2); assert.ok(made[1].at[0] - made[0].at[0] > 20); assert.match(await toast(page).textContent(), /1개는 넣지 못했어요/); await page.keyboard.press('Control+z'); await wait(page); assert.deepEqual(await fresh(doc), []);
  await drop([big], ...on(900, 900)); assert.match(await toast(page).textContent(), /8MB/); await drop([memo], ...on(900, 900)); assert.match(await toast(page).textContent(), /그림 파일/); assert.deepEqual(await fresh(doc), []);
  // 무대 바깥(위 막대)에 놓으면 화면 가운데에 넣고, 온바탕이 그 파일로 넘어가지 않는다
  await drop([small], 700, 20); [made] = await fresh(doc); assert.ok(Math.abs(made.at[0] + 240 - 960) <= 2); await page.keyboard.press('Control+z'); await wait(page);
  // 치는 중과 눌러 보기에서는 넣지 않는다
  await press('#head'); await page.keyboard.press('Enter'); await wait(page); await drop([small], ...on(900, 900)); assert.match(await toast(page).textContent(), /치는 중/); assert.equal(await page.locator('.cv-hx.typing').count(), 1); await page.keyboard.press('Escape');
  await page.getByRole('button', {name: '눌러 보기'}).click(); await drop([small], ...on(900, 900)); assert.match(await toast(page).textContent(), /눌러 보는 중/); assert.deepEqual(await fresh(doc), []); assert.equal(await doc.locator('#head').isVisible(), true); assert.equal(await page.locator('.cv-hx').count(), 1);
  assert.deepEqual(errors, []);
});

test("'눌러 보기'에서 쪽 안 링크는 그 자리로 가고, 바깥 링크는 막는다", options, async t => {
  const {page, errors} = await start(t); await pick(page, 'class-page'); let {doc, press} = await opened(page); const near = () => doc.locator('#dates').evaluate(n => n.getBoundingClientRect().top);
  await press('h1'); await page.getByRole('button', {name: '기울임'}).click(); await wait(page); await page.getByRole('button', {name: '눌러 보기'}).click(); await wait(page); assert.ok(await near() > 200);
  await press('a[href="#dates"]'); await wait(page, 900); assert.ok(Math.abs(await near()) < 200, String(await near())); assert.equal(await doc.locator('h1').evaluate(n => getComputedStyle(n).fontStyle), 'italic'); assert.equal(page.frames().filter(f => f !== page.mainFrame()).length, 1);
  await doc.locator('a[href^="tel:"]').evaluate(n => n.scrollIntoView({block: 'center', behavior: 'instant'})); await press('a[href^="tel:"]'); assert.match(await toast(page).textContent(), /다른 곳을 여는 링크/); assert.deepEqual(errors, []);
});

test('발표가 스스로 다른 쪽으로 넘어가도 보던 장으로 다시 열고, 고친 것과 저장이 그대로다', options, async t => {
  const {page, doc, press, errors} = await setup(t, two.replace('</h2></section>\n<script>', '</h2><form><button id="send">보내기</button></form><button id="away" onclick="location.href=\'about:blank\'">나가기</button></section>\n<script>')); assert.equal(await doc.locator('#away').count(), 1);
  await press('#head'); await page.getByRole('button', {name: '기울임'}).click(); await go(page, '다음 장'); await page.getByRole('button', {name: '눌러 보기'}).click(); await wait(page);
  await press('#send'); await wait(page, 300); assert.equal(await doc.locator('#low').isVisible(), true, '양식은 보내지 않는다');
  await press('#away'); await page.waitForFunction(() => /다시 열었어요/.test(document.querySelector('#toast')?.textContent), null, {timeout: 12000}); await wait(page, 400);
  const {doc: again} = await opened(page); assert.equal(await again.locator('#low').isVisible(), true, '보던 장이다'); assert.equal(await page.locator('.cv-hx-page').textContent(), '2 / 2');
  await page.getByRole('button', {name: '고치기', exact: true}).click(); await go(page, '이전 장'); assert.equal(await again.locator('#head').evaluate(n => getComputedStyle(n).fontStyle), 'italic'); assert.match(await save(page), /font-style/); assert.deepEqual(errors, []);
});

test('모양 복사는 한 번 누르면 한 번, 두 번 누르면 끌 때까지 입히고, 벡터 글에도 입힌다', options, async t => {
  const {page, doc, press, errors} = await setup(t, two), panel = page.locator('.cv-hx-panel'), brush = panel.getByRole('button', {name: '모양 복사'}), css = (s, ...names) => doc.locator(s).evaluate((n, names) => names.map(v => getComputedStyle(n).getPropertyValue(v)), names), was = await look(doc, '#deep');
  await press('#head'); await brush.click(); await wait(page); assert.equal(await panel.locator('.cv-hx-brush').count(), 1); assert.equal(await css('#deep', 'cursor').then(v => v[0]), 'copy');
  await press('#deep'); await wait(page); const now = await look(doc, '#deep'); assert.deepEqual([now.font, now.color, now.align, now.at], ['72px', 'rgb(170, 17, 51)', 'right', was.at], '자리는 그대로다'); assert.equal(await panel.locator('.cv-hx-brush').count(), 0); assert.equal(await doc.evaluate(() => document.querySelector('[data-oe]') && getSelection().toString()), '');
  await press('#line'); await wait(page); assert.equal((await css('#line', 'font-size'))[0], '40px', '한 번만 입힌다'); await page.keyboard.press('Control+z'); await wait(page); assert.deepEqual(await look(doc, '#deep'), was);
  // 두 번 누르면 이어서 입히고 Esc 로 끈다. 벡터 글에는 fill 로, 보이는 크기가 같게 적는다(viewBox 가 두 배라 72px 은 36)
  await press('#head'); await brush.dblclick(); await wait(page); assert.equal(await panel.getByRole('button', {name: '여러 개에 이어서'}).getAttribute('aria-pressed'), 'true');
  await press('#line'); await press('#bar'); await wait(page); assert.match(await toast(page).textContent(), /글에만 입힐 수 있어요/); await press('#label'); await wait(page); assert.deepEqual(await css('#line', 'font-size', 'color'), ['72px', 'rgb(170, 17, 51)']); assert.deepEqual(await css('#label', 'font-size', 'fill'), ['36px', 'rgb(170, 17, 51)']);
  await page.keyboard.press('Escape'); await wait(page); await press('#deep'); await wait(page); assert.equal((await css('#deep', 'font-size'))[0], '44px'); for (let i = 0; i < 2; i++) await page.keyboard.press('Control+z'); await wait(page); assert.deepEqual(await css('#label', 'font-size', 'fill'), ['40px', 'rgb(204, 85, 0)']);
  // 글쇠로는 고른 것 모두에 한 번에 입힌다. 칠이 없는 글의 모양을 칸에 입혀도 칸은 사라지지 않는다
  await press('#label'); await page.keyboard.press('Control+Alt+c'); await wait(page); await shift(page, press, '#deep', '#head'); await page.keyboard.press('Control+Alt+v'); await wait(page); assert.deepEqual([await css('#deep', 'font-size', 'color'), await css('#head', 'font-size', 'color')], [['80px', 'rgb(204, 85, 0)'], ['80px', 'rgb(204, 85, 0)']]);
  await page.keyboard.press('Control+z'); await wait(page); assert.deepEqual([(await css('#deep', 'color'))[0], (await css('#head', 'color'))[0]], ['rgb(102, 51, 153)', 'rgb(170, 17, 51)']);
  assert.deepEqual(errors, []);
});

test('장은 통째로 복사하거나 복제하지 않고 알려 주며, 바탕 그림은 전처럼 복사된다', options, async t => {
  const {page, doc, press, at, errors} = await setup(t, two.replace('<h2 id="low"', `<img id="back" src="${PNG}" style="position:absolute;inset:0;width:100%;height:100%"><h2 id="low"`)), count = () => doc.locator('.slide').count(), box = await at('.one'), button = name => page.getByRole('button', {name, exact: true}), quiet = () => page.evaluate(() => { const n = document.getElementById('toast'); if (n) n.textContent = ''; });
  for (const by of [() => page.keyboard.press('Control+d'), () => button('복제').click(), () => page.keyboard.press('Control+c'), () => button('복사').click(), () => page.keyboard.press('Control+x')]) {
    await quiet(); await page.mouse.click(box.x + box.w * 0.97, box.y + box.h * 0.95); await wait(page); assert.equal(await page.locator('.cv-hx-picked b').textContent(), '구역'); await by(); await wait(page, 250); assert.match(await toast(page).textContent(), /장은 통째로/); assert.equal(await count(), 2);
  }
  assert.equal(await button('붙여넣기').isDisabled(), true); assert.equal(await button('실행 취소').isDisabled(), true);
  // 장을 덮은 그림은 장이 아니라 그림이다. 복제하고 지울 수 있다
  await go(page, '다음 장'); await press('#back'); await page.keyboard.press('Control+d'); await wait(page, 250); assert.equal(await doc.locator('.two img').count(), 2); await page.keyboard.press('Delete'); await wait(page); assert.equal(await doc.locator('.two img').count(), 1); assert.deepEqual(errors, []);
});

test('마우스를 올려 떠오른 카드를 복사하거나 복제하거나 모양을 옮겨도 평소 모습으로 붙는다', options, async t => {
  const card = (id, x) => `<div class="card" id="${id}" style="left:${x}px"><p>${id} 카드</p></div>`, hover = two.replace('</style>', '.card.card{position:absolute;top:400px;width:400px;height:200px;background:#ffe9a8;transition:all .3s}.card.card:hover{transform:translateY(-40px);background:#ff0000}.card:hover p{color:#00ff00}@media all{.card.card:hover{border-radius:90px}}</style>').replace(/<div class="card" id="card">.*?<\/div>/, card('ga', 200) + card('na', 700) + '<div id="plain" style="position:absolute;left:200px;top:800px;width:300px;height:150px;background:#ddeeff"></div>');
  const {page, doc, press, errors} = await setup(t, hover), looks = s => doc.evaluate(s => [...document.querySelectorAll(s)].map(n => { const c = getComputedStyle(n); return [c.transform, c.backgroundColor, c.borderRadius, getComputedStyle(n.querySelector('p')).color]; }), s), away = async () => { const r = await page.locator('iframe').first().boundingBox(); await page.mouse.move(r.x + 4, r.y + r.height - 4); }, want = ['none', 'rgb(255, 233, 168)', '24px', 'rgb(34, 68, 136)'];
  await press('#ga'); await wait(page, 500); assert.equal((await looks('#ga'))[0][1], 'rgb(255, 0, 0)', '마우스가 올라가 있다');
  await page.keyboard.press('Control+c'); await wait(page); await go(page, '다음 장'); await page.keyboard.press('Control+v'); await away(); await wait(page, 600); assert.deepEqual(await looks('.two [data-oe^="n"]:not([data-oe*="-"])'), [want]);
  await go(page, '이전 장'); await press('#na'); await wait(page, 500); await page.keyboard.press('Control+d'); await away(); await wait(page, 600); assert.deepEqual(await looks('.one [data-oe^="n"]:not([data-oe*="-"])'), [want]);
  // 복사한 뒤에도 발표의 올린 모습은 그대로 살아 있다
  await press('#ga'); await wait(page, 500); assert.equal((await looks('#ga'))[0][1], 'rgb(255, 0, 0)'); await page.keyboard.press('Control+Alt+c'); await press('#plain'); await page.keyboard.press('Control+Alt+v'); await wait(page, 200); assert.equal((await look(doc, '#plain')).fill, 'rgb(255, 233, 168)'); assert.deepEqual(errors, []);
});

test('스크립트와 캔버스가 든 칸을 복사하면 스크립트는 두 번 돌지 않고, 캔버스는 그림으로 붙어 저장본에도 보인다', options, async t => {
  const chart = two.replace(/<div class="card" id="card">.*?<\/div>/, `<div class="card" id="card"><p id="line">막대 0</p><script>window.runs=(window.runs||0)+1;document.getElementById('line').textContent='막대 '+window.runs</script><canvas id="draw" width="300" height="150" style="border-radius:20px"></canvas><b id="tail" style="color:#884400">끝 글</b></div>`).replace("addEventListener('keydown'", "const x=document.getElementById('draw').getContext('2d');x.fillStyle='#00aa55';x.fillRect(0,0,300,150);addEventListener('keydown'");
  const {page, doc, press, context, errors} = await setup(t, chart), made = f => f.evaluate(async () => { const n = document.querySelector('[data-oe^="n"]:not([data-oe*="-"])'), pic = n.localName === 'img' ? n : n.querySelector('img'), r = pic.getBoundingClientRect(), v = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); await pic.decode(); v.drawImage(pic, 150, 70, 1, 1, 0, 0, 1, 1); return {scripts: n.querySelectorAll('script').length, size: [Math.round(r.width), Math.round(r.height)], round: getComputedStyle(pic).borderRadius, dot: [...v.getImageData(0, 0, 1, 1).data].slice(0, 3), tail: n.querySelector('b') && getComputedStyle(n.querySelector('b')).color}; });
  const want = {scripts: 0, size: [300, 150], round: '20px', dot: [0, 170, 85], tail: 'rgb(136, 68, 0)'};
  await press('#line'); await page.keyboard.press('Control+c'); await wait(page); await go(page, '다음 장'); await page.keyboard.press('Control+v'); await wait(page, 300); assert.deepEqual(await made(doc), want);
  const html = await save(page), one = await alone(context, html); assert.equal(await one.evaluate(() => window.runs), 1); await one.keyboard.press('ArrowRight'); await wait(one); assert.deepEqual(await made(one), want); await one.close();
  // 칸을 복제하거나 캔버스만 복제해도 같다
  await page.keyboard.press('Control+z'); await wait(page); await go(page, '이전 장'); await press('#line'); await page.keyboard.press('Control+d'); await wait(page, 300); assert.deepEqual(await made(doc), want); await page.keyboard.press('Control+z'); await wait(page);
  await press('#draw'); await page.keyboard.press('Control+d'); await wait(page, 300); assert.deepEqual(await made(doc), {...want, tail: null}); assert.deepEqual(errors, []);
});

test('어두운 장에 붙인 글은 밝은 색으로 들어간다', options, async t => {
  const {page, doc, errors} = await setup(t, two.replace('.two h2{', '.two{background:#101c36!important}.two h2{')); const paste = async text => { await page.evaluate(v => { document.querySelector('.cv-hx-bar .btn').focus(); return navigator.clipboard.writeText(v); }, text); await page.keyboard.press('Control+v'); await wait(page, 300); };
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']); await paste('밝은 장'); await go(page, '다음 장'); await paste('어두운 장'); assert.deepEqual((await fresh(doc)).map(v => [v.text, v.color]).sort(), [['밝은 장', 'rgb(29, 36, 51)'], ['어두운 장', 'rgb(255, 255, 255)']]); assert.deepEqual(errors, []);
});
