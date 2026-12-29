// 내 틀과 우리 학교 묶음: 이 기기에 저장했다가 그대로 꺼내고, 한도와 공간 부족에서 반쪽짜리가 남지 않으며, 내 틀 창에서 고르고 고치고 지울 수 있다.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep, join} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/my-templates.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><main id="app"><button id="opener" type="button">내 틀</button></main><script type="module">
import * as shelf from '/app/my-shelf.js';import {openMyTemplates} from '/app/my-templates-panel.js';import {setStorageName} from '/app/store.js';import {setupApp,useFonts} from '/app/setup.js';import {ONBATANG_FONTS,ONBATANG_TITLE_FONT} from '/app/fonts.js';
import {designView,configure,settings,layoutItems} from '/src/index.js';import {SHARED_LAYOUTS,deckOf} from '/app/layouts.js';import {ratioOf,migrateRecord,newRecord} from '/app/designs.js';
setStorageName('shelf-test');useFonts(ONBATANG_FONTS,ONBATANG_TITLE_FONT);setupApp('16:9');
const view=(slide,ratio)=>{const aspect=ratioOf(ratio).aspect;configure({aspect});const card=designView(slide,{sceneEdge:360});card.style.setProperty('--fe-ratio',String(aspect));card.style.aspectRatio=String(aspect);lab.drawn++;return card;};
// 실제 틀 한 벌의 장들(그림이 있는 틀은 그림까지 받아 담는다)
const deck=async(id,only=99)=>{const layout=SHARED_LAYOUTS.find(l=>l.id===id),ratio=layout.ratio||'16:9';setupApp(ratio);
 const make=()=>deckOf(layout,SHARED_LAYOUTS).slice(0,only).map(l=>({bg:l.bg,items:layoutItems(l.id)}));let slides=make();
 const wait=settings().readyLayout?.(slides.flatMap(s=>s.items));if(wait){await wait;slides=make();}return {ratio,slides};};
const text=(t,over={})=>({t:'text',text:t,x:50,y:50,w:80,size:9,...over});
window.lab={shelf,setStorageName,migrateRecord,newRecord,deck,text,SHARED_LAYOUTS,drawn:0,reads:[],failPut:null,used:null,answer:undefined,
 open(over={}){return openMyTemplates({view,applyText:'지금 장 뒤에 넣기',onUse:async(row,slides,info)=>{lab.used={row,slides,info};return lab.answer;},...over});},
 // 장을 '이름 1', '이름 2' 로 채운 틀 하나
 save(name,n=1,ratio='16:9'){return shelf.saveTemplate({name,ratio,slides:Array.from({length:n},(_,i)=>({bg:['#ffe9c9','#d9efe3','#dce6f7'][i%3],items:[text(name+' '+(i+1))]}))});},
 async raw(){const names=(await indexedDB.databases()).map(d=>d.name).filter(n=>n.endsWith('-shelf'));const out={};for(const name of names){const db=await new Promise((ok,no)=>{const q=indexedDB.open(name);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});
  const keys=s=>new Promise(ok=>{db.transaction(s).objectStore(s).getAllKeys().onsuccess=e=>ok(e.target.result);});out[name]={version:db.version,kits:await keys('kits'),templates:await keys('templates'),pages:await keys('pages')};db.close();}return out;}};
const get=IDBObjectStore.prototype.get,put=IDBObjectStore.prototype.put,all=IDBObjectStore.prototype.getAll;
IDBObjectStore.prototype.get=function(...a){if(this.name==='pages')lab.reads.push(a[0]);return get.apply(this,a);};
IDBObjectStore.prototype.getAll=function(...a){if(this.name==='pages')throw Error('장을 한꺼번에 읽었다');return all.apply(this,a);};
IDBObjectStore.prototype.put=function(...a){if(lab.failPut?.(this.name,a[1]))throw new DOMException('full','QuotaExceededError');return put.apply(this,a);};
document.getElementById('opener').onclick=()=>lab.open();
window.ready=true;
</script>`;

// 브라우저는 한 번만 켜고, 시험마다 새 방(저장소가 따로인 창)에서 한다.
let running = null;
const browserOf = () => (running ||= (async () => {
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  return process.env.MINICAN_BROWSER === 'webkit' ? pw.webkit.launch() : pw.chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
})());
after(async () => { await (await running)?.close(); });

async function start(t, {width = 1280, height = 860, touch = false} = {}) {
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
  const browser = await browserOf();
  const page = await browser.newPage({viewport: {width, height}, reducedMotion: 'reduce', hasTouch: touch}), errors = [];
  t.after(async () => { await page.context().close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message));
  const go = async () => { await page.goto(`http://127.0.0.1:${server.address().port}/t.html`); await page.waitForFunction(() => window.ready); };
  await go();
  const shot = async name => { if (process.env.SHELF_SHOTS) { await mkdir(process.env.SHELF_SHOTS, {recursive: true}); await page.waitForTimeout(700); await page.screenshot({path: join(process.env.SHELF_SHOTS, `${name}-${width}.png`)}); } };
  const focused = () => page.evaluate(() => { const n = document.activeElement; return n.id || Object.keys(n.dataset).map(k => `${k}=${n.dataset[k]}`).join(' ') || n.className || n.tagName; });
  const status = page.locator('.cv-mt-status'), card = name => page.locator('.cv-mt-card').filter({hasText: name});
  return {page, errors, go, shot, focused, status, card};
}
const code = (page, work, arg) => page.evaluate(async ([src, a]) => { try { await (new Function('return (' + src + ')')())(a); return ''; } catch (error) { return `${error instanceof Error}:${error.code}`; } }, [work.toString(), arg]);

test('묶음과 틀은 다시 열어도 그대로이고, 저장소 이름이 다르면 섞이지 않는다', options, async t => {
  const {page, errors, go} = await start(t);
  const made = await page.evaluate(async () => {
    const {shelf} = lab, png = 'data:image/png;base64,iVBORw0KGgo=';
    const kit = await shelf.saveKit({name: ' 우리초 ', colors: {main: '#1F3A8A', accent: '#f2b705'}, titleFont: 'jua', logo: {url: png, ratio: .5, plate: png, plateRatio: .6}, place: {corner: 'tr', size: 12, plate: true}});
    const {slides} = await lab.deck('studio-riso-cover');
    const row = await shelf.saveTemplate({name: '공개수업 자료', ratio: '1920:1080', slides: [
      {bg: '#ffeecc', tr: 'move', notes: '첫인사', dur: 9, items: [lab.text('하나', {id: 'eaaaaaa1', y: 30}), lab.text('둘', {id: 'eaaaaaa2', y: 70}), {id: 'eaaaaaa3', t: 'link', from: 'eaaaaaa1', to: 'eaaaaaa2', head: 'end', color: '#111111', line: .5}]},
      {bg: 'paper', items: [{t: 'image', url: png, x: 50, y: 50, w: 40, h: 40}]}, ...slides]});
    return {kit, row, extra: slides.length};
  });
  assert.deepEqual([made.kit.name, made.kit.colors.main, made.kit.place], ['우리초', '#1f3a8a', {corner: 'tr', size: 12, plate: true, skipFirst: false}]);
  assert.deepEqual([made.row.name, made.row.ratio, made.row.pages], ['공개수업 자료', '1920:1080', 2 + made.extra]);
  assert.ok(made.extra > 1, '그림이 있는 실제 틀도 함께 담았다');
  await go();
  const read = await page.evaluate(async id => {
    const {shelf} = lab, kits = await shelf.listKits(), rows = await shelf.listTemplates(), before = lab.reads.length;
    const cover = await shelf.readTemplateCover(id), coverReads = lab.reads.slice(before), slides = await shelf.readTemplate(id);
    // 꺼낸 틀을 새 자료에 두 번 넣어도 저장할 때의 검사를 통과한다
    const record = lab.migrateRecord({...lab.newRecord('16:9'), slides: [...shelf.freshSlides(slides), ...shelf.freshSlides(slides)]});
    return {kits, rows, before, cover, coverReads, slides, links: record.slides.filter(s => s.items.some(i => i.t === 'link')).map(s => s.items[2].from === s.items[0].id && s.items[2].to === s.items[1].id), none: [await shelf.readTemplate('tnothing'), await shelf.readTemplateCover('tnothing')], raw: await lab.raw()};
  }, made.row.id);
  assert.deepEqual(read.kits, [made.kit]);
  assert.deepEqual(read.rows, [made.row]);
  assert.equal(read.before, 0, '목록은 장을 읽지 않는다');
  assert.deepEqual(read.coverReads, [`${made.row.id}:0`], '표지는 첫 장만 읽는다');
  assert.deepEqual([read.cover.bg, read.cover.tr, read.cover.notes, read.cover.dur, read.cover.items[0].text], ['#ffeecc', 'move', '첫인사', undefined, '하나']);
  assert.equal(read.slides[1].items[0].url, 'data:image/png;base64,iVBORw0KGgo=');
  assert.deepEqual(read.links, [true, true]);
  assert.deepEqual(read.none, [null, null]);
  assert.deepEqual([Object.keys(read.raw), read.raw['shelf-test-shelf'].version], [['shelf-test-shelf'], 1]);

  const moved = await page.evaluate(async id => {
    const {shelf} = lab, count = async () => [(await shelf.listKits()).length, (await shelf.listTemplates()).length];
    lab.setStorageName('other'); const empty = await count(); await lab.save('다른 곳'); const other = await count();
    lab.setStorageName('shelf-test'); const back = await count();
    const renamed = await shelf.renameTemplate(id, '새\n이름 ' + '가'.repeat(40)), named = (await shelf.listTemplates())[0];
    await shelf.removeTemplate(id); await shelf.removeKit((await shelf.listKits())[0].id);
    return {empty, other, back, renamed, named, gone: await count(), raw: await lab.raw()};
  }, made.row.id);
  assert.deepEqual([moved.empty, moved.other, moved.back, moved.gone], [[0, 0], [0, 1], [1, 1], [0, 0]]);
  assert.equal(moved.renamed.name, `새 이름 ${'가'.repeat(25)}`);
  assert.deepEqual(moved.named, moved.renamed);
  assert.deepEqual(moved.raw['shelf-test-shelf'], {version: 1, kits: [], templates: [], pages: []}, '틀을 지우면 그 장도 모두 지워진다');
  assert.equal(moved.raw['other-shelf'].pages.length, 1, '다른 저장소의 틀은 그대로다');
  assert.equal(await code(page, id => lab.shelf.renameTemplate(id, 'x'), made.row.id), 'true:TEMPLATE_MISSING');
  assert.deepEqual(errors, []);
});

test('한도를 넘거나 공간이 모자라면 까닭을 알리고 반쪽짜리 틀이 남지 않는다', options, async t => {
  const {page, errors} = await start(t);
  const kits = await page.evaluate(async () => { const out = []; for (let i = 0; i < 6; i++) out.push(await lab.shelf.saveKit({name: `학교 ${i}`, titleFont: 'jua'})); return out; });
  assert.equal(await code(page, () => lab.shelf.saveKit({name: '일곱째', titleFont: 'jua'})), 'true:KIT_LIMIT');
  const names = await page.evaluate(async id => { await new Promise(r => setTimeout(r, 5)); await lab.shelf.saveKit({id, name: '고친 이름', titleFont: 'jua'}); return (await lab.shelf.listKits()).map(k => k.name); }, kits[0].id);
  assert.deepEqual([names.length, names[0]], [6, '고친 이름'], '꽉 차도 있던 묶음은 고칠 수 있다');

  const state = () => page.evaluate(async () => { const {templates, pages} = (await lab.raw())['shelf-test-shelf']; return [templates.length, pages.length]; });
  await page.evaluate(async () => { for (let i = 0; i < 39; i++) await lab.save(`틀 ${i}`); });
  // 셋째 장을 적다가 공간이 모자라면 앞서 적은 줄과 장도 함께 없던 일이 된다
  assert.equal(await code(page, async () => { lab.failPut = (store, key) => store === 'pages' && key?.endsWith(':2'); try { await lab.save('커다란 틀', 4); } finally { lab.failPut = null; } }), 'true:SHELF_FULL');
  assert.deepEqual(await state(), [39, 39]);
  assert.equal(await code(page, async () => { lab.failPut = store => store === 'kits'; try { await lab.shelf.saveKit({titleFont: 'jua', id: (await lab.shelf.listKits())[0].id}); } finally { lab.failPut = null; } }), 'true:SHELF_FULL');
  // 두 창에서 동시에 저장해도 한도를 넘지 않는다
  const both = await page.evaluate(async () => (await Promise.allSettled([lab.save('마지막'), lab.save('하나 더')])).map(r => r.reason?.code || r.status));
  assert.deepEqual(both, ['fulfilled', 'TEMPLATE_LIMIT']);
  assert.deepEqual(await state(), [40, 40]);
  assert.equal(await code(page, () => lab.save('너무 긴 틀', 41)), 'true:PAGE_LIMIT');
  assert.deepEqual(errors, []);
});

test('저장소가 막힌 브라우저와 망가진 줄에서도 화면이 멈추지 않는다', options, async t => {
  const {page, errors, status, shot} = await start(t);
  // 바깥에서 망가뜨린 줄은 목록에서 빠지고 나머지는 보인다
  const names = await page.evaluate(async () => {
    await lab.save('멀쩡한 틀');
    await new Promise((ok, no) => { const q = indexedDB.open('shelf-test-shelf'); q.onsuccess = () => { const tx = q.result.transaction(['templates', 'kits'], 'readwrite');
      tx.objectStore('templates').put({id: 'tbroken1', name: {}, pages: 'x'}); tx.objectStore('kits').put({id: 'kbroken1', colors: 7}); tx.oncomplete = () => { q.result.close(); ok(); }; tx.onerror = no; }; });
    return [(await lab.shelf.listTemplates()).map(r => r.name), await lab.shelf.listKits()];
  });
  assert.deepEqual(names, [['멀쩡한 틀'], []]);
  // 연결이 끊겨도(아이폰에서 화면을 껐다 켰을 때) 다시 열어 이어 쓴다
  assert.equal(await page.evaluate(async () => { const real = IDBDatabase.prototype.transaction; let cut = true; IDBDatabase.prototype.transaction = function (...a) { if (cut) { cut = false; throw new DOMException('lost', 'InvalidStateError'); } return real.apply(this, a); }; try { return (await lab.shelf.listTemplates()).length; } finally { IDBDatabase.prototype.transaction = real; } }), 1);
  await page.evaluate(() => { lab.setStorageName('shut'); IDBFactory.prototype.open = () => { throw new DOMException('no', 'SecurityError'); }; });
  assert.equal(await code(page, () => lab.shelf.listTemplates()), 'true:SHELF_CLOSED');
  assert.equal(await code(page, () => lab.save('x')), 'true:SHELF_CLOSED');
  await page.evaluate(() => lab.open({onSave: async () => null}));
  await page.locator('.cv-mt-wait').filter({hasText: '이 브라우저에서는 내 틀을 쓸 수 없어요.'}).waitFor();
  assert.equal(await page.locator('[data-mt-save]').count(), 0);
  await shot('shut');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.modal-backdrop').count(), 0);
  assert.equal(await status.count(), 0);
  assert.deepEqual(errors, []);
});

test('내 틀 창: 저장하고, 쓸 장만 골라 넣고, 이름을 바꾸고, 물어본 뒤 지운다', options, async t => {
  const {page, errors, shot, focused, status, card} = await start(t);
  await page.locator('#opener').focus();
  await page.evaluate(() => lab.open({onSave: async what => { if (lab.saveError) throw Object.assign(new Error('x'), {code: lab.saveError}); return lab.save(what === 'page' ? '지금 장' : '자료 전체', what === 'page' ? 1 : 5); }}));
  await page.getByText('아직 저장한 틀이 없어요').waitFor();
  assert.match(await page.locator('.cv-mt-top').innerText(), /이 기기에만 저장돼요/);
  await shot('empty');
  // 저장하면 새 틀이 목록에 들어오고 초점이 그 틀로 간다
  await page.locator('[data-mt-save=deck]').click();
  await status.filter({hasText: "'자료 전체' 틀을 저장했어요."}).waitFor();
  assert.match(await focused(), /^template=t/);
  assert.equal(await card('자료 전체').evaluate(n => n.classList.contains('fresh')), true);
  await page.evaluate(() => { lab.saveError = 'SHELF_FULL'; });
  await page.locator('[data-mt-save=page]').click();
  await status.filter({hasText: '저장 공간이 모자라요'}).waitFor();
  assert.equal(await focused(), 'mtSave=page');
  await page.evaluate(() => { lab.saveError = ''; });
  await page.locator('[data-mt-save=page]').click();
  await card('지금 장').waitFor();
  assert.deepEqual(await page.locator('.cv-mt-card > b').allInnerTexts(), ['지금 장', '자료 전체']);
  assert.match((await card('자료 전체').innerText()).replace(/\s+/g, ' '), /자료 전체 가로 5장/);
  await card('자료 전체').locator('.fe-card').waitFor();

  // 틀을 열면 장이 모두 골라져 있다. 둘만 남기고 넣는다
  await card('자료 전체').click();
  assert.equal(await focused(), 'cv-mt-title');
  const ticks = page.locator('input[data-mt-page]');
  assert.equal(await ticks.count(), 5);
  assert.equal(await page.locator('input[data-mt-page]:checked').count(), 5);
  await page.locator('[data-mt-all]').click();
  assert.equal(await page.locator('[data-mt-use]').isDisabled(), true, '고른 장이 없으면 넣을 수 없다');
  await ticks.nth(3).check(); await ticks.nth(1).check();
  await page.getByText('5장 가운데 2장').waitFor();
  await shot('picked');
  await page.evaluate(() => { lab.answer = false; });
  await page.locator('[data-mt-use]').click();
  await page.waitForFunction(() => lab.used);
  assert.equal(await page.locator('.cv-mt').count(), 1, 'false 를 돌려주면 창이 남는다');
  await page.evaluate(() => { lab.answer = undefined; lab.used = null; });
  await page.locator('[data-mt-use]').click();
  await page.locator('.modal-backdrop').waitFor({state: 'detached'});
  const used = await page.evaluate(() => ({name: lab.used.row.name, info: lab.used.info, texts: lab.used.slides.map(s => s.items[0].text), ids: lab.used.slides.map(s => s.id)}));
  assert.deepEqual([used.name, used.info, used.texts], ['자료 전체', {pages: [1, 3], all: false}, ['자료 전체 2', '자료 전체 4']]);
  assert.ok(used.ids.every(id => /^p/.test(id)) && new Set(used.ids).size === 2);
  assert.equal(await focused(), 'opener', '닫으면 처음 누른 단추로 돌아온다');

  // 이름 바꾸기: Esc 는 이름만 그만두고, Enter 로 저장한다
  await page.locator('#opener').click();
  await card('자료 전체').click();
  await page.locator('[data-mt-rename]').click();
  await page.keyboard.press('Escape');
  assert.equal(await focused(), 'mtRename=');
  await page.keyboard.press('Enter');
  await page.keyboard.type('   ');
  await page.keyboard.press('Enter');
  await status.filter({hasText: '이름을 적어 주세요.'}).waitFor();
  await page.locator('.cv-mt-rename input').fill('공개수업 틀');
  await page.keyboard.press('Enter');
  await status.filter({hasText: '이름을 바꿨어요.'}).waitFor();
  assert.equal(await page.locator('#cv-mt-title').innerText(), '공개수업 틀');

  // 지우기: 같은 자리에서 한 번 더 묻고 초점은 그만두기에 있다
  await page.locator('[data-mt-delete]').click();
  assert.equal(await focused(), 'mtNo=');
  await shot('ask');
  await page.keyboard.press('Escape');
  assert.equal(await focused(), 'mtDelete=');
  assert.equal(await page.locator('.cv-mt').count(), 1);
  await page.locator('[data-mt-delete]').click();
  await page.locator('[data-mt-yes]').click();
  await status.filter({hasText: "'공개수업 틀' 틀을 지웠어요."}).waitFor();
  assert.deepEqual(await page.locator('.cv-mt-card > b').allInnerTexts(), ['지금 장']);
  assert.match(await focused(), /^template=t/);
  assert.deepEqual(await page.evaluate(async () => { const {templates, pages} = (await lab.raw())['shelf-test-shelf']; return [templates.length, pages.length]; }), [1, 1]);

  // 다른 창에서 이미 지운 틀을 쓰려고 하면 알리고 목록을 새로 그린다
  await card('지금 장').click();
  await page.locator('.cv-mt-single .fe-card').waitFor();
  assert.equal(await ticks.count(), 0, '한 장짜리는 고를 것이 없다');
  await page.evaluate(async () => lab.shelf.removeTemplate((await lab.shelf.listTemplates())[0].id));
  await page.locator('[data-mt-use]').click();
  await status.filter({hasText: '이미 지운 틀이에요.'}).waitFor();
  await page.getByText('아직 저장한 틀이 없어요').waitFor();
  assert.deepEqual(errors, []);
});

test('글쇠만으로 쓸 수 있고, 초점이 창 밖으로 나가지 않으며, 표지는 보일 때 하나씩 그린다', options, async t => {
  const {page, errors, focused} = await start(t);
  await page.evaluate(async () => { for (let i = 0; i < 40; i++) await lab.save(`틀 ${String(i).padStart(2, '0')}`, 3); lab.reads = []; });
  await page.locator('#opener').focus();
  await page.keyboard.press('Enter');
  await page.locator('.cv-mt-card .fe-card').first().waitFor();
  await page.waitForTimeout(500);
  const first = await page.evaluate(() => ({reads: lab.reads.length, own: lab.reads.every(k => k.endsWith(':0')), cards: document.querySelectorAll('.cv-mt-card').length}));
  assert.equal(first.cards, 40);
  assert.ok(first.reads > 3 && first.reads < 30, `보이는 표지만 읽는다(${first.reads})`);
  assert.equal(first.own, true, '목록에서는 첫 장만 읽는다');
  await page.evaluate(() => { const p = document.querySelector('.modal-panel'); p.scrollTop = p.scrollHeight; });
  await page.waitForFunction(() => document.querySelector('.cv-mt-list > li:last-child .fe-card') && !document.querySelector('.cv-mt-list > li:first-child .fe-card'));
  await page.evaluate(() => { document.querySelector('.modal-panel').scrollTop = 0; });
  await page.waitForFunction(() => document.querySelector('.cv-mt-list > li:first-child .fe-card'));
  // Tab 은 창 안에서 돈다
  await page.locator('.modal-close').focus();
  await page.keyboard.press('Shift+Tab');
  assert.match(await focused(), /^template=/);
  await page.keyboard.press('Tab');
  assert.equal(await focused(), 'modal-close');
  await page.keyboard.press('Tab');
  assert.match(await focused(), /^template=/);
  await page.keyboard.press('Enter');
  await page.locator('input[data-mt-page]').first().focus();
  await page.keyboard.press('Space');
  await page.getByText('3장 가운데 2장').waitFor();
  await page.locator('[data-mt-use]').focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => lab.used);
  assert.deepEqual(await page.evaluate(() => lab.used.info.pages), [1, 2]);
  await page.locator('.modal-backdrop').waitFor({state: 'detached'});
  assert.equal(await focused(), 'opener');
  await page.keyboard.press('Enter');
  await page.locator('.cv-mt').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.modal-backdrop').count(), 0);
  assert.deepEqual(errors, []);
});

for (const [width, height] of [[1280, 860], [390, 780]]) test(`실제 틀을 담은 창이 ${width}px 너비에 들어오고 누를 곳이 넉넉하다`, options, async t => {
  const {page, errors, shot, card} = await start(t, {width, height, touch: width < 600});
  await page.evaluate(async () => {
    const pick = (test, n = 99) => { const l = lab.SHARED_LAYOUTS.find(test); return lab.deck(l.id, n); };
    const kinds = [['학부모 총회 발표', l => l.kind === '주제 테마' && l.cover], ['현장체험 현수막', l => l.ratio === '500:90'], ['가정통신문 여름방학 안내 이름이 긴 틀', l => l.ratio === '210:297'], ['과학 탐구 수업', l => l.studio && l.cover]];
    for (const [name, test] of kinds) { const {ratio, slides} = await pick(test); await lab.shelf.saveTemplate({name, ratio, slides}); await new Promise(r => setTimeout(r, 4)); }
    lab.open({onSave: async () => null});
  });
  await page.waitForFunction(() => document.querySelectorAll('.cv-mt-card .fe-card').length >= 3);
  const fits = async () => page.evaluate(() => {
    const panel = document.querySelector('.modal-panel');
    const small = [...panel.querySelectorAll('button, label')].filter(n => n.getClientRects().length).map(n => [n.textContent.trim() || n.getAttribute('aria-label'), n.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([name]) => name);
    const box = panel.getBoundingClientRect();
    return {side: panel.scrollWidth <= panel.clientWidth && document.documentElement.scrollWidth <= innerWidth, small, inside: box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight};
  });
  assert.deepEqual(await fits(), {side: true, small: [], inside: true});
  await shot('list');
  await card('과학 탐구 수업').click();
  await page.locator('.cv-mt-page .fe-card').first().waitFor();
  assert.deepEqual(await fits(), {side: true, small: [], inside: true});
  // 넣기 단추는 장이 많아도 늘 보인다
  assert.ok(await page.locator('[data-mt-use]').evaluate(n => { const r = n.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[data-mt-use]') === n; }));
  await page.locator('input[data-mt-page]').nth(1).uncheck();
  await shot('open');
  await page.locator('[data-mt-rename]').click();
  await shot('rename');
  await page.keyboard.press('Escape');
  await page.locator('[data-mt-delete]').click();
  assert.deepEqual(await fits(), {side: true, small: [], inside: true});
  await shot('delete');
  await page.locator('[data-mt-no]').click();
  await page.locator('[data-mt-back]').click();
  await card('가정통신문').click();
  await page.locator('.cv-mt-sheet .fe-card').first().waitFor();
  await shot('paper');
  assert.deepEqual(errors, []);
});
