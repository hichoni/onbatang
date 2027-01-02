// 카드로 찍기: 내려받기 창에서 크기를 고르면 작은 A4 와 글이 바뀌고, 인쇄용 문서가 적힌 크기(mm)와 쪽 수로 나온다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep, join} from 'node:path';
import {printHtml, cardSheet} from '../../app/print.js';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const webkit = process.env.MINICAN_BROWSER === 'webkit';
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 180000};
const shots = process.env.CARD_SHOTS;
const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><div id="app"></div><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,setStorageName} from '/app/store.js';import {ONBATANG_FONTS} from '/app/fonts.js';import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
const ask=new URLSearchParams(location.search),ratio=ask.get('ratio'),count=Number(ask.get('count')),names=['김나래','강하늘','문가온','박지우','이도담','정새봄','최한결','윤슬기'];
// 인쇄 창 대신 무엇을 찍으려 했는지 적어 둔다
new MutationObserver(list=>{for(const m of list)for(const n of m.addedNodes)if(n.classList?.contains('cv-print-frame'))n.contentWindow.print=()=>{
 window.printed={html:n.contentDocument.documentElement.outerHTML,images:[...n.contentDocument.images].map(i=>[i.naturalWidth,i.naturalHeight]),urls:new Set([...n.contentDocument.images].map(i=>i.src)).size};
 n.contentWindow.dispatchEvent(new Event('afterprint'));};}).observe(document,{childList:true,subtree:true});
setStorageName('print-cards');const seed=newRecord(ratio);seed.name='이름표';
seed.slides=Array.from({length:count},(_,i)=>({id:'pcard'+String(i).padStart(6,'0'),bg:['#fff6dd','#e4f3ea','#e8effc','#fdeae6'][i%4],...(i===1&&ask.get('hide')?{hidden:true}:{}),items:[
 {id:'ebar0'+String(i).padStart(5,'0'),t:'shape',shape:'rect',x:50,y:8,w:100,h:16,color:['#e2a63a','#3f8f6b','#4b73c9','#d0654b'][i%4]},
 {id:'eschl'+String(i).padStart(5,'0'),t:'text',text:'온바탕초등학교 3학년 2반',x:50,y:36,w:86,size:5,color:'#4a5560'},
 {id:'ename'+String(i).padStart(5,'0'),t:'text',text:names[i%8],x:50,y:63,w:86,size:15,bold:true,color:'#1d2433'}]}));
await putDesign(seed);
await startMinican({storage:'print-cards',fonts:ONBATANG_FONTS});window.ready=true;
</script>`;

async function open(t, {ratio, count, hide = false, viewport = {width: 1280, height: 900}}) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path === '/t.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = webkit ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  const page = await browser.newPage({viewport, reducedMotion: 'reduce'}), errors = [];
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  page.setDefaultTimeout(30000); page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/t.html?ratio=${ratio}&count=${count}${hide ? '&hide=1' : ''}`);
  await page.waitForFunction(() => window.ready);
  await page.locator('.cv-item .cv-thumb').first().click();
  await page.locator('.fe-stage .fi').first().waitFor();
  const dialog = async () => { await page.locator('.cv-down-btn').click(); await page.locator('.cv-down-format[data-type="pdf"]').click(); };
  const shot = async name => { if (shots) { await mkdir(shots, {recursive: true}); await page.waitForTimeout(300); await page.screenshot({path: join(shots, `${name}.png`)}); } };
  const print = async () => {
    await page.evaluate(() => { window.printed = null; });
    await page.locator('[data-download-save]').click();
    await page.waitForFunction(() => window.printed);
    return page.evaluate(() => window.printed);
  };
  return {page, errors, browser, dialog, shot, print};
}
const pressed = page => page.locator('.cv-pcard [aria-pressed="true"]').evaluateAll(list => list.map(n => n.dataset.cardSize));
// PDF 의 쪽마다 종이 크기(pt)
const sheets = pdf => [...pdf.toString('latin1').matchAll(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)\s*\]/g)].map(m => (Number(m[1]) < Number(m[2]) ? 'tall' : 'wide') + ':' + [m[1], m[2]].map(v => Math.round(Number(v))).sort((a, b) => a - b).join('x'));
// 인쇄용 문서를 종이 그대로 늘어놓고 찍어 눈으로 본다
async function paper(browser, source, name) {
  if (!shots) return;
  const page = await browser.newPage({viewport: {width: 1180, height: 1140}});
  await page.emulateMedia({media: 'print'});
  await page.setContent(source.replace('</style>', 'body{background:#b9c0c8!important;padding:12px;display:flex;gap:12px;flex-wrap:wrap}.sheet{background:#fff;flex:none}</style>'), {waitUntil: 'load'});
  await page.screenshot({path: join(shots, `${name}.png`), fullPage: true});
  await page.close();
}

test('카드 틀은 원래 크기가 처음 값이고, 고른 것마다 글과 작은 A4 와 인쇄용 문서가 함께 바뀐다', options, async t => {
  const {page, errors, dialog, shot, print} = await open(t, {ratio: '90:55', count: 23});
  await dialog();
  assert.equal(await page.locator('[data-print-layout="cards"]').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await pressed(page), ['own']);
  assert.equal(await page.locator('.cv-pcard-text').textContent(), '한 장 90 × 55mm, 한 쪽에 10장, 모두 3쪽이에요.');
  assert.equal(await page.locator('.cv-pcard-slot .fe-card').count(), 10);
  assert.match(await page.locator('.cv-down-summary small').textContent(), /^한 장 90 × 55mm, 한 쪽에 10장, 모두 3쪽\. /);
  // 작은 A4 의 카드 자리가 실제 종이의 비율과 맞는다(한 장 = 종이 너비의 90/210)
  const look = await page.evaluate(() => { const p = document.querySelector('.cv-pcard-paper').getBoundingClientRect(); return [...document.querySelectorAll('.cv-pcard-slot')].map(n => { const b = n.getBoundingClientRect(), c = n.firstChild.getBoundingClientRect(); return {w: b.width / p.width * 210, h: b.height / p.height * 297, in: b.left > p.left && b.right < p.right && b.top > p.top && b.bottom < p.bottom, fits: Math.abs(c.width - b.width) < 1 && Math.abs(c.height - b.height) < 1}; }); });
  for (const s of look) { assert.ok(Math.abs(s.w - 90) < 1 && Math.abs(s.h - 55) < 1, JSON.stringify(s)); assert.ok(s.in && s.fits, JSON.stringify(s)); }
  await page.locator('.cv-pcard').scrollIntoViewIfNeeded(); await page.locator('.cv-pcard-look').scrollIntoViewIfNeeded();
  await shot('dialog-own');

  let made = await print();
  assert.match(made.html, /@page \{ size: A4 portrait; margin: 0; \}/);
  assert.equal(made.html.match(/<section class="sheet cards">/g).length, 3);
  assert.match(made.html, /\.cards img \{ position: absolute; width: 90mm; height: 55mm;/);
  assert.equal(made.images.length, 23);
  assert.deepEqual(made.images[0], [1063, 650], '300dpi');
  assert.match(made.html, /class="cut"/);

  // 글쇠만으로: 한 쪽에 20장, 같은 장으로 채우기, 자르는 선 끄기
  await dialog();
  const twenty = page.getByRole('button', {name: '한 쪽에 20장'});
  await twenty.focus(); await page.keyboard.press('Enter');
  assert.deepEqual(await pressed(page), ['20']);
  assert.equal(await twenty.evaluate(n => n === document.activeElement), true, '누른 단추에 그대로 머문다');
  assert.equal(await page.locator('.cv-pcard-text').textContent(), '한 장 63.4 × 38.7mm, 한 쪽에 20장, 모두 2쪽이에요.');
  assert.match(await page.locator('.cv-pcard-paper').getAttribute('aria-label'), /^가로 A4 한 쪽에 카드 20장을 4칸 5줄로/);
  await page.locator('.cv-pcard-look').scrollIntoViewIfNeeded(); await shot('dialog-20');
  await page.getByLabel('같은 장으로 한 쪽 채우기').focus(); await page.keyboard.press('Space');
  assert.match(await page.locator('.cv-pcard-text').textContent(), /모두 23쪽이에요/);
  await page.getByLabel('자르는 선 넣기').focus(); await page.keyboard.press('Space');
  assert.equal(await page.locator('.cv-pcard-paper .cut, .cv-pcard-paper .crop').count(), 0);
  await shot('dialog-fill');
  made = await print();
  assert.match(made.html, /size: A4 landscape/);
  assert.equal(made.html.match(/<section class="sheet cards">/g).length, 23);
  assert.deepEqual([made.images.length, made.urls], [460, 23], '그림은 장마다 하나만 만들고 나눠 쓴다');
  assert.doesNotMatch(made.html, /class="(cut|crop)"/);
  assert.deepEqual(errors, []);
});

test('가로 크기를 mm 로 적는다: 적는 동안 커서가 남고, 벗어난 값은 범위 안으로, 종이보다 큰 카드는 줄이고 알린다', options, async t => {
  const {page, errors, dialog, shot, print} = await open(t, {ratio: '9:16', count: 4, hide: true});
  await dialog();
  assert.equal(await page.locator('[data-print-layout="slides"]').getAttribute('aria-pressed'), 'true', '카드 틀이 아니면 처음 값은 그대로');
  assert.equal(await page.locator('.cv-pcard').count(), 0);
  await page.locator('[data-print-layout="cards"]').click();
  assert.deepEqual(await pressed(page), ['8']);
  assert.equal(await page.locator('[data-card-size="own"]').count(), 0);
  const width = page.getByLabel('카드 가로 크기(mm)'), text = page.locator('.cv-pcard-text');
  await width.click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type('60');
  assert.equal(await text.textContent(), '한 장 60 × 106.7mm, 한 쪽에 6장, 모두 1쪽이에요.');
  assert.equal(await width.evaluate(n => n === document.activeElement && n.value), '60');
  assert.equal(await page.locator('.cv-pcard-slot').count(), 3, '숨긴 장은 뺀다');
  await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type('5'); await page.keyboard.press('Tab');
  assert.equal(await width.inputValue(), '20');
  await width.fill('400'); await width.blur();
  assert.equal(await width.inputValue(), '158');
  assert.match(await page.locator('.cv-pcard .warn').textContent(), /가로 158mm까지 A4에 들어가요/);
  assert.match(await text.textContent(), /한 쪽에 1장, 모두 3쪽/);
  await shot('dialog-big');
  await width.fill('40'); await width.blur();
  assert.equal(await page.locator('.cv-pcard .warn').isVisible(), false);
  const made = await print();
  assert.match(made.html, /width: 40mm; height: 71\.111mm;/);
  assert.equal(made.images.length, 3);
  assert.deepEqual(errors, []);
});

test('한 장뿐이면 처음부터 그 카드로 한 쪽을 채우고, 끄면 한 장만 나온다', options, async t => {
  const {page, errors, dialog, print} = await open(t, {ratio: '90:55', count: 1});
  await dialog();
  assert.equal(await page.getByLabel('같은 장으로 한 쪽 채우기').isChecked(), true);
  assert.equal(await page.locator('.cv-pcard-slot').count(), 10);
  assert.equal((await print()).images.length, 10);
  await dialog();
  await page.getByLabel('같은 장으로 한 쪽 채우기').uncheck();
  assert.equal(await page.locator('.cv-pcard-slot').count(), 1);
  assert.deepEqual(errors, []);
});

test('좁은 화면(390px)에서도 넘치지 않는다', options, async t => {
  const {page, errors, shot} = await open(t, {ratio: '95:65', count: 5, viewport: {width: 390, height: 844}});
  await page.locator('.cv-down-btn').click(); await page.locator('.cv-down-format[data-type="pdf"]').click();
  const over = () => page.evaluate(() => { const body = document.querySelector('.cv-down-body'), box = body.getBoundingClientRect(); return [body.scrollWidth - body.clientWidth, ...[...document.querySelectorAll('.cv-pcard *')].filter(n => !n.closest('.cv-pcard-slot, svg')).filter(n => n.getBoundingClientRect().right > box.right + 1).map(n => n.className || n.tagName)]; });
  assert.deepEqual(await over(), [0]);
  await page.locator('.cv-pcard').evaluate(n => n.scrollIntoView({block: 'start'})); await shot('phone-top');
  await page.locator('.cv-pcard-look').evaluate(n => n.scrollIntoView({block: 'start'})); await shot('phone-look');
  await page.locator('[data-card-size="16"]').click();
  assert.deepEqual(await over(), [0]);
  await shot('phone-wide');
  assert.deepEqual(errors, []);
});

test('인쇄용 문서: 고른 쪽 수만큼만 나오고 종이 방향이 맞고, 카드가 적힌 크기로 놓인다', {...options, skip: options.skip || webkit}, async t => {
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const page = await browser.newPage();
  const picture = (aspect, color, label) => page.evaluate(([a, c, text]) => {
    const n = document.createElement('canvas'); n.width = 900; n.height = Math.round(900 / a); const x = n.getContext('2d');
    x.fillStyle = c; x.fillRect(0, 0, n.width, n.height); x.fillStyle = '#ffffffcc'; x.fillRect(60, 60, n.width - 120, n.height - 120); x.fillStyle = '#1d2433'; x.font = 'bold 150px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, n.width / 2, n.height / 2);
    return n.toDataURL('image/png');
  }, [aspect, color, label]);
  const deck = async (...aspects) => { const out = []; for (const [i, aspect] of aspects.entries()) out.push({url: await picture(aspect, ['#e2a63a', '#3f8f6b', '#4b73c9', '#20262e'][i % 4], String(i + 1)), aspect, notes: '', number: i + 1}); return out; };
  const print = async (name, pages, cards) => {
    const source = printHtml('카드', pages, 'cards', {cards});
    await page.setContent(source, {waitUntil: 'load'});
    const sheet = cardSheet({aspect: pages[0].aspect, ...cards}), at = await page.evaluate(() => [...document.images].map(i => { const b = i.getBoundingClientRect(), s = i.parentElement.getBoundingClientRect(); return [b.left - s.left, b.top - s.top, b.width, b.height].map(v => v / 96 * 25.4); }));
    const [W, H] = sheet.wide ? [297, 210] : [210, 297];
    for (const [x, y, w, h] of at) { assert.ok(Math.abs(w - sheet.w) < .1 && Math.abs(h - sheet.h) < .1, `${name}: ${w}×${h}`); assert.ok(x > 7.95 && y > 7.95 && x + w < W - 7.95 && y + h < H - 7.95, `${name}: ${x},${y}`); }
    const pdf = await page.pdf({preferCSSPageSize: true, printBackground: false});
    if (shots) { await mkdir(shots, {recursive: true}); await writeFile(join(shots, `${name}.pdf`), pdf); }
    await paper(browser, source, name);
    return sheets(pdf);
  };
  const tall = 'tall:595x842', wide = 'wide:595x842', many = n => Array(n).fill(90 / 55);
  const names = await deck(...many(23));
  assert.deepEqual(await print('paper-own', names, {width: 90}), [tall, tall, tall]);
  assert.deepEqual(await print('paper-fill', names.slice(0, 2), {width: 90, fill: true}), [tall, tall]);
  assert.deepEqual(await print('paper-20', names.slice(0, 20), {count: 20}), [wide]);
  assert.deepEqual(await print('paper-plain', names.slice(0, 4), {count: 4, marks: false}), [wide]);
  assert.deepEqual(await print('paper-stand', await deck(180 / 62, 180 / 62, 180 / 62, 180 / 62), {width: 180}), [tall]);
  assert.deepEqual(await print('paper-door', await deck(90 / 130, 90 / 130, 90 / 130, 90 / 130, 90 / 130), {width: 90}), [tall, tall]);
  assert.deepEqual(await print('paper-mixed', await deck(16 / 9, 4 / 5, 1, 16 / 9), {count: 6}), [wide]);
});
