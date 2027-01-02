// 받은 AI 결과와 만들던 앱을 잃지 않는지 화면에서 본다: 넣지 않은 결과가 있는 동안의 다른 창 저장, 보기만 한 장, 결과 버리기, 앱 새로 만들기와 앞 판의 대화.
// AI 는 시험 안의 것이라 부탁이 나가지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {openTool} from './open-tool.mjs';

const ID = 'daikeep00001', options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const fixture = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css">
<body class="mc-app"><main id="app"></main><script type="module">
import {startMinican,openSavedDesign} from '/app/app.js';
import {getDesign,listDesigns,putDesign,replaceDesignIfUnchanged} from '/app/store.js';
import {newRecord} from '/app/designs.js';
import {GAI_APP_BRIDGE_MARKER,GAI_APP_CHECKPOINT_MARKER} from '/src/gai-app.js';
import {createCollectionSlides,COLLECTIONS} from '/app/design-collections.js';
const id='${ID}',query=new URLSearchParams(location.search),kind=query.get('kind');
window.saved=()=>getDesign(id);window.part=()=>getDesign('daikeep00002');window.all=async()=>(await listDesigns()).map(r=>[r.name,r.slides.flatMap(s=>s.items.map(i=>i.text||'')).join('|')]);window.requests=[];
const provider={connect:async()=>({label:'시험'}),generate:async input=>{
  requests.push(structuredClone(input));await window.wait;
  if(!input.kind&&input.prompt.startsWith('질문'))return {kind:'answer',answer:'만들었어요 '+requests.length+' (답만)'};
  if(!input.kind)return {kind:'app',summary:'만들었어요 '+requests.length,activity:{title:'앱 '+requests.length,document:'<!doctype html><title>앱</title><p>앱 '+requests.length+'</p><script type="application/json">'+JSON.stringify(GAI_APP_BRIDGE_MARKER)+GAI_APP_CHECKPOINT_MARKER+'<'+'/script>',project:{title:'앱 '+requests.length,template:'freeform',mode:'free',specification:{}}}};
  if(input.task==='polish')return {kind:'slides',say:'장을 넘기는 모습을 바꿨어요.',ops:input.slides.map(s=>({op:'slide',slide:s.key,tr:'zoomblur',notes:'원고 '+requests.length}))};
  const ops=Array.from({length:input.count},(_,i)=>({op:'page',title:'결과 '+(i+1),bg:'#ffffff',notes:'원고',items:[{t:'text',x:50,y:22,w:80,size:6,color:'#134336',text:'결과 '+(i+1)}]}));
  return {kind:'slides',title:'밤하늘',say:'',ops};
}};
// 여러 파트를 잇는 곳(PPT 전체 자료): 저장소의 것이나 전체 자료의 판 번호가 다르면 넣지 않는다(app/standalone.js, app/pptx-import/library.js 와 같다)
const deck=async()=>{const r=await saved(),all=query.has('parts')?[r,await part()]:[r];return {title:r.name,documents:all,materialRef:{id:'mkeep0001',documentId:id,revision:Number(localStorage.getItem('keep-revision')||0)},pageOrder:all.flatMap(r=>r.slides.map(p=>p.id))};};
const materialNavigation={load:deck,saveActivity:async({document,expectedDocument,materialRef})=>{const now=(await deck()).materialRef.revision;if(materialRef.revision!==now)throw Error('REVISION_CONFLICT');if(document.revision!==(await saved()).revision)throw Error('다른 창에서 초안이 바뀌었어요.');await replaceDesignIfUnchanged(document,expectedDocument).catch(()=>{throw Error('다른 창에서 이 자료를 편집했어요.');});localStorage.setItem('keep-revision',now+1);return deck();}};
await startMinican({storage:'teacher-ai-keep',...(kind==='ppt'?{materialNavigation}:{}),...(query.has('public')?{}:{activityAuthoring:true,appMaker:provider})});
if(!await saved()){
  const text={id:'p1aaaaaaaaaa',bg:'paper',items:[{id:'e1aaaaaaaaaa',t:'text',x:50,y:50,w:60,size:6,text:'처음 글'}]},base={...newRecord(),id,name:'밤하늘',updatedAt:Date.now()-60000};
  await putDesign(kind==='set'?{...base,ratio:'16:9',slides:createCollectionSlides(COLLECTIONS[0].id)}:{...base,slides:[text,...['둘째 글','셋째 글','넷째 글'].slice(0,{two:1,three:2,four:3}[kind]||0).map((words,i)=>({id:'p'+(i+2)+'aaaaaaaaaa',bg:'paper',items:[{...text.items[0],id:'e'+(i+2)+'aaaaaaaaaa',text:words}]}))],...(kind==='ppt'?{source:{kind:'pptx',sourceDocumentId:'skeep000001'}}:{})});
  // parts: 두 파트로 된 전체 자료(첫 파트 두 장, 둘째 파트 한 장)
  if(query.has('parts')){const one=await saved(),more=(n,text)=>({id:'p'+n+'aaaaaaaaaa',bg:'paper',items:[{...one.slides[0].items[0],id:'e'+n+'aaaaaaaaaa',text}]});await putDesign({...one,slides:[...one.slides,more(2,'둘째 글')]});await putDesign({...one,id:'daikeep00002',name:'밤하늘 2',slides:[more(3,'셋째 글')]});}
}
await openSavedDesign(id);
</script></html>`;

/** 저장한 것을 되풀이해 묻는다. page.waitForFunction 은 비동기 조건을 기다리지 않는다(약속을 받은 것만으로 참으로 본다). */
async function until(page, check, arg) {
  for (const end = Date.now() + 15000; ; await new Promise(done => setTimeout(done, 100))) {
    if (await page.evaluate(check, arg)) return;
    assert.ok(Date.now() < end, String(check));
  }
}

async function lab(t, query = '') {
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH)), browser = await pw.chromium.launch({headless: true, channel: process.env.MINICAN_BROWSER || 'msedge'});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport: {width: 1360, height: 900}, reducedMotion: 'reduce'}), errors = [];
  await context.addInitScript(() => { try { for (const key of ['editor', 'news-0.45']) localStorage.setItem('onbatang-tour-seen-v1:' + key, '1'); } catch { /* 앱 미리보기 틀에는 저장소가 없다 */ } });
  await context.route('https://keep.test/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({contentType: 'text/html', body: fixture});
    try { return await route.fulfill({body: await readFile(new URL('../..' + path, import.meta.url)), contentType: path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : path.endsWith('.png') ? 'image/png' : path.endsWith('.json') ? 'application/json' : 'image/svg+xml'}); }
    catch { return route.fulfill({status: 404}); }
  });
  /** deaf: 다른 창이 그 결과를 넣었거나 버렸다는 알림을 듣지 못하는 창. slow: answer() 를 부를 때까지 AI 의 답이 오지 않는 창. */
  const open = async ({deaf = false, slow = false} = {}) => {
    const page = await context.newPage();
    if (slow) await page.addInitScript(() => { window.wait = new Promise(done => { window.answer = done; }); });
    if (deaf) await page.addInitScript(() => { const Real = BroadcastChannel; window.BroadcastChannel = class extends Real { constructor(name) { super(name === 'onbatang-ai-tasks' ? 'nowhere' : name); } }; });
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('https://keep.test/?' + query);
    await page.getByRole('button', {name: '발표', exact: true}).waitFor();
    return page;
  };
  return {open, errors};
}
const helper = async (page, mode) => {
  const tab = page.locator(`[data-assist-mode="${mode}"]`);
  if (!await tab.isVisible()) await page.locator('[data-assist-toggle]').click();
  await tab.click();
};
async function compose(page, count) {
  await helper(page, 'compose');
  await page.getByRole('textbox', {name: '만들 발표'}).fill('밤하늘의 달을 소개해 줘');
  await page.getByRole('spinbutton', {name: '발표 장 수'}).fill(String(count));
  await page.locator('[data-compose-ask]').click();
  await page.waitForFunction(n => document.querySelectorAll('.onba-compose-previews article').length === n, count);
}
const first = page => page.locator('.cv-canvas .fe-stage .fi').first();
const write = async (page, words) => {
  await first(page).dblclick(); await page.keyboard.press('Control+a'); await page.keyboard.type(words); await page.keyboard.press('Escape');
  await until(page, async words => (await saved()).slides[0].items[0].text === words, words);
};
const count = page => page.evaluate(async () => (await saved()).slides.length);
/** 앱을 하나 만들어 "이 앱을 슬라이드에 넣기"까지 누른다. */
async function makeApp(page) {
  const maker = page.locator('.gai-maker');
  await page.evaluate(() => document.querySelector('[data-add-gai-app]').click());
  await maker.getByRole('textbox', {name: 'AI-G에게 요청', exact: true}).fill('퀴즈 앱');
  await maker.getByRole('button', {name: '보내기', exact: true}).click();
  await maker.locator('.gai-maker-log').filter({hasText: '만들었어요'}).waitFor();
  await maker.getByRole('button', {name: '이 앱을 슬라이드에 넣기', exact: true}).click();
}
const articles = page => page.locator('.onba-compose-previews article').count();
const shows = (page, n) => page.waitForFunction(n => document.querySelectorAll('.onba-compose-previews article').length === n, n);
/** 부탁 글은 그대로 두고 장 수만 바꿔 새로 부탁한다. */
const askAgain = async (page, n) => { await page.bringToFront(); await helper(page, 'compose'); await page.getByRole('spinbutton', {name: '발표 장 수'}).fill(String(n)); await page.locator('[data-compose-ask]').click(); await shows(page, n); };
/** 수정안을 하나 받아 버린다: 작업 기록(….task)이 비고, 먼저 받은 발표는 초안에만 남는다. */
const polishAndDrop = async page => { await helper(page, 'edit'); await page.locator('[data-assist-ask]').click(); await page.locator('[data-assist-card][data-state="ready"]').last().waitFor(); await page.locator('[data-assist-drop]').last().click(); await until2(async () => await taskRecord(page) === null); };
const dropShown = async page => { await page.bringToFront(); await helper(page, 'compose'); const button = page.locator('[data-compose-drop]'); await button.click(); await button.click(); await shows(page, 0); await page.locator('.onba-compose').getByText('만든 결과를 버렸어요.').waitFor(); };
/** '내 그림'으로 나간다 / 같은 창에서 다시 들어온다. */
const leave = async page => { await page.bringToFront(); await page.locator('.cv-back').click(); await page.locator('.cv-home-title').waitFor(); await page.waitForTimeout(300); };
const enter = async page => { await page.locator(`.cv-item[data-id="${ID}"] button, .cv-item[data-id="${ID}"] a`).first().click(); await page.getByRole('button', {name: '발표', exact: true}).waitFor(); };
const back = async page => { await enter(page); await helper(page, 'compose'); };
/** 저장할 자리가 없게 한다(AI 초안과 작업 기록은 적힌다). window.full 을 켜고 끈다. */
const limit = page => page.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...args) { if (window.full && this.name !== 'drafts') throw new DOMException('자리가 없다', 'QuotaExceededError'); return put.apply(this, args); }; });
/** 저장할 자리가 없게 한다. window.full 이 'drafts' 이면 받은 발표가 든 초안만, 'rows' 이면 초안을 아예, 'designs' 이면 자료만, 'all' 이면 둘 다 적지 못한다. */
const choke = page => page.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...args) { const q = put.apply(this, args); if (this.name === 'drafts' ? window.full === 'drafts' && args[0]?.proposal || ['rows', 'all'].includes(window.full) && args[0] && 'prompt' in args[0] : ['designs', 'all'].includes(window.full)) this.transaction.abort(); return q; }; });
/** '모핑 · 카메라'에서 첫 장과 둘째 장 사이의 이동 시간을 바꾼다. during: 창을 열어 둔 사이에 할 일. */
const morph = async (page, during, ms = '2400') => {
  await page.bringToFront(); await openTool(page, 'motion'); await page.locator('[data-slide-flow]').click();
  const panel = page.locator('.flow-panel'); await panel.waitFor(); await panel.getByRole('button', {name: '2쪽으로 이어지는 모션'}).click(); await panel.getByRole('button', {name: '카메라 구도', exact: true}).click(); await panel.getByLabel('모핑 이동 시간').selectOption(ms);
  await during?.(); await page.bringToFront();
  await panel.getByRole('button', {name: '자료에 적용·저장', exact: true}).click(); await panel.waitFor({state: 'detached'});
};
/** n 번째 장(0부터)을 열어 첫 글을 바꾼다. */
const rewrite = async (page, n, was, words) => {
  await page.bringToFront(); await page.locator('.cv-slide-list .cv-slide:not(.add)').nth(n).click(); await page.waitForFunction(was => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes(was), was);
  await first(page).dblclick(); await page.keyboard.press('Control+a'); await page.keyboard.type(words); await page.keyboard.press('Escape'); await until(page, async ([n, words]) => (await saved()).slides[n].items[0].text === words, [n, words]);
};
const removeAt = async (page, at) => { const n = await count(page); await page.bringToFront(); await page.locator('.cv-slide-list .cv-slide:not(.add)').nth(at).click(); await page.keyboard.press('Delete'); await until(page, async n => (await saved()).slides.length === n, n - 1); };
const travel = page => page.evaluate(async () => (await saved()).slides[1].travel?.ms ?? 0);
/** 장 목록에 초점을 두고 누른다(글 칸에서 누르면 그 칸의 글이 되돌려진다). */
const press = async (page, keys) => { await page.bringToFront(); await page.locator('.cv-slide.on').first().click(); await page.keyboard.press(keys); };
const texts = async page => (await page.evaluate(() => all())).map(r => r[1]).sort();
/** 초안의 발표를 예전 판이 적은 것처럼 만든다: 작업 이름표가 없다. */
const unlabel = page => page.evaluate(() => new Promise((done, fail) => {
  const q = indexedDB.open('onbatang-native-ai-drafts-v1', 1);
  q.onsuccess = () => {
    const tx = q.result.transaction('drafts', 'readwrite'), cursor = tx.objectStore('drafts').openCursor(); let changed = 0;
    cursor.onsuccess = () => { const row = cursor.result; if (!row) return; if (row.value?.proposal) { delete row.value.proposal.taskId; row.update(row.value); changed++; } row.continue(); };
    tx.oncomplete = () => { q.result.close(); changed === 1 ? done() : fail(Error('고친 초안 ' + changed)); };
  };
}));
async function until2(check) { for (const end = Date.now() + 15000; !await check(); await new Promise(done => setTimeout(done, 100))) assert.ok(Date.now() < end, String(check)); }
const kept = async page => { const row = await draftRecord(page); return [row?.proposal, ...(row?.more || [])].filter(Boolean).map(p => p.result.ops.length); };
/** 적어 둔 부탁 글과 결과(발표 초안). 창마다 따로 있지 않고 같은 자료를 연 창이 함께 쓴다. */
const draftRecord = page => page.evaluate(() => new Promise(done => {
  const q = indexedDB.open('onbatang-native-ai-drafts-v1', 1);
  q.onsuccess = () => { const rows = q.result.transaction('drafts').objectStore('drafts').getAll(); rows.onsuccess = () => { q.result.close(); done(rows.result.find(r => r && !Array.isArray(r) && !r.state) ?? null); }; };
}));
const taskRecord = page => page.evaluate(() => new Promise(done => {
  const q = indexedDB.open('onbatang-native-ai-drafts-v1', 1);
  q.onsuccess = () => { const s = q.result.transaction('drafts').objectStore('drafts'), keys = s.getAllKeys(), rows = s.getAll(); rows.onsuccess = () => { q.result.close(); done(rows.result[keys.result.findIndex(k => k.endsWith('.task'))] ?? null); }; };
}));

test('받은 AI 결과를 아직 넣지 않았으면 다른 창이 저장해도 장을 바꾸지 않는다. 넣은 뒤에는 둘 다 남는다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), b = await open();
  await compose(a, 3);
  await write(b, '다른 창 글');
  await a.bringToFront(); await a.waitForTimeout(2500);
  assert.match(await first(a).innerText(), /처음 글/);
  await a.locator('[data-compose-apply]').click();
  await until(a, async () => (await saved()).slides.length === 4);
  await until(a, async () => (await all()).length === 2);
  const rows = await a.evaluate(() => all());
  assert.ok(rows.some(r => r[1] === '처음 글|결과 1|결과 2|결과 3'), JSON.stringify(rows));
  assert.ok(rows.some(r => r[1] === '다른 창 글'), JSON.stringify(rows));
  assert.deepEqual(errors, []);
});

test('넣지 않을 결과는 버릴 수 있고, 버리면 다른 창에서 고친 것을 받는다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), b = await open();
  await compose(a, 3);
  await write(b, '다른 창 글');
  await a.bringToFront();
  const drop = a.locator('[data-compose-drop]');
  await drop.click();
  assert.equal(await drop.innerText(), '한 번 더 누르면 버려요');
  await drop.click();
  await a.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('다른 창 글'));
  assert.equal(await a.locator('.onba-compose-previews article').count(), 0);
  assert.equal(await drop.isVisible(), false);
  assert.equal(await a.getByRole('textbox', {name: '만들 발표'}).inputValue(), '밤하늘의 달을 소개해 줘', '부탁한 글은 남는다');
  assert.equal(await taskRecord(a), null);
  await a.reload(); await a.getByRole('button', {name: '발표', exact: true}).waitFor(); await a.waitForTimeout(800);
  assert.equal(await a.locator('.onba-compose-previews article').count(), 0);
  assert.equal((await a.evaluate(() => all())).length, 1);
  assert.deepEqual(errors, []);
});

test('한 창에서 넣은 결과는 그것을 함께 보여 주던 다른 창에서도 거둔다: 두 번 들어가지 않고, 새 장을 받는다', options, async t => {
  const {open, errors} = await lab(t), a = await open();
  await compose(a, 3);
  const b = await open();
  await b.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 3);
  await a.bringToFront(); await a.locator('[data-compose-apply]').click();
  await until(a, async () => (await saved()).slides.length === 4);
  await b.bringToFront();
  await b.waitForFunction(() => !document.querySelector('.onba-compose-previews article'));
  await b.getByText('다른 창에서 이 결과를 이미 넣었거나 버렸어요.').waitFor();
  await b.getByRole('button', {name: /^4번째 장/}).waitFor();
  await write(b, '이어서 고친 글');
  assert.equal(await count(b), 4);
  assert.equal((await b.evaluate(() => all())).length, 1, '사본이 생기지 않는다');
  assert.deepEqual(errors, []);
});

test('알림을 듣지 못한 창도 넣기 직전에 알아채고 같은 결과를 또 넣지 않는다', options, async t => {
  const {open, errors} = await lab(t), a = await open();
  const used = '다른 창에서 이 결과를 이미 넣었거나 버렸어요.';
  await compose(a, 3);
  const b = await open({deaf: true});
  await b.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 3);
  await a.bringToFront(); await a.locator('[data-compose-apply]').click();
  await until(a, async () => (await saved()).slides.length === 4);
  await b.bringToFront(); await b.waitForTimeout(1500);
  assert.equal(await b.locator('.onba-compose-previews article').count(), 3, '알림을 듣지 못해 결과가 그대로 보인다');
  await b.locator('[data-compose-apply]').click(); await b.getByText(used).waitFor();
  assert.equal(await b.locator('.onba-ai-task').isVisible(), false, '완성된 결과를 확인하라는 글도 거둔다');
  await b.getByRole('button', {name: /^4번째 장/}).waitFor();
  assert.deepEqual([await count(b), (await b.evaluate(() => all())).length], [4, 1]);
  // 장을 고치는 수정안도 같다
  await a.bringToFront(); await helper(a, 'edit'); await a.locator('[data-assist-ask]').click(); await a.locator('[data-assist-card][data-state="ready"]').waitFor();
  await b.reload(); const card = b.locator('[data-assist-card]'); await card.waitFor();
  await a.locator('[data-assist-apply]').click(); await until(a, async () => (await saved()).slides.some(s => s.tr === 'zoomblur'));
  const before = await a.evaluate(async () => (await saved()).slides);
  await b.bringToFront(); await b.waitForTimeout(1500);
  await card.locator('[data-assist-apply]').click(); await card.getByText(used).waitFor();
  assert.equal(await card.getAttribute('data-state'), 'dropped');
  assert.deepEqual(await b.evaluate(async () => (await saved()).slides), before);
  assert.equal((await b.evaluate(() => all())).length, 1);
  assert.deepEqual(errors, []);
});

test('이 창에 넣지 않은 발표가 있으면 다른 창에서 따로 부탁한 발표로 바꾸지 않는다. 버린 다음에 보여 준다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), b = await open(), articles = page => page.locator('.onba-compose-previews article').count();
  await compose(a, 3);
  // 다른 창에서는 그 결과를 먼저 보고 나서 두 장짜리를 새로 부탁했다
  await b.bringToFront(); await helper(b, 'compose');
  await b.getByRole('textbox', {name: '만들 발표'}).fill('별자리를 소개해 줘'); await b.getByRole('spinbutton', {name: '발표 장 수'}).fill('2');
  await b.locator('[data-compose-ask]').dblclick(); await b.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 3);
  await b.waitForTimeout(1200); assert.deepEqual([await articles(b), await b.evaluate(() => requests.length)], [3, 0], '두 번 눌러도 방금 보여 준 결과를 덮지 않는다');
  await b.locator('[data-compose-ask]').click(); await b.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 2);
  // 장을 고쳐 달라고만 했는데 발표가 바뀌면 안 된다
  const why = '다른 창에서 부탁한 발표가 아직 남아 있어요. 그 창에서 먼저 넣거나 버린 다음 다시 눌러 주세요. 그 창을 닫았으면 이 자료를 새 창에서 열면 나와요.';
  await a.bringToFront(); await helper(a, 'edit'); await a.locator('[data-assist-ask]').click();
  await a.waitForTimeout(1000); assert.equal(await articles(a), 3, '이 창의 발표가 남아 있다');
  await a.locator('.cv-assist-box').getByText(why).filter({visible: true}).waitFor();
  await helper(a, 'compose'); await a.locator('[data-compose-ask]').click(); await a.locator('.onba-compose').getByText(why).waitFor();
  assert.deepEqual([await articles(a), await a.evaluate(() => requests.length)], [3, 1]);
  const drop = a.locator('[data-compose-drop]'); await drop.click(); await drop.click(); await a.waitForFunction(() => !document.querySelector('.onba-compose-previews article'));
  await a.locator('[data-compose-ask]').click(); await a.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 2);
  assert.equal(await a.evaluate(() => requests.length), 1, '다른 창의 결과를 보여 줄 뿐 새로 부탁하지 않는다');
  assert.deepEqual(errors, []);
});

test('안내대로 다른 창의 발표를 새 창에서 먼저 넣으면, 이 창의 발표도 넣을 수 있다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), b = await open();
  await compose(a, 3);
  await b.bringToFront(); await helper(b, 'compose');
  await b.getByRole('textbox', {name: '만들 발표'}).fill('별자리를 소개해 줘'); await b.getByRole('spinbutton', {name: '발표 장 수'}).fill('2');
  await b.locator('[data-compose-ask]').click(); await b.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 3);
  await b.waitForTimeout(1100); await b.locator('[data-compose-ask]').click(); await b.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 2);
  await b.close();
  await a.bringToFront(); await a.locator('[data-compose-ask]').click(); await a.locator('.onba-compose').getByText('그 창을 닫았으면 이 자료를 새 창에서 열면 나와요.').waitFor();
  const c = await open(); await c.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 2);
  await c.locator('[data-compose-apply]').click(); await until(c, async () => (await saved()).slides.length === 3);
  await a.bringToFront(); await a.waitForTimeout(1500); await a.locator('[data-compose-apply]:enabled').click();
  await until(a, async () => (await saved()).slides.length === 4);
  const rows = (await a.evaluate(() => all())).map(r => r[1]).sort();
  assert.deepEqual(rows, ['처음 글|결과 1|결과 2', '처음 글|결과 1|결과 2|결과 3']);
  assert.deepEqual(errors, []);
});

test('다시 연 뒤 초안에서 되살아난 발표도 지킨다: 다른 창의 발표로 바꾸지 않고, 다른 창이 저장해도 넣을 수 있다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), articles = page => page.locator('.onba-compose-previews article').count();
  await compose(a, 3);
  await helper(a, 'edit'); await a.locator('[data-assist-ask]').click(); await a.locator('[data-assist-card][data-state="ready"]').waitFor(); await a.locator('[data-assist-drop]').click();
  await a.reload(); await a.getByRole('button', {name: '발표', exact: true}).waitFor(); await helper(a, 'compose'); await a.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 3);
  const b = await open(); await helper(b, 'compose'); await b.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 3);
  await b.getByRole('spinbutton', {name: '발표 장 수'}).fill('2'); await b.locator('[data-compose-ask]').click(); await b.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 2);
  await a.bringToFront(); await helper(a, 'edit'); await a.locator('[data-assist-ask]').click(); await a.locator('.cv-assist-box').getByText('다른 창에서 부탁한 발표가 아직 남아 있어요.').filter({visible: true}).waitFor();
  assert.equal(await articles(a), 3);
  await b.bringToFront(); const drop = b.locator('[data-compose-drop]'); await drop.click(); await drop.click(); await write(b, '다른 창 글');
  await a.bringToFront(); await a.waitForTimeout(1500); assert.match(await first(a).innerText(), /처음 글/);
  await helper(a, 'compose'); await a.locator('[data-compose-apply]').click(); await until(a, async () => (await saved()).slides.length === 4);
  assert.deepEqual(errors, []);
});

test('결과를 보기만 한 창이 나가도, 다른 창에서 새로 적은 글과 새로 받은 발표를 덮지 않는다', options, async t => {
  const {open, errors} = await lab(t), a = await open();
  await compose(a, 3);
  const b = await open(), c = await open(); for (const page of [b, c]) await page.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 3);
  await a.bringToFront(); await a.getByRole('textbox', {name: '만들 발표'}).fill('은하수를 소개해 줘'); await a.waitForTimeout(200);
  await leave(b);
  assert.deepEqual([(await draftRecord(a)).prompt, (await draftRecord(a)).proposal?.result.ops.length], ['은하수를 소개해 줘', 3]);
  await a.bringToFront(); await a.getByRole('spinbutton', {name: '발표 장 수'}).fill('2'); await a.locator('[data-compose-ask]').click(); await a.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 2);
  await helper(a, 'edit'); await a.locator('[data-assist-ask]').click(); await a.locator('[data-assist-card][data-state="ready"]').waitFor();
  await c.bringToFront(); await helper(c, 'compose'); await c.locator('[aria-label="참고 원고"]').evaluate(node => { node.value = '원고'; node.dispatchEvent(new Event('input', {bubbles: true})); });
  await leave(c);
  const draft = await draftRecord(a);
  assert.deepEqual([draft.reference, draft.proposal?.result.ops.length], ['원고', 2], '다른 창이 글을 적어도 새로 받은 발표는 그대로다');
  assert.deepEqual(errors, []);
});

test('결과를 넣었는데 저장하지 못하면, 다시 부탁하라고 하지 않고 저장하라고 알린다', options, async t => {
  const {open, errors} = await lab(t), page = await open(), again = '하지만 아직 저장하지 못했어요. 위쪽의 "다시 저장하기"를 눌러 주세요.';
  await limit(page);
  const full = value => page.evaluate(value => { window.full = value; }, value), card = page.locator('[data-assist-card]').last();
  await helper(page, 'edit'); await page.locator('[data-assist-ask]').click(); await page.locator('[data-assist-card][data-state="ready"]').waitFor();
  await full(true); await card.locator('[data-assist-apply]').click(); await card.getByText(again).waitFor();
  assert.equal(await card.getAttribute('data-state'), 'applied'); assert.equal(await page.locator('.onba-ai-task').isVisible(), false);
  await full(false); await page.locator('[data-save-again]').click(); await until(page, async () => (await saved()).slides[0].tr === 'zoomblur');
  await card.getByText(again).waitFor({state: 'detached'}); await until2(async () => await taskRecord(page) === null);      // 저장하고 나면 마친다
  await compose(page, 3);
  await full(true); await page.locator('[data-compose-apply]').click(); await page.locator('[data-compose-done]').getByText(again).waitFor();
  assert.equal(await page.locator('.onba-compose-previews article').count(), 0);
  assert.deepEqual(await kept(page), [3], '저장하지 못한 동안에는 초안에 남긴다');
  await full(false); await page.locator('[data-save-again]').click(); await until(page, async () => (await saved()).slides.length === 4);
  await page.locator('[data-compose-done]').getByText(again).waitFor({state: 'detached'}); await until2(async () => (await kept(page)).length === 0);
  await page.locator('.cv-slide[data-slide]').first().click(); await page.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('처음 글')); await write(page, '넣은 뒤에 더 고친 글');
  await page.reload(); await page.getByRole('button', {name: '발표', exact: true}).waitFor(); await page.waitForTimeout(1200);
  assert.equal(await page.locator('.onba-compose-previews article').count(), 0, '저장했으면 다시 내밀지 않는다');
  assert.deepEqual([await count(page), await taskRecord(page)], [4, null]);
  assert.deepEqual(errors, []);
});

test('초안에만 있던 발표를 넣었는데 저장하지 못한 채 창이 닫히면, 다시 열 때 그 발표를 다시 보여 준다', options, async t => {
  const {open, errors} = await lab(t), page = await open();
  await compose(page, 3); await polishAndDrop(page); await limit(page);
  // 나갈 때 남기는 임시본(localStorage)도 자리가 없다: 사진이 많은 자료에서 생긴다
  await page.evaluate(() => { window.full = true; for (let i = 0, n = 4 * 1024 * 1024; n > 200; i++) { try { localStorage.setItem('filler' + i, 'x'.repeat(n)); } catch { n = Math.floor(n / 2); } } });
  await helper(page, 'compose'); await page.locator('[data-compose-apply]').click(); await page.locator('[data-compose-done]').waitFor();
  await page.close();
  const again = await open(); await helper(again, 'compose'); await shows(again, 3);
  assert.equal(await count(again), 1);
  assert.deepEqual(errors, []);
});

test('창마다 받은 발표는 따로 남는다: 한 창에서 버려도 다른 창의 것과 화면에 보이던 것을 잃지 않는다', options, async t => {
  const {open, errors} = await lab(t), a = await open();
  await compose(a, 3);
  const b = await open(); await shows(b, 3); await askAgain(b, 2); await polishAndDrop(b);      // b 의 새 발표는 초안에만 있다
  assert.deepEqual(await kept(b), [2], '보고 나서 새로 부탁한 것은 바꾼다');
  const c = await open(); await helper(c, 'compose'); await shows(c, 2);
  await dropShown(a);
  assert.deepEqual(await kept(a), [2], '버린 것만 빠진다');
  await leave(b); await back(b); await shows(b, 2);
  await askAgain(b, 4); await dropShown(b); assert.deepEqual(await kept(b), []);
  // c 에는 2장짜리가 아직 보인다: 나갔다 와도 남는다
  assert.equal(await articles(c), 2);
  await leave(c); await back(c); await shows(c, 2);
  assert.deepEqual(errors, []);
});

test('먼저 열어 둔 창에서 새로 부탁해도, 보여 준 적 없는 초안의 발표는 지우지 않는다', options, async t => {
  const {open, errors} = await lab(t), early = await open(), a = await open();
  await compose(a, 3); await polishAndDrop(a); await a.close();
  await early.bringToFront(); await helper(early, 'compose'); assert.equal(await articles(early), 0);
  await early.getByRole('textbox', {name: '만들 발표'}).fill('별자리를 소개해 줘'); await askAgain(early, 2);
  assert.deepEqual(await kept(early), [2, 3]);
  await dropShown(early); await early.reload(); await early.getByRole('button', {name: '발표', exact: true}).waitFor();
  await helper(early, 'compose'); await shows(early, 3);
  assert.deepEqual(errors, []);
});

test('다른 창에서 장 수만 바꾸거나 부탁만 해도, 이 창에 적은 부탁 글과 원고는 그대로다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), b = await open(), reference = page => page.locator('[aria-label="참고 원고"]');
  const words = async page => [await page.getByRole('textbox', {name: '만들 발표'}).inputValue(), await reference(page).inputValue()];
  await helper(a, 'compose'); await a.getByRole('textbox', {name: '만들 발표'}).fill('은하수를 소개해 줘');
  await reference(a).evaluate(node => { node.value = '긴 원고'; node.dispatchEvent(new Event('input', {bubbles: true})); });
  await b.bringToFront(); await helper(b, 'compose'); await b.getByRole('spinbutton', {name: '발표 장 수'}).fill('5');
  await until2(async () => (await draftRecord(a)).count === '5');
  const draft = await draftRecord(a); assert.deepEqual([draft.prompt, draft.reference], ['은하수를 소개해 줘', '긴 원고']);
  await leave(a); await back(a); assert.deepEqual(await words(a), ['은하수를 소개해 줘', '긴 원고']);
  // b 는 그 앞의 글을 보고 있다: 부탁만 하고 글은 고치지 않는다
  const c = await open(); await helper(c, 'compose'); await a.bringToFront(); await a.getByRole('textbox', {name: '만들 발표'}).fill('은하수와 별을 소개해 줘');
  await until2(async () => (await draftRecord(a)).prompt === '은하수와 별을 소개해 줘');
  await c.bringToFront(); await c.locator('[data-compose-ask]').click(); await shows(c, 5);
  assert.equal((await draftRecord(a)).prompt, '은하수와 별을 소개해 줘');
  assert.deepEqual(errors, []);
});

test('받은 발표를 초안에 적지 못했으면 글을 더 적어도 계속 알리고, 적을 수 있게 되면 함께 적는다', options, async t => {
  const {open, errors} = await lab(t), page = await open(), warning = page.locator('.onba-compose [role="alert"]'), box = page.getByRole('textbox', {name: '만들 발표'});
  await page.evaluate(() => { window.full = true; const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (value, key) { const q = put.call(this, value, key); if (window.full && this.name === 'drafts' && value?.proposal) this.transaction.abort(); return q; }; });      // 자리가 모자라면 적는 묶음이 통째로 그만둔다
  await compose(page, 3); await warning.waitFor();
  await box.press('End'); await page.keyboard.type('요'); await page.waitForTimeout(400);
  assert.equal(await warning.isVisible(), true);
  let row = await draftRecord(page); assert.deepEqual([row.prompt, row.proposal ?? null], ['밤하늘의 달을 소개해 줘요', null], '큰 결과가 들어가지 않아도 글은 적힌다');
  await page.evaluate(() => { window.full = false; }); await page.keyboard.type('!'); await warning.waitFor({state: 'hidden'});
  row = await draftRecord(page); assert.deepEqual([row.prompt, row.proposal.result.ops.length], ['밤하늘의 달을 소개해 줘요!', 3]);
  // 자료를 저장했으면 자리가 난 것이다 / 큰 결과를 버렸으면 자리가 난 것이다
  const full = value => page.evaluate(value => { window.full = value; }, value), more = async words => { await full(true); await box.press('End'); await page.keyboard.type(words); await warning.waitFor(); };
  await more(' 하나'); await full(false); await write(page, '고친 글'); await warning.waitFor({state: 'hidden'}); assert.equal((await draftRecord(page)).prompt, '밤하늘의 달을 소개해 줘요! 하나');
  await more(' 둘'); await dropShown(page); await warning.waitFor({state: 'hidden'}); row = await draftRecord(page); assert.deepEqual([row.prompt, row.proposal], ['밤하늘의 달을 소개해 줘요! 하나 둘', null]);
  assert.deepEqual(errors, []);
});

for (const both of [true, false]) test(both ? '두 파트의 모핑을 함께 고쳤는데 다른 파트에서 막히면, 지금 파트에도 적지 않고 사본도 만들지 않는다' : '여러 파트의 자료도 같다: 수정안을 받은 장을 다른 창이 고쳤으면, 모핑을 저장한 뒤에도 그 수정안을 넣을 수 있다', options, async t => {
  const {open, errors} = await lab(t, 'kind=ppt&parts=1'), a = await open(), b = await open(), rows = page => page.evaluate(async () => (await all()).map(r => r.join(': ')).sort());
  for (const page of [a, b]) await page.waitForFunction(() => document.querySelectorAll('.cv-slide-list .cv-slide:not(.add)').length === 3);
  await a.bringToFront(); await helper(a, 'edit'); await a.locator('[data-assist-ask]').click(); await a.locator('[data-assist-card][data-state="ready"]').waitFor();
  await b.bringToFront(); await write(b, '다른 창 글');
  if (both) {
    await b.locator('.cv-slide-list .cv-slide:not(.add)').nth(2).click(); await b.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('셋째 글'));
    await first(b).dblclick(); await b.keyboard.press('Control+a'); await b.keyboard.type('둘째 파트 다른 글'); await b.keyboard.press('Escape'); await until(b, async () => (await part()).slides[0].items[0].text === '둘째 파트 다른 글');
  }
  const before = await rows(b);
  await a.bringToFront(); await a.waitForTimeout(1500); assert.match(await first(a).innerText(), /처음 글/, '결과를 쥐고 있어 아직 받지 않았다');
  await openTool(a, 'motion'); await a.locator('[data-slide-flow]').click();
  const panel = a.locator('.flow-panel'); await panel.waitFor(); await panel.getByRole('button', {name: '카메라 구도', exact: true}).click();
  await panel.getByLabel('모핑 이동 시간').selectOption('2400');
  if (both) { await panel.locator('.sf-route button').nth(2).click(); await panel.getByLabel('모핑 이동 시간').selectOption('3200'); }
  await panel.getByRole('button', {name: '자료에 적용·저장', exact: true}).click();
  if (both) await panel.getByText('덮어쓰지 않았습니다.').waitFor(); else await panel.waitFor({state: 'detached'});
  assert.equal(await a.evaluate(async () => (await saved()).slides[1].travel?.ms ?? null), both ? null : 2400);
  if (both) assert.deepEqual(await rows(a), before);
  else {
    assert.deepEqual(await texts(a), ['다른 창 글|둘째 글', '셋째 글', '처음 글|둘째 글']);
    await a.locator('[data-assist-apply]').click(); await until(a, async () => (await saved()).slides[0].tr === 'zoomblur');
  }
  assert.deepEqual(errors, []);
});

for (const [name, act, left, length = 3] of [
  ['다른 창이 고치지 않은 장의 모핑만 바꾸면, 결과를 둔 채라도 사본 없이 함께 저장하고 그 결과도 넣을 수 있다', b => rewrite(b, 2, '셋째 글', '다른 창 글'), ['처음 글|둘째 글|다른 창 글']],
  ['수정안을 받은 장을 다른 창이 고친 뒤 다른 장의 모핑을 저장해도, 그 수정안을 넣을 수 있다', b => rewrite(b, 0, '처음 글', '다른 창 글'), ['다른 창 글|둘째 글|셋째 글', '처음 글|둘째 글|셋째 글']],
  ['수정안을 둔 채 다른 창이 장을 지운 뒤 모핑을 저장해도, 이 창의 장과 수정안을 잃지 않는다', b => removeAt(b, 0), ['둘째 글|셋째 글', '처음 글|둘째 글|셋째 글']],
  ['수정안과 상관없는 장을 다른 창이 지웠으면, 사본 없이 함께 저장하고 그 수정안도 넣을 수 있다', b => removeAt(b, 2), ['처음 글|둘째 글'], 2],
]) test(name, options, async t => {
  const {open, errors} = await lab(t, 'kind=four'), a = await open(); await removeAt(a, 3);      // 앞의 일: 되돌리면 장 목록이 통째로 바뀐다
  await a.locator('.cv-slide[data-slide]').first().click(); await a.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('처음 글'));
  const b = await open();
  await a.bringToFront(); await helper(a, 'edit'); await a.locator('[data-assist-ask]').click(); await a.locator('[data-assist-card][data-state="ready"]').waitFor();
  await act(b);
  await a.bringToFront(); await a.waitForTimeout(1500); await morph(a);
  assert.deepEqual(await texts(a), left);
  await a.locator('[data-assist-apply]').click(); await until(a, async () => (await saved()).slides[0].tr === 'zoomblur');
  assert.deepEqual(await a.evaluate(async () => { const {slides} = await saved(); return [slides.length, slides[1].travel.ms]; }), [length, 2400]);
  // 여러 번 되돌려도 다른 창에서 고친 글까지 되돌리지는 않는다
  await a.locator('.cv-slide[data-slide]').nth(1).click(); for (let i = 0; i < (left.length === 1 ? 4 : 2); i++) await a.keyboard.press('Control+z');
  await until(a, async () => !(await saved()).slides[0].tr); await a.waitForTimeout(1500); assert.deepEqual(await texts(a), left);
  assert.deepEqual(errors, []);
});

test('다른 파트의 장에 수정안을 받아 둔 채 다른 창이 이 파트의 장을 지웠어도, 모핑을 저장한 뒤 그 수정안을 넣을 수 있다', options, async t => {
  const {open, errors} = await lab(t, 'kind=ppt&parts=1'), a = await open(), b = await open();
  for (const page of [a, b]) await page.waitForFunction(() => document.querySelectorAll('.cv-slide-list .cv-slide:not(.add)').length === 3);
  await a.bringToFront(); await helper(a, 'edit'); await a.getByRole('radio', {name: '장 고르기'}).check(); await a.locator('[data-assist-pick="0"]').click(); await a.locator('[data-assist-pick="2"]').click();      // 누를 때마다 목록이 새로 그려진다
  await a.locator('[data-assist-ask]').click(); await a.locator('[data-assist-card][data-state="ready"]').waitFor();
  await removeAt(b, 0); await a.bringToFront(); await a.waitForTimeout(1500); await morph(a);
  await a.locator('[data-assist-apply]').click(); await until(a, async () => (await part()).slides[0].tr === 'zoomblur');
  assert.deepEqual(await texts(a), ['둘째 글', '셋째 글', '처음 글|둘째 글']);
  assert.deepEqual(errors, []);
});

test('모핑 창을 열어 둔 사이 다른 창이 앞 장을 지웠어도, 저장한 뒤 보던 장이 열려 있고 거기에 쓴 글이 저장된다', options, async t => {
  const {open, errors} = await lab(t, 'kind=two'), a = await open(), b = await open();
  await a.bringToFront(); await a.locator('.cv-slide[data-slide]').nth(1).click(); await a.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('둘째 글'));
  await morph(a, () => removeAt(b, 0));
  assert.match(await first(a).innerText(), /둘째 글/);
  await write(a, '이어서 쓴 글');
  assert.deepEqual(await texts(a), ['이어서 쓴 글']);
  assert.deepEqual(errors, []);
});

test('발표를 받아 둔 채 모핑을 저장했으면, 안내대로 되돌린 다음 그 발표를 넣을 수 있다', options, async t => {
  const {open, errors} = await lab(t, 'kind=two'), page = await open();
  await compose(page, 3); await morph(page); assert.equal(await page.evaluate(async () => (await saved()).slides[1].travel.ms), 2400);
  await page.locator('[data-compose-apply]').click(); await page.getByText('그 뒤에 고치거나 넣은 것을 되돌리면 넣을 수 있어요.').waitFor();
  await page.locator('.cv-slide[data-slide]').first().click(); await page.keyboard.press('Control+z'); await until(page, async () => !(await saved()).slides[1].travel);
  await page.locator('[data-compose-apply]').click(); await until(page, async () => (await saved()).slides.length === 5);
  assert.deepEqual(errors, []);
});

test('모핑을 되돌리고 다시 해도 그 뒤에 적은 발표자 노트는 그대로다', options, async t => {
  const {open, errors} = await lab(t, 'kind=two'), page = await open(), box = page.locator('.fe-notes-input'), notes = () => page.evaluate(async () => (await saved()).slides[1].notes || '');
  await morph(page); await page.locator('.cv-slide[data-slide]').nth(1).click(); await page.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('둘째 글')); await page.locator('.fe-notes summary').click(); await box.fill('모핑 뒤에 적은 말'); await until(page, async () => (await saved()).slides[1].notes === '모핑 뒤에 적은 말');
  await press(page, 'Control+z'); await until2(async () => await travel(page) === 0); assert.equal(await notes(), '모핑 뒤에 적은 말');
  await box.fill('되돌린 뒤에 적은 말'); await until(page, async () => (await saved()).slides[1].notes === '되돌린 뒤에 적은 말');
  await press(page, 'Control+y'); await until2(async () => await travel(page) === 2400); assert.equal(await notes(), '되돌린 뒤에 적은 말');
  assert.deepEqual(errors, []);
});

test('다른 파트에서 다시 고친 모핑은, 앞의 모핑을 되돌리는 Ctrl+Z 에 지워지지 않는다', options, async t => {
  const {open, errors} = await lab(t, 'kind=ppt&parts=1'), page = await open();
  await page.waitForFunction(() => document.querySelectorAll('.cv-slide-list .cv-slide:not(.add)').length === 3);
  await morph(page); await page.locator('.cv-slide-list .cv-slide:not(.add)').nth(2).click(); await page.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('셋째 글'));
  await morph(page, undefined, '3200'); assert.equal(await travel(page), 3200);
  await press(page, 'Control+z'); await page.waitForTimeout(1500); assert.equal(await travel(page), 3200);
  assert.deepEqual(errors, []);
});

test('다른 창이 그림의 모양만 바꿨어도, 모핑을 저장하고 되돌린 다음 받아 둔 발표를 넣을 수 있다', options, async t => {
  const {open, errors} = await lab(t, 'kind=two'), a = await open(), b = await open(), ratio = async () => (await saved()).ratio;
  await a.bringToFront(); await compose(a, 3); const was = await a.evaluate(ratio);
  await b.bringToFront(); await openTool(b, 'shape').catch(() => {}); await b.locator('[data-ratio="4:5"]').evaluate(node => node.click()); await b.locator('[data-fit="keep"]').click(); await until(b, async () => (await saved()).ratio === '4:5');
  await a.bringToFront(); await a.waitForTimeout(1500); await morph(a); assert.equal(await a.evaluate(ratio), was);
  await press(a, 'Control+z'); await until2(async () => await travel(a) === 0);
  await a.locator('[data-compose-apply]').click(); await until(a, async () => (await saved()).slides.length === 5);
  assert.deepEqual(errors, []);
});

for (const [act, name, left] of [['leave', '나가도', [2]], ['drop', '그 발표를 버려도', []], ['apply', '그 발표를 넣어도', []], ['unsaved', '그 발표를 넣고 자료를 저장하지 못해도', [2]], ['again', '한 번 더 부탁해도', [4]]]) test(`새로 받은 발표를 초안에 적지 못했다가 ${name}, 그것으로 바꾼 앞의 발표가 다시 나오지 않는다`, options, async t => {
  const {open, errors} = await lab(t), page = await open(), warning = page.locator('.onba-compose [role="alert"]'), full = value => page.evaluate(value => { window.full = value; }, value);
  await choke(page); await compose(page, 3); await until2(async () => (await kept(page)).length === 1);
  await full('drafts'); await askAgain(page, 2); await warning.waitFor(); assert.deepEqual(await kept(page), [3], '새 발표는 아직 적지 못했다');
  if (act === 'again') await askAgain(page, 4);
  if (act !== 'apply') await full(act === 'unsaved' ? 'designs' : '');      // 넣을 때는 자리가 아직 없다: 자리가 나면 자료를 저장할 때 밀린 것을 적으면서 정리된다
  if (act === 'leave') await leave(page);
  if (act === 'drop') await dropShown(page);
  if (act === 'apply') { await page.locator('[data-compose-apply]').click(); await until(page, async () => (await saved()).slides.length === 3); }
  if (act === 'unsaved') { await page.locator('[data-compose-apply]').click(); await page.locator('[data-compose-done]').getByText('아직 저장하지 못했어요.').waitFor(); }
  if (act === 'again') await page.getByRole('textbox', {name: '만들 발표'}).fill('별자리를 소개해 줘');
  await page.waitForTimeout(600); assert.deepEqual(await kept(page), left);
  assert.deepEqual(errors, []);
});

for (const [act, name] of [['drop', '이 창에서 버려도'], ['other', '다른 창에서 버려도'], ['reload', '새로 고쳐도']]) test(`새로 받은 발표를 나중에 적은 다음 ${name}, 앞의 발표를 쥐고 있던 창이 되살린 것은 지우지 않는다`, options, async t => {
  const {open, errors} = await lab(t), a = await open(), full = value => a.evaluate(value => { window.full = value; }, value);
  await choke(a); await compose(a, 3); const b = await open(); await shows(b, 3);
  await full('drafts'); await askAgain(a, 2); await a.locator('.onba-compose [role="alert"]').waitFor();
  await full(''); await write(a, '고친 글'); await until2(async () => (await kept(a)).includes(2)); assert.deepEqual(await kept(a), [2]);
  await leave(b); assert.deepEqual(await kept(a), [2, 3], 'b 가 쥐고 있던 것을 되살렸다');
  if (act === 'drop') await dropShown(a);
  if (act === 'other') { const c = await open(); await shows(c, 2); await dropShown(c); await shows(a, 0); }
  if (act === 'reload') { await a.bringToFront(); await a.reload(); await a.getByText('2장 모두 받았어요.').waitFor(); }
  await a.waitForTimeout(500); assert.deepEqual(await kept(a), act === 'reload' ? [2, 3] : [3]);
  assert.deepEqual(errors, []);
});

test('적지 못한 발표를 버리는데 초안을 고쳐 적지도 못했으면, 자리가 난 뒤에 앞의 발표를 뺀다', options, async t => {
  const {open, errors} = await lab(t), page = await open(), warning = page.locator('.onba-compose [role="alert"]'), full = value => page.evaluate(value => { window.full = value; }, value);
  await choke(page); await compose(page, 3); await until2(async () => (await kept(page)).length === 1);
  await full('drafts'); await askAgain(page, 2); await warning.waitFor(); await full('rows'); await dropShown(page);
  assert.deepEqual(await kept(page), [3], '아직 빼지 못했다');
  await full(''); await page.getByRole('textbox', {name: '만들 발표'}).fill('별자리를 소개해 줘');
  await warning.waitFor({state: 'hidden'}); assert.deepEqual([(await draftRecord(page)).prompt, await kept(page)], ['별자리를 소개해 줘', []]);
  assert.deepEqual(errors, []);
});

test('적지 못한 발표를 다른 창이 대신 적고 버렸으면, 그사이 되살린 앞의 발표를 지우지 않는다', options, async t => {
  const {open, errors} = await lab(t), a = await open(); await choke(a); await compose(a, 3); const c = await open(); await shows(c, 3);
  await a.evaluate(() => { window.full = 'drafts'; }); await askAgain(a, 2); await a.locator('.onba-compose [role="alert"]').waitFor(); await a.evaluate(() => { window.full = ''; });
  const b = await open(); await shows(b, 2); await until2(async () => (await kept(a)).join() === '2');
  await leave(c); assert.deepEqual(await kept(a), [2, 3], 'c 가 쥐고 있던 것을 되살렸다');
  await dropShown(b); await shows(a, 0); await a.waitForTimeout(500); assert.deepEqual(await kept(a), [3]);
  assert.deepEqual(errors, []);
});

test('적지 못한 발표를 넣고 나중에 저장해도, 그사이 다른 창이 되살린 앞의 발표를 지우지 않는다', options, async t => {
  const {open, errors} = await lab(t), a = await open({deaf: true}), full = value => a.evaluate(value => { window.full = value; }, value); await choke(a); await compose(a, 3); const c = await open(); await shows(c, 3);
  await full('drafts'); await askAgain(a, 2); await a.locator('.onba-compose [role="alert"]').waitFor();
  await full('designs'); await a.locator('[data-compose-apply]').click(); await a.locator('[data-compose-done]').getByText('아직 저장하지 못했어요.').waitFor(); await until2(async () => (await kept(a)).join() === '2');
  await leave(c); assert.deepEqual(await kept(a), [2, 3]); await enter(c); await shows(c, 2);      // 받아 둔 결과가 있으면 도우미가 저절로 열린다: 여는 단추를 누르면 도로 닫힌다
  await dropShown(c); assert.deepEqual(await kept(a), [3]);
  await a.bringToFront(); await full(''); await a.locator('[data-save-again]').click(); await until(a, async () => (await saved()).slides.length === 3); await a.waitForTimeout(500);
  assert.deepEqual(await kept(a), [3]);
  assert.deepEqual(errors, []);
});

test('적지도 저장하지도 못한 채 넣은 발표를 다른 창이 적고 버렸으면, 나중에 저장해도 되살린 앞의 발표를 지우지 않는다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), full = value => a.evaluate(value => { window.full = value; }, value); await choke(a); await compose(a, 3); const c = await open(); await shows(c, 3);
  await full('all'); await askAgain(a, 2); await a.locator('.onba-compose [role="alert"]').waitFor();
  await a.locator('[data-compose-apply]').click(); await a.locator('[data-compose-done]').getByText('아직 저장하지 못했어요.').waitFor(); assert.deepEqual(await kept(a), [3]);
  const b = await open(); await shows(b, 2); await until2(async () => (await kept(a)).join() === '2');
  await leave(c); assert.deepEqual(await kept(a), [2, 3]); await dropShown(b); await b.waitForTimeout(300); assert.deepEqual(await kept(a), [3]);
  await a.bringToFront(); await full(''); await a.locator('[data-save-again]').click(); await until(a, async () => (await saved()).slides.length === 3); await a.waitForTimeout(500);
  assert.deepEqual(await kept(a), [3]);
  assert.deepEqual(errors, []);
});

test('초안에도 적지 못한 발표를 넣고 나중에 저장했으면, 그 발표를 초안에 다시 적지 않고 경고도 거둔다', options, async t => {
  const {open, errors} = await lab(t), page = await open(), warning = page.locator('.onba-compose [role="alert"]'), full = value => page.evaluate(value => { window.full = value; }, value);
  await page.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...args) { const q = put.apply(this, args); if (window.full && (this.name !== 'drafts' || args[0]?.proposal)) this.transaction.abort(); return q; }; });
  await full(true); await compose(page, 3); await warning.waitFor();
  await page.locator('[data-compose-apply]').click(); await page.locator('[data-compose-done]').getByText('아직 저장하지 못했어요.').waitFor();
  await full(false); await page.locator('[data-save-again]').click(); await until(page, async () => (await saved()).slides.length === 4); await page.waitForTimeout(500);
  assert.deepEqual([await kept(page), await taskRecord(page)], [[], null]);
  await helper(page, 'compose'); assert.equal(await warning.isVisible(), false);
  assert.deepEqual(errors, []);
});

test('넣은 결과를 저장하지 못해 되돌린 다음 저장하면, 그 결과를 지우지 않고 다시 열 때 보여 준다. 되돌린 것을 다시 하면 마친다', options, async t => {
  const {open, errors} = await lab(t), page = await open(), full = value => page.evaluate(value => { window.full = value; }, value), card = page.locator('[data-assist-card]').last(), done = page.locator('[data-compose-done]');
  const again = '받은 결과는 남겨 두었어요. 이 자료를 다시 열면 나와요.', reopen = async () => { await page.reload(); await page.getByRole('button', {name: '발표', exact: true}).waitFor(); await limit(page); };
  await limit(page);
  // 발표: 카드의 단추로 되돌린다
  await compose(page, 3); await full(true); await page.locator('[data-compose-apply]').click(); await done.getByText('아직 저장하지 못했어요.').waitFor();
  await full(false); await page.locator('[data-compose-undo]').click(); await done.getByText(again).waitFor(); await page.getByText('이 기기에 저장했어요').first().waitFor(); await page.waitForTimeout(500);
  assert.deepEqual([await count(page), await kept(page), (await taskRecord(page))?.state], [1, [3], 'ready']);
  await reopen(); await helper(page, 'compose'); await shows(page, 3);
  // 되돌렸다가 다시 하면 그때 마친다
  await full(true); await page.locator('[data-compose-apply]').click(); await done.getByText('아직 저장하지 못했어요.').waitFor();
  await full(false); await page.locator('[data-compose-undo]').click(); await done.getByText(again).waitFor();
  await page.locator('.cv-slide[data-slide]').first().click(); await page.keyboard.press('Control+y'); await until(page, async () => (await saved()).slides.length === 4);
  await done.getByText('장을 넣었어요.').waitFor(); await until2(async () => (await kept(page)).length === 0 && await taskRecord(page) === null); assert.equal(await done.getByText('아직 저장하지 못했어요.').count(), 0);
  // 수정안: Ctrl+Z 로 되돌린다
  await helper(page, 'edit'); await page.locator('[data-assist-ask]').click(); await page.locator('[data-assist-card][data-state="ready"]').waitFor();
  await full(true); await card.locator('[data-assist-apply]').click(); await card.getByText('아직 저장하지 못했어요.').waitFor();
  await full(false); await page.locator('.cv-slide[data-slide]').first().click(); await page.keyboard.press('Control+z'); await card.getByText('되돌렸어요.').waitFor(); await page.waitForTimeout(1500);
  assert.equal(await card.getAttribute('data-state'), 'undone'); assert.equal(await card.getByText('아직 저장하지 못했어요.').count(), 0); assert.equal((await taskRecord(page))?.state, 'ready');
  await reopen(); await page.locator('[data-assist-card][data-state="ready"]').waitFor();
  assert.deepEqual(errors, []);
});

test('예전 판에서 받아 둔 발표를 새 판으로 열어도 초안에 둘이 되지 않는다: 버리면 다시 나오지 않는다', options, async t => {
  const {open, errors} = await lab(t), page = await open();
  await compose(page, 3); await unlabel(page);
  await page.reload(); await page.getByText('3장 모두 받았어요.').waitFor();      // 받아 둔 결과가 있으면 도우미가 저절로 열린다
  await page.waitForTimeout(300);
  assert.deepEqual(await kept(page), [3]);
  await dropShown(page); assert.deepEqual(await kept(page), []);
  await page.reload(); await page.getByRole('button', {name: '발표', exact: true}).waitFor(); await helper(page, 'compose'); await page.waitForTimeout(800);
  assert.equal(await articles(page), 0);
  assert.deepEqual(errors, []);
});

for (const [act, name] of [['count', '장 수만 바꿔도'], ['leave', '나가도']]) test(`적지 못했던 글이 있는 창에서 ${name}, 그 뒤 다른 창에서 새로 적은 글을 덮지 않는다`, options, async t => {
  const {open, errors} = await lab(t), a = await open(), box = page => page.getByRole('textbox', {name: '만들 발표'}), prompt = async () => (await draftRecord(a)).prompt;
  await helper(a, 'compose'); await box(a).fill('처음 적은 글'); await until2(async () => await prompt() === '처음 적은 글');
  const b = await open(); await helper(b, 'compose');
  await a.bringToFront(); await a.evaluate(() => { window.full = true; const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...args) { const q = put.apply(this, args); if (window.full && this.name === 'drafts') this.transaction.abort(); return q; }; });
  await box(a).fill('자리가 없을 때 적은 글'); await a.locator('.onba-compose [role="alert"]').waitFor(); await a.evaluate(() => { window.full = false; });
  await b.bringToFront(); await box(b).fill('그 뒤에 새로 적은 글'); await until2(async () => await prompt() === '그 뒤에 새로 적은 글');
  if (act === 'leave') await leave(a);
  else {
    await a.bringToFront(); await a.getByRole('spinbutton', {name: '발표 장 수'}).fill('7'); await until2(async () => (await draftRecord(a)).count === '7');
    await a.locator('.onba-compose [role="alert"]').waitFor({state: 'hidden'});
  }
  assert.equal(await prompt(), '그 뒤에 새로 적은 글');
  assert.deepEqual(errors, []);
});

test('결과를 넣은 다음 초안을 비우기 전에 창이 닫혔어도, 초안의 발표를 또 내밀지 않는다', options, async t => {
  const {open, errors} = await lab(t), page = await open();
  await compose(page, 3);
  await page.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (value, key) { return value?.proposal === null ? this.get(key) : put.call(this, value, key); }; });
  await page.locator('[data-compose-apply]').click(); await until(page, async () => (await saved()).slides.length === 4); await page.locator('[data-compose-done]').waitFor();
  assert.ok((await draftRecord(page)).proposal);
  await page.reload(); await page.getByRole('button', {name: '발표', exact: true}).waitFor(); await helper(page, 'compose'); await page.waitForTimeout(800);
  assert.equal(await page.locator('.onba-compose-previews article').count(), 0);
  assert.equal((await draftRecord(page)).proposal, null);
  assert.deepEqual(errors, []);
});

for (const [act, name] of [['apply', '넣어도'], ['drop', '버려도']]) test(`작업 이름표가 없는 예전 초안의 발표를 ${name}, 따로 받아 둔 수정안의 기록은 지우지 않는다`, options, async t => {
  const {open, errors} = await lab(t), page = await open(), articles = page.locator('.onba-compose-previews article'), card = page.locator('[data-assist-card][data-state="ready"]');
  await compose(page, 3);
  await helper(page, 'edit'); await page.locator('[data-assist-ask]').click(); await card.waitFor();
  const task = (await taskRecord(page)).id;
  await unlabel(page);
  await page.reload(); await card.waitFor(); await helper(page, 'compose'); await articles.first().waitFor();
  assert.equal(await articles.count(), 3);
  const button = page.locator(`[data-compose-${act}]`); await button.click(); if (act === 'drop') await button.click();
  await articles.first().waitFor({state: 'detached'});
  await until(page, async n => (await saved()).slides.length === n, act === 'apply' ? 4 : 1);
  await page.waitForTimeout(500);
  assert.equal((await taskRecord(page))?.id, task);
  await page.reload(); await card.waitFor();
  assert.deepEqual(errors, []);
});

test('부탁 단추를 아주 빠르게 두 번 눌러도 한 번만 나가고, 그 결과를 보여 준다', options, async t => {
  const {open, errors} = await lab(t), page = await open();
  await compose(page, 3);
  await page.getByRole('spinbutton', {name: '발표 장 수'}).fill('2');
  await page.locator('[data-compose-ask]').evaluate(node => { node.click(); node.click(); });
  await page.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 2);
  assert.equal(await page.evaluate(() => requests.length), 2);
  await page.locator('[data-compose-apply]:enabled').click(); await until(page, async () => (await saved()).slides.length === 3);
  assert.deepEqual(errors, []);
});

test('넣지 않은 결과가 있는 채로 다른 창이 고친 장도 모핑과 카메라를 고쳐 저장할 수 있다. 다른 창의 것은 사본으로 남는다', options, async t => {
  const {open, errors} = await lab(t, 'kind=two'), a = await open(), b = await open();
  await helper(a, 'edit'); await a.locator('[data-assist-ask]').click(); await a.locator('[data-assist-card][data-state="ready"]').waitFor();
  await b.bringToFront(); await b.locator('.cv-slide[data-slide]').nth(1).click(); await b.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('둘째 글'));
  await first(b).dblclick(); await b.keyboard.press('Control+a'); await b.keyboard.type('다른 창 글'); await b.keyboard.press('Escape'); await until(b, async () => (await saved()).slides[1].items[0].text === '다른 창 글');
  await a.bringToFront(); await a.waitForTimeout(1500); await openTool(a, 'motion'); await a.locator('[data-slide-flow]').click();
  const panel = a.locator('.flow-panel'); await panel.waitFor(); await panel.getByRole('button', {name: '카메라 구도', exact: true}).click();
  await panel.getByLabel('모핑 이동 시간').selectOption('2400'); await panel.getByRole('button', {name: '자료에 적용·저장', exact: true}).click(); await panel.waitFor({state: 'detached'});
  assert.equal(await a.evaluate(async () => (await saved()).slides[1].travel.ms), 2400);
  assert.deepEqual((await a.evaluate(() => all())).map(r => r[1]).sort(), ['처음 글|다른 창 글', '처음 글|둘째 글']);
  assert.deepEqual(errors, []);
});

test('장을 고쳐 달라고 했는데 다른 창의 발표가 먼저 나오면, 보이는 칸에 까닭을 적는다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), b = await open();
  await compose(a, 3);
  await b.bringToFront(); await helper(b, 'edit'); await b.locator('[data-assist-ask]').click();
  await b.locator('.onba-compose').getByText('다른 창에서 받은 결과가 아직 남아 있어 먼저 보여 드려요.').waitFor();
  assert.equal(await b.locator('.onba-compose-previews article').count(), 3);
  assert.deepEqual(errors, []);
});

test('다른 창에서 결과를 버려도, 그 창에 새로 적은 부탁 글을 옛 글로 덮지 않는다', options, async t => {
  const {open, errors} = await lab(t), a = await open();
  await compose(a, 3);
  const b = await open(); await b.waitForFunction(() => document.querySelectorAll('.onba-compose-previews article').length === 3);
  await helper(b, 'compose'); await b.getByRole('textbox', {name: '만들 발표'}).fill('새로 적은 글');
  const drop = b.locator('[data-compose-drop]'); await drop.click(); await drop.click();
  await a.bringToFront(); await a.locator('.onba-compose').getByText('다른 창에서 이 결과를 이미 넣었거나 버렸어요.').waitFor();
  const draft = await draftRecord(a);
  assert.deepEqual([draft.prompt, draft.proposal], ['새로 적은 글', null]);
  assert.deepEqual(errors, []);
});

test('함께 기다리던 결과를 다른 창이 먼저 받아 넣으면, 기다리던 창에 까닭을 알린다', options, async t => {
  const {open, errors} = await lab(t), a = await open({slow: true}), used = '다른 창에서 이 결과를 이미 넣었거나 버렸어요.';
  await helper(a, 'compose'); await a.getByRole('textbox', {name: '만들 발표'}).fill('밤하늘의 달을 소개해 줘'); await a.getByRole('spinbutton', {name: '발표 장 수'}).fill('3');
  await a.locator('[data-compose-ask]').click(); await until(a, () => requests.length === 1);
  const b = await open({slow: true}), shut = await open({slow: true}); for (const page of [b, shut]) await until(page, () => requests.length === 1);
  await shut.bringToFront(); await shut.locator('.cv-assist-close').click();      // 도우미 칸을 닫아 두고 기다린다
  await a.bringToFront(); await a.evaluate(() => answer()); await a.locator('[data-compose-apply]:enabled').click();
  await until(a, async () => (await saved()).slides.length === 4);
  await shut.locator('#toast').getByText(used).waitFor();
  await b.bringToFront(); await helper(b, 'compose'); await b.locator('.onba-compose').getByText(used).waitFor();
  await b.evaluate(() => answer()); await b.waitForTimeout(600);
  assert.equal(await b.locator('.onba-compose-previews article').count(), 0);
  assert.equal(await count(b), 4);
  assert.deepEqual(errors, []);
});

test('장을 고치는 수정안을 보는 동안 다른 창이 저장해도 장을 바꾸지 않는다. 적용하면 둘 다 남고, 버리면 새것을 받는다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), b = await open(), card = a.locator('[data-assist-card]').last();
  const ask = async () => { await helper(a, 'edit'); await a.locator('[data-assist-ask]').click(); await a.locator('[data-assist-card][data-state="ready"]').waitFor(); };
  await ask();
  await write(b, '다른 창 글');
  await a.bringToFront(); await a.waitForTimeout(2500);
  assert.match(await first(a).innerText(), /처음 글/);
  await card.locator('[data-assist-apply]').click();
  await until(a, async () => (await saved()).slides[0].tr === 'zoomblur');
  await until(a, async () => (await all()).length === 2);
  assert.deepEqual((await a.evaluate(() => all())).map(r => r[1]).sort(), ['다른 창 글', '처음 글']);
  await b.bringToFront(); await b.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('처음 글'));
  await a.bringToFront(); await ask();
  await write(b, '또 고친 글');
  await a.bringToFront(); await a.waitForTimeout(1500);
  assert.match(await first(a).innerText(), /처음 글/);
  await card.locator('[data-assist-drop]').click();
  await a.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('또 고친 글'));
  assert.equal((await a.evaluate(() => all())).length, 2);
  assert.deepEqual(errors, []);
});

test('넣지 않은 결과가 있는 채로 다른 창이 저장했어도 앱을 넣을 수 있다. 다른 창의 것은 사본으로 남는다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), b = await open();
  await compose(a, 3);
  await write(b, '다른 창 글');
  await a.bringToFront(); await a.waitForTimeout(1500);
  await makeApp(a); await a.locator('.gai-maker').waitFor({state: 'detached'});
  assert.deepEqual(await a.evaluate(async () => (await saved()).slides.map(s => s.activity?.title || s.items[0].text)), ['처음 글', '앱 2']);
  const rows = (await a.evaluate(() => all())).map(r => r[1]);
  assert.equal(rows.length, 2); assert.ok(rows.includes('다른 창 글'), JSON.stringify(rows));
  assert.deepEqual(errors, []);
});

test('PPT에서 가져온 자료도 같다: 수정안을 둔 채로 다른 창이 저장했어도 앱을 넣을 수 있다', options, async t => {
  const {open, errors} = await lab(t, 'kind=ppt'), a = await open(), b = await open();
  await helper(a, 'edit'); await a.locator('[data-assist-ask]').click(); await a.locator('[data-assist-card][data-state="ready"]').waitFor();
  await write(b, '다른 창 글');
  await a.bringToFront(); await a.waitForTimeout(1500);
  await makeApp(a); await a.locator('.gai-maker').waitFor({state: 'detached'});
  assert.deepEqual(await a.evaluate(async () => (await saved()).slides.map(s => s.activity?.title || s.items[0].text)), ['처음 글', '앱 2']);
  const rows = (await a.evaluate(() => all())).map(r => r[1]);
  assert.equal(rows.length, 2); assert.ok(rows.includes('다른 창 글'), JSON.stringify(rows));
  assert.deepEqual(errors, []);
});

test('PPT에서 가져온 자료에 다른 창이 먼저 활동을 넣었으면, 그것을 덮지 않고 다시 열라고 알린다', options, async t => {
  const {open, errors} = await lab(t, 'kind=ppt'), a = await open(), b = await open();
  await helper(a, 'edit'); await a.locator('[data-assist-ask]').click(); await a.locator('[data-assist-card][data-state="ready"]').waitFor();
  await b.bringToFront(); await makeApp(b); await b.locator('.gai-maker').waitFor({state: 'detached'});
  const before = await b.evaluate(() => all());
  await a.bringToFront(); await a.waitForTimeout(1500);
  await makeApp(a); await a.locator('.gai-maker').getByText(/내 자료에서 이 자료를 다시 연 다음 넣어 주세요/).waitFor();
  assert.deepEqual(await b.evaluate(() => all()), before, '다른 창이 넣은 활동이 그 자료에 그대로 있다');
  assert.deepEqual(await b.evaluate(async () => (await saved()).slides.map(s => s.activity?.title || '')), ['', '앱 1']);
  assert.deepEqual(errors, []);
});

test('부탁할 글을 적기만 했으면 자료를 고친 것으로 치지 않는다: 다른 창에서 고친 것을 사본 없이 받는다', options, async t => {
  const {open, errors} = await lab(t), a = await open(), b = await open(), before = await a.evaluate(async () => (await saved()).updatedAt);
  await helper(a, 'compose');
  await a.getByRole('textbox', {name: '만들 발표'}).fill('밤하늘의 달을 소개해 줘');
  await a.waitForTimeout(1500);
  assert.equal(await a.evaluate(async () => (await saved()).updatedAt), before, '자료를 새로 저장하지 않는다');
  await write(b, '다른 창 글');
  await a.bringToFront();
  await a.waitForFunction(() => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes('다른 창 글'));
  assert.equal(await a.getByRole('textbox', {name: '만들 발표'}).inputValue(), '밤하늘의 달을 소개해 줘');
  assert.equal((await a.evaluate(() => all())).length, 1);
  assert.deepEqual(errors, []);
});

test('결과를 받은 뒤 다른 장을 보기만 했으면 그대로 넣을 수 있다', options, async t => {
  const {open, errors} = await lab(t, 'kind=set'), page = await open(), before = await count(page);
  await compose(page, 3);
  for (const n of [2, 3, 4]) await page.getByRole('button', {name: new RegExp(`^${n}번째 장`)}).click();
  await page.locator('[data-compose-apply]').click();
  await until(page, async n => (await saved()).slides.length === n, before + 3);
  // 장을 고쳐 달라는 부탁도 같다: 여러 장을 부탁하고 그 장들을 눌러 보았다
  await helper(page, 'edit');
  await page.locator('.cv-assist input[value="pick"]').check();
  for (const i of [0, 1, 2]) await page.locator(`[data-assist-pick="${i}"]`).check();
  await page.locator('[data-assist-ask]').click();
  await page.locator('[data-assist-apply]').waitFor();
  for (const n of [1, 2, 3]) await page.getByRole('button', {name: new RegExp(`^${n}번째 장`)}).click();
  await page.locator('[data-assist-apply]').click();
  await until(page, async () => (await saved()).slides.slice(0, 3).every(s => s.tr === 'zoomblur'));
  assert.deepEqual(errors, []);
});

test('결과를 넣고 저장한 직후에 창이 닫혀 작업 기록이 남았어도, 다시 열 때 또 내밀지 않는다', options, async t => {
  const {open, errors} = await lab(t, 'kind=set'), page = await open(), before = await count(page);
  await compose(page, 3);
  // 자료를 저장한 다음 기록과 초안을 비우기 전에 창이 닫혔다: 비우는 일과 끝났다고 적는 일만 닿지 않게 한다
  await page.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (value, key) { return (value === null && String(key).endsWith('.task')) || String(key).endsWith('.done') || value?.proposal === null ? this.get(key) : put.call(this, value, key); }; });
  await page.locator('[data-compose-apply]').click();
  await until(page, async n => (await saved()).slides.length === n, before + 3);
  await page.locator('[data-compose-done]').waitFor();
  assert.ok((await taskRecord(page)).applied);
  await page.reload(); await page.getByRole('button', {name: '발표', exact: true}).waitFor(); await page.waitForTimeout(1200);
  assert.equal(await page.locator('.onba-compose-previews article').count(), 0);
  assert.equal(await page.locator('.cv-assist-box').isVisible(), false, '도우미를 저절로 열지 않는다');
  assert.equal(await taskRecord(page), null);
  assert.equal(await count(page), before + 3);
  await helper(page, 'compose'); assert.equal(await page.getByText('다른 창에서 이 결과를').count(), 0, '창 하나만 썼는데 다른 창 이야기를 하지 않는다');
  assert.deepEqual(await kept(page), []);
  assert.deepEqual(errors, []);
});

test('앱 만들기: 앞의 앱에 이어 고치지 않고 새로 만들 수 있고, 앞 판에서 만들던 대화를 이어받는다', options, async t => {
  const {open, errors} = await lab(t), page = await open(), maker = page.locator('.gai-maker'), log = maker.locator('.gai-maker-log');
  const ask = maker.getByRole('textbox', {name: 'AI-G에게 요청', exact: true}), send = maker.getByRole('button', {name: '보내기', exact: true});
  const start = () => page.evaluate(() => document.querySelector('[data-add-gai-app]').click());
  const close = async () => { await maker.getByRole('button', {name: '편집으로 돌아가기', exact: true}).click(); await maker.waitFor({state: 'detached'}); };
  const turn = async (words, n) => { await ask.fill(words); await send.click(); await page.waitForFunction(n => requests.length === n, n); await log.filter({hasText: '만들었어요 ' + n}).waitFor(); };
  // 0.184.0 까지의 이름표: 자료의 차례 번호가 들어 있다
  const old = await page.evaluate(async () => {
    const r = await saved(), key = JSON.stringify(['teacher-ai-keep', r.id, r.slides[0].id, r.revision, 'new']);
    await new Promise((done, fail) => {
      const q = indexedDB.open('onbatang-gai-drafts-v1', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('drafts');
      q.onsuccess = () => { const tx = q.result.transaction('drafts', 'readwrite'); tx.objectStore('drafts').put({version: 1, prompt: '', turns: [{prompt: '앞 판에서 부탁한 말', summary: '앞 판의 답'}], candidate: null, share: true}, key); tx.oncomplete = () => { q.result.close(); done(); }; tx.onabort = fail; };
    });
    return key;
  });
  await start(); await log.filter({hasText: '앞 판에서 부탁한 말'}).waitFor();
  assert.equal(await page.evaluate(async key => new Promise(done => { const q = indexedDB.open('onbatang-gai-drafts-v1', 1); q.onsuccess = () => { const g = q.result.transaction('drafts').objectStore('drafts').get(key); g.onsuccess = () => { q.result.close(); done(g.result === undefined); }; }; }), old), true, '옮긴 다음에는 옛 이름표를 비운다');
  const again = maker.getByRole('button', {name: '새로 만들기', exact: true}), revive = maker.getByRole('button', {name: '만들던 것 되살리기', exact: true});
  await turn('퀴즈 앱', 1);
  assert.equal(await page.evaluate(() => requests[0].conversation.length), 1);
  // 그 자료가 새로 저장되어 차례 번호가 바뀌어도 만들던 대화를 찾는다
  await close(); await write(page, '그사이 고친 글');
  await start(); await log.filter({hasText: '퀴즈 앱'}).waitFor();
  await ask.fill('다음 앱을 설명하는 긴 글'); await again.click(); assert.equal(await log.innerText(), '');
  assert.equal(await ask.inputValue(), '다음 앱을 설명하는 긴 글', '아직 보내지 않은 글은 남는다');
  await revive.click(); await log.filter({hasText: '퀴즈 앱'}).waitFor(); assert.equal(await revive.count(), 0);
  // 새로 시작한 뒤 묻기만 하거나 칸을 닫아도, 넣지 않은 앞의 앱은 되살릴 수 있다
  await again.click(); await turn('질문이 있어요', 2);
  assert.deepEqual(await page.evaluate(() => [requests[1].project, requests[1].conversation]), [null, []], '새로 시작하면 앞의 앱과 대화를 보내지 않는다');
  await close(); await start(); await maker.getByText(/만들던 것 되살리기"로 다시/).waitFor();
  await revive.click(); await log.filter({hasText: '퀴즈 앱'}).waitFor(); assert.match(await log.innerText(), /질문이 있어요/);
  await turn('글자를 크게', 3); assert.equal(await page.evaluate(() => requests[2].project.title), '앱 1');
  await again.click(); await turn('자리 뽑기 앱', 4); assert.equal(await page.evaluate(() => requests[3].project), null); assert.equal(await revive.count(), 0);
  await turn('색을 바꿔', 5); assert.equal(await page.evaluate(() => requests[4].project.title), '앱 4');
  assert.deepEqual(errors, []);
});

test('장에 넣은 앱을 고치던 대화도 자료가 새로 저장된 뒤에 다시 찾는다. 다른 창이 먼저 저장해 넣지 못했으면 그 대화에서 다시 넣는다', options, async t => {
  const {open, errors} = await lab(t), page = await open(), maker = page.locator('.gai-maker'), log = maker.locator('.gai-maker-log');
  const ask = maker.getByRole('textbox', {name: 'AI-G에게 요청', exact: true}), send = maker.getByRole('button', {name: '보내기', exact: true}), put = maker.getByRole('button', {name: /^(이 앱을 슬라이드에 넣기|앱 수정 내용 반영)$/});
  const turn = async (words, n) => { await ask.fill(words); await send.click(); await page.waitForFunction(n => requests.length === n, n); await log.filter({hasText: '만들었어요 ' + n}).waitFor(); };
  const app = () => page.evaluate(async () => (await saved()).slides.map(s => s.activity?.title || ''));
  const edit = () => page.evaluate(() => document.querySelector('[data-edit-activity]').click());
  const close = async () => { await maker.getByRole('button', {name: '편집으로 돌아가기', exact: true}).click(); await maker.waitFor({state: 'detached'}); };
  const slide = n => page.getByRole('button', {name: new RegExp(`^${n}번째 장`)}).click();
  await page.evaluate(() => document.querySelector('[data-add-gai-app]').click());
  await turn('퀴즈 앱', 1); await put.click(); await maker.waitFor({state: 'detached'});
  assert.deepEqual(await app(), ['', '앱 1']);
  await edit(); await turn('글자를 크게', 2); assert.equal(await page.evaluate(() => requests[1].project.title), '앱 1');
  await close(); await slide(1); await write(page, '그사이 고친 글'); await slide(2);
  await edit(); await log.filter({hasText: '글자를 크게'}).waitFor();
  await maker.getByRole('button', {name: '처음 앱에서 다시', exact: true}).waitFor();
  // 만드는 칸이 열린 동안 다른 창이 저장했다
  const other = await open(); await write(other, '다른 창 글'); await page.bringToFront();
  await put.click(); await maker.getByText(/만든 앱과 대화는 그대로 남아 있어요/).waitFor();
  assert.deepEqual(await app(), ['', '앱 1']);
  await close(); await until(page, () => !document.querySelector('.cv-activity-config'));
  await page.waitForFunction(() => /다른 창에서 고친 것을 받았어요/.test(document.body.innerText));
  await edit(); await log.filter({hasText: '글자를 크게'}).waitFor();
  await put.click(); await maker.waitFor({state: 'detached'});
  assert.deepEqual(await app(), ['', '앱 2']);
  assert.equal(await page.evaluate(async () => (await saved()).slides[0].items[0].text), '다른 창 글');
  // 다른 창이 고친 것이 바로 그 앱이면, 닫은 다음에는 만들던 것을 찾지 못한다고 알린다. 앱을 쓰기만 했으면(상태만 다르면) 찾을 수 있다
  await edit(); await turn('색을 바꿔', 3);
  const change = (key, value) => other.evaluate(async ([key, value]) => { const {putDesign} = await import('/app/store.js'), r = await saved(), basis = structuredClone(r); r.slides[1].activity[key] = value; await putDesign({...r, updatedAt: Date.now()}, basis); }, [key, value]);
  await change('state', {answer: 1});
  await put.click(); await maker.getByText(/만든 앱과 대화는 그대로 남아 있어요/).waitFor();
  await change('title', '다른 창에서 고친 앱');
  await put.click(); await maker.getByText(/이 칸을 닫으면 만든 앱과 대화를 다시 불러올 수 없어요/).waitFor();
  assert.deepEqual(await app(), ['', '다른 창에서 고친 앱']);
  assert.deepEqual(errors, []);
});

// AI 연결이 없는 공용 온바탕의 "움직임 다듬기"
test('움직임 다듬기: 미리 보는 동안 다른 장을 눌러 보아도 모든 장에 적용한다', options, async t => {
  const {open, errors} = await lab(t, 'public&kind=set'), page = await open(), total = await count(page);
  await page.locator('[data-assist-toggle]').click();
  await page.locator('.cv-assist-select').selectOption('all'); await page.locator('[data-assist-polish]').click();
  const card = page.locator('[data-assist-card]');
  await card.waitFor();
  const pages = Number((await card.locator('.cv-assist-count').innerText()).match(/(\d+)장/)[1]);
  assert.ok(pages > 1);
  for (let n = 2; n <= total; n++) await page.getByRole('button', {name: new RegExp(`^${n}번째 장`)}).click();
  await card.locator('[data-assist-apply]').click();
  await page.waitForFunction(() => document.querySelector('[data-assist-card]').dataset.state === 'applied');
  assert.doesNotMatch(await card.innerText(), /그대로 두었어요/, '보기만 한 장은 고친 장이 아니다');
  await until(page, async n => (await saved()).slides.filter(s => s.tr || s.items.some(i => i.an)).length >= n, pages);
  assert.deepEqual(errors, []);
});
