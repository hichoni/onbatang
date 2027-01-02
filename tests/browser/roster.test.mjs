// 명단으로 여러 장: 엑셀에서 복사한 명단을 붙여 상장과 이름표를 학생마다 만들고, 자리표를 채우고, 나누기 전에 이름이 들었다고 알린다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';
import {slideAction} from './open-tool.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 240000};
// window.make(이름, 장들, 비율)로 자료를 만들어 바로 연다. 공유와 사본 링크는 받은 것을 적어 두는 가짜 호스트이고, 7일 링크의 서버는 아래 작은 서버가 흉내 낸다.
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><div id="app"></div><div id="toast" class="toast"></div><script type="module">
import {startMinican,openSavedDesign} from '/app/app.js';import {ONBATANG_FONTS} from '/app/fonts.js';import {newRecord} from '/app/designs.js';import {listDesigns,putDesign} from '/app/store.js';import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
import {DOC_LAYOUTS} from '/app/doc-layouts.js';import {hasNames} from '/src/document.js';
const guest=new URLSearchParams(location.search).has('guest');
window.shared=[];window.copied=[];window.sent=[];window.sentText=[];window.followed=[];
await startMinican({storage:'roster-test',coEdit:{open:async()=>({send(){},on(){return()=>{};},close(){}})},fonts:ONBATANG_FONTS,titleFont:'do-hyeon',...(guest?{copyLink:{url:location.origin+'/sb',key:'test-key'}}:{
 shareAction:{label:'링크로 공유',open:async c=>{window.shared.push(1);window.shareWith=c;},saved(r){window.sentText.push(JSON.stringify(r.slides));window.sent.push(r.slides.filter(hasNames).length);},live:()=>window.liveNow},linkManagerAction:{status:()=>({state:window.linkState||'none'}),open:async()=>{}},lessonAction:{label:'수업 만들기',accepts:r=>r.name==='수업 자료',open:async()=>{window.lessons=1;}},showFollow:{saved:()=>!!window.followSaved,open:async c=>{window.followed.push(c.quiet);window.followWith=c;return {update(){},show(){},hide(){},close(){}};}},copyAction:{label:'사본 링크',open:async c=>{window.copied.push(1);window.copyWith=c;}}})});
window.make=async(name,slides,ratio='16:9')=>{const r=newRecord(ratio,1);r.name=name;r.slides=slides;const saved=await putDesign(r);window.designId=saved.id;await openSavedDesign(saved.id);};
window.openIt=openSavedDesign;
// 호스트가 나중에 다시 올릴 때처럼 자료를 한 번 더 받는다: 장 수, 막혔으면 그 까닭
window.reread=c=>c.records().then(list=>list.reduce((n,r)=>n+r.slides.length,0),e=>e.message);
// 다른 창이나 기기에서 이름이 든 장이 들어온 것처럼 저장된 자료에 바로 더한다
window.addName=async name=>{const r=(await listDesigns()).find(v=>v.id===window.designId);await putDesign({...r,slides:[...r.slides,{bg:'#fff7e0',items:[{t:'text',x:50,y:50,w:50,size:14,text:name,who:true}]}]});};
window.award=()=>{const l=DOC_LAYOUTS.find(v=>v.id==='doc-award'),[w,h]=l.ratio.split(':').map(Number);return window.make('상장',[{bg:l.bg,items:l.items(w/h)}],l.ratio);};
window.pages=async()=>(await listDesigns()).find(r=>r.id===window.designId).slides.map(s=>({id:s.id,names:hasNames(s),texts:s.items.filter(i=>i.t==='text').map(i=>i.text),cells:s.items.find(i=>i.t==='table')?.cells.map(c=>c.text||'')}));
// 이 사이트가 브라우저에 적어 둔 것 모두
window.stored=async()=>{const out=[JSON.stringify({...localStorage}),JSON.stringify({...sessionStorage})];for(const {name} of await indexedDB.databases()){const db=await new Promise((y,n)=>{const q=indexedDB.open(name);q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error);});for(const s of db.objectStoreNames)out.push(JSON.stringify(await new Promise((y,n)=>{const q=db.transaction(s).objectStore(s).getAll();q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error);})));db.close();}return out.join('\\n');};
window.ready=true;
</script>`;
const ROSTER = '학년 반\t번호\t이름\t상\t보호자 연락처\n3-2\t1\t박지우\t바른 말 고운 말상\t비밀연락처일\n3-2\t2\t남궁하늘\t책 읽기 부문 으뜸상\t비밀연락처이\n4-1\t3\t이알렉산드리아나\t\t비밀연락처삼';
const card = ({who, ...more} = {}) => ({bg: '#fff7e0', items: [{t: 'text', x: 50, y: 50, w: 50, size: 14, text: '김나래', bold: true, ...(who ? {who} : {})}, {t: 'text', x: 50, y: 20, w: 40, size: 6, text: '12번'}], ...more});

async function open(t, {viewport = {width: 1280, height: 860}, guest = false} = {}) {
  const calls = [];
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path === '/t.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      if (path.startsWith('/sb/rest/v1/rpc/')) {
        let body = ''; for await (const chunk of req) body += chunk;
        const name = path.split('/').pop(); calls.push(name);
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({code: 'abcdef123456', token: 'a'.repeat(64), title: '명찰', version: 1, takes: 0, mode: 'view', expiresAt: new Date(Date.now() + 6 * 864e5).toISOString()}));
      }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = process.env.MINICAN_BROWSER === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  const page = await (await browser.newContext({viewport, reducedMotion: 'reduce'})).newPage(), errors = [];
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/t.html${guest ? '?guest' : ''}`);
  await page.waitForFunction(() => window.ready);
  return {page, errors, calls};
}
const until = async (page, fn, arg, what = '') => { for (let i = 0; i < 150; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(100); } assert.fail(`기다린 일이 일어나지 않았다 ${what}`); };
// 붙이기: 클립보드 권한 없이 사람이 Ctrl+V 를 누른 것과 같은 일을 일으킨다
const paste = (page, text) => page.locator('[data-roster-input]').evaluate((node, value) => { node.focus(); node.dispatchEvent(new ClipboardEvent('paste', {bubbles: true, cancelable: true})); node.value = value; node.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertFromPaste'})); }, text);
const openRoster = async page => { await slideAction(page, '[data-add-roster]'); await page.locator('.cv-roster-box').waitFor(); };
const make = async page => { await page.locator('[data-roster-make]').click(); await page.locator('.cv-roster-box').waitFor({state: 'detached'}); };
const places = page => page.locator('.cv-roster-pick small').allTextContents();
const saved = async (page, n) => { await until(page, async count => (await window.pages()).length === count, n, `${n}장 저장`); return page.evaluate(() => window.pages()); };
const point = (page, text) => page.evaluate(want => { for (const node of document.querySelectorAll('.cv-roster-stage .fi-text')) { const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) { const at = n.data.indexOf(want); if (at < 0) continue; const r = document.createRange(); r.setStart(n, at); r.setEnd(n, at + want.length); const b = r.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; } } return null; }, text);
const downloadLink = async page => { await page.locator('.cv-down-btn').click(); await page.locator('.cv-down-format[data-type=link]').click(); await page.locator('[data-download-save]').click(); };
// 글이 놓인 줄 수
const lines = (page, text) => page.evaluate(want => { const node = [...document.querySelectorAll('.cv-roster-stage .fi-text')].find(n => n.textContent.includes(want)), r = document.createRange(); r.selectNodeContents(node); return new Set([...r.getClientRects()].map(b => Math.round(b.top))).size; }, text);

test('상장: 붙이면 넣을 자리가 이어져 있고, 눌러서 바꾸고, 만든 장을 실행 취소 한 번으로 되돌린다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(() => window.award());
  await page.locator('.fe-stage .fi').first().waitFor();
  const [original] = await saved(page, 1);
  await openRoster(page);
  assert.equal(await page.locator('[data-roster-make]').isDisabled(), true);
  await paste(page, ROSTER);
  await page.locator('[data-roster-total]').waitFor();
  assert.match(await page.locator('[data-roster-total]').textContent(), /모두 3명/);
  assert.equal(await page.locator('[data-roster-head]').isChecked(), true);
  assert.deepEqual(await places(page), ['“3학년 2반” 자리', '넣지 않음', '“김나래” 자리', '“책 읽기 부문 으뜸상” 자리', '넣지 않음']);
  assert.match(await page.locator('.cv-roster-box').textContent(), /저장하지 않아요/);
  // 크게 보기: 학생마다 넘기고, 긴 이름도 한 줄에 남는다
  await until(page, () => document.querySelectorAll('.cv-roster-mark').length === 3, null, '테두리 셋');
  assert.match(await page.locator('.cv-roster-stage').textContent(), /3학년 2반\s+박지우/);
  await page.locator('.cv-roster-step button').last().click(); await page.locator('.cv-roster-step button').last().click();
  await until(page, () => /이알렉산드리아나/.test(document.querySelector('.cv-roster-stage').textContent));
  assert.match(await page.locator('.cv-roster-count').textContent(), /^3 \/ 3 이알렉산드리아나$/);
  assert.equal(await lines(page, '이알렉산드리아나'), 1);
  // 번호를 호수 글에 눌러 잇는다. 누른 낱말만 이어진다
  await page.locator('[data-roster-link="1"]').click();
  assert.equal(await page.locator('[data-roster-link="1"]').getAttribute('aria-pressed'), 'true');
  await page.mouse.click(...await point(page, '2026-15호'));
  await until(page, () => /2026-3호/.test(document.querySelector('.cv-roster-stage').textContent), null, '호수');
  assert.equal((await places(page))[1], '“2026-15호” 자리');
  // 목록에서도 고른다
  await page.locator('[data-roster-place="1"]').selectOption('');
  assert.equal((await places(page))[1], '넣지 않음');
  // 목록을 화살표로 훑으며 다른 칸의 자리를 지나가도 그 칸은 끊기지 않는다
  const was = await places(page), list = page.locator('[data-roster-place="1"]'), all = await list.locator('option').evaluateAll(nodes => nodes.map(n => n.value));
  for (const value of all) await list.selectOption(value);
  await list.selectOption('');
  assert.deepEqual(await places(page), was);
  // 같은 모양의 명단을 다시 붙이면 손으로 이은 자리가 남는다
  await list.selectOption(all[1]);
  const mine = await places(page);
  await page.locator('[data-roster-again]').click(); await paste(page, ROSTER);
  await until(page, () => document.querySelector('[data-roster-total]')); assert.deepEqual(await places(page), mine);
  assert.match(await page.locator('.cv-roster-say').textContent(), /명단에서 3명을 읽었어요/);
  await list.selectOption('');
  assert.equal(await page.locator('[data-roster-make]').textContent(), '3장 만들기');
  await make(page);
  const now = await saved(page, 3);
  assert.deepEqual(now.map(p => p.texts.find(v => /학년/.test(v))), ['3학년 2반  박지우', '3학년 2반  남궁하늘', '4학년 1반  이알렉산드리아나']);
  assert.deepEqual(now.map(p => p.texts.filter(v => /상$/.test(v)).length), [1, 1, 0], '상 이름이 비어 있으면 본의 상 이름이 남지 않는다');
  assert.deepEqual(now.map(p => p.names), [true, true, true]);
  assert.equal(new Set(now.map(p => p.id)).size, 3);
  // 명단은 어디에도 적히지 않는다(장에 잇지 않은 칸으로 확인한다)
  assert.equal(/비밀연락처/.test(await page.evaluate(() => window.stored())), false);
  // 같은 화면에서 다시 열면 명단이 남아 있고, 지우면 사라진다
  await openRoster(page);
  assert.match(await page.locator('[data-roster-total]').textContent(), /모두 3명/);
  await page.locator('[data-roster-clear]').click();
  assert.equal(await page.locator('[data-roster-input]').inputValue(), '');
  await page.keyboard.press('Escape');
  await page.locator('.cv-roster-box').waitFor({state: 'detached'});
  await page.getByRole('button', {name: '실행 취소', exact: true}).first().click();
  const [back] = await saved(page, 1);
  assert.deepEqual(back, original);
  assert.deepEqual(errors, []);
});

test('새로 고치면 명단이 사라지고, 본으로 쓴 장을 남길 수 있다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(slide => window.make('명찰', [slide]), card());
  await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page);
  await paste(page, '번호\t이름\n7\t강하늘\n8\t문가온');
  await page.locator('[data-roster-keep]').check();
  assert.equal(await page.locator('[data-roster-make]').textContent(), '2장 만들기');
  await make(page);
  const now = await saved(page, 3);
  assert.deepEqual(now.map(p => p.texts), [['김나래', '12번'], ['강하늘', '7번'], ['문가온', '8번']]);
  assert.deepEqual(now.map(p => p.names), [false, true, true]);
  await page.reload(); await page.waitForFunction(() => window.ready);
  await page.evaluate(slide => window.make('새 명찰', [slide]), card());
  await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page);
  assert.equal(await page.locator('[data-roster-input]').inputValue(), '');
  assert.deepEqual(errors, []);
});

test('자리표: 이름 칸에 차례로 넣고, 순서를 섞고, 모자란 칸을 알린다', options, async t => {
  const {page, errors} = await open(t);
  const cells = ['이름', '', '이름', '이름', '', '이름'].map(text => ({text}));
  await page.evaluate(list => window.make('자리표', [{bg: '#ffffff', items: [{t: 'table', x: 50, y: 50, w: 80, h: 50, size: 5, head: false, cols: [1, 1, 1], rows: [1, 1], cells: list}]}]), cells);
  await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page);
  assert.equal(await page.locator('[data-roster-mode="table"]').getAttribute('aria-pressed'), 'true', '이름 칸이 여럿이면 표 방식이 먼저다');
  await paste(page, '김나래\n강하늘\n문가온\n박지우\n이솔');
  await until(page, () => /1명은 들어가지 않아요/.test(document.querySelector('.cv-roster-say').textContent), null, '모자란 칸');
  assert.deepEqual(await page.locator('.cv-roster-stage td').allTextContents(), ['김나래', '', '강하늘', '문가온', '', '박지우']);
  await page.locator('[data-roster-mix]').check();
  // 다시 섞기를 거듭하면 언젠가는 차례가 달라진다
  let mixed = false;
  for (let i = 0; i < 12 && !mixed; i++) { await page.locator('[data-roster-remix]').click(); await page.waitForTimeout(120); mixed = (await page.locator('.cv-roster-stage td').allTextContents()).join() !== '김나래,,강하늘,문가온,,박지우'; }
  assert.ok(mixed);
  const shown = await page.locator('.cv-roster-stage td').allTextContents();
  await make(page);
  await until(page, async () => (await window.pages())[0].names === true);
  const [one] = await page.evaluate(() => window.pages());
  assert.deepEqual(one.cells, shown, '크게 본 차례 그대로 들어간다');
  // 학생마다 한 장으로 바꿀 수도 있다
  await openRoster(page);
  await page.locator('[data-roster-mode="each"]').click();
  assert.equal(await page.locator('[data-roster-place]').count(), 1);
  assert.deepEqual(errors, []);
});

test('자리표의 긴 이름은 그 칸의 글자만 줄어 한 줄에 남고, 아주 긴 이름은 두 줄까지만 쓴다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(() => window.make('자리표', [{bg: '#ffffff', items: [{t: 'table', x: 50, y: 50, w: 50, h: 60, size: 4.5, head: false, cols: [1, 1, 1], rows: [1, 1], cells: Array.from({length: 6}, () => ({text: '이름'}))}]}]));
  await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page);
  await paste(page, '김나래\n남궁하늘\n이알렉산드리아나');
  await until(page, () => /남궁하늘/.test(document.querySelector('.cv-roster-stage').textContent));
  const cells = await page.evaluate(() => [...document.querySelectorAll('.cv-roster-stage td')].slice(0, 3).map(n => { const r = document.createRange(); r.selectNodeContents(n); return [new Set([...r.getClientRects()].map(b => Math.round(b.top))).size, parseFloat(getComputedStyle(n).fontSize)]; }));
  assert.deepEqual(cells.map(c => c[0]), [1, 1, 2]);
  assert.ok(cells[1][1] < cells[0][1], '긴 이름의 칸만 작아진다');
  assert.ok(cells[2][1] > cells[0][1] * .6, '아주 긴 이름도 읽을 수 있는 크기다');
  assert.deepEqual(errors, []);
});

test('긴 글은 읽을 수 있는 크기까지만 줄이고 늘어난 장을 알리며, 큰 글의 상자에 덮인 글도 누를 수 있다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(() => window.make('칭찬 카드', [{bg: '#ffffff', items: [{t: 'text', x: 50, y: 27, w: 60, size: 5, text: '칭찬합니다', align: 'c'}, {t: 'text', x: 50, y: 50, w: 90, size: 20, text: '김나래', bold: true}, {t: 'text', x: 50, y: 88, w: 60, size: 4, text: '한마디'}]}]));
  await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page);
  await paste(page, `이름\t칭찬\t한마디\n강하늘\t멋져요\t고마워요\n문가온\t최고예요\t${'친구의 어려움을 먼저 살피고 도와주어서 고마워요. '.repeat(6)}`);
  assert.deepEqual(await places(page), ['“김나래” 자리', '넣지 않음', '“한마디” 자리']);
  await page.locator('.cv-roster-mark').first().waitFor();
  assert.equal(await page.locator('[data-roster-link="1"]').getAttribute('aria-pressed'), 'true', '아직 이어지지 않은 칸부터 고르게 한다');
  await page.mouse.click(...await point(page, '칭찬합니다'));
  await until(page, () => /멋져요/.test(document.querySelector('.cv-roster-stage').textContent), null, '덮인 글');
  await page.locator('.cv-roster-step button').last().click();
  await until(page, () => /아래로 늘어나요/.test(document.querySelector('.cv-roster-say').textContent), null, '늘어난 글');
  const size = () => page.evaluate(() => { const list = [...document.querySelectorAll('.cv-roster-stage .fi-text')]; return list.map(n => parseFloat(getComputedStyle(n).fontSize)); });
  const [, , small] = await size();
  await page.locator('.cv-roster-step button').first().click();
  await until(page, () => /멋져요/.test(document.querySelector('.cv-roster-stage').textContent));
  const [, , plain] = await size();
  assert.ok(Math.abs(small / plain - .7) < .02, `${small} ${plain}`);
  await make(page);
  await until(page, () => /글이 길어 아래로 늘어난 장이 1장 있어요\(2번째\)/.test(document.getElementById('toast').textContent), null, '알림');
  assert.deepEqual(errors, []);
});

test('200장 한도를 넘으면 나눠서 만들고, 많은 장도 한 번에 되돌린다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(([slide, n]) => window.make('명찰', Array.from({length: n}, () => structuredClone(slide))), [card(), 31]);
  await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page);
  await paste(page, '번호\t이름\n' + Array.from({length: 180}, (_, i) => `${i + 1}\t${i % 2 ? '강하늘' : '이알렉산드리아나'}`).join('\n'));
  await page.locator('[data-roster-cut]').waitFor();
  assert.match(await page.locator('[data-roster-cut]').textContent(), /170명까지 만들 수 있어요/);
  assert.equal(await page.locator('[data-roster-make]').textContent(), '170장 만들기');
  // 나머지 학생부터: 171번째부터는 열 명이라 한도 안에 든다
  await page.locator('[data-roster-from]').fill('171'); await page.locator('[data-roster-from]').press('Tab');
  assert.equal(await page.locator('[data-roster-make]').textContent(), '10장 만들기');
  await page.locator('[data-roster-from]').fill('1'); await page.locator('[data-roster-from]').press('Tab');
  await make(page);
  const now = await saved(page, 200);
  assert.deepEqual([now[0].texts, now[169].texts, now[170].texts], [['이알렉산드리아나', '1번'], ['강하늘', '170번'], ['김나래', '12번']]);
  await page.getByRole('button', {name: '실행 취소', exact: true}).first().click();
  await saved(page, 31);
  assert.deepEqual(errors, []);
});

test('좁은 화면에서도 넘치지 않고, 글쇠만으로 붙이고 만든다', options, async t => {
  const {page, errors} = await open(t, {viewport: {width: 390, height: 780}});
  await page.evaluate(slide => window.make('명찰', [slide]), card());
  await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page);
  const over = () => page.evaluate(() => [...document.querySelectorAll('.cv-roster-box *')].filter(n => !n.closest('.cv-roster-scroll') && n.getBoundingClientRect().right > innerWidth + 1).map(n => n.className || n.tagName));
  assert.deepEqual(await over(), []);
  await page.locator('[data-roster-input]').focus();
  await page.keyboard.insertText('번호\t이름\t한마디\n1\t강하늘\t늘 웃는 얼굴이 좋아요\n2\t문가온\t고마워요');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-roster-read')), true);
  await page.keyboard.press('Enter');
  await page.locator('[data-roster-total]').waitFor();
  await page.locator('.cv-roster-mark').first().waitFor();
  assert.deepEqual(await over(), []);
  assert.equal(await page.evaluate(() => document.querySelector('.cv-roster-box').contains(document.activeElement)), true);
  // 이름 없는 단추나 고르는 칸이 없다
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.cv-roster-box :is(button, select, input, textarea)')].filter(n => !(n.getAttribute('aria-label') || n.textContent.trim() || n.closest('label')?.textContent.trim())).map(n => n.outerHTML)), []);
  // Tab 은 창 안에서만 돈다
  for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => !!document.activeElement.closest('.modal-panel')), true); }
  await page.locator('[data-roster-make]').focus(); await page.keyboard.press('Enter');
  await page.locator('.cv-roster-box').waitFor({state: 'detached'});
  assert.deepEqual((await saved(page, 2)).map(p => p.texts), [['강하늘', '1번'], ['문가온', '2번']]);
  assert.deepEqual(errors, []);
});

test('학생 이름이 든 자료는 공유와 사본 링크 전에 묻고, 이름이 없으면 묻지 않는다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(slide => window.make('명찰', [slide]), card());
  await page.locator('.fe-stage .fi').first().waitFor();
  const menu = async selector => { const node = page.locator(selector).first(); if (!await node.isVisible()) await page.getByLabel('문서 메뉴', {exact: true}).click(); await node.click(); };
  await menu('[data-share-action]');
  await until(page, () => window.shared.length === 1);
  assert.equal(await page.locator('[data-names-ask]').count(), 0);
  await openRoster(page); await paste(page, '김나래\n강하늘\n문가온'); await page.locator('.cv-roster-mark').first().waitFor(); await make(page); await saved(page, 3);
  await menu('[data-share-action]');
  assert.match(await page.locator('[data-names-ask]').textContent(), /학생 이름이 든 장이 3장 있어요\. 링크를 받은 사람은 모두 볼 수 있어요\./);
  await page.locator('[data-names-stop]').click();
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.shared.length), 1, '그만두면 공유 창이 열리지 않는다');
  await menu('[data-share-action]'); await page.locator('[data-names-go]').click();
  await until(page, () => window.shared.length === 2);
  // 계정의 사본 링크도 같다
  await downloadLink(page); await page.locator('[data-names-ask]').waitFor();
  assert.equal(await page.evaluate(() => window.copied.length), 0);
  await page.keyboard.press('Escape'); await page.locator('[data-names-ask]').waitFor({state: 'detached'});
  await downloadLink(page); await page.locator('[data-names-go]').click();
  await until(page, () => window.copied.length === 1);
  assert.equal(await page.evaluate(() => window.reread(window.copyWith)), 3);
  // 켜진 링크가 있는지는 공유 단추의 답(live)을 먼저 쓰고, 링크 창을 연 뒤에 들어온 이름은 다시 올리지 않는다
  await page.evaluate(() => { window.liveNow = true; });
  await openRoster(page); await page.locator('[data-roster-again]').click(); await paste(page, '박지우'); await page.locator('.cv-roster-mark').first().waitFor(); await make(page); await saved(page, 4);
  assert.match(await page.evaluate(() => document.getElementById('toast').textContent), /공유 링크에는 “링크로 공유”에서 확인한 뒤에 반영돼요/);
  assert.match(await page.evaluate(() => window.reread(window.copyWith)), /그사이에 학생 이름이 새로 들어왔어요/);
  // 같이 고치기: 시작하기 전에 칸 안에서 알린다
  await menu('[data-co-edit]');
  assert.match(await page.locator('[data-co-names]').textContent(), /학생 이름이 든 장이 4장 있어요/);
  await page.locator('.cv-co-x').click();
  // 내 틀에 담을 때도 알린다
  if (!await page.locator('[data-my-templates]').isVisible()) await page.locator('[data-tool-group="design"]').click();
  await page.locator('[data-my-templates]').click();
  await page.locator('[data-mt-save=page]').click();
  await until(page, () => /학생 이름이 든 장/.test(document.getElementById('toast').textContent), null, '내 틀 알림');
  assert.deepEqual(errors, []);
});

test('켜 둔 공유 링크에는 허락한 뒤에만 이름이 올라가고, 함께 보기와 첫 화면의 링크 만들기도 먼저 묻는다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(slide => { window.linkState = 'on'; return window.make('명찰', [slide]); }, card());
  await page.locator('.fe-stage .fi').first().waitFor();
  const menu = async selector => { const node = page.locator(selector).first(); if (!await node.isVisible()) await page.getByLabel('문서 메뉴', {exact: true}).click(); await node.click(); };
  await openRoster(page); await paste(page, '김나래\n강하늘\n문가온'); await page.locator('.cv-roster-mark').first().waitFor(); await make(page); await saved(page, 3);
  assert.match(await page.evaluate(() => document.getElementById('toast').textContent), /공유 링크에는 “링크로 공유”에서 확인한 뒤에 반영돼요/);
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.sent.filter(Boolean).length), 0, '묻기 전에는 이름이 든 자료를 보내지 않는다');
  // 발표의 함께 보기: 발표 화면 안에서 묻고, 그만두면 발표는 이어진다
  await page.evaluate(() => { window.followSaved = true; });
  await page.locator('.cv-show-btn').click(); await page.locator('.cv-show').waitFor(); await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => window.followed.length), 0, '저절로 다시 켜지지 않는다');
  assert.match(await page.locator('.cv-show #toast').textContent(), /함께 보기를 이어서 켜지 않았어요/);
  await page.locator('[data-show-follow]').click();
  await page.locator('.cv-show [data-names-ask]').waitFor();
  const at = await page.locator('.cv-show-count').textContent();
  await page.keyboard.press('ArrowRight'); await page.locator('.cv-show-ask h2').click();
  assert.equal(await page.locator('.cv-show-count').textContent(), at, '묻는 동안 장이 넘어가지 않는다');
  await page.keyboard.press('Escape'); await page.locator('[data-names-ask]').waitFor({state: 'detached'});
  assert.equal(await page.locator('.cv-show').count(), 1);
  assert.equal(await page.evaluate(() => window.followed.length), 0);
  await page.locator('[data-show-follow]').click(); await page.locator('[data-names-go]').click();
  await until(page, () => window.followed.length === 1, null, '함께 보기');
  await page.keyboard.press('ArrowRight'); await until(page, was => document.querySelector('.cv-show-count').textContent !== was, at, '발표가 이어진다');
  await page.keyboard.press('Escape'); await page.locator('.cv-show').waitFor({state: 'detached'});
  // 함께 보기를 허락한 것이 공유 링크까지 허락한 것은 아니다
  const nudge = async () => { await page.locator('.fe-stage .fi').first().click(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1500); };
  await nudge();
  assert.equal(await page.evaluate(() => window.sent.filter(Boolean).length), 0, '공유 단추를 누르기 전이다');
  await menu('[data-share-action]'); await page.locator('[data-names-go]').click();
  await until(page, () => window.shared.length === 1 && window.sent.includes(3), null, '미뤄 둔 것이 반영된다');
  await nudge(); assert.equal(await page.evaluate(() => window.sent.at(-1)), 3, '허락한 뒤에는 고칠 때마다 반영된다');
  // 이름을 새로 넣으면 다시 허락을 받는다
  await page.evaluate(() => { window.sent.length = 0; });
  await openRoster(page); await page.locator('[data-roster-again]').click(); await paste(page, '박지우\n이솔'); await page.locator('.cv-roster-mark').first().waitFor(); await make(page); await saved(page, 5);
  await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => window.sent.filter(Boolean).length), 0, '새 이름은 다시 묻기 전에는 가지 않는다');
  assert.match(await page.evaluate(() => window.reread(window.followWith)), /함께 보기를 끝내고 다시 켜 주세요/);
  // 새 자료의 공유 단추에서 계속하기를 누르면 그때까지의 것이 반영되고, 그 뒤로는 고칠 때마다 반영된다
  const home = async () => { await page.locator('.cv-back').click(); await page.locator('[data-card-links]').first().waitFor(); };
  await home();
  await page.evaluate(slide => window.make('명찰 둘', [slide]), card({who: true}));
  await page.locator('.fe-stage .fi').first().waitFor(); await page.evaluate(() => { window.sent.length = 0; });
  await menu('[data-share-action]'); await page.locator('[data-names-go]').click();
  await until(page, () => window.shared.length === 2 && window.sent.includes(1), null, '허락한 뒤의 반영');
  // 수업으로 여는 자료도 묻는다
  await home();
  await page.evaluate(slide => window.make('수업 자료', [slide]), card({who: true}));
  await page.locator('.fe-stage .fi').first().waitFor();
  await menu('[data-lesson-action]'); await page.locator('[data-names-ask]').waitFor(); await page.locator('[data-names-stop]').click();
  await page.waitForTimeout(300); assert.equal(await page.evaluate(() => window.lessons), undefined);
  // 첫 화면의 카드에서 링크를 만들 때도 묻는다
  await home();
  await page.evaluate(slide => { window.linkState = 'none'; return window.make('명찰 셋', [slide]); }, card({who: true}));
  await page.locator('.fe-stage .fi').first().waitFor();
  await home();
  await page.locator('[data-card-links]').first().click(); await page.locator('[data-names-ask]').waitFor();
  assert.equal(await page.evaluate(() => window.copied.length), 0);
  await page.locator('[data-names-go]').click(); await until(page, () => window.copied.length === 1, null, '첫 화면의 링크');
  // 창을 연 뒤에 다른 기기에서 들어온 이름은 다시 올리지 않는다
  assert.equal(await page.evaluate(() => window.reread(window.copyWith)), 1);
  await page.evaluate(() => window.addName('최한결'));
  assert.match(await page.evaluate(() => window.reread(window.copyWith)), /그사이에 학생 이름이 새로 들어왔어요/);
  assert.deepEqual(errors, []);
});

test('허락한 뒤에 붙여넣기, 다시 실행, 다른 창으로 새 이름이 들어와도 묻기 전에는 공유 링크에 올라가지 않는다', options, async t => {
  const {page, errors} = await open(t);
  const menu = async (on, selector) => { const node = on.locator(selector).first(); if (!await node.isVisible()) await on.getByLabel('문서 메뉴', {exact: true}).click(); await node.click(); };
  const share = async () => { await menu(page, '[data-share-action]'); await page.locator('[data-names-go]').click(); };
  const nudge = async on => { await on.locator('.fe-stage .fi-text').first().click(); await on.keyboard.press('ArrowRight'); await on.waitForTimeout(1300); };
  const went = name => page.evaluate(v => window.sentText.filter(text => text.includes(v)).length, name);
  const roster = async (on, text) => { await openRoster(on); const again = on.locator('[data-roster-again]'); if (await again.count()) await again.click(); await paste(on, text); await on.locator('.cv-roster-mark').first().waitFor(); await make(on); };
  // 이름을 채운 자리표를 복사해 둔다
  await page.evaluate(() => window.make('자리표', [{bg: '#ffffff', items: [{t: 'table', x: 50, y: 50, w: 80, h: 40, size: 4, cols: [1, 1], rows: [1], cells: [{text: '서다온', seat: 1}, {text: '윤서아', seat: 1}]}]}]));
  await page.locator('.fe-stage .fi-table').first().click({position: {x: 3, y: 3}}); await page.keyboard.press('Escape'); await page.keyboard.press('Control+a'); await page.keyboard.press('Control+c');
  await page.locator('.cv-back').click(); await page.locator('[data-card-links]').first().waitFor();
  // 명단 하나를 허락한다
  await page.evaluate(slide => window.make('명찰', [slide]), card());
  await page.locator('.fe-stage .fi').first().waitFor();
  await roster(page, '김나래\n강하늘'); await saved(page, 2); await share(); await until(page, () => window.sentText.some(text => text.includes('강하늘')), null, '허락한 이름');
  // 1. 표 붙여넣기: 올리지 않고 한 번 알린다
  await page.evaluate(() => { window.linkState = 'on'; });
  await page.locator('.fe-stage').click({position: {x: 4, y: 4}}); await page.keyboard.press('Control+v'); await page.locator('.fe-stage .fi-table').waitFor(); await page.waitForTimeout(1300);
  assert.equal(await went('서다온'), 0, '붙여넣은 자리표');
  assert.match(await page.evaluate(() => document.getElementById('toast').textContent), /공유 링크에는 아직 반영하지 않았어요/);
  // 표를 지우면 다시 그대로 반영된다
  await page.evaluate(() => { window.sentText.length = 0; }); await page.keyboard.press('Delete'); await until(page, () => window.sentText.length > 0, null, '표를 지운 뒤의 반영');
  // 2. 명단을 만들고 실행 취소한 채 허락한 다음 다시 실행
  await roster(page, '박지우\n이솔'); await until(page, async () => (await window.pages()).some(p => p.texts.includes('이솔')), null, '새 명단');
  assert.equal(await went('박지우'), 0); await page.locator('.fe-stage').click({position: {x: 4, y: 4}}); await page.keyboard.press('Control+z'); await until(page, async () => !(await window.pages()).some(p => p.texts.includes('이솔')), null, '실행 취소');
  await share(); await page.waitForTimeout(600); await page.locator('.fe-stage').click({position: {x: 4, y: 4}}); await page.keyboard.press('Control+y'); await until(page, async () => (await window.pages()).some(p => p.texts.includes('이솔')), null, '다시 실행'); await page.waitForTimeout(800);
  assert.equal(await went('박지우'), 0, '다시 실행한 이름');
  await page.keyboard.press('Control+z'); await until(page, async () => !(await window.pages()).some(p => p.texts.includes('이솔')), null, '다시 실행 취소');
  // 허락한 장을 복제하면 묻지 않고 이어진다
  await page.evaluate(() => { window.sentText.length = 0; });
  const count = await page.evaluate(async () => (await window.pages()).length); await slideAction(page, '.cv-slide-tool[title="이 장을 복제하기"]'); await saved(page, count + 1);
  await until(page, n => window.sentText.some(text => JSON.parse(text).length === n), count + 1, '복제한 장의 반영');
  // 3. 다른 창에서 명단을 만든 뒤 이 창에서 고친다
  const id = await page.evaluate(() => window.designId), other = await page.context().newPage(); other.setDefaultTimeout(60000);
  await other.goto(page.url()); await other.waitForFunction(() => window.ready); await other.evaluate(v => { window.designId = v; return window.openIt(v); }, id); await other.locator('.fe-stage .fi').first().waitFor();
  await roster(other, '최한결\n정도윤'); await until(other, async () => (await window.pages()).some(p => p.texts.includes('정도윤')), null, '다른 창의 명단');
  await page.bringToFront(); await nudge(page); await nudge(page);
  assert.equal(await went('최한결'), 0, '다른 창에서 넣은 이름');
  // 이 기기에 적힌 허락에는 이름이 없다
  assert.doesNotMatch(await page.evaluate(() => localStorage.getItem('onbatang-names-shared-v1')), /[\uac00-\ud7a3]/);
  assert.deepEqual(errors, []);
});

test('명단 창: 읽은 이름을 모두 보여 주고, 읽는 방법을 바꿔 빠진 이름을 넣는다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(slide => window.make('명찰', [slide]), card());
  await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page);
  const people = Array.from({length: 24}, (_, i) => `김나${String.fromCharCode(0xac00 + i * 28)}`), rows = page.locator('.cv-roster-table tbody tr');
  await paste(page, people.join('\n')); await page.locator('[data-roster-total]').waitFor();
  assert.equal(await rows.count(), 24);
  assert.ok(await page.locator('.cv-roster-scroll').evaluate(n => n.scrollHeight > n.clientHeight && n.clientHeight < 240), '목록 안에서 넘겨 본다');
  await page.locator('[data-roster-again]').click(); await paste(page, '김나래\t박지우\n강하늘\t이솔');
  await page.locator('[data-roster-aside]').waitFor(); assert.match(await page.locator('[data-roster-aside]').textContent(), /2개 있어요\(박지우, 이솔\)/); assert.equal(await rows.count(), 2);
  await page.locator('[data-roster-way]').focus(); await page.locator('[data-roster-way]').selectOption('names'); await until(page, () => document.querySelectorAll('.cv-roster-table tbody tr').length === 4);
  assert.equal(await page.locator('[data-roster-aside]').count(), 0); assert.equal(await page.locator('[data-roster-head]').count(), 0);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.rosterWay), '', '고른 곳에 초점이 남는다');
  await make(page); const made = await saved(page, 4); assert.deepEqual(made.map(p => p.texts[0]), ['김나래', '박지우', '강하늘', '이솔']);
  // 다시 열어도 읽은 방법을 기억하고, 새로 붙이면 저절로 읽는다
  await openRoster(page); assert.equal(await page.locator('[data-roster-way]').inputValue(), 'names'); assert.equal(await rows.count(), 4);
  await page.locator('[data-roster-again]').click(); await paste(page, '김나래, 강하늘'); await until(page, () => document.querySelectorAll('.cv-roster-table tbody tr').length === 2); assert.equal(await page.locator('[data-roster-way]').inputValue(), '');
  await page.locator('[data-roster-way]').selectOption('lines'); await until(page, () => document.querySelectorAll('.cv-roster-table tbody tr').length === 1);
  // 읽지 못하면 그 자리에서 읽는 방법을 고른다
  await page.locator('[data-roster-clear]').click(); await paste(page, '번호\t이름'); await page.locator('.cv-roster-list [role=alert]:not([hidden])').waitFor();
  await page.locator('[data-roster-way]').selectOption('lines'); await page.locator('[data-roster-total]').waitFor();
  assert.deepEqual(errors, []);
});

test('명단 창: 빼고 읽은 글을 보여 주고 누르면 학생이 되며, 학생이 아닌 줄은 뺄 수 있다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(slide => window.make('명찰', [slide]), card());
  await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page);
  const names = () => page.evaluate(() => [...document.querySelectorAll('.cv-roster-table tbody tr')].map(tr => tr.children[1].textContent)), skips = () => page.locator('[data-roster-add]').allTextContents();
  await paste(page, '3학년 2반 명렬표\t\n번호\t이름\n1\t김나래\n2\t결번\n3\t강하늘\n\t우리 반 도우미\n4\t문가온'); await page.locator('[data-roster-total]').waitFor();
  assert.deepEqual(await skips(), ['3학년 2반 명렬표', '결번']);
  // × 로 빼면 빼고 읽은 글로 가고, 다시 누르면 제자리로 돌아온다
  assert.deepEqual(await names(), ['김나래', '강하늘', '우리 반 도우미', '문가온']);
  await page.locator('[data-roster-drop]').nth(2).focus(); await page.keyboard.press('Enter'); await until(page, () => document.querySelectorAll('[data-roster-drop]').length === 3);
  assert.deepEqual(await names(), ['김나래', '강하늘', '문가온']); assert.match(await page.locator('[data-roster-total]').textContent(), /모두 3명/);
  assert.equal(await page.evaluate(() => document.querySelector('.cv-roster-box').contains(document.activeElement)), true, '초점이 창 안에 남는다');
  await page.locator('[data-roster-add]', {hasText: '결번'}).click(); await until(page, () => document.querySelectorAll('[data-roster-drop]').length === 4);
  assert.deepEqual(await names(), ['김나래', '결번', '강하늘', '문가온'], '명단에 있던 자리로 들어간다');
  await page.locator('[data-roster-drop]').nth(1).click(); await until(page, () => document.querySelectorAll('[data-roster-drop]').length === 3);
  // 손으로 고친 명단으로 만들고, 다시 열어도 그대로다
  await make(page); const made = await saved(page, 3); assert.deepEqual(made.map(p => p.texts[0]), ['김나래', '강하늘', '문가온']);
  await openRoster(page); await page.locator('[data-roster-total]').waitFor(); assert.deepEqual(await names(), ['김나래', '강하늘', '문가온']); assert.ok((await skips()).includes('우리 반 도우미'));
  assert.deepEqual(errors, []);
});

test('자리표의 칸만 복사한 것, 공유 창이 열린 사이에 들어온 이름도 묻기 전에는 올라가지 않고, 이름을 지우면 묻지 않는다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(() => { window.linkState = 'on'; });
  const menu = async selector => { const node = page.locator(selector).first(); if (!await node.isVisible()) await page.getByLabel('문서 메뉴', {exact: true}).click(); await node.click(); };
  const went = name => page.evaluate(v => window.sentText.filter(text => text.includes(v)).length, name), blank = () => page.locator('.fe-stage').click({position: {x: 4, y: 4}});
  const plain = {bg: '#ffffff', items: [{t: 'text', x: 50, y: 20, w: 60, size: 8, text: '수업 안내'}]};
  // 칸 둘을 골라 복사한다
  await page.evaluate(() => window.make('자리표', [{bg: '#ffffff', items: [{t: 'table', x: 50, y: 50, w: 80, h: 40, size: 4, cols: [1, 1], rows: [1, 1], cells: ['서다온', '윤서아', '최한결', '정도윤'].map(text => ({text, seat: 1}))}]}]));
  const mid = (r, c) => page.evaluate(([r, c]) => { const b = document.querySelectorAll('.fe-stage .fi-table tr')[r].children[c].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, [r, c]);
  await page.locator('.fe-stage .fi-table').first().waitFor();
  for (let k = 0; k < 2; k++) { await page.mouse.click(...await mid(0, 0)); await page.waitForTimeout(600); }
  const [x, y] = await mid(0, 0), [x2, y2] = await mid(1, 1); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move((x + x2) / 2, (y + y2) / 2, {steps: 4}); await page.mouse.move(x2, y2, {steps: 4}); await page.mouse.up();
  await page.keyboard.press('Control+c'); await page.waitForTimeout(300);
  await page.locator('.cv-back').click(); await page.locator('[data-card-links]').first().waitFor();
  await page.evaluate(slide => window.make('모둠 안내', [slide]), plain); await page.locator('.fe-stage .fi').first().waitFor();
  await blank(); await page.keyboard.press('Control+v'); await page.locator('.fe-stage .fi-table').waitFor(); await page.waitForTimeout(1300);
  assert.equal((await page.evaluate(() => window.pages()))[0].names, true); assert.equal(await went('최한결'), 0, '칸만 붙인 표');
  // 허락한 뒤에 한 이름을 지우면 묻지 않고 반영된다
  await menu('[data-share-action]'); await page.locator('[data-names-go]').click(); await until(page, () => window.sentText.some(text => text.includes('최한결')), null, '허락한 표');
  await page.evaluate(() => { window.sentText.length = 0; document.getElementById('toast').textContent = ''; });
  for (let k = 0; k < 2; k++) { await page.mouse.click(...await mid(1, 1)); await page.waitForTimeout(600); } await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await blank();
  await until(page, () => window.sentText.length > 0, null, '이름을 지운 것의 반영'); assert.doesNotMatch(await page.evaluate(() => document.getElementById('toast').textContent), /아직 반영하지 않았어요/);
  // 공유 창을 열어 둔 사이에 새 이름이 들어오면, 창이 마지막으로 저장할 때 멈춘다
  await page.evaluate(() => window.shareWith.flush());
  await openRoster(page); await paste(page, '강하늘'); await page.locator('[data-roster-total]').waitFor(); await page.locator('[data-roster-mode="table"]').click(); await make(page); await until(page, async () => JSON.stringify(await window.pages()).includes('강하늘'), null, '새 명단');
  assert.match(await page.evaluate(() => window.shareWith.flush().then(() => '', e => e.message)), /학생 이름이 새로 들어왔어요/); assert.equal(await went('강하늘'), 0);
  assert.deepEqual(errors, []);
});

test('명단 창: 더 적은 글을 읽지 않고 만들지 않으며, 읽는 방법을 바꿔도 뺀 학생과 보던 곳이 그대로다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(slide => window.make('명찰', [slide]), card());
  await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page);
  const names = () => page.evaluate(() => [...document.querySelectorAll('.cv-roster-table tbody tr')].map(tr => tr.textContent.replace('×', '').trim()));
  await paste(page, '김나래\n강하늘\n문가온'); await page.locator('[data-roster-total]').waitFor();
  await page.locator('[data-roster-drop]').nth(1).click(); await until(page, () => document.querySelectorAll('[data-roster-drop]').length === 2);
  await page.locator('[data-roster-way]').selectOption('lines'); await page.waitForTimeout(300); assert.deepEqual(await names(), ['김나래', '문가온'], '방법을 바꿔도 뺀 학생은 빠져 있다');
  // 명단을 다시 열어 한 명 더 적고 바로 만들기를 누른다: 먼저 읽어 보여 주고, 한 번 더 눌러야 만든다
  await page.locator('[data-roster-again]').click(); const box = page.locator('[data-roster-input]'); await box.click(); await page.keyboard.press('Control+End'); await page.keyboard.type('\n박지우');
  await page.locator('[data-roster-make]').click(); await until(page, () => /새로 적은 명단을 읽었어요/.test(document.querySelector('.cv-roster-foot')?.textContent || ''), null, '먼저 읽는다');
  assert.equal(await page.locator('.cv-roster-box').count(), 1); assert.ok((await names()).includes('박지우'));
  const n = (await names()).length; await make(page); assert.deepEqual((await saved(page, n)).map(p => p.texts[0]), ['김나래', '강하늘', '문가온', '박지우']);
  // 긴 명단의 아래쪽에서 빼도 목록이 위로 튀지 않는다
  await openRoster(page); await page.locator('[data-roster-again]').click(); await paste(page, Array.from({length: 24}, (_, i) => `김나${String.fromCharCode(0xac00 + i * 28)}`).join('\n')); await until(page, () => document.querySelectorAll('.cv-roster-table tbody tr').length === 24);
  const top = () => page.locator('.cv-roster-scroll').evaluate(node => node.scrollTop);
  await page.locator('.cv-roster-scroll').evaluate(node => { node.scrollTop = 300; }); const was = await top(); assert.ok(was > 200);
  await page.locator('[data-roster-drop]').nth(12).click(); await until(page, () => document.querySelectorAll('.cv-roster-table tbody tr').length === 23); assert.ok(Math.abs(await top() - was) < 60, `${was} → ${await top()}`);
  assert.deepEqual(errors, []);
});

test('이름 표시는 글자만 골라 복사해도, 지웠다 되살려도 남고, 같이 고치는 중에 새 이름을 붙이면 먼저 묻는다', options, async t => {
  const {page, errors} = await open(t);
  const say = text => ({bg: '#ffffff', items: [{t: 'text', x: 50, y: 50, w: 60, size: 10, text}]}), named = () => page.evaluate(async () => (await window.pages())[0].names), blank = () => page.locator('.fe-stage').click({position: {x: 4, y: 4}});
  const write = async () => { await page.locator('.fe-stage .fi-text').first().dblclick(); await page.locator('.fe-stage .fi.editing').waitFor(); };
  const home = async () => { await page.locator('.cv-back').click(); await page.locator('[data-card-links]').first().waitFor(); };
  const has = (text, what) => until(page, async v => JSON.stringify(await window.pages()).includes(v), text, what);
  // 학생 글상자의 글을 모두 지웠다가 되살린다
  await page.evaluate(slide => window.make('명찰', [slide]), card({who: true})); await page.locator('.fe-stage .fi').first().waitFor();
  await write(); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); await page.waitForTimeout(200); await page.keyboard.press('Control+z'); await page.waitForTimeout(200);
  // 글자만 골라 복사한다
  await page.keyboard.press('Control+a'); await page.keyboard.press('Control+c'); await page.keyboard.press('Escape'); await blank(); await page.waitForTimeout(900);
  assert.equal(await named(), true, '되살린 이름'); await home();
  // 다른 자료의 글 속에 붙인다
  await page.evaluate(slide => window.make('안내', [slide]), say('오늘의 도우미')); await page.locator('.fe-stage .fi').first().waitFor();
  await write(); await page.keyboard.press('Control+End'); await page.keyboard.press('Control+v'); await page.keyboard.press('Escape'); await blank(); await has('김나래', '글 속에 붙인 이름'); assert.equal(await named(), true, '글 속에 붙인 이름'); await home();
  // 표의 칸에 글자로 붙이고 지웠다가 되살린다
  await page.evaluate(() => window.make('표', [{bg: '#ffffff', items: [{t: 'table', x: 50, y: 50, w: 80, h: 40, size: 4, cols: [1, 1], rows: [1], cells: [{text: '도우미'}, {text: '할 일'}]}]}])); await page.locator('.fe-stage .fi-table').waitFor();
  const cell = async () => { const b = await page.locator('.fe-stage .fi-table tr').first().locator('td, th').first().boundingBox(); for (let k = 0; k < 2; k++) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(600); } };
  await cell(); await page.keyboard.press('Control+End'); await page.keyboard.press('Control+v'); await page.waitForTimeout(200); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); await page.waitForTimeout(200); await page.keyboard.press('Control+z'); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await blank(); await has('김나래', '칸에 붙인 이름'); await page.waitForTimeout(900); assert.equal(await named(), true, '칸에 붙인 이름'); await home();
  // 같이 고치는 중: 묻고, 그만두면 넣지 않는다
  await page.evaluate(slide => window.make('모둠 안내', [slide]), say('수업 안내')); await page.locator('.fe-stage .fi').first().waitFor();
  await page.getByLabel('문서 메뉴', {exact: true}).click(); await page.locator('[data-co-edit]').click(); await page.locator('[data-co-name]').fill('선생님'); await page.locator('[data-co-start]').click(); await page.waitForTimeout(600); await page.keyboard.press('Escape');
  const asked = []; let yes = false; page.on('dialog', d => { asked.push(d.message()); return yes ? d.accept() : d.dismiss(); });
  await blank(); await page.keyboard.press('Control+v'); await page.waitForTimeout(600); assert.match(asked[0] || '', /학생 이름이 바로 보여요/); assert.equal(await page.locator('.fe-stage .fi').count(), 1);
  yes = true; await blank(); await page.keyboard.press('Control+v'); await until(page, () => document.querySelectorAll('.fe-stage .fi').length === 2, null, '넣는다고 한 뒤');
  await blank(); await page.keyboard.press('Control+v'); await until(page, () => document.querySelectorAll('.fe-stage .fi').length === 3, null, '이미 있는 이름'); assert.equal(asked.length, 2, '이미 보이는 이름은 다시 묻지 않는다');
  assert.deepEqual(errors, []);
});

test('7일 링크: 만들기 전과 다시 올리기 전에 알리고, 이름이 든 자료는 저절로 올리지 않는다', options, async t => {
  const {page, errors, calls} = await open(t, {guest: true});
  await page.evaluate(slide => window.make('명찰', [slide]), card());
  await page.locator('.fe-stage .fi').first().waitFor();
  const link = async () => { await downloadLink(page); await page.locator('[data-guest-link]').waitFor(); };
  await link();
  assert.equal(await page.locator('[data-guest-names]').count(), 0);
  await page.locator('[data-guest-create]').click();
  await page.locator('[data-guest-url]').waitFor();
  assert.equal(await page.locator('[data-guest-names]').count(), 0);
  assert.doesNotMatch(await page.locator('.cv-guest-body').textContent(), /null/);
  await page.locator('.modal-close').click();
  await openRoster(page); await paste(page, '김나래\n강하늘'); await page.locator('.cv-roster-mark').first().waitFor(); await make(page); await saved(page, 2);
  const sent = calls.filter(name => /publish/.test(name)).length;
  await link();
  await page.locator('[data-guest-stale]').waitFor();
  assert.match(await page.locator('[data-guest-names]').textContent(), /학생 이름이 든 장이 2장/);
  assert.equal(calls.filter(name => /publish/.test(name)).length, sent, '알림을 보기 전에는 올리지 않는다');
  await page.locator('[data-guest-resend]').click();
  await until(page, () => /다시 올렸어요/.test(document.querySelector('.cv-guest-msg').textContent));
  assert.equal(calls.filter(name => /publish/.test(name)).length, sent + 1);
  // 창을 연 사이에 새 이름이 들어오면 한 번 멈추고 다시 알린다(같이 고치는 사람이 넣은 것처럼, 창 뒤에서 다시 실행으로 되살린다)
  await page.locator('.modal-close').click();
  await openRoster(page); await page.locator('[data-roster-again]').click(); await paste(page, '박지우'); await page.locator('.cv-roster-mark').first().waitFor(); await make(page); await saved(page, 3);
  await page.locator('.fe-tb.undo').click(); await saved(page, 2);
  const asked = calls.filter(name => /get/.test(name)).length;
  await link(); await page.locator('[data-guest-resend]').waitFor();
  for (let i = 0; i < 100 && calls.filter(name => /get/.test(name)).length === asked; i++) await page.waitForTimeout(100);
  await until(page, () => !document.querySelector('.cv-guest').inert, null, '링크를 확인한 뒤');      // 확인을 마치고 다시 그린 다음에 이름이 들어와야 한다
  assert.match(await page.locator('[data-guest-names]').textContent(), /학생 이름이 든 장이 2장/);
  await page.evaluate(() => { const app = document.getElementById('app'), was = app.inert; app.inert = false; document.querySelector('.fe-tb.redo').click(); app.inert = was; }); await saved(page, 3);
  await page.locator('[data-guest-resend]').click();
  await until(page, () => /학생 이름이 새로 들어왔어요/.test(document.querySelector('.cv-guest-msg').textContent), null, '새 이름 알림');
  assert.equal(calls.filter(name => /publish/.test(name)).length, sent + 1, '새 이름은 알리기 전에 올리지 않는다');
  assert.match(await page.locator('[data-guest-names]').textContent(), /학생 이름이 든 장이 3장/);
  await page.locator('[data-guest-resend]').click();
  await until(page, () => /다시 올렸어요/.test(document.querySelector('.cv-guest-msg').textContent), null, '알린 뒤의 다시 올리기');
  assert.equal(calls.filter(name => /publish/.test(name)).length, sent + 2);
  assert.deepEqual(errors, []);
});

test('이미 만든 학생의 장에서 이어 만들면 덮지 않고 뒤에 붙인다. 이름이 들어갈 자리가 없으면 알리고 한 번 더 묻는다', options, async t => {
  const {page, errors} = await open(t);
  await page.evaluate(slide => window.make('명찰', [slide, {bg: '#ffffff', items: [{t: 'text', x: 50, y: 50, w: 60, size: 8, text: '맺음말'}]}]), card()); await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page); await paste(page, '번호\t이름\n7\t강하늘\n8\t문가온'); await page.locator('[data-roster-total]').waitFor();
  assert.equal(await page.locator('[data-roster-keep]').isChecked(), false, '본은 학생의 장이 아니다'); await make(page); await saved(page, 3);
  // 전학생을 더한다: 첫 학생의 장을 보고 있어도 그 학생들 뒤에 들어간다
  await openRoster(page); await page.locator('[data-roster-again]').click(); await paste(page, '번호\t이름\n9\t박지우'); await page.locator('[data-roster-total]').waitFor();
  const keep = page.locator('[data-roster-keep]'), note = page.locator('[data-roster-place-note]');
  assert.equal(await keep.isChecked(), true); assert.match(await note.textContent(), /남겨 두고.*뒤에 이어서/);
  await keep.uncheck(); assert.match(await note.textContent(), /“강하늘”.*없어지고/); assert.equal(await note.evaluate(n => n.classList.contains('warn')), true); await keep.check();
  await make(page); assert.deepEqual((await saved(page, 4)).map(p => p.texts[0]), ['강하늘', '문가온', '박지우', '맺음말']);
  // 이름이 들어갈 글이 없는 장
  await page.locator('.cv-back').click(); await page.locator('[data-card-links]').first().waitFor();
  await page.evaluate(() => window.make('수료증', [{bg: '#ffffff', items: [{t: 'text', x: 50, y: 30, w: 60, size: 9, text: '수료증'}, {t: 'text', x: 50, y: 70, w: 60, size: 8, text: '12번'}]}])); await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page); await page.locator('[data-roster-again]').click(); await paste(page, '번호\t이름\n7\t강하늘\n8\t문가온'); await page.locator('[data-roster-total]').waitFor();
  await until(page, () => /이름이 아직 들어가지 않아요/.test(document.querySelector('.cv-roster-say').textContent), null, '알림'); assert.equal(await page.locator('.cv-roster-say').evaluate(n => n.classList.contains('warn')), true);
  await page.locator('[data-roster-make]').click(); assert.equal(await page.locator('[data-roster-make]').textContent(), '이름 없이 만들기'); assert.match(await page.locator('.cv-roster-names').textContent(), /이름이 똑같아요/);
  await page.mouse.click(...await point(page, '수료증')); await until(page, () => /강하늘/.test(document.querySelector('.cv-roster-stage').textContent), null, '누른 자리에 이름');
  assert.equal(await page.locator('[data-roster-make]').textContent(), '2장 만들기'); await make(page); assert.deepEqual((await saved(page, 2)).map(p => p.texts), [['강하늘', '7번'], ['문가온', '8번']]);
  assert.deepEqual(errors, []);
});

test('띄어 쓴 이름은 한 번에 눌리고, 이미 쓰는 자리는 빼앗지 않으며, 다시 붙인 명단은 칸에 든 것에 맞춰 잇는다', options, async t => {
  const {page, errors} = await open(t);
  const T = (text, y) => ({t: 'text', x: 50, y, w: 70, size: 8, text});
  await page.evaluate(items => window.make('명찰', [{bg: '#ffffff', items}]), [T('홍 길 동', 50), T('3학년 2반', 20), T('12번', 80)]); await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page); await paste(page, '3학년 1반\t박지우\n3학년 1반\t이솔'); await page.locator('[data-roster-total]').waitFor();
  assert.deepEqual(await places(page), ['“3학년 2반” 자리', '“홍 길 동” 자리']);
  // 칸 이름 없이 번호와 이름을 다시 붙인다: 앞의 자리를 물려받지 않는다
  await page.locator('[data-roster-again]').click(); await paste(page, '7\t강하늘\n8\t문가온'); await until(page, () => /강 하 늘/.test(document.querySelector('.cv-roster-stage').textContent), null, '띄어 쓴 이름');
  assert.deepEqual(await places(page), ['“12번” 자리', '“홍 길 동” 자리']);
  // 비고 칸이 골라져 있을 때 그림의 이름을 눌러도 이름 자리는 그대로다
  await page.locator('[data-roster-again]').click(); await paste(page, '이름\t비고\n강하늘\t전학\n문가온\t'); await until(page, () => document.querySelectorAll('.cv-roster-pick').length === 2 && document.querySelector('.cv-roster-pick b').textContent === '이름', null, '다시 읽기');
  assert.equal(await page.locator('[data-roster-link="1"]').getAttribute('aria-pressed'), 'true');
  await page.mouse.click(...await point(page, '하')); await until(page, () => document.querySelector('[data-roster-link="0"]').getAttribute('aria-pressed') === 'true', null, '그 칸을 고른다');
  assert.deepEqual(await places(page), ['“홍 길 동” 자리', '넣지 않음']); assert.match(await page.locator('.cv-roster-say').textContent(), /“이름” 칸이 들어가요/);
  await page.locator('[data-roster-link="1"]').click(); await page.mouse.click(...await point(page, '하')); await until(page, () => /넣지 않음/.test(document.querySelector('.cv-roster-pick small').textContent), null, '손으로 고른 칸');
  assert.deepEqual(await places(page), ['넣지 않음', '“홍 길 동” 자리']);
  // 같은 이름이 둘일 때 뺀 학생은 읽는 방법을 바꿨다 돌아와도 그 학생이다. 손으로 이은 자리도 그대로다
  await page.locator('[data-roster-again]').click(); await paste(page, '번호\t이름\n1\t김나래\n2\t강하늘\n3\t김나래'); await until(page, () => document.querySelectorAll('[data-roster-drop]').length === 3, null, '같은 이름');
  await page.locator('[data-roster-place="0"]').selectOption({label: '3학년 2반'}).catch(() => page.locator('[data-roster-place="0"]').selectOption({label: '전체: 3학년 2반'})); const mine = await places(page);
  await page.locator('[data-roster-drop]').nth(2).click(); const rows = () => page.evaluate(() => [...document.querySelectorAll('.cv-roster-table tbody tr')].map(tr => tr.textContent.replace('×', ''))); await until(page, () => document.querySelectorAll('.cv-roster-table tbody tr').length === 2);
  for (const way of ['names', '']) { await page.locator('[data-roster-way]').selectOption(way); await page.waitForTimeout(300); }
  assert.deepEqual(await rows(), ['1김나래', '2강하늘']); assert.deepEqual(await places(page), mine);
  assert.deepEqual(errors, []);
});

test('이름이 든 글을 다른 곳에 붙여도 줄바꿈과 빈칸이 남고, 붙인 이름을 되돌리면 이름 표시도 사라진다', options, async t => {
  const {page, errors} = await open(t);
  const say = (text, more = {}) => ({bg: '#ffffff', items: [{t: 'text', x: 50, y: 50, w: 60, size: 8, text, ...more}]}), named = () => page.evaluate(async () => (await window.pages())[0].names), blank = () => page.locator('.fe-stage').click({position: {x: 4, y: 4}});
  const write = async () => { await page.locator('.fe-stage .fi-text').first().dblclick(); await page.locator('.fe-stage .fi.editing').waitFor(); }, home = async () => { await page.locator('.cv-back').click(); await page.locator('[data-card-links]').first().waitFor(); };
  await page.evaluate(() => addEventListener('copy', e => { window.copiedHtml = e.clipboardData.getData('text/html'); }));
  await page.evaluate(slide => window.make('명찰', [slide]), say('김나래  강하늘\n문가온', {who: true})); await page.locator('.fe-stage .fi').first().waitFor();
  const want = '<p data-names="1">김나래&nbsp;&nbsp;강하늘<br>문가온</p>';
  await write(); await page.keyboard.press('Control+a'); await page.keyboard.press('Control+c'); assert.equal(await page.evaluate(() => window.copiedHtml), want, '글자만 골라서');
  await page.keyboard.press('Escape'); await blank(); await page.locator('.fe-stage .fi').first().click(); await page.keyboard.press('Control+c'); await until(page, v => window.copiedHtml === v, want, '글상자째'); await home();
  // 평범한 글에 붙였다가 되돌린다
  await page.evaluate(slide => window.make('안내', [slide]), say('수업 안내')); await page.locator('.fe-stage .fi').first().waitFor();
  await write(); await page.keyboard.press('Control+End'); await page.keyboard.press('Control+v'); await page.waitForTimeout(900); assert.equal(await named(), true, '붙인 동안');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(200); await page.keyboard.type('!'); await page.keyboard.press('Escape'); await blank(); await until(page, async () => (await window.pages())[0].texts[0] === '수업 안내!', null, '되돌린 글'); assert.equal(await named(), false, '되돌린 뒤');
  assert.deepEqual(errors, []);
});

test('칸 이름 없이 한 명만 이어 붙여도 번호와 상이 그 학생 것이고, 꾸며 둔 장이 있어도 학생들 뒤에 들어간다', options, async t => {
  const {page, errors} = await open(t), T = (text, y) => ({t: 'text', x: 50, y, w: 70, size: 8, text});
  const again = async text => { await openRoster(page); await page.locator('[data-roster-again]').click(); await paste(page, text); await until(page, n => document.querySelectorAll('.cv-roster-table tbody tr').length === n, text.split('\n').length, '다시 읽기'); };
  await page.evaluate(items => window.make('상장', [{bg: '#ffffff', items}]), [T('홍길동', 50), T('12번', 80), T('바른 말 고운 말상', 20)]); await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page); await paste(page, '1\t김나래\t성실상\n2\t강하늘\t봉사상'); await page.locator('[data-roster-total]').waitFor(); await make(page); await saved(page, 2);
  // 첫 학생의 장에 글상자를 하나 더한다
  await page.locator('.fe-stage .fi').nth(2).click(); await page.keyboard.press('Control+d'); await page.waitForTimeout(900);
  await again('13\t박지우\t책 읽기 으뜸'); await make(page);
  const all = await saved(page, 3); assert.deepEqual(all.map(p => p.texts[0]), ['김나래', '강하늘', '박지우']); assert.deepEqual(all[2].texts.slice(0, 3), ['박지우', '13번', '책 읽기 으뜸']);
  // 번호만 든 학생의 장도 마찬가지다
  await page.locator('.cv-back').click(); await page.locator('[data-card-links]').first().waitFor();
  await page.evaluate(items => window.make('사물함', [{bg: '#ffffff', items}]), [T('12번', 50)]); await page.locator('.fe-stage .fi').first().waitFor();
  await again('1번\n2번\n3번'); await make(page); await saved(page, 3); await again('4번\n5번'); await make(page);
  assert.deepEqual((await saved(page, 5)).map(p => p.texts[0]), ['1번', '2번', '3번', '4번', '5번']);
  assert.deepEqual(errors, []);
});

test('안내대로 글을 누르면 이름이 들어가고, 그만두거나 첫 줄을 껐다 켜도 손으로 한 일이 남는다', options, async t => {
  const {page, errors} = await open(t), T = (text, y) => ({t: 'text', x: 50, y, w: 70, size: 7, text});
  await page.evaluate(items => window.make('수료증', [{bg: '#ffffff', items}]), [T('수료증', 15), T('2026-15호', 35), T('받는이', 60), T('위의 과정을 마쳤습니다', 85)]); await page.locator('.fe-stage .fi').first().waitFor();
  await openRoster(page); await paste(page, '번호\t이름\n7\t강하늘\n8\t문가온\n9\t박지우'); await page.locator('[data-roster-total]').waitFor();
  await page.locator('[data-roster-link="0"]').click();
  await page.mouse.click(...await point(page, '2026-15호')); await until(page, () => document.querySelector('[data-roster-link="1"]').getAttribute('aria-pressed') === 'true', null, '다음은 이름');
  await until(page, () => /들어가지 않아요. 그림에서 이름이 들어갈 글을 눌러/.test(document.querySelector('.cv-roster-say').textContent), null, '이름을 누르라는 안내');
  await page.locator('[data-roster-link="0"]').click(); await until(page, () => /이름 칸을 고른 뒤/.test(document.querySelector('.cv-roster-say').textContent), null, '다른 칸을 골랐을 때의 안내'); await page.locator('[data-roster-link="1"]').click(); await page.mouse.click(...await point(page, '받는이')); await until(page, () => /강하늘/.test(document.querySelector('.cv-roster-stage').textContent), null, '이름이 들어간다');
  const mine = await places(page); assert.match(mine[0], /2026-15호/); assert.match(mine[1], /받는이/);
  // 목록으로 이은 뒤에 그림의 이름을 눌러도 이름 자리는 그대로다
  await page.locator('[data-roster-link="0"]').click(); await page.locator('[data-roster-place="0"]').selectOption({label: '수료증'}); await page.mouse.click(...await point(page, '강하늘')); await until(page, () => /“이름” 칸이 들어가요.*“넣을 자리”에서/.test(document.querySelector('.cv-roster-say').textContent), null, '빼앗지 않는다');
  // '첫 줄은 칸 이름' 을 껐다 켜도 마지막에 이은 자리가 남는다
  const head = () => page.locator('[data-roster-head]'); await head().click(); await until(page, () => document.querySelectorAll('.cv-roster-table tbody tr').length === 4); await page.locator('[data-roster-place="0"]').selectOption({label: '2026-15호'});
  await head().click(); await until(page, () => document.querySelectorAll('.cv-roster-table tbody tr').length === 3); assert.deepEqual(await places(page), mine);
  // 다시 붙이려다 그만두면 뺀 학생도 그대로다
  const rows = () => page.evaluate(() => [...document.querySelectorAll('.cv-roster-table tbody tr')].map(tr => tr.textContent.replace('×', '')));
  await page.locator('[data-roster-drop]').nth(1).click(); await until(page, () => document.querySelectorAll('.cv-roster-table tbody tr').length === 2);
  await page.locator('[data-roster-again]').click(); await page.locator('[data-roster-input]').press('Control+End'); await page.keyboard.type('더'); await page.getByRole('button', {name: '그만두기'}).click();
  for (const way of ['names', '']) { await page.locator('[data-roster-way]').selectOption(way); await page.waitForTimeout(300); }
  assert.deepEqual(await rows(), ['7강하늘', '9박지우']); assert.deepEqual(await places(page), mine);
  assert.deepEqual(errors, []);
});

test('붙인 이름의 성만 지우거나 바꾸면 이름 표시가 남고, 붙이기 전의 글로 돌아오면 사라진다', options, async t => {
  const {page, errors} = await open(t), named = () => page.evaluate(async () => (await window.pages())[0].names), blank = () => page.locator('.fe-stage').click({position: {x: 4, y: 4}});
  const say = (text, more = {}) => ({bg: '#ffffff', items: [{t: 'text', x: 50, y: 50, w: 60, size: 8, text, ...more}]}), write = async () => { await page.locator('.fe-stage .fi-text').first().dblclick(); await page.locator('.fe-stage .fi.editing').waitFor(); }, home = async () => { await page.locator('.cv-back').click(); await page.locator('[data-card-links]').first().waitFor(); };
  await page.evaluate(slide => window.make('명찰', [slide]), say('이용희', {who: true})); await page.locator('.fe-stage .fi').first().waitFor(); await write(); await page.keyboard.press('Control+a'); await page.keyboard.press('Control+c'); await page.keyboard.press('Escape'); await home();
  await page.evaluate(slide => window.make('축하', [slide]), say('야 생일 축하해')); await page.locator('.fe-stage .fi').first().waitFor(); await write();
  await page.keyboard.press('Control+Home'); await page.keyboard.press('Control+v'); await page.keyboard.press('Control+Home'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await blank();
  await until(page, async () => (await window.pages())[0].texts[0] === '용희야 생일 축하해', null, '성을 지운 글'); assert.equal(await named(), true); await home();
  await page.evaluate(slide => window.make('안내', [slide]), say('도서관 이용 안내')); await page.locator('.fe-stage .fi').first().waitFor(); await write(); await page.keyboard.press('Control+End'); await page.keyboard.press('Control+v'); await page.waitForTimeout(900); assert.equal(await named(), true, '붙인 동안');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await blank(); await until(page, async () => { const p = (await window.pages())[0]; return p.texts[0] === '도서관 이용 안내' && !p.names; }, null, '되돌린 글에는 표시가 없다');
  assert.deepEqual(errors, []);
});
test('명단 창은 처음 누를 때 받는다: 받지 못하면 알리고, 여러 번 눌러도 창은 하나다', options, async t => {
  const {page, errors} = await open(t), asked = []; let cut = true;
  page.on('request', r => { if (/roster(?:-panel|-read)?\.js/.test(r.url())) asked.push(r.url()); });
  await page.route('**/app/roster-panel.js*', route => cut ? route.abort() : route.continue());
  await page.evaluate(() => window.award());
  await page.locator('.fe-stage .fi').first().waitFor();
  assert.deepEqual(asked, [], '누르기 전에는 받지 않는다');
  await slideAction(page, '[data-add-roster]');
  await page.getByText('명단 창을 열지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.').waitFor();
  assert.equal(await page.locator('.cv-roster-box').count(), 0);
  cut = false;
  await page.evaluate(() => { const b = document.querySelector('[data-add-roster]'); b.click(); b.click(); });
  await page.locator('.cv-roster-box').waitFor();
  assert.equal(await page.locator('.cv-roster-box').count(), 1);
  await paste(page, ROSTER);
  await page.locator('.cv-roster-pick small').first().waitFor();
  assert.deepEqual(errors, []);
});
