// HTML 고치기 시험들이 함께 쓰는 것: 온바탕을 열고, 고치는 화면을 다루고, 저장본을 혼자 연다.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
export const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
export const deck = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>시험 발표</title><style>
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

/**
 * 온바탕 첫 화면까지 연다. path: 열 쪽(기본은 원래 파일로 여는 시험용 쪽), overlay: 바꿔 줄 파일들(경로 → 글), before: 쪽을 열기 전에 할 일
 */
export async function start(t, viewport = {width: 1440, height: 860}, {path: open = '/fixture.html', overlay = new Map(), before} = {}) {
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); if (path.endsWith('/')) path += 'index.html';
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html'); return res.end(fixture); }
      const f = resolve(root, '.' + path);
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp'})[extname(f)] || 'application/octet-stream');
      res.end(overlay.get(path.slice(1)) ?? await readFile(f));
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
  await before?.(page);
  await page.goto(`http://127.0.0.1:${server.address().port}${open}`);
  await page.locator('[data-html-edit-input]').waitFor({state: 'attached'}); if (open === '/fixture.html') await page.waitForFunction(() => window.ready);
  return {page, context, errors};
}
/** 고치는 화면이 열리기를 기다려 그 안을 다루는 것들을 돌려준다. */
export async function opened(page) {
  await page.locator('.cv-hx').waitFor();
  await page.locator('.cv-hx-wait').waitFor({state: 'hidden'});
  const doc = page.frames().find(f => f !== page.mainFrame());
  const at = async (selector, frame = doc) => { const b = await page.locator('.cv-hx-frame').boundingBox(), k = b.width / await frame.evaluate(() => innerWidth), r = await frame.evaluate(s => { const v = document.querySelector(s).getBoundingClientRect(); return {x: v.left, y: v.top, w: v.width, h: v.height}; }, selector); return {x: b.x + r.x * k, y: b.y + r.y * k, w: r.w * k, h: r.h * k, k}; };
  const press = async selector => { const r = await at(selector); await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2); await page.waitForTimeout(60); };
  return {doc, at, press};
}
export async function setup(t, source = deck, viewport, more) {
  const {page, context, errors} = await start(t, viewport, more);
  await page.locator('[data-html-edit-input]').setInputFiles({name: '시험 발표.html', mimeType: 'text/html', buffer: Buffer.from(source)});
  return {page, context, errors, ...await opened(page)};
}
export const alone = async (context, html) => { const page = await context.newPage(); await page.setViewportSize({width: 1920, height: 1080}); await page.setContent(html); await page.waitForTimeout(150); return page; };
export const stored = page => page.evaluate(async () => (await window.records()).map(r => r.slides[0].web.html));
export const retype = async (page, at, selector, text, spot = 0.5) => { const r = await at(selector); await page.mouse.dblclick(r.x + r.w * spot, r.y + r.h / 2); await page.keyboard.type(text); await page.keyboard.press('Escape'); await page.waitForTimeout(80); };
export const save = async page => { await page.getByRole('button', {name: '저장', exact: true}).click(); await page.waitForTimeout(400); return (await stored(page))[0]; };
export const drag = async (page, from, by) => { await page.mouse.move(from[0], from[1]); await page.mouse.down(); await page.mouse.move(from[0] + by[0] / 2, from[1] + by[1] / 2, {steps: 3}); await page.mouse.move(from[0] + by[0], from[1] + by[1], {steps: 3}); await page.mouse.up(); await page.waitForTimeout(120); };
export const words = (frame, selector) => frame.locator(selector).evaluate(n => n.innerText);
export const base = body => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>body{margin:0;font-size:48px}h1,h2,p{margin:0}</style></head><body>${body}</body></html>`;

// 예시 발표
export const pick = async (page, id) => { await page.locator('[data-home-menu="import"] > summary').click(); await page.locator('[data-html-edit-open]').click(); await page.locator('.cv-hx-pick').waitFor(); if (id) await page.locator(`[data-html-sample="${id}"]`).click(); };
export const root0 = page => page.locator('.cv-hx-panel [aria-label^="전체 색 "]');
/** 아무것도 고르지 않은 상태로 돌아간다. */
export const nothing = async page => { await page.locator('.cv-hx-frame').focus(); for (let i = 0; i < 3 && !await root0(page).count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(80); } };
export const png = (page, color) => page.evaluate(c => { const v = Object.assign(document.createElement('canvas'), {width: 90, height: 60}), x = v.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 90, 60); return v.toDataURL('image/png').split(',')[1]; }, color).then(v => Buffer.from(v, 'base64'));
export const swap = async page => { const buffer = await png(page, '#3aa0a8'), [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', {name: '그림 바꾸기'}).click()]); await chooser.setFiles({name: '우리 반.png', mimeType: 'image/png', buffer}); await page.waitForTimeout(300); };
export const leave = async page => { await page.getByRole('button', {name: '나가기'}).click(); await page.locator('.cv-hx').waitFor({state: 'detached'}); };
