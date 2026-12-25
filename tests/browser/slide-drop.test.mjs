// 꾸미는 화면에 그림 파일 끌어다 놓기(app/slide-drop.js)와, 바탕이 투명한 PNG 내려받기.
// 놓은 자리에 들어가고 여럿이면 비켜 놓인다. 그림이 아니면 알려 주고, 무엇을 놓아도 화면이 파일로 넘어가지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep, join} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import * as store from '/app/store.js';
import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
store.setStorageName('slide-drop');
if(!(await store.listDesigns()).length){const r=newRecord('16:9');r.name='놓을 자료';r.slides=[0,1].map(i=>({id:'pslidedrop0'+i,bg:'#ffcc00',items:[{id:'eslidedrop0'+i,t:'text',text:'그림자 글',x:50,y:85,w:60,size:9,color:'#123456'}]}));
 if(location.search==='?web')r.slides.unshift({id:'pslideweb00',items:[],web:{filename:'놀이.html',html:'<!doctype html><body style="margin:0;background:#def"><div id="zone" style="height:30vh;background:#fc9">여기에 놓기</div><p>수업</p><script>const z=document.getElementById("zone");z.ondragover=e=>e.preventDefault();z.ondrop=e=>{e.preventDefault();z.textContent="받음 "+e.dataTransfer.files[0].name;}<\\/script></body>'}});
 await store.putDesign(r);}
window.picture=async(color,w=300,h=200,name='그림.png')=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,w,h);return new File([await new Promise(ok=>c.toBlob(ok))],name,{type:'image/png'});};
window.drag=(type,files,x,y,at=null)=>{const dt=new DataTransfer();for(const f of files)dt.items.add(f);
 const ev=new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:dt,clientX:x,clientY:y});(at?document.querySelector(at):document.elementFromPoint(x,y)||document.body).dispatchEvent(ev);return ev.defaultPrevented;};
window.saved=async()=>(await store.listDesigns())[0].slides;
await startMinican({storage:'slide-drop'});window.ready=true;
</script>`;

async function setup(t, query = '') {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path === '/drop.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      if (path === '/frame.html') { res.setHeader('Content-Type', 'text/html'); return res.end('<!doctype html><body style="margin:0"><iframe src="/drop.html" style="border:0;width:1366px;height:860px"></iframe>'); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = process.env.MINICAN_BROWSER === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  const page = await browser.newPage({viewport: {width: 1366, height: 860}, reducedMotion: 'reduce'}), errors = [];
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/drop.html${query}`);
  await page.waitForFunction(() => window.ready);
  await page.getByRole('button', {name: '놓을 자료 열기', exact: true}).click();
  await page.locator('.cv-name').waitFor();
  const box = async () => page.locator('.fe-stage').first().evaluate(n => { const r = n.getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height}; });
  const images = () => page.evaluate(async () => (await window.saved())[0].items.filter(v => v.t === 'image'));
  const count = async n => { let got; for (let i = 0; i < 60; i++) { got = (await images()).length; if (got === n) return; await page.waitForTimeout(150); } assert.equal(got, n); };
  const shot = async name => { if (process.env.DEAD_END_SHOTS) { await mkdir(process.env.DEAD_END_SHOTS, {recursive: true}); await page.screenshot({path: join(process.env.DEAD_END_SHOTS, name + '.png')}); } };
  const toast = text => page.locator('#toast.show').filter({hasText: text}).waitFor();
  return {page, errors, box, images, count, shot, toast};
}

test('그림 파일을 장에 놓으면 놓은 자리에 들어가고, 여럿이면 비켜 놓이고, 다른 파일은 알려만 준다', options, async t => {
  const {page, errors, box, images, count, shot, toast} = await setup(t);
  const hint = page.locator('.cv-slide-drop'), b = await box(), at = (x, y) => [b.x + b.w * x / 100, b.y + b.h * y / 100];

  // 끄는 동안: 장 위에 안내가 덮이고(누르기는 막지 않는다), 장 밖으로 나가면 걷힌다.
  assert.equal(await page.evaluate(async ([x, y]) => window.drag('dragover', [await window.picture('#f00')], x, y), at(20, 30)), true);
  await hint.waitFor();
  assert.equal(await hint.textContent(), '놓은 자리에 그림이 들어가요');
  const cover = await hint.boundingBox();
  assert.ok(Math.abs(cover.x - b.x) < 2 && Math.abs(cover.width - b.w) < 2 && Math.abs(cover.height - b.h) < 2);
  assert.equal(await hint.evaluate(n => getComputedStyle(n).pointerEvents), 'none');
  await shot('slide-drop-hint');
  await page.evaluate(() => window.drag('dragover', [new File(['x'], 'a.txt', {type: 'text/plain'})], 700, 400));
  assert.equal(await hint.textContent(), '그림 파일(PNG · JPG)만 놓을 수 있어요');
  await shot('slide-drop-wrong');
  await page.evaluate(() => window.drag('dragleave', [new File(['x'], 'a.txt')], 700, 400));
  await hint.waitFor({state: 'hidden'});

  // 놓기: 놓은 자리에 한 장
  assert.equal(await page.evaluate(async ([x, y]) => window.drag('drop', [await window.picture('#f00')], x, y), at(25, 30)), true);
  await count(1);
  let [one] = await images();
  assert.ok(Math.abs(one.x - 25) < 1 && Math.abs(one.y - 30) < 1, `${one.x}, ${one.y}`);
  // 여럿: 놓은 자리부터 비켜 놓고, 그림이 아닌 것은 빼고 알려 준다
  await page.evaluate(async ([x, y]) => window.drag('drop', [await window.picture('#0f0'), await window.picture('#00f', 200, 300), new File(['x'], '메모.txt', {type: 'text/plain'})], x, y), at(60, 50));
  await count(3);
  const more = (await images()).slice(1);
  assert.ok(Math.abs(more[0].x - 60) < 1 && Math.abs(more[0].y - 50) < 1);
  assert.ok(more[1].x > more[0].x + 2 && more[1].y > more[0].y + 2, '비켜 놓인다');
  // 장 바깥(왼쪽 장 목록 위)에 놓으면 가운데
  await page.evaluate(async () => window.drag('drop', [await window.picture('#ff0')], 0, 0, '.cv-slide-list'));
  await count(4);
  const last = (await images()).at(-1);
  assert.ok(Math.abs(last.x - 50) < 1 && Math.abs(last.y - 50) < 1, `${last.x}, ${last.y}`);
  await shot('slide-drop-done');

  // 그림이 아닌 파일
  assert.equal(await page.evaluate(() => window.drag('drop', [new File(['x'], '수업.pptx')], 700, 400)), true);
  await toast('내 그림 화면으로 돌아가서 놓으면 열려요');
  assert.equal((await images()).length, 4);

  // 창이 떠 있으면 넣지 않지만, 브라우저가 파일로 넘어가지는 않게 막는다
  await page.locator('.cv-down-btn').click(); await page.locator('.cv-down-ask').waitFor();
  assert.equal(await page.evaluate(async () => window.drag('dragover', [await window.picture('#f0f')], 700, 400)), true);
  assert.equal(await hint.isVisible(), false);
  assert.equal(await page.evaluate(async () => window.drag('drop', [await window.picture('#f0f')], 700, 400)), true);
  await toast('열려 있는 창을 닫은 뒤에');
  await page.locator('.cv-down-cancel').click();

  // 장 순서를 바꾸려고 화면 안에서 끄는 것은 건드리지 않는다
  assert.equal(await page.evaluate(async () => {
    const tile = document.querySelector('.cv-slide-list [draggable=true]');
    tile.dispatchEvent(new DragEvent('dragstart', {bubbles: true, cancelable: true, dataTransfer: new DataTransfer()}));
    window.drag('dragover', [await window.picture('#f0f')], 700, 400);
    const shown = !document.querySelector('.cv-slide-drop').hidden;
    tile.dispatchEvent(new DragEvent('dragend', {bubbles: true}));
    return shown;
  }), false);
  // 되돌리기 한 번에 놓은 그림이 빠진다
  await page.keyboard.press('Control+z'); await count(3);
  assert.equal(new URL(page.url()).pathname, '/drop.html');
  assert.deepEqual(errors, []);
});

test('컴퓨터에서 진짜 파일을 끌어다 놓아도 화면이 파일로 넘어가지 않는다', {...options, skip: options.skip || process.env.MINICAN_BROWSER === 'webkit'}, async t => {
  const {page, errors, box, images, count, toast} = await setup(t), b = await box();
  const dir = join(tmpdir(), `onba-drop-${process.pid}`); await mkdir(dir, {recursive: true});
  const picture = join(dir, 'photo.png'), note = join(dir, 'note.html');
  await writeFile(picture, Buffer.from(await page.evaluate(async () => [...new Uint8Array(await (await window.picture('#0a0')).arrayBuffer())])));
  await writeFile(note, '<h1>넘어가면 안 되는 쪽</h1>');
  const cdp = await page.context().newCDPSession(page);
  const real = async (file, x, y) => {
    const data = {items: [], files: [file], dragOperationsMask: 1};
    for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', {type, x, y, data});
  };
  await real(picture, b.x + b.w * .3, b.y + b.h * .4);
  await count(1);
  const [one] = await images();
  assert.ok(Math.abs(one.x - 30) < 1.5 && Math.abs(one.y - 40) < 1.5, `${one.x}, ${one.y}`);
  await real(note, b.x + b.w * .3, b.y + b.h * .4);
  await toast('그림 파일(PNG · JPG)만');
  await real(note, 20, 20);
  await page.waitForTimeout(400);
  assert.equal(new URL(page.url()).pathname, '/drop.html');
  assert.equal(await page.locator('.cv-name').isVisible(), true);
  // 다른 화면 안(iframe)에서도 놓은 자리에 들어간다
  await page.goto(new URL('/frame.html', page.url()).href);
  const frame = page.frame({url: /drop\.html/}); await frame.waitForFunction(() => window.ready);
  await frame.getByRole('button', {name: '놓을 자료 열기', exact: true}).click(); await frame.locator('.cv-name').waitFor();
  const inside = await frame.locator('.fe-stage').first().boundingBox();
  await real(picture, inside.x + inside.width * .7, inside.y + inside.height * .6);
  let got = []; for (let i = 0; i < 60 && got.length < 2; i++) { await page.waitForTimeout(150); got = await frame.evaluate(async () => (await window.saved())[0].items.filter(v => v.t === 'image')); }
  assert.ok(got.length === 2 && Math.abs(got[1].x - 70) < 1.5 && Math.abs(got[1].y - 60) < 1.5, JSON.stringify(got.map(v => [v.x, v.y])));
  await real(note, inside.x + 40, inside.y + 40); await page.waitForTimeout(300);
  assert.equal(page.frame({url: /note\.html/}), null);
  assert.equal(await frame.locator('.cv-name').isVisible(), true);
  assert.deepEqual(errors, []);
});

test('글을 고치는 중에 놓아도 쓰던 글과 그림이 모두 남고, 되돌리기는 하나씩 된다', options, async t => {
  const {page, errors, box, images, count} = await setup(t), b = await box(), at = (x, y) => [b.x + b.w * x / 100, b.y + b.h * y / 100];
  const texts = () => page.evaluate(async () => (await window.saved())[0].items.filter(v => v.t === 'text').map(v => v.text));
  await page.mouse.dblclick(...at(50, 85));
  await page.locator('.fe-stage [contenteditable]:not([contenteditable=false])').first().waitFor();
  await page.keyboard.press('Control+a'); await page.keyboard.type('새로 쓴 글');
  assert.equal(await page.evaluate(async ([x, y]) => window.drag('dragover', [await window.picture('#f00')], x, y), at(20, 25)), true);
  assert.equal(await page.locator('.cv-slide-drop').isVisible(), true);
  assert.equal(await page.evaluate(async ([x, y]) => window.drag('drop', [await window.picture('#f00')], x, y), at(20, 25)), true);
  await count(1);
  const [one] = await images();
  assert.ok(Math.abs(one.x - 20) < 1 && Math.abs(one.y - 25) < 1, `${one.x}, ${one.y}`);
  assert.deepEqual(await texts(), ['새로 쓴 글']);
  await page.keyboard.press('Control+z'); await count(0);
  assert.deepEqual(await texts(), ['새로 쓴 글']);
  await page.keyboard.press('Control+z');
  await page.waitForFunction(async () => (await window.saved())[0].items[0].text === '그림자 글');
  // 글상자 바로 위에 놓아도 들어간다(막 넣은 제목은 고치는 중으로 열린다)
  await page.mouse.dblclick(...at(50, 85));
  await page.evaluate(async ([x, y]) => window.drag('drop', [await window.picture('#00f')], x, y), at(50, 85));
  await count(1);
  assert.deepEqual(errors, []);
});

test('여럿을 끝에 가깝게 놓아도 장 안에 비켜 놓이고, 넣는 사이 장을 옮기면 알려 준다', options, async t => {
  const {page, errors, box, images, count, toast} = await setup(t), b = await box(), at = (x, y) => [b.x + b.w * x / 100, b.y + b.h * y / 100];
  await page.evaluate(async ([x, y]) => window.drag('drop', await Promise.all(Array.from({length: 10}, (_, i) => window.picture(`hsl(${i * 30} 80% 50%)`))), x, y), at(69, 64));
  await count(10);
  const got = await images();
  assert.ok(Math.abs(got[0].x - 69) < 1 && Math.abs(got[0].y - 64) < 1);
  assert.ok(got.every(v => v.x >= 4 && v.x <= 96 && v.y >= 4 && v.y <= 96), JSON.stringify(got.map(v => [v.x, v.y])));
  assert.equal(new Set(got.map(v => `${Math.round(v.x)} ${Math.round(v.y)}`)).size, 10, '겹쳐 숨는 그림이 없다');
  await page.evaluate(async ([x, y]) => {
    const big = await window.picture('#0aa', 4000, 3000);
    window.drag('drop', [big, big], x, y);
    const tile = document.querySelectorAll('.cv-slide-list [draggable=true]')[1]; (tile.querySelector('button, .fe-card') || tile).click();
  }, at(30, 30));
  await toast('장을 옮겨서');
  assert.equal((await images()).length, 10);
  assert.deepEqual(errors, []);
});

test('HTML 장에 진짜 파일을 놓아도 브라우저가 파일을 열지 않고 까닭을 알린다. HTML 안에 파일 받는 곳이 있으면 그대로 쓴다', {...options, skip: options.skip || process.env.MINICAN_BROWSER === 'webkit'}, async t => {
  const {page, errors, toast, shot} = await setup(t, '?web');
  const dir = join(tmpdir(), `onba-drop-web-${process.pid}`); await mkdir(dir, {recursive: true});
  const note = join(dir, 'note.html'); await writeFile(note, '<h1>넘어가면 안 되는 쪽</h1>');
  const frame = page.locator('.cv-html-live > iframe'); await frame.waitFor(); await page.waitForTimeout(700);
  const f = await frame.boundingBox(), cdp = await page.context().newCDPSession(page);
  const real = async (x, y, types = ['dragEnter', 'dragOver', 'drop']) => {
    for (const type of types) await cdp.send('Input.dispatchDragEvent', {type, x, y, data: {items: [], files: [note], dragOperationsMask: 1}});
    await page.waitForTimeout(400);
  };
  const stayed = async () => {
    assert.deepEqual(page.context().pages().map(p => new URL(p.url()).pathname), ['/drop.html']);
    assert.equal(await page.locator('.cv-name').isVisible(), true);
  };
  const quiet = () => page.evaluate(() => document.querySelector('#toast')?.classList.remove('show'));
  // 끌던 것이 곧바로 HTML 위로 들어온 때
  await real(f.x + f.width / 2, f.y + f.height * .7);
  await toast('HTML 장에는 그림을 얹을 수 없어요'); await stayed(); await quiet();
  // 화면의 다른 곳을 지나 들어온 때
  await real(f.x + f.width / 2, 12, ['dragEnter', 'dragOver']);
  // 끄는 동안 다른 사이트의 틀은 비켜 두고, 파일을 스스로 받을 수 있는 HTML 장은 그대로 둔다
  assert.deepEqual(await page.evaluate(() => {
    const other = document.body.appendChild(document.createElement('iframe')), look = n => getComputedStyle(n).pointerEvents;
    const got = [look(other), look(document.querySelector('.cv-html-live > iframe'))]; other.remove(); return got;
  }), ['none', 'auto']);
  await real(f.x + f.width / 2, f.y + f.height * .7);
  assert.equal(await page.evaluate(() => document.body.classList.contains('cv-file-drag')), false);
  await toast('HTML 장에는 그림을 얹을 수 없어요'); await stayed(); await quiet();
  // HTML 이 스스로 파일을 받는 곳
  await real(f.x + f.width / 2, f.y + f.height * .1);
  assert.equal(await page.frameLocator('.cv-html-live > iframe').locator('#zone').textContent(), '받음 note.html');
  assert.equal(await page.locator('#toast.show').count(), 0); await stayed();
  // 창이 떠 있을 때
  await page.locator('.cv-down-btn').click(); await page.locator('.cv-down-ask').waitFor();
  await real(20, 400);
  await toast('열려 있는 창을 닫은 뒤에'); await stayed(); await quiet();
  await page.locator('[data-type=png]').click();
  assert.equal(await page.locator('[data-clear]').count(), 0, 'HTML 장에는 투명한 바탕을 고르는 칸이 없다');
  await page.locator('[data-scope=all]').click();
  await page.locator('[data-clear=on]').click();
  await page.getByText('HTML 장과 웹사이트 장은 투명해지지 않고', {exact: false}).waitFor();
  await shot('download-transparent-web');
  await page.locator('.cv-down-cancel').click();
  // 발표 중
  await page.getByRole('button', {name: '발표', exact: true}).first().click();
  await page.locator('.cv-show iframe').waitFor(); await page.waitForTimeout(700);
  await real(683, 600); await stayed();
  assert.equal(await page.locator('.cv-show').isVisible(), true);
  assert.deepEqual(errors, []);
});

test('투명한 PNG: 바탕색은 비고 글과 그 그림자는 남는다. JPG 에는 고르는 칸이 없다', options, async t => {
  const {page, errors, shot} = await setup(t);
  const take = async clear => {
    await page.locator('.cv-down-btn').click();
    await page.locator('[data-type=png]').click();
    if (clear) { await page.locator('[data-clear=on]').click(); assert.match(await page.locator('.cv-down-summary').textContent(), /투명한 바탕/); await shot('download-transparent'); }
    assert.equal(await page.locator(clear ? '[data-clear=on]' : '[data-clear=off]').getAttribute('aria-pressed'), 'true');
    const waiting = page.waitForEvent('download'); await page.locator('[data-download-save]').click();
    const chunks = []; for await (const c of await (await waiting).createReadStream()) chunks.push(c);
    return page.evaluate(async bytes => {
      const img = await createImageBitmap(new Blob([new Uint8Array(bytes)], {type: 'image/png'})), c = document.createElement('canvas');
      c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let solid = 0, half = 0, clear = 0;
      for (let i = 3; i < d.length; i += 4) d[i] === 255 ? solid++ : d[i] ? half++ : clear++;
      return {corner: [...d.slice(0, 4)], solid, half, clear};
    }, [...Buffer.concat(chunks)]);
  };
  const full = await take(false);
  assert.deepEqual(full.corner, [255, 204, 0, 255]);
  assert.equal(full.clear, 0);
  // 다시 열면 '바탕까지 담기'로 돌아와 있다(모르고 빈 바탕으로 받지 않게): take(false) 가 확인했다
  const plain = await take(true);
  assert.equal(plain.corner[3], 0);
  assert.ok(plain.solid > 200 && plain.clear > plain.solid, JSON.stringify(plain));
  // 글에 그림자를 주면 투명한 바탕 위에도 옅은 그림자가 남는다
  await page.evaluate(async () => {
    const {designToCanvas} = await import('/src/index.js');
    const base = {id: 'pshadow0001', bg: '#ffcc00', items: [{id: 'eshadow0001', t: 'text', text: '그림자', x: 50, y: 50, w: 80, size: 16, color: '#123456'}]};
    const half = async d => { const {canvas: c} = await designToCanvas(d, {width: 600, aspect: 16 / 9, transparent: true}); const a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 0 && a[i] < 255) n++; return n; };
    window.shadows = [await half(base), await half({...base, items: [{...base.items[0], shadow: true}]}), await half({...base, video: {src: 'vnone0000000', dur: 5}})];
  });
  const [edge, withShadow, withVideo] = await page.evaluate(() => window.shadows);
  assert.ok(withShadow > edge * 2, `그림자 ${withShadow} > 글자 가장자리 ${edge}`);
  assert.equal(withVideo, edge, '바탕에 깐 영상 자리도 빈다');
  await page.locator('.cv-down-btn').click(); await page.locator('[data-type=jpg]').click();
  assert.equal(await page.locator('[data-clear]').count(), 0);
  assert.deepEqual(errors, []);
});
