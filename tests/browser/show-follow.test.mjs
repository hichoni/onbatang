// Local-only browser contract for a host "함께 보기" (GBE-AI Lab 보기 링크로 참가자 휴대폰이 발표를 따라온다): startMinican({ showFollow }).
// The show reports where it is in the same terms as the player's mark() (app/player.js): a mirror player seeks to the
// reported place and must land on the same place. The bar gets 함께 보기 next to 휴대폰 리모컨; one host window at a time.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
// MINICAN_BROWSER=webkit 이면 Playwright WebKit 으로 돈다(그 밖에는 Chromium 채널).
const onWebkit = process.env.MINICAN_BROWSER === 'webkit';
const slides = [
  {id: 'pfollow001', bg: '#ffffff', items: [{id: 'efollow001', t: 'text', text: '첫 장', x: 50, y: 50, w: 60, size: 8}]},
  {id: 'pfollow002', bg: '#ffffff', items: [
    {id: 'efollow002', t: 'text', text: '둘째 장', x: 50, y: 25, w: 60, size: 8},
    {id: 'efollow003', t: 'text', text: '하나', x: 50, y: 55, w: 60, size: 5, aw: true},
    {id: 'efollow004', t: 'text', text: '둘', x: 50, y: 80, w: 60, size: 5, aw: true}]},
  // 구절 공개(하나씩) + 눌러 나오는 글: tests/browser/player-seek.test.mjs 의 "panels" 장과 같다.
  {id: 'pfollow003', bg: '#ffffff', items: [
    {id: 'eseek00006', t: 'text', text: '점 관찰\n픽셀 연결\n그림 완성', x: 50, y: 40, w: 80, size: 5, color: '#24634e',
      effect: {id: 'beatintro', reveal: 'step', when: 'press', sceneTracks: [{key: 'phrase1', start: 400, duration: 200}, {key: 'phrase2', start: 0, duration: 200}, {key: 'phrase3', start: 800, duration: 200}]}},
    {id: 'eseek00007', t: 'text', text: '정답', x: 50, y: 85, w: 60, size: 5, aw: true}]},
  {id: 'pfollow004', bg: '#ffffff', items: [{id: 'efollow005', t: 'text', text: '넷째 장', x: 50, y: 50, w: 60, size: 8}]},
];
// 장면 단위로 넘기는 한 장짜리 HTML 발표(tests/browser/html-deck-player.test.mjs 의 deck).
const deck = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#123;color:#fff}</style><button id="advance">다음</button><p id="cue"></p><script>
let index=0;const cues=Array.from({length:5},(_,i)=>({title:'장면 '+(i+1),notes:'원고 '+(i+1)+'\\n지금 말씀'}));
function go(i){index=Math.max(0,Math.min(4,i));document.getElementById('cue').textContent=cues[index].title;dispatchEvent(new Event('onbatang:change'));}
window.onbatangPresentation={getState:()=>({index,total:5,title:cues[index].title,notes:cues[index].notes,cues}),go};
document.getElementById('advance').onclick=()=>go(index+1);
document.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){window.ownKeys=(window.ownKeys||0)+1;go(index+1);}});go(0);
</script>`;
// 질문 판(단서 카드): 질문 → 힌트 둘 → 정답.
const clueSlide = {id: 'pfollowclue1', bg: '#ffffff', items: [
  {id: 'efollowclue1', t: 'text', text: '픽셀 한 칸', x: 50, y: 50, w: 60, size: 6, effect: {id: 'cluecard', when: 'press', prompt: '화면을 확대하면 무엇이 보일까요?', hints: ['작은 네모예요.', '색 하나를 담아요.']}}]};
const deckSlides = [{id: 'pfollowdeck1', web: {html: deck, filename: 'deck.html'}, items: []}];
const json = value => JSON.stringify(value).replaceAll('</', '<\\/');
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/player.css"><body class="mc-app">
<div id="mirror" style="position:fixed;left:0;top:0;width:320px;height:180px;overflow:hidden;z-index:-1;--ob-player-height:180px"></div><main id="app"></main><script type="module">
import {startMinican,openSavedDesign} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,setStorageName} from '/app/store.js';import {mountPlayer} from '/app/player.js';import {saveVideo} from '/app/videos.js';
try{localStorage.setItem('onbatang-tour-seen-v1:editor','1');localStorage.setItem('onbatang-tour-seen-v1:news-0.45','1');}catch{}
const query=new URLSearchParams(location.search),mode=query.get('mode')||'follow';
setStorageName('follow-fixture');
const record=newRecord('16:9');record.name='함께 보는 발표';
record.slides=query.get('deck')?${json(deckSlides)}:${json(slides)};
if(query.get('more')){
  // 누를 때 트는 바탕 영상 + 눌러 나오는 글, 질문 판(단서 카드), 글 하나.
  const blob=await (await fetch('/tests/fixtures/vp8-opus.webm')).blob();
  const key=await saveVideo({blob:new Blob([blob],{type:'video/webm'}),design:record.id,seconds:1});
  record.slides=[{id:'pfollowfilm1',bg:'#000000',video:{src:key,dur:1},items:[{id:'efollowfilm1',t:'text',text:'영상 위의 글',x:50,y:20,w:60,size:6,color:'#ffffff'},{id:'efollowfilm2',t:'text',text:'눌러 나오는 글',x:50,y:80,w:60,size:5,color:'#ffffff',aw:true}]},
    ${json(clueSlide)},
    {id:'pfollowlast1',bg:'#ffffff',items:[{id:'efollowlast1',t:'text',text:'마지막 장',x:50,y:50,w:60,size:8}]}];
}
await putDesign(record);
window.follow={opened:[],updates:0,shown:0,hidden:0,closed:[],ctx:null,asked:[],visible:false};
window.remote={opened:0,hidden:0,visible:false};
// late=remote|follow: 그 창은 window.release() 를 부를 때까지 열리는 중이다(호스트가 늦게 여는 것).
const late=query.get('late'),wait=kind=>late===kind?new Promise(done=>{window.release=done;}):null;
const showFollow={
  saved:id=>{window.follow.asked.push(id);return mode==='saved';},
  open:async ctx=>{window.follow.opened.push({designId:ctx.designId,title:ctx.title,quiet:ctx.quiet,buttonClass:ctx.buttonClass,records:typeof ctx.records,root:ctx.root.classList.contains('cv-show')});window.follow.ctx=ctx;
    await wait('follow');window.follow.visible=!ctx.quiet;
    // preparing=1: 호스트가 보기 링크를 준비하는 중이다(ready() 가 false). window.follow.ready 를 바꾸고 ctx.onChange() 로 알린다.
    return {...(query.get('preparing')?{ready:()=>window.follow.ready===true}:{}),update:()=>{window.follow.updates++;},show:()=>{window.follow.shown++;window.follow.visible=true;},hide:()=>{window.follow.hidden++;window.follow.visible=false;},close:arg=>{window.follow.closed.push(arg||null);window.follow.visible=false;},holding:()=>window.follow.holding===true};},
};
const showRemote={open:async()=>{window.remote.opened++;await wait('remote');window.remote.visible=true;
  return {update(){},show(){window.remote.visible=true;},hide:()=>{window.remote.hidden++;window.remote.visible=false;},close(){window.remote.visible=false;}};}};
await startMinican({storage:'follow-fixture',showRemote,...(mode==='plain'?{}:{showFollow})});
// 같은 자료를 재생기로도 붙여 둔다: 발표 화면의 자리를 재생기에 넣어 같은 자리가 되는지 본다.
const player=mountPlayer(document.querySelector('#mirror'),{slides:record.slides,aspect:16/9});
window.sync=()=>{const p=window.follow.ctx.place(),at=record.slides.findIndex(s=>s.id===p.id);player.seek({...p,at});return {p,m:player.mark()};};
await openSavedDesign(record.id);window.recordId=record.id;window.ready=true;
</script>`;

async function open(t, query = '') {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webm': 'video/webm'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const {chromium, webkit} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = onWebkit ? await webkit.launch() : await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required']});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport: {width: 1280, height: 800}});
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/fixture.html${query}`);
  await page.waitForFunction(() => window.ready).catch(e => { console.log('errors', errors); throw e; });
  const recordId = await page.evaluate(() => window.recordId);
  // 발표를 시작한다.
  await page.locator('.cv-show-btn').click();
  const count = page.locator('.cv-show-count');
  await count.waitFor();
  return {
    page, errors, recordId, count,
    button: page.locator('[data-show-follow]'),
    sync: () => page.evaluate(() => window.sync()),
    follow: () => page.evaluate(() => window.follow),
    updates: () => page.evaluate(() => window.follow.updates),
  };
}

test('no showFollow, no button', options, async t => {
  const {page, errors} = await open(t, '?mode=plain');
  assert.equal(await page.locator('[data-show-remote]').count(), 1);
  assert.equal(await page.locator('[data-show-follow]').count(), 0);
  assert.deepEqual(errors, []);
});

test('the show reports the same place a player would mark', options, async t => {
  const {page, errors, recordId, count, button, sync, follow, updates} = await open(t, '?mode=follow');
  // 발표를 시작할 때 이 자료의 함께 보기를 켜 두었는지 한 번 묻고, 아니면 아무것도 열지 않는다.
  assert.deepEqual((await follow()).asked, [recordId]);
  assert.deepEqual((await follow()).opened, []);
  // 단추 자리: 리모컨 단추 뒤, 질문 반응 단추 앞(이 틀에는 질문 반응이 없다).
  assert.equal(await page.evaluate(() => document.querySelector('[data-show-remote]').nextElementSibling?.hasAttribute('data-show-follow')), true);
  assert.match(await button.textContent(), /^함께 보기$/);
  assert.equal(await button.getAttribute('title'), '참가자 휴대폰이 발표를 따라와요(QR 을 찍어요)');
  assert.equal(await button.getAttribute('aria-pressed'), 'false');
  await button.click();
  await button.click();
  await page.waitForFunction(() => window.follow.opened.length >= 1);
  assert.deepEqual(await page.evaluate(() => window.follow.opened), [{designId: recordId, title: '함께 보는 발표', quiet: false, buttonClass: 'cv-show-key', records: 'function', root: true}]);
  assert.match(await button.textContent(), /함께 보기 QR/);
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  assert.equal(await button.evaluate(b => b.classList.contains('on')), true);
  assert.equal((await page.evaluate(() => window.follow.ctx.records())).at(0).id, recordId);
  // 첫 장
  assert.deepEqual((await sync()).p, {id: 'pfollow001', still: false, steps: 0});
  // 둘째 장 → 요소 하나 → 요소 둘
  for (const steps of [0, 1, 2]) {
    const before = await updates();
    await page.keyboard.press('ArrowRight');
    assert.equal(await count.textContent(), '2 / 4');
    assert.ok(await updates() > before, `the host hears the turn to step ${steps}`);
    const {p, m} = await sync();
    assert.deepEqual(p, {id: 'pfollow002', still: false, steps});
    assert.equal(m.at, 1); assert.equal(m.steps, p.steps); assert.equal(m.still, false);
  }
  // 셋째 장으로 갔다가 돌아오면 모든 요소가 나온 채로 열린다.
  await page.keyboard.press('ArrowRight');
  assert.equal(await count.textContent(), '3 / 4');
  assert.deepEqual((await sync()).p, {id: 'pfollow003', still: false, steps: 0});
  await page.keyboard.press('ArrowLeft');
  assert.equal(await count.textContent(), '2 / 4');
  {
    const {p, m} = await sync();
    assert.deepEqual(p, {id: 'pfollow002', still: true, steps: 0});
    assert.equal(m.at, 1); assert.equal(m.still, true); assert.equal(m.steps, 0);
  }
  // 셋째 장의 구절 공개 판: 연 판의 자리가 그대로 재생기의 자리가 된다.
  await page.keyboard.press('ArrowRight');
  assert.equal(await count.textContent(), '3 / 4');
  const before = await updates();
  await page.locator('.cv-show-stage [data-effect-trigger][aria-expanded]').first().click();
  await page.waitForFunction(() => document.querySelector('.cv-show-stage [data-cinema-steps]:not([inert])')?.dataset.busy === 'false');
  await page.waitForFunction(n => window.follow.updates > n, before);
  const opened = Number(await page.evaluate(() => document.querySelector('.cv-show-stage [data-cinema-steps]:not([inert])').dataset.step));
  await page.locator('.cv-show-stage [data-cinema-steps]:not([inert]) .cs-next').click();
  await page.waitForFunction(n => document.querySelector('.cv-show-stage [data-cinema-steps]:not([inert])')?.dataset.step === String(n), opened + 1);
  {
    const {p, m} = await sync();
    assert.equal(p.id, 'pfollow003');
    assert.deepEqual(p.panel, [0, opened + 1]);
    assert.equal(m.at, 2);
    assert.deepEqual(m.panel, p.panel);
  }
  // 판을 닫으면 자리에서 판이 빠지고 재생기의 판도 닫힌다.
  await page.locator('.cv-show-stage [data-cinema-steps]:not([inert]) .cs-close').click();
  await page.waitForFunction(() => !document.querySelector('.cv-show-stage [data-cinema-steps]:not([inert])'));
  {
    const {p, m} = await sync();
    assert.equal(p.id, 'pfollow003'); assert.equal(p.panel, undefined);
    assert.equal(m.at, 2); assert.equal(m.panel, undefined);
  }
  // 전체 보기(G)에서 넷째 장을 고른다.
  await page.locator('.cv-show').focus();
  await page.keyboard.press('g');
  await page.locator('.ost-tile').nth(3).click();
  await page.waitForFunction(() => document.querySelector('.cv-show-count')?.textContent === '4 / 4');
  {
    const {p, m} = await sync();
    assert.equal(p.id, 'pfollow004');
    assert.equal(m.at, 3);
  }
  assert.deepEqual(errors, []);
});

test('one panel at a time, and the show closes follow without ending it', options, async t => {
  const {page, errors, button, follow, updates} = await open(t, '?mode=follow');
  const remoteButton = page.locator('[data-show-remote]');
  await remoteButton.click();
  await button.click();
  await page.waitForFunction(() => window.follow.opened.length === 1);
  assert.ok((await page.evaluate(() => window.remote.hidden)) >= 1, 'opening follow hides the remote window');
  await remoteButton.click();
  assert.ok((await follow()).hidden >= 1, 'showing the remote hides the follow window');
  const remoteHidden = await page.evaluate(() => window.remote.hidden);
  await button.click();
  assert.ok((await follow()).shown >= 1, 'pressing 함께 보기 QR shows the follow window again');
  assert.ok((await page.evaluate(() => window.remote.hidden)) > remoteHidden, 'and hides the remote window');
  assert.equal((await follow()).opened.length, 1, 'no second follow');
  // 호스트가 함께 보기를 끝냈다: 단추는 처음 모양, 더는 알리지 않는다.
  await page.evaluate(() => window.follow.ctx.onEnd());
  assert.match(await button.textContent(), /^함께 보기$/);
  assert.equal(await button.getAttribute('aria-pressed'), 'false');
  assert.equal(await button.evaluate(b => b.classList.contains('on')), false);
  const quiet = await updates();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.cv-show-count').textContent(), '2 / 4');
  assert.equal(await updates(), quiet, 'an ended follow hears nothing');
  // 다시 켜고 Esc 로 발표를 끝내면 함께 보기는 끝내지 않고 닫기만 한다.
  await button.click();
  await page.waitForFunction(() => window.follow.opened.length === 2);
  assert.match(await button.textContent(), /함께 보기 QR/);
  await page.locator('.cv-show').focus();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.follow.closed.length >= 1);
  assert.deepEqual((await follow()).closed.at(-1), {keep: true});
  assert.equal(await page.locator('.cv-show').count(), 0);
  assert.deepEqual(errors, []);
});

// 큰 QR 처럼 호스트 창이 화면을 잡고 있을 때(holding) 브라우저가 전체 화면을 풀면(Esc) 발표는 끝나지 않고 창 안에서 이어 간다.
// 잡고 있지 않으면 예전처럼 전체 화면이 풀릴 때 발표를 끝낸다.
test('leaving full screen while the follow window holds the screen keeps the show', options, async t => {
  const {page, errors, button, follow} = await open(t, '?mode=follow');
  await button.click();
  await page.waitForFunction(() => window.follow.opened.length === 1);
  // 브라우저가 전체 화면을 푼다: 발표가 정말 전체 화면이면 풀고, 아니면(전체 화면을 못 켠 브라우저) 푼 것처럼 알린다.
  const leaveFull = () => page.evaluate(async () => {
    if (document.fullscreenElement) { await document.exitFullscreen(); return 'real'; }
    document.querySelector('.cv-show').dataset.full = '1'; document.dispatchEvent(new Event('fullscreenchange')); return 'event';
  });
  await page.evaluate(() => { window.follow.holding = true; });
  await leaveFull();
  await page.waitForTimeout(200);
  assert.equal(await page.locator('.cv-show').count(), 1, 'the show goes on in the window');
  assert.equal(await page.locator('.cv-show').getAttribute('data-full'), '0');
  assert.deepEqual((await follow()).closed, []);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.cv-show-count').textContent(), '2 / 4');
  // 잡고 있지 않으면 끝낸다.
  await page.evaluate(() => { window.follow.holding = false; });
  await leaveFull();
  await page.locator('.cv-show').waitFor({state: 'detached'});
  assert.deepEqual((await follow()).closed.at(-1), {keep: true});
  assert.deepEqual(errors, []);
});

// 한 창이 늦게 열리는 동안 다른 단추를 누르면: 나중에 부른 창만 보이고, 늦게 열린 창은 숨은 채로 이어진다.
test('a remote that opens late stays hidden behind follow pressed meanwhile', options, async t => {
  const {page, errors, button} = await open(t, '?mode=follow&late=remote');
  await page.locator('[data-show-remote]').click();
  await page.waitForFunction(() => window.remote.opened === 1);
  await button.click();
  await page.waitForFunction(() => window.follow.opened.length === 1 && window.follow.visible);
  await page.evaluate(() => window.release());
  await page.waitForFunction(() => window.remote.hidden >= 1, null, {timeout: 3000}).catch(() => {});
  assert.deepEqual(await page.evaluate(() => ({remote: window.remote.visible, follow: window.follow.visible})), {remote: false, follow: true});
  assert.deepEqual(errors, []);
});

test('a follow that opens late stays hidden behind the remote pressed meanwhile', options, async t => {
  const {page, errors, button} = await open(t, '?mode=follow&late=follow');
  await button.click();
  await page.waitForFunction(() => window.follow.opened.length === 1);
  await page.locator('[data-show-remote]').click();
  await page.waitForFunction(() => window.remote.opened === 1 && window.remote.visible);
  await page.evaluate(() => window.release());
  await page.waitForFunction(() => window.follow.hidden >= 1, null, {timeout: 3000}).catch(() => {});
  assert.deepEqual(await page.evaluate(() => ({remote: window.remote.visible, follow: window.follow.visible})), {remote: true, follow: false});
  // 함께 보기는 이어진다: 단추는 켜진 모양이고, 다시 누르면 함께 보기 창이 보이고 리모컨 창이 숨는다.
  assert.match(await button.textContent(), /함께 보기 QR/);
  await button.click();
  assert.deepEqual(await page.evaluate(() => ({remote: window.remote.visible, follow: window.follow.visible})), {remote: false, follow: true});
  assert.deepEqual(errors, []);
});

test('a saved session reopens quietly when the show starts', options, async t => {
  const {page, errors, recordId, button, follow} = await open(t, '?mode=saved');
  await page.waitForFunction(() => window.follow.opened.length === 1);
  assert.equal((await page.evaluate(() => window.follow.opened))[0].quiet, true);
  assert.deepEqual((await follow()).asked, [recordId]);
  assert.match(await button.textContent(), /함께 보기 QR/);
  assert.deepEqual(errors, []);
});

test('a one-slide HTML deck reports its scene', options, async t => {
  const {page, errors, button} = await open(t, '?mode=follow&deck=1');
  await button.click();
  await page.waitForFunction(() => window.follow.opened.length === 1);
  await page.waitForFunction(() => window.follow.ctx.place().cue === 0);
  assert.deepEqual(await page.evaluate(() => window.follow.ctx.place()), {id: 'pfollowdeck1', still: false, steps: 0, cue: 0});
  const before = await page.evaluate(() => window.follow.updates);
  await page.locator('.cv-show').focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => window.follow.ctx.place().cue === 1);
  assert.ok(await page.evaluate(() => window.follow.updates) > before, 'a scene change is told');
  assert.deepEqual(errors, []);
});

// 바탕 영상을 저절로 트는 것은 Chromium 의 --autoplay-policy 값에 기대고, 시험 영상은 vp8 이다: WebKit 에는 그 값이 없고 vp8 을 못 틀 수 있다.
test('a waiting background film and a question panel: the show and the player land on the same place', {...options, skip: options.skip || (onWebkit && 'WebKit: no --autoplay-policy flag and the vp8 test film may not play')}, async t => {
  const {page, errors, count, button, sync, updates} = await open(t, '?mode=follow&more=1');
  await button.click();
  await page.waitForFunction(() => window.follow.opened.length === 1);
  // 바탕 영상이 첫 모습으로 기다린다(이 기기에서 틀 수 있다).
  await page.locator('.cv-show-film.wait').waitFor();
  // 자리를 재생기에 넣으면 재생기도 같은 자리가 된다(장은 id 와 at 로 맞춘다).
  const same = async (want) => {
    const {p, m} = await sync();
    assert.deepEqual(p, want);
    const {id, ...place} = p, {at, ...mark} = m;
    assert.deepEqual(mark, place, `the player marks ${JSON.stringify(p)}`);
    return p;
  };
  await same({id: 'pfollowfilm1', still: false, steps: 0});
  await page.locator('.cv-show').focus();
  // → : 기다리던 영상을 튼다(한 걸음). → : 눌러 나오는 글(두 걸음).
  let before = await updates();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.cv-show-film.wait').count(), 0, 'the film plays');
  assert.ok(await updates() > before, 'playing the film is told');
  await same({id: 'pfollowfilm1', still: false, steps: 1});
  await page.keyboard.press('ArrowRight');
  await same({id: 'pfollowfilm1', still: false, steps: 2});
  // 질문 판 장으로 갔다가 돌아오면 모든 요소가 나온 채로 열리고, 영상은 다시 기다린다. K 로 틀어도 한 걸음이다.
  await page.keyboard.press('ArrowRight');
  assert.equal(await count.textContent(), '2 / 3');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await count.textContent(), '1 / 3');
  await page.locator('.cv-show-film.wait').waitFor();
  await same({id: 'pfollowfilm1', still: true, steps: 0});
  before = await updates();
  await page.keyboard.press('k');
  assert.equal(await page.locator('.cv-show-film.wait').count(), 0, 'K plays the waiting film');
  assert.ok(await updates() > before, 'K is told too');
  await same({id: 'pfollowfilm1', still: true, steps: 1});
  // 질문 판: 덮개를 눌러 연다 → 판 안의 단추 · 글쇠로 넘긴다 → 닫는다. go() 를 거치지 않는 것도 지켜본다.
  await page.keyboard.press('ArrowRight');
  assert.equal(await count.textContent(), '2 / 3');
  await same({id: 'pfollowclue1', still: false, steps: 0});
  const panel = page.locator('.cv-show-stage [data-question-panel]:not([inert])');
  const told = async (fn) => { const n = await updates(); await fn(); await page.waitForFunction(k => window.follow.updates > k, n); };
  await told(() => page.locator('.cv-show-stage [data-effect-trigger=cluecard]').click());
  assert.equal(await panel.getAttribute('data-step'), '0');
  await same({id: 'pfollowclue1', still: false, steps: 0, panel: [0, 0]});
  await told(() => page.keyboard.press('ArrowRight'));      // 판에 초점이 있으면 판이 넘긴다
  await same({id: 'pfollowclue1', still: false, steps: 0, panel: [0, 1]});
  await told(() => panel.locator('[data-question-next]').click());
  await same({id: 'pfollowclue1', still: false, steps: 0, panel: [0, 2]});
  await told(() => page.keyboard.press('ArrowLeft'));
  await same({id: 'pfollowclue1', still: false, steps: 0, panel: [0, 1]});
  await told(() => panel.locator('[data-question-close]').click());
  assert.equal(await panel.count(), 0);
  await same({id: 'pfollowclue1', still: false, steps: 0});
  // 발표 막대의 → 로 판을 넘기는 길(go → stepOpenQuestion)도 같다.
  await told(() => page.locator('.cv-show-stage [data-effect-trigger=cluecard]').click());
  await page.locator('.cv-show').focus();
  await told(() => page.locator('.cv-show-bar').getByRole('button', {name: '다음 장', exact: true}).click());
  await same({id: 'pfollowclue1', still: false, steps: 0, panel: [0, 1]});
  assert.deepEqual(errors, []);
});

// 호스트가 보기 링크를 준비하는 동안(조종기의 ready() 가 false) 단추는 "함께 보기 준비 중"이고, 준비되면 "함께 보기 QR"이 된다.
test('the button says it is preparing until the host says the QR is ready', options, async t => {
  const {page, errors, button} = await open(t, '?mode=follow&preparing=1');
  await button.click();
  await page.waitForFunction(() => window.follow.opened.length === 1);
  await page.waitForFunction(() => document.querySelector('[data-show-follow]').textContent.trim() === '함께 보기 준비 중');
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  assert.equal(typeof await page.evaluate(() => typeof window.follow.ctx.onChange), 'string');
  assert.equal(await page.evaluate(() => typeof window.follow.ctx.onChange), 'function');
  await page.evaluate(() => { window.follow.ready = true; window.follow.ctx.onChange(); });
  assert.equal((await button.textContent()).trim(), '함께 보기 QR');
  // 끝난 뒤에 늦게 온 알림은 단추를 바꾸지 않는다.
  await page.evaluate(() => { window.follow.ctx.onEnd(); window.follow.ctx.onChange(); });
  assert.equal((await button.textContent()).trim(), '함께 보기');
  assert.deepEqual(errors, []);
});
