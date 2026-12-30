// 틀의 큰 글(브라우저): 흔한 제목으로 고쳐도 장 밖으로 나가거나 옆의 글을 덮지 않게 글자가 저절로 줄고, 짧게 고치면 원래 크기까지만 다시 커진다.
// 한글을 짜 맞추는 중에도 커서가 그대로이고, 실행 취소 한 번에 글과 크기가 함께 돌아온다. 사람이 크기를 바꾸면 그 크기를 따른다.
// 틀을 바꾸며 옮긴 제목과 찾아 바꾸기에도 같은 규칙이 먹는다. MINICAN_PLAYWRIGHT_PATH 가 없으면 건너뛴다. 캡처는 NEXT_SHOT=<경로 앞부분> 을 줄 때만 남긴다.
import {openTool, pickPage} from './open-tool.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const shot = (page, name) => process.env.NEXT_SHOT ? page.screenshot({path: `${process.env.NEXT_SHOT}-${name}.png`}) : null;
const TITLES = ['가을 체육대회', '학부모 총회 안내', '도형의 넓이와 부피'];
// 틀마다 한 장씩 담은 자료를 만들어 연다
const fixture = (ratio, ids) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,getDesign,setStorageName} from '/app/store.js';import {setupApp} from '/app/setup.js';import {layoutItems,layoutList,settings} from '/src/model.js';
setStorageName('title-fit');for(const k of ['home','editor','news-0.45'])localStorage.setItem('onbatang-tour-seen-v1:'+k,'1');
const ids=${JSON.stringify(ids)};
if(!sessionStorage.made){setupApp('${ratio}');const r=newRecord('${ratio}');r.name='제목 맞추기';r.slides=[];
for(const [n,id] of ids.entries()){await settings().readyLayout?.(layoutItems(id));r.slides.push({id:'pfit0000000'+String(n).padStart(2,'0'),bg:layoutList().find(l=>l.id===id).bg,items:layoutItems(id).map((it,i)=>({...it,id:'efit'+String(n).padStart(3,'0')+String(i).padStart(4,'0')}))});}
await putDesign(r);sessionStorage.made=r.id;location.reload();}
else{window.readSaved=()=>getDesign(sessionStorage.made);await startMinican({storage:'title-fit'});window.ready=true;}
</script>`;

async function setup(t, ratio, ids, viewport = {width: 1280, height: 820}) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html'); return res.end(fixture(ratio, ids)); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const origin = `http://127.0.0.1:${server.address().port}`, context = await browser.newContext({viewport, reducedMotion: 'reduce'});
  await context.route('**/*', route => /^https?:/.test(route.request().url()) && !route.request().url().startsWith(origin + '/') ? route.abort() : route.continue());
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(origin + '/fixture.html');
  await page.waitForFunction(() => window.ready).catch(e => { throw Error(`${e.message} ${errors}`); });
  await page.locator('.cv-list .cv-item').first().click();
  await page.locator('.cv-canvas .fe-stage .fi-text').first().waitFor();
  return {page, errors, context};
}
// 제목(가장 큰 글)의 자리와 크기, 장 밖으로 나갔는지, 어느 글을 덮는지. 글줄은 글자 높이만큼만 본다.
const look = page => page.evaluate(() => {
  const stage = document.querySelector('.cv-canvas .fe-stage .fe-card, .cv-canvas .fe-card'), box = stage.getBoundingClientRect(), nodes = [...stage.querySelectorAll('.fi-text')];
  const lines = node => {
    const range = document.createRange(), size = parseFloat(getComputedStyle(node).fontSize), out = [];
    // 줄 끝의 빈칸은 장 밖으로 나가도 보이지 않는다: 낱말마다 잰다
    const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let at = walk.nextNode(); at; at = walk.nextNode()) for (const hit of at.data.matchAll(/\S+/g)) {
      range.setStart(at, hit.index); range.setEnd(at, hit.index + hit[0].length);
      for (const r of range.getClientRects()) { const mid = (r.top + r.bottom) / 2; out.push({l: r.left, r: r.right, t: mid - size * .4, b: mid + size * .4}); }
    }
    return out;
  };
  window.titleAt ??= nodes.indexOf(nodes.filter(n => n.textContent.trim().length > 3).sort((a, b) => parseFloat(getComputedStyle(b).fontSize) - parseFloat(getComputedStyle(a).fontSize))[0]);
  const title = nodes[window.titleAt], mine = lines(title);
  return {
    text: title.innerText, size: Math.round(parseFloat(title.style.fontSize) * 1000) / 1000, x: mine[0].l + 4, y: (mine[0].t + mine[0].b) / 2,
    lines: mine.map(a => [a.l - box.left, a.r - box.left, a.t - box.top, a.b - box.top].map(Math.round).join(' ')), box: [box.width, box.height], out: mine.some(a => a.l < box.left - 1 || a.r > box.right + 1 || a.t < box.top - 1 || a.b > box.bottom + 1),
    covers: nodes.filter((n, i) => i !== window.titleAt && lines(n).some(b => mine.some(a => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t))).map(n => n.textContent.slice(0, 12)),
  };
});
const edit = async (page, words) => {
  const at = await look(page);
  await page.mouse.dblclick(at.x, at.y);
  await page.locator('.cv-canvas .fi-text.editing').waitFor();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(words);
};
const saved = page => page.evaluate(async () => (await window.readSaved()).slides);

async function everyTitle(t, ratio, ids) {
  const {page, errors} = await setup(t, ratio, ids), wrong = [];
  for (const [n, id] of ids.entries()) {
    if (n) await pickPage(page, `.cv-slide-list .cv-slide:not(.add) >> nth=${n}`);
    await page.evaluate(() => { delete window.titleAt; });
    await page.waitForTimeout(150);
    const was = await look(page);
    for (const words of TITLES) {
      await edit(page, words);
      await page.keyboard.press('Escape');
      const now = await look(page);
      assert.equal(now.text, words, id);
      const fresh = now.covers.filter(k => !was.covers.includes(k));
      if ((now.out && !was.out) || fresh.length || now.size > was.size) wrong.push(`${id} “${words}” ${was.size} → ${now.size}${now.out ? ' 장 밖' : ''}${fresh.length ? ' 덮음: ' + fresh.join(', ') : ''}`);
    }
    if (n === 0) await shot(page, `${ratio.replace(':', 'x')}-title`);
    // 짧게 고치면 원래 크기로 돌아온다(시험에서는 틀의 글꼴 대신 더 넓은 기본 글꼴로 보여 한 글자로 본다)
    await edit(page, '봄');
    await page.keyboard.press('Escape');
    assert.equal((await look(page)).size, was.size, `${id}: a short title is as big as before`);
  }
  assert.deepEqual(wrong, []);
  assert.deepEqual(errors, []);
}

test('그림이 있는 여덟 벌의 표지와 기본 틀, 주제 테마: 흔한 제목이 장 안에 들고 날짜를 덮지 않는다', options, async t => {
  await everyTitle(t, '16:9', ['deck-sea-cover', 'deck-solid-cover', 'deck-meal-cover', 'deck-share-cover', 'deck-field-cover', 'deck-parents-cover', 'deck-farewell-cover', 'deck-history-cover', 'cover', 'band', 'tbook', 'tearth']);
});

test('포스터에서도 같다', options, async t => {
  await everyTitle(t, '4:5', ['print-poster-science', 'print-poster-friends', 'studio-poster-cover', 'deck-sea-cover']);
});
test('현수막의 긴 한 줄도 양옆으로 나가지 않는다', options, async t => {
  await everyTitle(t, '500:90', ['print-banner-entrance', 'print-banner-sports', 'print-banner-award']);
});

test('한글을 짜 맞추는 중에도 커서가 그대로이고, 실행 취소 한 번에 글과 크기가 함께 돌아온다', options, async t => {
  const {page, errors, context} = await setup(t, '16:9', ['deck-sea-cover', 'band']);
  const cdp = await context.newCDPSession(page), was = await look(page);
  await page.mouse.dblclick(was.x, was.y);
  await page.locator('.cv-canvas .fi-text.editing').waitFor();
  await page.keyboard.press('Control+a');
  // 자모를 하나씩 짜 맞춘다: 글자가 끊기지 않고 커서는 늘 쓴 글의 끝에 있다
  const caret = () => page.evaluate(() => { const s = getSelection(), node = document.querySelector('.fi-text.editing'), r = document.createRange(); r.selectNodeContents(node); r.setEnd(s.focusNode, s.focusOffset); return [node.innerText, r.toString().length, parseFloat(node.style.fontSize)]; });
  let written = '';
  const sizes = [];
  for (const [last, ...steps] of [['학', 'ㅎ', '하', '학'], ['부', 'ㅂ', '부'], ['모', 'ㅁ', '모'], [' '], ['총', 'ㅊ', '초', '총'], ['회', 'ㅎ', '호', '회'], [' '], ['안', 'ㅇ', '아', '안'], ['내', 'ㄴ', '내']]) {
    for (const part of steps) {
      await cdp.send('Input.imeSetComposition', {text: part, selectionStart: part.length, selectionEnd: part.length});
      const [text, at, size] = await caret();
      assert.equal(text, written + part); assert.equal(at, text.length); sizes.push(size);
    }
    await cdp.send('Input.insertText', {text: last});
    written += last;
    const [text, at] = await caret();
    assert.equal(text.replace(/\u00a0/g, ' '), written); assert.equal(at, text.length);
  }
  assert.equal(sizes[0], was.size, 'a single letter is as big as the template');
  assert.ok(sizes.at(-1) < was.size, 'the size follows while the letters are put together');
  // 쓰는 동안 도구 막대의 숫자도 따라온다
  assert.equal(Number(await page.locator('.fe-size .fe-num').textContent()), Math.round((await look(page)).size * 10) / 10);
  await shot(page, 'typing');
  await page.keyboard.press('Escape');
  const typed = await look(page);
  assert.equal(typed.text, '학부모 총회 안내'); assert.equal(typed.out, false, JSON.stringify(typed)); assert.deepEqual(typed.covers, []);
  await page.locator('.fe-tb.undo').first().click();
  const back = await look(page);
  assert.deepEqual([back.text, back.size], [was.text, was.size]);
  await page.locator('.fe-tb.redo').first().click();
  assert.deepEqual([(await look(page)).text, (await look(page)).size], [typed.text, typed.size]);

  // 사람이 크기를 바꾸면 그 뒤로는 그 크기다
  await page.mouse.click(typed.x, typed.y);
  await page.locator('.fe-tb.bigger').click();
  const mine = (await look(page)).size;
  assert.ok(mine > typed.size);
  for (const words of ['가을', '도형의 넓이와 부피를 함께 재어 봐요']) {
    await edit(page, words); await page.keyboard.press('Escape');
    assert.equal((await look(page)).size, mine, words);
  }
  assert.deepEqual(errors, []);
});

test('틀을 바꾸며 옮긴 제목, 굵게 바꾼 글, 찾아 바꾸기도 자리에 맞는다', options, async t => {
  const {page, errors} = await setup(t, '16:9', ['cover', 'deck-share-cover']);
  await edit(page, '도형의 넓이와 부피');
  await page.keyboard.press('Escape');
  await openTool(page, 'layout');
  await page.locator('[data-template-picker]').click();
  const picker = page.locator('dialog.fe-template-picker');
  await picker.waitFor();
  await picker.locator('.fe-template-search').fill('얕은 바다');
  await picker.locator('.fe-picker-tile[data-layout^="deck-sea"]').first().click();
  // 크게 보기에서도 바꾼 뒤와 같은 모습이다
  const big = await picker.locator('.fe-picker-big .fi-text', {hasText: '도형의 넓이와 부피'}).evaluate(n => parseFloat(n.style.fontSize));
  await picker.locator('.fe-picker-apply').click();
  await page.waitForFunction(() => document.querySelectorAll('.cv-canvas .fe-stage img').length > 0);
  await page.evaluate(() => { delete window.titleAt; });
  await page.waitForTimeout(400);
  const carried = await look(page);
  assert.equal(carried.text, '도형의 넓이와 부피'); assert.equal(carried.out, false, JSON.stringify(carried)); assert.deepEqual(carried.covers, []);
  assert.ok(Math.abs(big - carried.size) < carried.size * .1, `${big} ${carried.size}`);
  await shot(page, 'carried');
  // 열지 않은 장의 제목도 찾아 바꾸기 뒤에 자리에 맞는다
  const before = (await saved(page))[1].items.find(it => it.text === '수업 나눔 날');
  const canvas = await page.locator('.cv-canvas').boundingBox(), card = await page.locator('.cv-canvas .fe-stage').boundingBox();
  await page.mouse.click((canvas.x + card.x) / 2, card.y + card.height / 2, {button: 'right'});
  await page.locator('.fe-menu .fe-mi', {hasText: '찾아 바꾸기'}).first().click();
  const box = page.locator('.cv-find-box');
  await box.locator('input[aria-label="찾을 글"]').fill('수업 나눔 날');
  await box.locator('input[aria-label="바꿀 글"]').fill('5학년 2반 과학 수업 나눔 날');
  await box.getByRole('button', {name: '모두 바꾸기'}).click();
  await box.locator('input[aria-label="바꿀 글"]').press('Escape');
  let after;
  for (let end = Date.now() + 9000; Date.now() < end && !after; await page.waitForTimeout(200)) after = (await saved(page))[1].items.find(it => /5학년 2반 과학 수업/.test(it.text || ''));
  assert.ok(after?.size < before.size, JSON.stringify(after));
  assert.deepEqual(errors, []);
});
