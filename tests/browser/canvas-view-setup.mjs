// canvas-view · canvas-gestures 시험이 함께 쓰는 자료와 도우미.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const repo = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const root = resolve(process.env.MINICAN_HOST_ROOT || repo);
export const base = process.env.MINICAN_HOST_ROOT ? '/minican' : '';
export const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const RAIL = 'onbatang.page-strip.v3.canvas-view';
const head = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="${base}/src/editor.css"><link rel="stylesheet" href="${base}/app/app.css"><link rel="stylesheet" href="${base}/app/brand.css">`;
const html = `${head}<body class="mc-app"><main id="app"></main><script type="module">
import{startMinican}from'${base}/app/app.js';import{newRecord}from'${base}/app/designs.js';import*as store from'${base}/app/store.js';import{markTourSeen,NEWS_KEY}from'${base}/app/tour.js';
store.setStorageName('canvas-view');for(const k of ['home','editor',NEWS_KEY])markTourSeen(k);
if(!(await store.listDesigns()).length){
  const c=document.createElement('canvas');c.width=300;c.height=200;const x=c.getContext('2d');x.fillStyle='#a6c5ad';x.fillRect(0,0,300,200);x.fillStyle='#f9d36d';x.fillRect(40,30,120,120);
  for(const [name,ratio] of [['확대 시험','16:9'],['세로 시험','3:4']]){
    const r=newRecord(ratio);r.name=name;
    r.slides=Array.from({length:5},(_,i)=>({id:'pcanvasview'+i+ratio[0],bg:'#f6f2e9',items:[
      {id:'ecvtitle000'+i,t:'text',text:'제목 '+(i+1),x:50,y:14,w:60,size:6,color:'#244c43'},
      {id:'ecvshape000'+i,t:'shape',shape:'rect',color:'#7fb2a3',x:25,y:60,w:18,h:24},
      {id:'ecvround000'+i,t:'shape',shape:'circle',color:'#e5af70',x:48,y:78,w:10,h:16},
      {id:'ecvphoto000'+i,t:'image',url:c.toDataURL(),x:76,y:58,w:30,h:36}]}));
    await store.putDesign(r);
  }
}
window.readSaved=async name=>(await store.listDesigns()).find(r=>r.name===name);await startMinican({storage:'canvas-view'});window.ready=true;
</script></html>`;

export async function setup(t, {width = 1366, height = 768, name = '확대 시험', rail = null, ...context} = {}) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html;charset=utf-8'); return res.end(html); }
      if (path === '/blank.html') { res.setHeader('Content-Type', 'text/html;charset=utf-8'); return res.end(head + '<body>'); }
      const file = resolve(root, '.' + decodeURIComponent(path));
      if (!file.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'})[extname(file)] || 'application/octet-stream');
      res.end(await readFile(file));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await pw.chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge'});
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  const ctx = await browser.newContext({viewport: {width, height}, reducedMotion: 'reduce', ...context});
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  const origin = `http://127.0.0.1:${server.address().port}`;
  if (rail) await page.addInitScript(([key, value]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, [RAIL, JSON.stringify(rail)]);
  const out = resolve(repo, 'work/canvas-view-qa');
  await mkdir(out, {recursive: true});
  const shot = file => page.screenshot({path: resolve(out, file + '.png')});
  const open = async () => {
    await page.getByRole('button', {name: name + ' 열기', exact: true}).click();
    await page.locator('.cv-page-workspace .fe-stage').waitFor();
  };
  if (name) { await page.goto(origin + '/fixture.html'); await page.waitForFunction(() => window.ready); await open(); }
  return {page, ctx, errors, origin, shot, open, saved: () => page.evaluate(n => window.readSaved(n), name)};
}
export const rects = page => page.evaluate(() => {
  const box = s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r?.width ? {x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom} : null; };
  return {stage: box('.cv-canvas .fe-stage'), canvas: box('.cv-canvas'), shelf: box('.fe-tabbody'), props: box('.cv-properties'), strip: box('.cv-strip'), undo: box('.fe-history-tools'), steps: box('.cv-page-steps'), notes: box('.fe-notes summary span'), zoom: box('.cv-zoom')};
});
export const stageBox = async page => (await rects(page)).stage;
export const meets = (a, b) => a.x < b.right - .5 && a.right > b.x + .5 && a.y < b.bottom - .5 && a.bottom > b.y + .5;
export const near = (a, b, by, message) => assert.ok(Math.abs(a - b) <= by, `${message}: ${a} ≈ ${b}`);
export const at = (box, fx, fy) => [box.x + box.w * fx, box.y + box.h * fy];
export const zoomText = page => page.locator('.cv-zoom-value').textContent();
export const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
export const TOOLS = ['layout', 'text', 'element', 'upload', 'bg', 'layer', 'motion'];
/** 처음 자료에 있던 값이 모두 그대로인지(다시 저장하며 붙는 기본값 · 기울기 0 같은 것 · 은 보지 않는다). 조각의 수와 차례도 같아야 한다. */
export function unchanged(slides, original) {
  assert.deepEqual(slides.map(s => s.items.length), original.map(s => s.items.length));
  original.forEach((s, i) => { assert.equal(slides[i].bg, s.bg); s.items.forEach((it, k) => { for (const key of Object.keys(it)) assert.deepEqual(slides[i].items[k][key], it[key], `${i + 1}번째 장 ${k + 1}번째 조각의 ${key}`); }); });
}
export async function persisted(page, saved, test) {
  for (let i = 0; i < 80; i++) { const value = await saved(); if (test(value)) return value; await page.waitForTimeout(100); }
  assert.fail('고친 것이 저장되지 않았다');
}
