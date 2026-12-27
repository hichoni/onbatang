// HTML 고치기(시험판, 브라우저): HTML 발표를 따로 여는 모드에서 고르고 · 옮기고 · 글과 색을 바꾸고 · 저장한 HTML 이 혼자서도 그 모습인지 본다.
// 스크립트가 만드는 장(원본에 글이 없음)과 줄여 그린 무대(transform scale)도 함께 본다. MINICAN_PLAYWRIGHT_PATH 가 없으면 건너뛴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const deck = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>시험 발표</title><style>
:root{--main:#123456;--bg:#fafafa}body{margin:0;background:var(--bg)}#stage{position:absolute;left:0;top:0;width:1000px;height:560px;transform:scale(1.5);transform-origin:0 0}
h1{position:absolute;left:100px;top:80px;margin:0;color:var(--main);font-size:60px;pointer-events:none}#box{position:absolute;left:100px;top:300px;width:200px;height:100px;background:#e33}
#made{position:absolute;left:500px;top:300px;width:400px}#made p{margin:0;font-size:40px}</style></head>
<body><div id="stage"><h1 id="title">처음 제목</h1><div id="box"></div><div id="made"></div></div>
<script>window.clicks=0;document.addEventListener('click',()=>window.clicks++);
const pages=['첫째 장','둘째 장'];let at=0;const draw=()=>{document.getElementById('made').innerHTML='<p>'+pages[at]+'</p>';dispatchEvent(new Event('onbatang:change'))};
window.onbatangPresentation={getState:()=>({index:at,total:2,title:pages[at],notes:'',cues:[]}),go:i=>{at=i;draw()}};draw();</script></body></html>`;
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {setStorageName,listDesigns} from '/app/store.js';
setStorageName('html-edit');try{for(const k of ['onbatang-tour-seen-v1:home','onbatang-tour-seen-v1:editor','onbatang-tour-seen-v1:news-0.45'])localStorage.setItem(k,'1');}catch{}
window.records=listDesigns;await startMinican({storage:'html-edit'});window.ready=true;</script>`;

/** 온바탕 첫 화면까지 연다. */
async function start(t, viewport = {width: 1440, height: 860}) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html'); return res.end(fixture); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch(process.env.MINICAN_CHROMIUM ? {executablePath: process.env.MINICAN_CHROMIUM, headless: true} : {channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport}), page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/fixture.html`);
  await page.waitForFunction(() => window.ready);
  return {page, context, errors};
}
/** 고치는 화면이 열리기를 기다려 그 안을 다루는 것들을 돌려준다. */
async function opened(page) {
  await page.locator('.cv-hx').waitFor();
  await page.locator('.cv-hx-wait').waitFor({state: 'hidden'});
  const doc = page.frames().find(f => f !== page.mainFrame());
  const at = async (selector, frame = doc) => { const b = await page.locator('.cv-hx-frame').boundingBox(), k = b.width / await frame.evaluate(() => innerWidth), r = await frame.evaluate(s => { const v = document.querySelector(s).getBoundingClientRect(); return {x: v.left, y: v.top, w: v.width, h: v.height}; }, selector); return {x: b.x + r.x * k, y: b.y + r.y * k, w: r.w * k, h: r.h * k, k}; };
  const press = async selector => { const r = await at(selector); await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2); await page.waitForTimeout(60); };
  return {doc, at, press};
}
async function setup(t, source = deck, viewport) {
  const {page, context, errors} = await start(t, viewport);
  await page.locator('[data-html-edit-input]').setInputFiles({name: '시험 발표.html', mimeType: 'text/html', buffer: Buffer.from(source)});
  return {page, context, errors, ...await opened(page)};
}
const alone = async (context, html) => { const page = await context.newPage(); await page.setViewportSize({width: 1920, height: 1080}); await page.setContent(html); await page.waitForTimeout(150); return page; };
const stored = page => page.evaluate(async () => (await window.records()).map(r => r.slides[0].web.html));

test('글을 고치고, 끌어 옮기고, 색을 바꾸고, 저장한 HTML 이 혼자서도 같은 모습이다', options, async t => {
  const {page, doc, at, press, errors, context} = await setup(t);
  // 두 번 눌러 글 고치기(발표에서 누를 수 없게 해 둔 제목)
  const title = await at('#title');
  await page.mouse.dblclick(title.x + title.w / 2, title.y + title.h / 2);
  await page.keyboard.type('바꾼 제목'); await page.keyboard.press('Escape');
  assert.equal(await doc.locator('#title').textContent(), '바꾼 제목');
  await page.locator('.cv-hx-panel input[aria-label="크기"]').fill('80'); await page.keyboard.press('Tab');
  await page.waitForFunction(() => true); await page.waitForTimeout(80);
  assert.equal(await doc.locator('#title').evaluate(n => getComputedStyle(n).fontSize), '80px');
  // 줄여 그린 무대 안에서도 끈 만큼 손끝을 따라간다
  const before = await at('#box');
  await page.mouse.move(before.x + 20, before.y + 20); await page.mouse.down(); await page.mouse.move(before.x + 60, before.y + 30); await page.mouse.move(before.x + 107, before.y + 53, {steps: 4}); await page.mouse.up(); await page.waitForTimeout(80);
  const after = await at('#box');
  assert.ok(Math.abs(after.x - before.x - 87) < 4 && Math.abs(after.y - before.y - 33) < 4, JSON.stringify({before, after}));
  // 모서리를 끌면 맞은편이 그 자리에 있다
  await page.mouse.move(after.x + after.w, after.y + after.h); await page.mouse.down(); await page.mouse.move(after.x + after.w * 1.5, after.y + after.h * 1.5, {steps: 4}); await page.mouse.up(); await page.waitForTimeout(80);
  const big = await at('#box');
  assert.ok(Math.abs(big.w / after.w - 1.5) < 0.06, `${big.w / after.w}`); assert.ok(Math.abs(big.x - after.x) < 2 && Math.abs(big.y - after.y) < 2);
  assert.equal(await doc.evaluate(() => window.clicks), 0, '고치는 동안에는 발표의 누르기가 돌지 않는다');
  await page.getByRole('button', {name: '저장', exact: true}).click(); await page.waitForTimeout(400);
  const [html] = await stored(page), shown = await alone(context, html);
  assert.equal(await shown.locator('#title').textContent(), '바꾼 제목');
  assert.equal(await shown.locator('#title').evaluate(n => getComputedStyle(n).fontSize), '80px');
  const box = await shown.locator('#box').boundingBox(); assert.ok(Math.abs(box.x - (big.x - (await page.locator('.cv-hx-frame').boundingBox()).x) / big.k) < 4);
  await shown.locator('#made').click(); assert.equal(await shown.evaluate(() => window.clicks), 1, '저장한 발표는 원래대로 움직인다');
  assert.ok(!/onba-edit-ui|contenteditable/.test(html.replace(/<script id="onba-html-edits-player">[\s\S]*?<\/script>/, '')));
  assert.deepEqual(errors, []);
});

test('스크립트가 만든 장도 고쳐지고, 그 장에서만 보이며, 다시 열어 이어 고친다', options, async t => {
  const {page, doc, at, press, context} = await setup(t);
  assert.equal((await page.locator('.cv-hx-page').textContent()), '1 / 2');
  const p = await at('#made p');
  await page.mouse.dblclick(p.x + 30, p.y + p.h / 2); await page.keyboard.type('새 첫 장'); await page.keyboard.press('Escape');
  await page.getByRole('button', {name: '글 넣기'}).click(); await page.waitForTimeout(120);
  assert.equal(await doc.locator('[data-oe^="n"]').count(), 1);
  await page.getByRole('button', {name: '다음 장'}).click(); await page.waitForTimeout(150);
  assert.equal(await doc.locator('#made p').textContent(), '둘째 장'); assert.equal(await doc.locator('[data-oe^="n"]').count(), 0, '넣은 글은 넣은 장에만 있다');
  await page.getByRole('button', {name: '이전 장'}).click(); await page.waitForTimeout(150);
  assert.equal(await doc.locator('#made p').textContent(), '새 첫 장'); assert.equal(await doc.locator('[data-oe^="n"]').count(), 1);
  // 문서 전체의 색
  await page.mouse.click(5, 850); const main = page.locator('[aria-label="전체 색 main"]');
  await doc.evaluate(() => 0); if (!await main.count()) { await page.locator('.cv-hx-frame').click({position: {x: 1000, y: 20}}); }
  await main.fill('#00aa55'); await page.waitForTimeout(100);
  assert.equal(await doc.locator('#title').evaluate(n => getComputedStyle(n).color), 'rgb(0, 170, 85)');
  await page.getByRole('button', {name: '저장', exact: true}).click(); await page.waitForTimeout(400);
  const [html] = await stored(page), shown = await alone(context, html);
  assert.equal(await shown.locator('#made p').textContent(), '새 첫 장');
  await shown.evaluate(() => window.onbatangPresentation.go(1)); await shown.waitForTimeout(80);
  assert.equal(await shown.locator('#made p').textContent(), '둘째 장'); assert.equal(await shown.locator('[data-oe^="n"]').count(), 0);
  // 다시 열면 고친 곳이 남아 있고, 모두 되돌리면 처음 모습이다
  await page.getByRole('button', {name: '나가기'}).click(); await page.locator('.cv-hx').waitFor({state: 'detached'});
  await page.locator('[data-html-edit-input]').setInputFiles({name: '다시.html', mimeType: 'text/html', buffer: Buffer.from(html)});
  await page.locator('.cv-hx-wait').waitFor({state: 'hidden'});
  assert.equal(await page.locator('.cv-hx-list li').count(), 3);
  for (let i = 0; i < 3; i++) await page.locator('.cv-hx-list .btn').first().click();
  const again = page.frames().find(f => f !== page.mainFrame());
  await page.waitForTimeout(100); assert.equal(await again.locator('#made p').textContent(), '첫째 장'); assert.equal(await again.locator('#title').evaluate(n => getComputedStyle(n).color), 'rgb(18, 52, 86)');
});

test('지우기 · 복제 · 실행 취소와 눌러 보기', options, async t => {
  const {page, doc, at, press} = await setup(t);
  await press('#box'); await page.keyboard.press('Delete'); await page.waitForTimeout(80);
  assert.equal(await doc.locator('#box').isVisible(), false);
  await page.keyboard.press('Control+z'); await page.waitForTimeout(80); assert.equal(await doc.locator('#box').isVisible(), true);
  await press('#box'); await page.keyboard.press('Control+d'); await page.waitForTimeout(100);
  assert.equal(await doc.locator('#stage > [data-oe^="n"]').count(), 1);
  await page.getByRole('button', {name: '눌러 보기'}).click(); await page.waitForTimeout(60); await press('#box');
  assert.equal(await doc.evaluate(() => window.clicks), 1);
  page.once('dialog', d => d.accept()); await page.getByRole('button', {name: '나가기'}).click(); await page.locator('.cv-hx').waitFor({state: 'detached'});
  assert.equal((await stored(page)).length, 0, '저장하지 않고 나가면 내 그림에 남지 않는다');
});

// 아래 시험이 쓰는 것들: 글 고치기, 저장본을 혼자 열기, 끌기
const retype = async (page, at, selector, text, spot = 0.5) => { const r = await at(selector); await page.mouse.dblclick(r.x + r.w * spot, r.y + r.h / 2); await page.keyboard.type(text); await page.keyboard.press('Escape'); await page.waitForTimeout(80); };
const save = async page => { await page.getByRole('button', {name: '저장', exact: true}).click(); await page.waitForTimeout(400); return (await stored(page))[0]; };
const drag = async (page, from, by) => { await page.mouse.move(from[0], from[1]); await page.mouse.down(); await page.mouse.move(from[0] + by[0] / 2, from[1] + by[1] / 2, {steps: 3}); await page.mouse.move(from[0] + by[0], from[1] + by[1], {steps: 3}); await page.mouse.up(); await page.waitForTimeout(120); };
const words = (frame, selector) => frame.locator(selector).evaluate(n => n.innerText);
const base = body => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>body{margin:0;font-size:48px}h1,h2,p{margin:0}</style></head><body>${body}</body></html>`;

test('한 요소를 장마다 다시 쓰는 발표: 고친 글과 자리가 다른 장에 번지지 않고, 스크립트가 쥔 조각이 떨어지지 않는다', options, async t => {
  // 글 조각(텍스트 노드)과 <b> 를 쥐고 있다가 글자만 바꾸고, 둘째 장에서는 <b> 를 떼어 낸다
  const reuse = base(`<h1 id="t" style="position:absolute;left:100px;top:80px"></h1><script>const h=document.getElementById('t'),a=document.createTextNode(''),b=document.createElement('b');h.append(a,b);let at=0;
const draw=()=>{a.nodeValue=['첫째 제목 ','둘째 제목','셋째 제목'][at];if(at===0){b.textContent='하나';h.append(b)}else if(b.parentNode)h.removeChild(b);dispatchEvent(new Event('onbatang:change'))};
window.onbatangPresentation={getState:()=>({index:at,total:3}),go:i=>{at=i;draw()}};draw();</script>`);
  const {page, doc, at, errors, context} = await setup(t, reuse), first = await doc.locator('#t').boundingBox();
  await retype(page, at, '#t', '내가 고친 제목');
  const r = await at('#t'); await drag(page, [r.x + 40, r.y + r.h / 2], [120, 90]); const moved = await at('#t');
  assert.ok(moved.x > r.x + 80 && moved.y > r.y + 60);
  const check = async (frame, go) => {
    await go(1); assert.equal(await words(frame, '#t'), '둘째 제목'); const second = await frame.locator('#t').evaluate(n => n.getBoundingClientRect().left); assert.equal(second, 100, '자리도 둘째 장에는 번지지 않는다');
    await go(2); assert.equal(await words(frame, '#t'), '셋째 제목'); await go(0); assert.equal(await words(frame, '#t'), '내가 고친 제목'); assert.ok(await frame.locator('#t').evaluate(n => n.getBoundingClientRect().left) > 200);
  };
  const step = frame => async i => { await frame.evaluate(n => window.onbatangPresentation.go(n), i); await page.waitForTimeout(80); };
  assert.equal(await page.locator('.cv-hx-panel select[aria-label="글꼴"]').count(), 1, '고친 뒤에도 글꼴과 크기를 바꿀 수 있다');
  await check(doc, step(doc));
  const shown = await alone(context, await save(page)), broken = []; shown.on('pageerror', e => broken.push(String(e)));
  assert.equal(await words(shown, '#t'), '내가 고친 제목'); await check(shown, step(shown));
  assert.deepEqual([errors, broken], [[], []]); assert.ok(first);
});

test('복제한 카드 안의 글과 모양을 고치고, 저장한 파일에서도 차례와 글이 같다', options, async t => {
  const cards = base(`<div id="g" style="display:flex;gap:20px;padding:60px">${['하나', '둘', '셋'].map((v, i) => `<div class="c" id="c${i}" style="flex:1;padding:30px;background:#def"><h2>카드 ${v}</h2><p>설명 ${v}</p></div>`).join('')}</div>`);
  const {page, doc, at, press, context, errors} = await setup(t, cards);
  const box = await at('#c1'); await page.mouse.click(box.x + 6, box.y + 6); await page.waitForTimeout(60); await page.keyboard.press('Control+d'); await page.waitForTimeout(150);
  await retype(page, at, '#g > :nth-child(4) h2', '새 카드', 0.2); assert.equal(await words(doc, '#g > :nth-child(4) h2'), '새 카드');
  await page.locator('.cv-hx-panel input[aria-label="크기"]').fill('70'); await page.keyboard.press('Tab'); await page.waitForTimeout(100);
  // 가로로 늘어서는 칸도 옆 손잡이를 따라온다
  await press('#c0 p'); const one = await at('#c0'); await page.mouse.click(one.x + 6, one.y + 6); await page.waitForTimeout(60);
  await drag(page, [one.x + one.w, one.y + one.h / 2], [60, 0]); assert.ok(Math.abs((await at('#c0')).w - one.w - 60) < 3, `${(await at('#c0')).w - one.w}`);
  const shown = await alone(context, await save(page));
  assert.deepEqual(await shown.locator('#g h2').allInnerTexts(), ['카드 하나', '카드 둘', '카드 셋', '새 카드']);
  assert.equal(await shown.locator('#g > :nth-child(4) h2').evaluate(n => getComputedStyle(n).fontSize), '70px'); assert.deepEqual(errors, []);
});

test('줄을 나눈 글, 겹친 목록, 스크립트가 채운 제목, 여러 줄 벡터 글이 저장한 뒤에도 그대로다', options, async t => {
  const mixed = base(`<p id="p" style="color:rgb(200,0,0)">빨간 문단</p><ul><li id="a">큰 항목<ul id="u"><li id="b">작은 항목</li></ul></li></ul><h2 id="s"></h2>
<svg id="v" width="900" height="400"><text id="x" x="40" y="60"><tspan x="40" dy="0">첫 줄</tspan><tspan x="40" dy="60">둘째 줄</tspan></text><rect id="q" x="500" y="100" width="200" height="100" fill="#39f"/></svg><script>document.getElementById('s').textContent='스크립트 제목'</script>`);
  const {page, doc, at, press, context, errors} = await setup(t, mixed);
  const p = await at('#p'); await page.mouse.dblclick(p.x + 40, p.y + p.h / 2); await page.keyboard.press('End'); await page.keyboard.press('Enter'); await page.keyboard.type('다음 줄'); await page.keyboard.press('Escape');
  await press('#b'); const li = await at('#a'); await page.keyboard.press('Escape'); await page.mouse.dblclick(li.x + 30, li.y + 14); await page.keyboard.press('Control+Home'); await page.keyboard.type('더 '); await page.keyboard.press('Escape'); await page.waitForTimeout(80);
  await retype(page, at, '#s', '고친 제목', 0.05);
  // 벡터 도형은 돌려도 가운데가 제자리다
  await press('#q'); const q = await at('#q'); await page.locator('.cv-hx-panel input[aria-label="돌리기"]').fill('30'); await page.keyboard.press('Tab'); await page.waitForTimeout(150);
  const w = await at('#q'); assert.ok(Math.abs(q.x + q.w / 2 - w.x - w.w / 2) < 2 && Math.abs(q.y + q.h / 2 - w.y - w.h / 2) < 2, JSON.stringify([q, w])); assert.ok(w.h > q.h * 1.3);
  await press('#x tspan'); await page.getByRole('button', {name: '바깥 칸 고르기'}).click(); await page.waitForTimeout(80); await page.locator('.cv-hx-panel textarea').fill('첫 줄\n바꾼 줄'); await page.waitForTimeout(120);
  const shown = await alone(context, await save(page));
  for (const f of [doc, shown]) {
    assert.equal(await words(f, '#p'), '빨간 문단\n다음 줄'); assert.equal(await f.locator('#u #b').innerText(), '작은 항목'); assert.match(await words(f, '#a'), /^더 큰 항목/);
    assert.equal(await words(f, '#s'), '고친 제목'); assert.deepEqual(await f.locator('#x tspan').allTextContents(), ['첫 줄', '바꾼 줄']);
  }
  assert.deepEqual(errors, []);
});

test('1초마다 다시 그리는 장에서도 고른 것이 남고, 치던 글이 끊기지 않는다', options, async t => {
  const ticking = base(`<div id="stage"></div><script>let n=0;const draw=()=>{n++;document.getElementById('stage').innerHTML='<h1 id="t">시작까지</h1><p>'+(300-n)+'초 남음</p>'};draw();setInterval(draw,200)</script>`);
  const {page, doc, at, press, errors} = await setup(t, ticking);
  await press('#t'); await page.waitForTimeout(700); assert.equal(await page.locator('.cv-hx-picked b').textContent(), '글', '다시 그려도 고른 것이 남는다');
  const r = await at('#t'); await page.mouse.dblclick(r.x + 60, r.y + r.h / 2); await page.keyboard.type('우리 반 발표까지', {delay: 80}); assert.equal(await words(doc, '#t'), '우리 반 발표까지'); await page.keyboard.press('Escape');
  const a = await words(doc, '#stage p'); await page.waitForTimeout(500); assert.equal(await words(doc, '#stage p'), a, '화면을 누르면 발표의 시간이 멈춘다');
  await page.getByRole('button', {name: '이어서'}).click(); await page.waitForTimeout(700); assert.notEqual(await words(doc, '#stage p'), a, '이어서를 누르면 다시 간다'); assert.equal(await words(doc, '#t'), '우리 반 발표까지'); assert.deepEqual(errors, []);
});

test('화면을 덮은 비치는 무늬 밑의 글을 고르고, 작은 글도 가운데를 끌면 옮겨진다', options, async t => {
  const covered = base(`<p id="t" style="position:absolute;left:300px;top:200px;font-size:26px">작은 글</p><style>#h{pointer-events:none!important}</style><div inert id="lock"><h1 id="h" style="position:absolute;left:300px;top:500px">큰 제목</h1></div><div id="g" style="position:absolute;inset:0;pointer-events:none;opacity:.3;background-image:repeating-linear-gradient(0deg,#0003 0 2px,transparent 2px 4px)"></div>`);
  const {page, doc, at, press, errors} = await setup(t, covered);
  await retype(page, at, '#h', '고친 제목'); assert.equal(await words(doc, '#h'), '고친 제목');
  await page.getByRole('button', {name: '눌러 보기'}).click(); await page.waitForTimeout(80); assert.equal(await doc.locator('#lock').getAttribute('inert'), '', '눌러 볼 때는 막아 둔 것을 돌려놓는다'); await page.getByRole('button', {name: '고치기', exact: true}).click();
  await press('#t'); const r = await at('#t'); await drag(page, [r.x + r.w / 2, r.y + r.h / 2], [0, 60]); const n = await at('#t');
  assert.ok(n.y - r.y > 50 && Math.abs(n.h - r.h) < 1, JSON.stringify([r, n]));
  await page.mouse.click(r.x + 500, r.y + 150); await page.waitForTimeout(60); assert.equal(await page.locator('.cv-hx-picked b').textContent(), '칸', '밑에 아무것도 없으면 무늬를 고른다'); assert.deepEqual(errors, []);
});

test('창 크기에 맞춰 커지는 발표는 다른 크기의 화면에서 열어도 고친 자리와 크기의 비율이 같다', options, async t => {
  const fluid = base(`<section style="position:absolute;inset:0"><h1 id="h" style="position:absolute;left:10vw;top:10vw;font-size:4vw;white-space:nowrap">첫 제목</h1><p style="position:absolute;left:10vw;top:20vw;font-size:2vw">본문</p></section>`);
  const {page, doc, at, press, context, errors} = await setup(t, fluid);
  await press('#h'); const r = await at('#h'); await drag(page, [r.x + r.w / 2, r.y + r.h / 2], [140, 60]); await page.locator('.cv-hx-panel input[aria-label="크기"]').fill('120'); await page.keyboard.press('Tab');
  await page.getByRole('button', {name: '글 넣기'}).click(); await page.waitForTimeout(150);
  const shown = await alone(context, await save(page)), rate = () => shown.evaluate(() => ['#h', '[data-oe^="n"]'].flatMap(s => { const v = document.querySelector(s).getBoundingClientRect(); return [v.left / innerWidth, v.top / innerWidth, v.width / innerWidth]; }));
  const big = await rate(); await shown.setViewportSize({width: 1280, height: 720}); await shown.waitForTimeout(150); const small = await rate();
  assert.ok(big.every((v, i) => Math.abs(v - small[i]) < 0.004), JSON.stringify([big, small])); assert.ok(big[0] > 0.15); assert.deepEqual(errors, []);
  assert.equal(await doc.evaluate(() => innerWidth), 1920);
});

test('저절로 넘어가는 발표는 화면을 누르면 멈추고, 화면을 통째로 새로 쓰는 발표도 고칠 수 있다', options, async t => {
  const auto = base(`<h1 id="t">1장</h1><button id="b" onclick="clearTimeout(timer);document.open();document.write('<!doctype html><body style=margin:0;font-size:48px><h1 id=x>새 화면</h1><p>본문</p>');document.close()">들어가기</button><script>let at=1,timer;const go=n=>{at=n;clearTimeout(timer);document.getElementById('t').textContent=at+'장';timer=setTimeout(()=>go(at+1),1500);dispatchEvent(new Event('onbatang:change'))};
window.onbatangPresentation={getState:()=>({index:at-1,total:90}),go:i=>go(i+1)};go(1)</script>`);
  const {page, doc, at, press, context, errors} = await setup(t, auto);
  await press('#t'); const now = await words(doc, '#t'); await page.waitForTimeout(2200); assert.equal(await words(doc, '#t'), now);
  await page.getByRole('button', {name: '다음 장'}).click(); await page.waitForTimeout(200); const then = await words(doc, '#t'); assert.equal(parseInt(then), parseInt(now) + 1, '멈춰 둔 차례가 한꺼번에 돌지 않는다');
  await page.getByRole('button', {name: '눌러 보기'}).click(); await press('#b'); await page.waitForTimeout(300); assert.equal(await words(doc, '#x'), '새 화면');
  await page.getByRole('button', {name: '고치기', exact: true}).click(); await retype(page, at, '#x', '고친 화면', 0.03); assert.equal(await words(doc, '#x'), '고친 화면');
  const index = await doc.evaluate(() => window.onbatangPresentation.getState().index), shown = await alone(context, await save(page)); await shown.evaluate(i => window.onbatangPresentation.go(i), index); await shown.locator('#b').click(); await shown.waitForTimeout(200); assert.equal(await words(shown, '#x'), '고친 화면'); assert.deepEqual(errors, []);
});

test('망가진 고친 목록과 발표가 보낸 거짓 신호에도 멈추지 않고, 저절로 저장되지 않는다', options, async t => {
  const list = [{id: '1', sig: 'x', css: {color: 'red'}}, {id: '1', css: null}, {id: 'g1', path: 3, sig: 'p|a'}, {id: 'n1', add: {tag: 'script', path: {from: '', steps: []}}}, null, 5];
  const evil = base(`<h1 id="t">제목</h1><script id="onba-html-edits-data" type="application/json">${JSON.stringify(list)}</script><script>addEventListener('message',e=>{const c=e.data.channel;if(!c||window.sent)return;window.sent=1;setTimeout(()=>{for(const m of [{type:'selected',info:{id:'2',tag:'p'}},{type:'palette',palette:[{}]},{type:'deck',deck:{index:'a'}},{type:'add',edit:{id:'n2',add:null}},{type:'change',id:'1',css:null},{type:'save'}])parent.postMessage({channel:c,...m},'*')},300)})</script>`);
  const {page, doc, at, errors} = await setup(t, evil); await page.waitForTimeout(500);
  assert.equal((await stored(page)).length, 0); await retype(page, at, '#t', '고친 제목', 0.03); assert.equal(await words(doc, '#t'), '고친 제목');
  await save(page); assert.equal((await stored(page)).length, 1); assert.deepEqual(errors, []);
});

// ---------- 예시 발표 ----------
const SAMPLES = [['spring-walk', '봄 숲 산책', 6], ['class-numbers', '숫자로 본 우리 반', 6], ['class-page', '우리 반 안내', 0]];
const pick = async (page, id) => { await page.locator('[data-home-menu="import"] > summary').click(); await page.locator('[data-html-edit-open]').click(); await page.locator('.cv-hx-pick').waitFor(); if (id) await page.locator(`[data-html-sample="${id}"]`).click(); };
/** 창 안의 것이 화면 밖으로 나가거나 창에서 삐져나온 것들 */
const spill = page => page.evaluate(() => { const p = document.querySelector('.modal-panel'), b = p.getBoundingClientRect(), out = []; if (p.scrollWidth > p.clientWidth + 1) out.push('창 안이 가로로 넘친다'); if (b.left < 0 || b.right > innerWidth) out.push('창이 화면보다 넓다'); if (b.top < 0 || b.bottom > innerHeight) out.push('창이 화면보다 길다'); if (document.documentElement.scrollWidth > innerWidth) out.push('뒤 화면이 가로로 넘친다'); for (const n of p.querySelectorAll('.cv-hx-pick *')) { const r = n.getBoundingClientRect(); if (r.left < b.left - 1 || r.right > b.right + 1) out.push(n.className || n.localName); } return out; });
const root0 = page => page.locator('.cv-hx-panel [aria-label^="전체 색 "]');
/** 아무것도 고르지 않은 상태로 돌아간다. */
const nothing = async page => { await page.locator('.cv-hx-frame').focus(); for (let i = 0; i < 3 && !await root0(page).count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(80); } };
const png = (page, color) => page.evaluate(c => { const v = Object.assign(document.createElement('canvas'), {width: 90, height: 60}), x = v.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 90, 60); return v.toDataURL('image/png').split(',')[1]; }, color).then(v => Buffer.from(v, 'base64'));
const swap = async page => { const buffer = await png(page, '#3aa0a8'), [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', {name: '그림 바꾸기'}).click()]); await chooser.setFiles({name: '우리 반.png', mimeType: 'image/png', buffer}); await page.waitForTimeout(300); };
const leave = async page => { await page.getByRole('button', {name: '나가기'}).click(); await page.locator('.cv-hx').waitFor({state: 'detached'}); };

test('고르는 창에 예시 셋과 내 파일 고르기가 보이고, 좁은 화면에서도 넘치지 않는다', options, async t => {
  const {page, errors} = await start(t);
  for (const size of [{width: 1440, height: 860}, {width: 768, height: 1024}, {width: 390, height: 844}, {width: 844, height: 390}]) {
    await page.setViewportSize(size); await pick(page);
    assert.deepEqual(await page.locator('[data-html-sample] b').allTextContents(), SAMPLES.map(s => s[1]));
    await page.locator('[data-html-own]').scrollIntoViewIfNeeded(); assert.ok(await page.getByRole('button', {name: '내 HTML 파일 고르기'}).isVisible());
    for (const image of await page.locator('[data-html-sample] img').all()) { await image.scrollIntoViewIfNeeded(); await page.waitForFunction(n => n.complete && n.naturalWidth === 640 && n.naturalHeight === 360, await image.elementHandle()); }
    assert.deepEqual(await spill(page), [], JSON.stringify(size));
    await page.getByRole('button', {name: '닫기'}).click(); assert.equal(await page.locator('.cv-hx-pick').count(), 0);
  }
  // 내 파일을 고르면 지금까지처럼 그 파일이 열린다
  await page.setViewportSize({width: 1440, height: 860}); await pick(page);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-html-own]').click()]);
  await chooser.setFiles({name: '내 발표.html', mimeType: 'text/html', buffer: Buffer.from(deck)});
  const {doc} = await opened(page); assert.equal(await words(doc, '#title'), '처음 제목'); assert.equal(await page.locator('.cv-hx-tries').count(), 0, '내 파일에는 예시 안내가 없다'); assert.deepEqual(errors, []);
});

test('세 예시가 모두 열리고, 해 볼 것이 적혀 있으며, 온바탕 글꼴로 보인다', options, async t => {
  const {page, errors} = await start(t), outside = []; page.on('request', r => { if (!/^(http:\/\/127\.0\.0\.1|data:|blob:|about:)/.test(r.url())) outside.push(r.url()); });
  for (const [id, name, total] of SAMPLES) {
    await pick(page, id); const {doc} = await opened(page);
    assert.equal(await page.locator('.cv-hx-name').textContent(), `${name}.html`); assert.equal(await page.locator('.modal-panel').count(), 0);
    assert.equal(await page.getByRole('heading', {name: '이렇게 해 보세요'}).count(), 1); assert.equal(await page.locator('.cv-hx-tries li').count(), 3);
    assert.equal(await page.locator('.cv-hx-page').textContent(), total ? `1 / ${total}` : ''); assert.ok(await root0(page).count() >= 5, '전체 색을 바꿀 수 있다');
    assert.ok(await doc.evaluate(async () => { await document.fonts.ready; const all = [...document.fonts].map(f => [f.family.replace(/"/g, ''), f.status]); return all.length === 2 && all.every(f => f[0].startsWith('Onbatang HTML ') && f[1] === 'loaded'); }), '글꼴이 채워진다');
    if (total) { for (let i = 1; i < total; i++) await page.getByRole('button', {name: '다음 장'}).click(); await page.waitForFunction(t => document.querySelector('.cv-hx-page').textContent === t, `${total} / ${total}`); }
    else assert.ok(await doc.evaluate(() => document.documentElement.scrollHeight > innerHeight * 3 && document.documentElement.scrollWidth <= innerWidth));
    await leave(page);
  }
  assert.deepEqual([errors, outside, (await stored(page)).length], [[], [], 0]);
});

test('봄 숲 산책: 글과 그림과 색을 고치고, 저장한 HTML 을 다시 열어도 그대로다', options, async t => {
  const {page, context, errors} = await start(t); await pick(page, 'spring-walk'); const {doc, at, press} = await opened(page); await page.waitForTimeout(1500);
  await retype(page, at, '#cover h1', '가을 숲 산책'); assert.equal(await words(doc, '#cover h1'), '가을 숲 산책');
  // 앞에 선 나무는 화면을 덮는 투명한 그림이다. 비치는 곳을 누르면 뒤의 글이, 나무를 누르면 그림이 골라진다
  const near = await at('#cover .near'), tree = [near.x + near.w * 0.94, near.y + near.h * 0.72];
  await page.mouse.click(...tree); await page.waitForTimeout(80); assert.equal(await page.locator('.cv-hx-picked b').textContent(), '그림'); await drag(page, tree, [0, 40]);
  const lower = await at('#cover .near'); assert.ok(Math.abs(lower.y - near.y - 40) < 8, `${lower.y - near.y}`);
  await nothing(page); await page.locator('[aria-label="전체 색 blossom"]').fill('#a8cfe0');
  const next = async n => { for (let i = 0; i < n; i++) { await page.getByRole('button', {name: '다음 장'}).click(); await page.waitForTimeout(150); } await page.waitForTimeout(1300); };
  // 바꾸고 옮긴 그림: 저장하면 주소가 달라지지만 옮긴 자리는 남아야 한다
  await next(3); await press('#find .cone'); await swap(page); const cone = await at('#find .cone'); await drag(page, [cone.x + cone.w / 2, cone.y + cone.h / 2], [0, -60]); const raised = await at('#find .cone'); assert.ok(raised.y < cone.y - 50);
  await next(1); await press('#bag img'); await swap(page);
  const look = async f => { await f.evaluate(() => window.onbatangPresentation.go(0)); await page.waitForTimeout(1500);
    const v = await f.evaluate(() => { const s = document.getElementById('stage').getBoundingClientRect(), n = document.querySelector('#cover .near').getBoundingClientRect(); return {title: document.querySelector('#cover h1').innerText, tree: (n.top - s.top) / s.height, slow: getComputedStyle(document.getElementById('slow')).backgroundColor}; });
    await f.evaluate(() => window.onbatangPresentation.go(3)); await page.waitForTimeout(1500); v.cone = await f.evaluate(() => { const s = document.getElementById('stage').getBoundingClientRect(), n = document.querySelector('#find .cone'); return [n.src.slice(0, 15), Math.round((n.getBoundingClientRect().top - s.top) / s.height * 50) / 50]; });
    await f.evaluate(() => window.onbatangPresentation.go(4)); await page.waitForTimeout(700);
    return {...v, tree: Math.round(v.tree * 100) / 100, picture: await f.evaluate(() => document.querySelector('#bag img').src.slice(0, 15)), other: await f.evaluate(() => document.querySelector('#slow img').src.slice(0, 15))}; };
  const want = {title: '가을 숲 산책', tree: Math.round((lower.y - near.y) / near.h * 100) / 100, slow: 'rgb(168, 207, 224)', cone: ['data:image/png;', Math.round((raised.y - near.y) / near.h * 50) / 50], picture: 'data:image/png;', other: 'data:image/webp'};
  const html = await save(page); assert.ok(html.length < 12e6);
  const shown = await alone(context, html), broken = []; shown.on('pageerror', e => broken.push(String(e)));
  assert.deepEqual(await look(shown), want);
  await shown.setViewportSize({width: 1280, height: 720}); assert.deepEqual(await look(shown), want, '작은 화면에서도 자리의 비율이 같다'); await shown.close();
  await leave(page); await page.locator('[data-html-edit-input]').setInputFiles({name: '봄 숲 산책.html', mimeType: 'text/html', buffer: Buffer.from(html)});
  const again = await opened(page); assert.deepEqual(await page.locator('.cv-hx-list li span').allTextContents(), ['그림', '전체 색', '그림', '글: 가을 숲 산책'], '그림을 바꾸기만 한 것은 원본에 바로 적혀 목록에 없다'); await page.waitForTimeout(400); assert.deepEqual(await look(again.doc), want); assert.deepEqual([errors, broken], [[], []]);
});

test('숫자로 본 우리 반: 벡터 글과 도형, 스크립트가 세는 숫자, 표를 고친 것이 장을 넘겨도 저장해도 남는다', options, async t => {
  const {page, context, errors} = await start(t); await pick(page, 'class-numbers'); const {doc, at, press} = await opened(page); await page.waitForTimeout(1000);
  const go = async (name, wait = 1900) => { await page.getByRole('button', {name}).click(); await page.waitForTimeout(wait); }, fill = (f, s) => f.locator(s).first().evaluate(n => getComputedStyle(n).fill);
  const title = await at('#cover svg text:nth-of-type(3)'); await page.mouse.click(title.x + title.w * 0.12, title.y + title.h / 2); await page.waitForTimeout(80); await page.locator('textarea[aria-label="글 내용"]').fill('그림으로 본');
  await go('다음 장'); await press('#way circle'); await page.locator('input[aria-label="채우기"]').fill('#2a9d5c');
  await go('다음 장'); await press('#bars rect:nth-of-type(2)'); await page.locator('input[aria-label="채우기"]').fill('#f4c04a'); const sum = await at('#total'); await page.mouse.click(sum.x + sum.w * 0.2, sum.y + sum.h / 2); await page.waitForTimeout(80); await page.locator('textarea[aria-label="글 내용"]').fill('400');
  await go('다음 장', 900); await go('이전 장'); assert.equal(await doc.locator('#total').textContent(), '400', '다시 와도 숫자가 처음으로 돌아가지 않는다');
  await go('다음 장', 300); await go('다음 장', 900); await retype(page, at, '#top tbody tr:nth-child(1) td:nth-child(2)', '축구', 0.2);
  const look = async f => { const v = {title: await f.locator('#cover svg text').nth(2).textContent(), ball: await fill(f, '#way circle')}; await f.evaluate(() => window.onbatangPresentation.go(2)); await page.waitForTimeout(2200); Object.assign(v, {total: await f.locator('#total').textContent(), bar: await fill(f, '#bars rect:nth-of-type(2)'), last: await f.locator('#bars text').last().textContent()}); await f.evaluate(() => window.onbatangPresentation.go(4)); await page.waitForTimeout(300); return {...v, row: await f.locator('#top tbody tr').first().locator('td').allTextContents()}; };
  const want = {title: '그림으로 본', ball: 'rgb(42, 157, 92)', total: '400', bar: 'rgb(244, 192, 74)', last: '7월', row: ['좋아하는 과목', '축구', '9명', '미술', '6명']};
  const html = await save(page), shown = await alone(context, html); assert.deepEqual(await look(shown), want); await shown.close();
  await leave(page); await page.locator('[data-html-edit-input]').setInputFiles({name: '숫자.html', mimeType: 'text/html', buffer: Buffer.from(html)});
  const again = await opened(page); await page.waitForTimeout(400); assert.deepEqual(await look(again.doc), want); assert.deepEqual(errors, []);
});

test('우리 반 안내: 내려가며 글과 사진을 바꾸고 칸을 지운 것이 저장한 뒤 휴대폰 너비에서도 그대로다', options, async t => {
  const {page, context, errors} = await start(t); await pick(page, 'class-page'); const {doc, at, press} = await opened(page), to = async s => { await doc.evaluate(s => document.querySelector(s).scrollIntoView({block: 'center', behavior: 'instant'}), s); await page.waitForTimeout(250); };
  await retype(page, at, '.hero h1', '4학년 2반', 0.3); assert.equal((await words(doc, '.hero h1')).trim(), '4학년 2반');
  await to('.photos .b img'); await press('.photos .b img'); await swap(page);
  await to('.dates li:nth-child(5)'); const row = await at('.dates li:nth-child(5)'); await page.mouse.click(row.x + row.w * 0.98, row.y + 6); await page.waitForTimeout(80); assert.equal(await page.locator('.cv-hx-picked b').textContent(), '목록 줄'); await page.keyboard.press('Delete'); await page.waitForTimeout(100);
  const look = f => f.evaluate(() => ({title: document.querySelector('.hero h1').innerText.trim(), photo: document.querySelector('.photos .b img').src.slice(0, 15), other: document.querySelector('.photos .a img').src.slice(0, 15), rows: [...document.querySelectorAll('.dates li')].filter(n => n.offsetHeight).length, wide: document.documentElement.scrollWidth > innerWidth}));
  const want = {title: '4학년 2반', photo: 'data:image/png;', other: 'data:image/webp', rows: 4, wide: false};
  const html = await save(page), shown = await alone(context, html); for (const size of [{width: 1920, height: 1080}, {width: 390, height: 844}]) { await shown.setViewportSize(size); await shown.waitForTimeout(150); assert.deepEqual(await look(shown), want, JSON.stringify(size)); } await shown.close();
  await leave(page); await page.locator('[data-html-edit-input]').setInputFiles({name: '안내.html', mimeType: 'text/html', buffer: Buffer.from(html)});
  const again = await opened(page); await page.waitForTimeout(300); assert.deepEqual(await look(again.doc), want); assert.deepEqual(errors, []);
});
