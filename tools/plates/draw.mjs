// 붓과 펜으로 그리듯 평면 그림을 그려 틀 그림(webp)으로 만든다. 입체는 render.mjs 가 맡는다.
//   node tools/plates/draw.mjs <장면 파일.mjs> [결과 폴더] [장면 이름들(쉼표) 또는 all] [draft|final]
// 장면 파일은 export default { 이름: { w, h, cut(투명 바탕), quality(0~1, 기본 .86), draw } } 를 내보낸다.
//   draw(ctx, w, h, tool) 는 브라우저에서 돈다. ctx 는 2D 캔버스이고 크기는 언제나 w × h 다(두 배로 그려 줄이므로 선이 매끈하다). 기다릴 것이 있으면 async 로 적는다.
//   장면 파일은 같은 폴더의 다른 모듈(ink.js)을 import 해도 된다. 그림 안에 글자는 넣지 않는다(글은 편집기에서 고칠 수 있어야 한다).
// draft 는 png 만, final 은 webp 와 png 를 함께 만든다. png 는 눈으로 보고 지운다. MINICAN_PLAYWRIGHT_PATH 에 Playwright 의 모듈 파일을 적는다.
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url))), [file, out = 'out', names = 'all', mode = 'draft'] = process.argv.slice(2);
setTimeout(() => { console.log('시간 넘김'); process.exit(3); }, 100000).unref();
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/') { res.setHeader('Content-Type', 'text/html'); res.end('<!doctype html><meta charset="utf-8">'); return; }
    const f = resolve(root, `.${path}`); if (!f.startsWith(root + sep)) throw Error('path');
    res.setHeader('Content-Type', TYPES[extname(f)] || 'application/octet-stream'); res.end(await readFile(f));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const { chromium } = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href), browser = await chromium.launch({ channel: 'msedge' });
let code = 0;
try {
  await mkdir(out, { recursive: true });
  const page = await browser.newPage(); page.on('console', (m) => console.log(' ', m.text())); await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const url = `/${relative(root, resolve(file)).split(sep).join('/')}`, all = await page.evaluate(async (url) => Object.keys((await import(url)).default), url), want = names === 'all' ? all : names.split(',');
  for (const name of want) {
    if (!all.includes(name)) { console.log(`${name}: 없는 장면`); code = 1; continue; }
    const t0 = Date.now(), made = await page.evaluate(async ({ url, name }) => {
      const s = (await import(url)).default[name], big = document.createElement('canvas'), c = document.createElement('canvas'), K = 2;
      big.width = s.w * K; big.height = s.h * K; c.width = s.w; c.height = s.h;
      const ctx = big.getContext('2d'); ctx.scale(K, K); await s.draw(ctx, s.w, s.h);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, s.w, s.h);
      if (!s.cut) { const a = g.getImageData(0, 0, s.w, s.h).data; for (let i = 3; i < a.length; i += 4 * 97) if (a[i] < 255) { console.log(`${name}: 비치는 곳이 있다. cut: true 를 적거나 바탕을 칠한다`); break; } }
      return { webp: c.toDataURL('image/webp', s.quality || 0.86), png: c.toDataURL('image/png') };
    }, { url, name });
    const bytes = (d) => Buffer.from(d.split(',')[1], 'base64'), webp = bytes(made.webp);
    if (mode === 'final') await writeFile(join(out, `${name}.webp`), webp);
    await writeFile(join(out, `${name}.png`), bytes(made.png));
    console.log(`${name}: ${Math.round(webp.length / 1024)}KB${webp.length > 260 * 1024 ? ' (260KB 를 넘는다)' : ''}, ${((Date.now() - t0) / 1000).toFixed(1)}초`);
  }
} catch (e) { console.log('실패', String(e).slice(0, 600)); code = 1; }
// 그림은 다 썼으므로 브라우저가 닫히기를 오래 기다리지 않는다(PC 가 바쁘면 닫히는 데 한참 걸릴 때가 있다)
await Promise.race([browser.close().catch(() => {}), new Promise((done) => setTimeout(done, 8000))]); server.close(); process.exit(code);
