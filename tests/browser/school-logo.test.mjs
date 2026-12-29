// 학교 로고의 그림 읽기: 빈 가장자리 자르기, 투명함과 흰 부분 지키기, SVG 그리기, 크기 한도, 색 뽑기, 장에 놓인 모습.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep, join} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><body><script type="module">
import * as logo from '/app/school-logo.js';import {setupApp} from '/app/setup.js';import * as mini from '/src/index.js';
setupApp('16:9');
const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return c;};
const file=(c,type='image/png')=>new Promise(r=>c.toBlob(r,type,.92));
// 결과를 다시 열어 픽셀을 읽는다
const read=async url=>{const i=new Image();i.src=url;await i.decode();const c=canvas(i.naturalWidth,i.naturalHeight,x=>x.drawImage(i,0,0)),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 return {w:c.width,h:c.height,at:(x,y)=>[...d.slice((Math.round(y*(c.height-1))*c.width+Math.round(x*(c.width-1)))*4).slice(0,4)]};};
const code=async p=>{try{await p;return 'ok';}catch(e){return e.code||String(e);}};
window.lab={...logo,mini,canvas,file,read,code,svg:(s,type='image/svg+xml')=>new Blob([s],{type})};window.ready=true;
</script>`;

// 브라우저를 닫는 데 오래 걸리는 PC 가 있어 하나를 켜 두고 시험마다 새 화면만 연다.
let shared = null;
const asked = [];
async function start() {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname; asked.push(path);
      if (path === '/t.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = process.env.MINICAN_BROWSER === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  return {browser, server, base: `http://127.0.0.1:${server.address().port}`};
}
after(async () => { if (!shared) return; const {browser, server} = await shared; await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
async function open(t) {
  const {browser, base} = await (shared ||= start()), page = await browser.newPage({viewport: {width: 1000, height: 700}}), errors = [];
  t.after(() => page.close());
  page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${base}/t.html`); await page.waitForFunction(() => window.ready);
  return {page, errors, base};
}
const near = (a, b, d = 12) => a.every((v, i) => Math.abs(v - b[i]) <= d);

test('사진 로고: 빈 가장자리를 자르고, 투명함과 안쪽 흰색을 지키고, 420px 과 주소 한도 안에 든다', options, async t => {
  const {page, errors} = await open(t);
  const got = await page.evaluate(async () => {
    const {canvas, file, read, prepareLogo, mini} = lab, out = {};
    const show = async (blob) => { const v = await prepareLogo(blob), a = await read(v.url), p = await read(v.plate); return {size: [a.w, a.h], ratio: v.ratio, plateRatio: v.plateRatio, plateSize: [p.w, p.h], chars: v.url.length, plateChars: v.plate.length, head: v.url.slice(0, 15),
      mid: a.at(.5, .5), corner: a.at(0, 0), inner: a.at(.02, .1), side: a.at(.5, .02), plateCorner: p.at(0, 0), plateEdge: p.at(.5, .02), plateMid: p.at(.5, .5), kept: !!mini.cleanDesign({bg: '#ffffff', items: [{t: 'image', x: 50, y: 50, w: 9, h: 9, url: v.url}, {t: 'image', x: 50, y: 50, w: 9, h: 9, url: v.plate}]}).items[1]}; };
    // 투명 바탕의 파란 동그라미, 가운데는 흰색
    const badge = (x, cx, cy, r) => { x.fillStyle = '#0046a0'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, r / 2, 0, 7); x.fill(); };
    out.clear = await show(await file(canvas(2000, 1500, x => badge(x, 1400, 500, 400))));
    out.small = await show(await file(canvas(200, 200, x => badge(x, 60, 60, 40))));
    // 흰 종이에 찍은 JPG, 옆으로 긴 로고
    out.jpg = await show(await file(canvas(1600, 1000, x => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1600, 1000); x.fillStyle = '#0a783c'; x.fillRect(400, 400, 800, 200); x.fillStyle = '#ffffff'; x.fillRect(700, 450, 200, 100); }), 'image/jpeg'));
    // 투명 바탕의 흰 로고
    out.white = await show(await file(canvas(300, 300, x => { x.fillStyle = '#ffffff'; x.fillRect(50, 100, 200, 40); x.fillRect(50, 100, 40, 120); })));
    // 압축이 안 되는 그림: 투명한 것과 아닌 것
    const noise = (alpha) => x => { const d = x.createImageData(1000, 1000); for (let i = 0; i < d.data.length; i += 4) { for (let k = 0; k < 3; k++) d.data[i + k] = Math.random() * 255; const px = i / 4 % 1000, py = Math.floor(i / 4000); d.data[i + 3] = alpha && Math.hypot(px - 500, py - 500) > 480 ? 0 : 255; } x.putImageData(d, 0, 0); };
    out.noisy = await show(await file(canvas(1000, 1000, noise(true)))); out.photo = await show(await file(canvas(1000, 1000, noise(false))));
    return out;
  });
  for (const [name, v] of Object.entries(got)) {
    assert.ok(Math.max(...v.size) <= 420 && Math.max(...v.plateSize) <= 420, name);
    assert.ok(Math.abs(v.size[1] / v.size[0] - v.ratio) < 0.02 && Math.abs(v.plateSize[1] / v.plateSize[0] - v.plateRatio) < 0.02, name);
    assert.ok(v.chars <= 80000 && v.plateChars <= 80000, `${name} ${v.chars} ${v.plateChars}`);
    assert.equal(v.kept, true, name);
    assert.equal(v.plateCorner[3], 0, `${name}: 흰 바탕은 귀퉁이가 둥글다`);
    assert.ok(near(v.plateEdge, [255, 255, 255, 255], 3), name);
  }
  assert.deepEqual(got.clear.size, [420, 420]);
  assert.ok(near(got.clear.mid, [255, 255, 255, 255], 3) && got.clear.corner[3] === 0 && near(got.clear.side, [0, 70, 160, 255]), JSON.stringify(got.clear));
  assert.ok(Math.abs(got.small.size[0] - 80) <= 2, `작은 그림은 키우지 않는다 ${got.small.size}`);
  assert.ok(Math.abs(got.jpg.ratio - 0.25) < 0.01 && near(got.jpg.inner, [10, 120, 60, 255]) && near(got.jpg.mid, [255, 255, 255, 255], 6), JSON.stringify(got.jpg));
  assert.deepEqual(got.white.size, [200, 120]);
  assert.ok(near(got.white.corner, [255, 255, 255, 255], 3) && got.white.mid[3] === 0, '흰 로고의 투명한 곳은 투명한 채로');
  assert.deepEqual(errors, []);
});

test('SVG 로고: 크기가 없어도 또렷하게 그리고, 스크립트와 바깥 주소는 돌지 않는다', options, async t => {
  const {page, errors, base} = await open(t);
  const got = await page.evaluate(async (base) => {
    const {svg, prepareLogo, read, code, logoColors} = lab, NS = 'xmlns="http://www.w3.org/2000/svg"', out = {};
    const show = async (blob) => { const v = await prepareLogo(blob), a = await read(v.url); return {size: [a.w, a.h], ratio: v.ratio, a: a.at(.25, .5), b: a.at(.75, .5), corner: a.at(0, 0)}; };
    const art = '<rect x="10" y="20" width="20" height="10" fill="#0046a0"/><rect x="30" y="20" width="20" height="10" fill="#e63c28"/>';
    out.box = await show(svg(`<svg ${NS} viewBox="0 0 400 400">${art}</svg>`));
    out.none = await show(svg(`<svg ${NS}>${art}</svg>`));
    out.mm = await show(svg(`<?xml version="1.0"?><svg ${NS} width="210mm" height="297mm">${art}</svg>`, ''));
    out.percent = await show(svg(`<svg ${NS} width="100%" height="100%" viewBox="0 0 60 40" style="width:100%">${art}</svg>`));
    out.bare = await show(svg(`<svg viewBox="0 0 60 40">${art}</svg>`));
    out.active = await show(svg(`<svg ${NS} viewBox="0 0 60 40" onload="top.hit=1"><script>top.hit=1;fetch('${base}/leak-script')</script><image href="${base}/leak-image.png" width="5" height="5" onerror="top.hit=1"/><foreignObject width="60" height="40"><div xmlns="http://www.w3.org/1999/xhtml">글</div></foreignObject>${art}</svg>`));
    out.hit = window.hit ?? null; out.left = document.querySelectorAll('svg, script:not([type=module])').length;
    out.colors = await logoColors((await prepareLogo(svg(`<svg ${NS} viewBox="0 0 60 40">${art}<rect x="10" y="30" width="20" height="5" fill="#0046a0"/></svg>`))).url);
    out.gray = await logoColors((await prepareLogo(svg(`<svg ${NS} viewBox="0 0 60 40"><circle cx="20" cy="20" r="9"/><circle cx="20" cy="20" r="5" fill="#888"/></svg>`))).url);
    out.broken = await code(prepareLogo(svg('<svg viewBox="0 0 10 10"><rect')));
    out.blank = await code(prepareLogo(svg(`<svg ${NS} viewBox="0 0 10 10"></svg>`)));
    return out;
  }, base);
  for (const name of ['box', 'none', 'mm', 'percent', 'bare', 'active']) {
    const v = got[name];
    // 크기를 모르는 것(1024 칸)과 A4 에 아주 작게 그린 것은 8배까지만 키워서 300px 쯤이다.
    assert.ok(v.size[0] >= (name === 'none' || name === 'mm' ? 290 : 400) && v.size[0] <= 420 && Math.abs(v.ratio - 0.25) < 0.025, `${name} ${v.size}`);
    assert.ok(near(v.a, [0, 70, 160, 255]) && near(v.b, [230, 60, 40, 255]), `${name} ${v.a} ${v.b}`);
  }
  assert.deepEqual([got.hit, got.left], [null, 0]);
  assert.deepEqual(asked.filter(p => p.includes('leak')), []);
  assert.deepEqual(got.colors, {main: '#0046a0', accent: '#e63c28'});
  assert.equal(got.gray, null);
  assert.deepEqual([got.broken, got.blank], ['LOGO_UNREADABLE', 'LOGO_EMPTY']);
  assert.deepEqual(errors, []);
});

test('GIF 는 받고, 읽을 수 없거나 비었거나 너무 큰 파일은 까닭을 알 수 있게 거절한다', options, async t => {
  const {page, errors} = await open(t);
  const got = await page.evaluate(async () => {
    const {prepareLogo, code, canvas, file} = lab, bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    // 4×4 빨간 GIF
    const gif = new Blob([bytes('R0lGODlhBAAEAIAAAP8AAAAAACH5BAAAAAAALAAAAAAEAAQAAAIEhI+pWQA7')], {type: 'image/gif'});
    return {gif: await prepareLogo(gif).then(v => v.url.slice(0, 14) + v.ratio, e => e.code),
      empty: await code(prepareLogo(new Blob([]))), none: await code(prepareLogo(null)), words: await code(prepareLogo(new Blob(['그림이 아니에요'], {type: 'image/png'}))),
      clear: await code(prepareLogo(await file(canvas(50, 50, () => {})))), white: await code(prepareLogo(await file(canvas(50, 50, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 50, 50); })))),
      heavy: await code(prepareLogo(new Blob([new Uint8Array(21 * 1024 * 1024)], {type: 'image/png'}))), svg: await code(prepareLogo(new Blob([new Uint8Array(6 * 1024 * 1024)], {type: 'image/svg+xml'})))};
  });
  assert.deepEqual(got, {gif: 'data:image/png1', empty: 'LOGO_EMPTY', none: 'LOGO_UNREADABLE', words: 'LOGO_UNREADABLE', clear: 'LOGO_EMPTY', white: 'LOGO_EMPTY', heavy: 'LOGO_TOO_BIG', svg: 'LOGO_TOO_BIG'});
  assert.deepEqual(errors, []);
});

test('장에 놓은 로고: 네 구석 모두 장 안에 잘리지 않고 고른 여백으로 그려진다', options, async t => {
  const {page, errors} = await open(t);
  const got = await page.evaluate(async () => {
    const {svg, prepareLogo, placeLogo, mini} = lab, out = [];
    const logo = await prepareLogo(svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100"><rect width="300" height="100" rx="20" fill="#0046a0"/><circle cx="50" cy="50" r="30" fill="#ffd34d"/></svg>'));
    for (const corner of ['tr', 'tl', 'br', 'bl']) for (const plate of [false, true]) {
      const [design] = placeLogo([{id: 'pageone001', bg: '#8fb7a4', items: []}], logo, {corner, plate, aspect: 16 / 9, size: 14}).slides;
      const host = document.createElement('div'); host.style.width = '960px'; document.body.append(host); host.append(mini.designView(design));
      const card = host.querySelector('.fe-card').getBoundingClientRect(), img = host.querySelector('.fi-image, img'), box = img.getBoundingClientRect(), node = img.matches('img') ? img : img.querySelector('img');
      await node.decode();
      const x = Math.min(box.left - card.left, card.right - box.right), y = Math.min(box.top - card.top, card.bottom - box.bottom);
      out.push({name: corner + plate, x, y, shape: box.width / box.height, natural: node.naturalWidth / node.naturalHeight, alt: node.alt});
      host.remove();
    }
    return out;
  });
  for (const v of got) {
    assert.ok(v.x > 10 && Math.abs(v.x - v.y) < 1.5, `${v.name} ${v.x} ${v.y}`);
    assert.ok(Math.abs(v.shape / v.natural - 1) < 0.012, `${v.name} ${v.shape} ${v.natural}`);
    assert.equal(v.alt, '우리 학교 로고');
  }
  if (process.env.SCHOOL_LOGO_SHOTS) {
    await mkdir(process.env.SCHOOL_LOGO_SHOTS, {recursive: true});
    await page.evaluate(async () => {
      const {svg, prepareLogo, placeLogo, mini} = lab, {SHARED_LAYOUTS, deckOf} = await import('/app/layouts.js'), {ratioOf} = await import('/app/designs.js'), {setupApp} = await import('/app/setup.js');
      const logo = await prepareLogo(svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 100"><circle cx="50" cy="50" r="48" fill="#0046a0"/><path d="M50 15 80 75H20z" fill="#ffd34d"/><text x="112" y="68" font-size="48" font-family="sans-serif" font-weight="700" fill="#0046a0">한빛초등학교</text></svg>'));
      document.body.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px;align-items:start';
      for (const id of ['studio-paper-cover', 'tdetox', 'occasion-event-closing', 'occasion-school-parents', 'doc-letter', 'doc-week', 'print-poster-science', 'print-banner-entrance', 'print-stand-way']) {
        const l = SHARED_LAYOUTS.find(x => x.id === id), r = l.ratio || '16:9'; setupApp(r);
        const deck = deckOf(l).slice(0, 4).map(x => ({bg: x.bg, items: mini.layoutItems(x.id)}));
        for (const d of placeLogo(deck, logo, {aspect: ratioOf(r).aspect, plate: id === 'tdetox'}).slides) { const host = document.createElement('div'); if (r === '60:180') host.style.width = '40%'; document.body.append(host); host.append(mini.designView(d)); }
      }
    });
    await page.waitForTimeout(1500);
    await page.screenshot({path: join(process.env.SCHOOL_LOGO_SHOTS, 'decks.png'), fullPage: true});
  }
  assert.deepEqual(errors, []);
});
