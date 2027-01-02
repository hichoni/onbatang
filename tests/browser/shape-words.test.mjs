// 도형 안에 글 쓰기, 목록, 쪽 번호, 링크: 꾸미는 화면에서 만들고 발표와 내려받은 HTML 수업에서 눌러 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {extname, join, resolve, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp'};
const fixture = (slides, more) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,getDesign,setStorageName} from '/app/store.js';import {markTourSeen,NEWS_KEY} from '/app/tour.js';
setStorageName('shape-words-test');for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
${more || `const r=newRecord('16:9');r.name='확인';r.slides=${JSON.stringify(slides)};await putDesign(r);window.saved=async()=>(await getDesign(r.id)).slides;`}
await startMinican({storage:'shape-words-test'});window.ready=true;
</script>`;

async function open(t, slides, viewport = {width: 1400, height: 900}, more = '') {
  const html = fixture(slides, more);
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path === '/t.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', TYPES[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = process.env.MINICAN_BROWSER === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  const context = await browser.newContext({viewport, reducedMotion: 'reduce', acceptDownloads: true}), page = await context.newPage(), errors = [];
  await context.route(/^https:\/\/example\.com\//, route => route.fulfill({contentType: 'text/html', body: 'ok'}));
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/t.html`);
  await page.waitForFunction(() => window.ready);
  await page.locator('.cv-deck .cv-item-open, .cv-item .cv-thumb').first().click();
  const stage = page.locator('.cv-canvas .fe-stage');
  await stage.waitFor(); await page.locator('.fe-stage .fi').first().waitFor();
  const at = async (x, y) => { const b = await stage.boundingBox(); return [b.x + b.width * x / 100, b.y + b.height * y / 100]; };
  return {page, context, errors, at, slide: n => page.locator('.cv-slide').nth(n).click()};
}
/** 저장된 장들이 조건에 맞을 때까지 기다렸다가 돌려준다. */
async function until(page, check, say) {
  for (let k = 0; k < 60; k++) { const slides = await page.evaluate(() => window.saved()); if (check(slides)) return slides; await page.waitForTimeout(100); }
  assert.fail(`${say}: ${JSON.stringify(await page.evaluate(() => window.saved())).slice(0, 900)}`);
}
const free = async page => { await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); };
const words = (id, text, more = {}) => ({id, t: 'text', text, x: 50, y: 20, w: 80, size: 6, align: 'c', ...more});
const button = (id, text, x, go) => ({id, t: 'text', text, x, y: 60, w: 24, h: 22, size: 4, align: 'c', valign: 'middle', shape: 'round', color: '#ffffff', bgc: '#3b4cca', bold: true, ...(go ? {go} : {})});

test('도형을 두 번 눌러 글을 쓰고, 넘치면 글자가 줄고, 모두 지우면 도형으로 돌아온다', options, async t => {
  const {page, errors, at} = await open(t, [{id: 'pshape000001', items: [
    {id: 'eshape000001', t: 'shape', shape: 'round', x: 25, y: 30, w: 30, h: 26, color: '#1c7ed6'},
    {id: 'eshape000002', t: 'shape', shape: 'circle', x: 75, y: 30, w: 20, h: 35.5, color: '#ffffff', hollow: true, line: .5, lc: '#e03131'},
    {id: 'eshape000003', t: 'shape', shape: 'line', x: 50, y: 92, w: 60, h: 2, color: '#1d2433'}]}]);
  await page.mouse.dblclick(...await at(25, 30));
  await page.locator('.fe-stage .fi.editing.in-shape').waitFor();
  await page.keyboard.type('우리 반 약속');
  const short = (await until(page, s => s[0].items[0].text === '우리 반 약속', '도형 글'))[0].items[0];
  assert.deepEqual([short.t, short.shape, short.bgc, short.w, short.h], ['text', 'round', '#1c7ed6', 30, 26]);
  await page.keyboard.type(' 서로 돕고 함께 배우며 즐겁게 지내는 우리 반이 되기 위해 지킬 약속을 정해요. 먼저 인사하고 차례를 지켜요.');
  await free(page);
  const long = (await until(page, s => s[0].items[0].text.endsWith('지켜요.'), '긴 글'))[0].items[0];
  assert.ok(long.size < short.size, '넘치는 글은 줄어든다'); assert.deepEqual([long.w, long.h], [30, 26], '도형의 크기는 그대로');
  const inside = await page.evaluate(() => { const node = document.querySelector('.fe-stage .fi.in-shape'), a = node.getBoundingClientRect(), b = node.querySelector('.fi-words').getBoundingClientRect(); return b.top >= a.top - 1 && b.bottom <= a.bottom + 1; });
  assert.ok(inside, '글이 도형 밖으로 나가지 않는다');
  // 속이 빈 동그라미: 테두리를 그대로 두고 글을 쓴다
  await page.mouse.dblclick(...await at(75, 30)); await page.locator('.fe-stage .fi.editing').waitFor(); await page.keyboard.type('최고'); await free(page);
  const ring = (await until(page, s => s[0].items[1].text === '최고', '속 빈 도형'))[0].items[1]; assert.deepEqual([ring.bgc || '', ring.lc, ring.line], ['', '#e03131', .5]);
  // 선에는 글을 쓰지 않는다
  await page.mouse.dblclick(...await at(50, 92)); assert.equal(await page.locator('.fe-stage .fi.editing').count(), 0); await free(page);
  // 글을 모두 지우면 다시 도형이고, 되돌리면 글이 돌아온다
  await page.mouse.dblclick(...await at(75, 30)); await page.locator('.fe-stage .fi.editing').waitFor(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await free(page);
  const back = (await until(page, s => s[0].items[1].t === 'shape', '도형으로 돌아오기'))[0].items[1]; assert.deepEqual([back.shape, back.hollow, back.lc], ['circle', true, '#e03131']);
  await page.keyboard.press('Control+z'); await until(page, s => s[0].items[1].text === '최고', '되돌리기');
  assert.deepEqual(errors, []);
});

test('- 로 목록을 시작하고, Enter 와 Tab 으로 이어 쓰고, 번호로 바꾼다', options, async t => {
  const {page, errors, at} = await open(t, [{id: 'plists000001', items: [words('etext0000001', '준비물', {x: 30, y: 40, w: 36, size: 3, align: 'l'}), words('etext0000002', '첫째\n둘째\n셋째', {x: 75, y: 60, w: 30, size: 3})]}]);
  await page.mouse.dblclick(...await at(16, 40)); await page.locator('.fe-stage .fi.editing').waitFor(); await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter'); await page.keyboard.type('- 연필'); await page.keyboard.press('Enter'); await page.keyboard.type('지우개'); await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await page.keyboard.type('말랑한 것'); await page.keyboard.press('Enter'); await page.keyboard.press('Shift+Tab'); await page.keyboard.type('자');
  await free(page);
  const made = (await until(page, s => /자$/.test(s[0].items[0].text), '목록'))[0].items[0];
  assert.equal(made.text, '준비물\n• 연필\n• 지우개\n\u2003◦ 말랑한 것\n• 자'); assert.equal(made.list, true);
  // 둘째 줄부터의 첫 글자가 머리표 뒤에서 시작한다
  const starts = await page.evaluate(() => [...document.querySelectorAll('.fe-stage .fi')][0].querySelectorAll('.fi-li').length); assert.equal(starts, 4);
  // 목록 단추로 번호를 단다(글 전체), 다시 누르면 푼다
  await page.mouse.click(...await at(75, 60)); await page.locator('.fe-bar button[aria-label="목록"]').first().click(); await page.locator('[data-list="num"]').click();
  await until(page, s => s[0].items[1].text === '1. 첫째\n2. 둘째\n3. 셋째', '번호 목록');
  await page.locator('[data-list="off"]').click(); const off = (await until(page, s => s[0].items[1].text === '첫째\n둘째\n셋째', '목록 풀기'))[0].items[1]; assert.equal('list' in off, false);
  assert.deepEqual(errors, []);
});

test('쪽 번호를 모든 장에 넣으면 장을 더하고 옮기고 숨길 때 번호가 따라 바뀐다', options, async t => {
  const {page, errors, slide} = await open(t, [1, 2, 3, 4].map(k => ({id: `ppage000000${k}`, items: [words(`etitle00000${k}`, `${k}번째 이야기`)]})));
  const marks = slides => slides.map(s => s.items.filter(it => it.foot).map(it => it.text).join('|'));
  await page.locator('[data-tool-group="design"]').click(); await page.locator('[data-deck-style]').click(); await page.locator('.cv-style-box').waitFor();
  await page.locator('[data-mark-number]').check(); await page.locator('[data-mark-kind="nt"]').click();
  await page.locator('[data-mark-text]').check(); await page.locator('[data-mark-words]').fill('우리초 3학년 2반');
  await page.locator('[data-mark-skip]').check(); await page.locator('[data-mark-zero]').check();
  await page.waitForFunction(() => /4장 가운데 3장이 바뀌어요/.test(document.querySelector('.cv-style-status').textContent));
  await page.locator('[data-style-apply=all]').click(); await page.locator('.cv-style-box').waitFor({state: 'detached'});
  const line = (...list) => list.map(n => n && `${n}|우리초 3학년 2반`), same = want => slides => JSON.stringify(marks(slides)) === JSON.stringify(want);
  await until(page, same(line('', '1 / 3', '2 / 3', '3 / 3')), '넣기');
  await slide(1); await page.locator('.cv-slide.add').click(); await until(page, same(line('', '1 / 4', '2 / 4', '3 / 4', '4 / 4')), '새 장');
  await page.keyboard.press('Control+z'); await until(page, same(line('', '1 / 3', '2 / 3', '3 / 3')), '되돌리기');
  // 둘째 장을 숨기면 그 뒤의 번호가 당겨지고, 지금 보는 장의 화면도 바뀐다
  await slide(2); await page.locator('.cv-slide').nth(1).click({button: 'right'}); await page.getByText('발표에서 숨기기').or(page.getByText('발표에서 건너뛰기')).first().click();
  await until(page, slides => slides[1].hidden === true && marks(slides)[2].startsWith('1 / 2') && marks(slides)[3].startsWith('2 / 2'), '숨기기');
  // 번호를 손으로 고치면 그 글은 더 세지 않는다
  await slide(3); const mine = page.locator('.fe-stage .fi', {hasText: '2 / 2'}); await mine.dblclick(); await page.keyboard.press('Control+A'); await page.keyboard.type('끝'); await free(page);
  await until(page, slides => slides[3].items.some(it => it.text === '끝' && !it.foot), '손으로 고치기');
  // 다시 열면 놓아 둔 모양이 골라져 있고, 끄면 모두 빠진다
  await page.locator('[data-tool-group="design"]').click().catch(() => {}); await page.locator('[data-deck-style]').waitFor(); await page.locator('[data-deck-style]').click();
  assert.equal(await page.locator('[data-mark-number]').isChecked(), true); assert.equal(await page.locator('[data-mark-words]').inputValue(), '우리초 3학년 2반'); assert.equal(await page.locator('[data-mark-zero]').isChecked(), true);
  await page.locator('[data-mark-number]').uncheck(); await page.locator('[data-mark-text]').uncheck(); await page.locator('[data-style-apply=all]:not([disabled])').click(); await page.locator('.cv-style-box').waitFor({state: 'detached'});
  await until(page, slides => marks(slides).every(m => !m), '모두 빼기');
  assert.deepEqual(errors, []);
});

test('링크를 걸면 발표에서 그 장과 주소로 가고, 내려받은 HTML 수업에서도 눌린다', options, async t => {
  const {page, context, errors, slide} = await open(t, [
    {id: 'pmenu000001', items: [words('etitle000001', '골라서 가기'), button('ebutton00001', '퀴즈', 20), button('ebutton00002', '정리', 50), button('ebutton00003', '누리집', 80)]},
    {id: 'pquiz000001', items: [words('etitle000002', '퀴즈 장'), button('ebutton00004', '돌아가기', 50)]},
    {id: 'phide000001', hidden: true, items: [words('etitle000003', '숨긴 장')]},
    {id: 'plast000001', items: [words('etitle000004', '정리 장'), button('ebutton00005', '다음', 30, '#next'), button('ebutton00006', '숨긴 곳', 70, '#phide000001')]}]);
  const pick = async text => { await free(page); await page.locator('.fe-stage .fi', {hasText: text}).click(); await page.keyboard.press('Control+k'); await page.locator('.fe-go').waitFor(); };
  await pick('퀴즈'); assert.deepEqual(await page.locator('[data-go-page] option').allInnerTexts(), ['장 고르기', '2. 퀴즈 장', '3. 숨긴 장 (숨긴 장)', '4. 정리 장']);
  await page.locator('[data-go-page]').selectOption('#pquiz000001');
  await pick('정리'); await page.locator('[data-go="last"]').click();
  await pick('누리집'); await page.locator('[data-go-address]').fill('우리 학교'); await page.locator('[data-go-save]').click(); assert.match(await page.locator('.fe-go [role=status]').innerText(), /알아볼 수 없어요/);
  await page.locator('[data-go-address]').fill('example.com/school'); await page.keyboard.press('Enter');
  await slide(1); await page.waitForTimeout(200); await pick('돌아가기'); await page.locator('[data-go="back"]').click();
  await until(page, s => JSON.stringify(s.slice(0, 2).map(p => p.items.map(it => it.go || ''))) === JSON.stringify([['', '#pquiz000001', '#last', 'https://example.com/school'], ['', '#back']]), '링크 저장');
  await free(page); await slide(0); await page.waitForTimeout(200);
  // 꾸미는 화면에서는 눌리지 않는다
  assert.equal(await page.locator('.fe-stage .go-live').count(), 0);
  const show = () => page.locator('.cv-show'), card = () => page.locator('.cv-show-stage .fe-card').last(), press = text => card().locator('.go-live', {hasText: text}).click(), sees = text => card().getByText(text, {exact: true}).waitFor();
  const present = async () => { await page.getByRole('button', {name: /발표/}).first().click(); await sees('골라서 가기'); };
  await present();
  await press('퀴즈'); await sees('퀴즈 장'); await press('돌아가기'); await sees('골라서 가기');
  const [site] = await Promise.all([context.waitForEvent('page'), press('누리집')]); assert.equal(site.url() === 'about:blank' ? (await site.waitForURL(/example/), site.url()) : site.url(), 'https://example.com/school'); await site.close(); assert.equal(await show().count(), 1, '새 창을 열어도 발표가 이어진다');
  await card().locator('.go-live', {hasText: '정리'}).focus(); await page.keyboard.press('Enter'); await sees('정리 장');
  // 마지막 장의 '다음 장'과 숨긴 장으로 가는 링크는 눌리지 않는다
  assert.equal(await card().locator('.go-live').count(), 0);
  await page.keyboard.press('Escape'); if (await show().count()) await page.keyboard.press('Escape'); await show().waitFor({state: 'detached'});
  // HTML 수업 파일
  const html = await page.evaluate(async () => {
    const {designToBlob} = await import('/src/export.js'), {createHtmlLesson} = await import('/app/html-lesson.js'), pages = [];
    for (const s of (await window.saved()).filter(p => !p.hidden)) { const {blob, links} = await designToBlob(s, {width: 640, aspect: 16 / 9, type: 'image/png', withEffects: true}), image = await new Promise(yes => { const r = new FileReader(); r.onload = () => yes(r.result); r.readAsDataURL(blob); }); pages.push({id: s.id, image, aspect: 16 / 9, ...(links ? {links} : {})}); }
    return (await createHtmlLesson({title: '링크', pages, target: {kind: 'document', id: 'd123456789'}})).text();
  });
  const dir = await mkdtemp(join(tmpdir(), 'onba-go-')); t.after(() => rm(dir, {recursive: true, force: true}));
  await writeFile(join(dir, 'lesson.html'), html);
  const lesson = await context.newPage(), wrong = []; lesson.setDefaultTimeout(15000); lesson.on('pageerror', e => wrong.push(e.message)); await lesson.goto(pathToFileURL(join(dir, 'lesson.html')).href);
  await lesson.locator('.lesson-link').nth(2).waitFor(); await lesson.getByRole('button', {name: '퀴즈, 2쪽으로'}).click(); await lesson.getByText('2 / 3쪽').waitFor();
  await lesson.getByRole('button', {name: '돌아가기, 1쪽으로'}).click(); await lesson.getByText('1 / 3쪽').waitFor();
  const [out] = await Promise.all([context.waitForEvent('page'), lesson.getByRole('button', {name: /누리집/}).click()]); await out.close();
  assert.deepEqual([...errors, ...wrong], []);
});

test('좁은 화면에서 Ctrl+K 를 누르면 접혀 있던 속성 칸이 펴지고, 장은 제목으로 고른다', options, async t => {
  const {page, errors} = await open(t, [
    {id: 'pmenu000001', items: [words('etitle000001', '차례'), button('ebutton00001', '가기', 50)]},
    {id: 'pquiz000001', items: [{...button('ebadge00001', '1', 12), y: 12, w: 10, h: 12}, words('etitle000002', '첫째 이야기')]}]);
  await page.setViewportSize({width: 860, height: 940}); await free(page); await page.locator('.fe-stage .fi', {hasText: '가기'}).click();
  assert.equal(await page.locator('.cv-properties').isVisible(), false);
  await page.keyboard.press('Control+k'); await page.locator('.fe-go').waitFor({state: 'visible'});
  assert.deepEqual(await page.locator('[data-go-page] option').allInnerTexts(), ['장 고르기', '2. 첫째 이야기']);
  await page.keyboard.press('Escape'); await page.locator('.fe-go').waitFor({state: 'detached'});          // 한 번에 한 단계: 링크 칸 먼저
  await page.keyboard.press('Escape'); await page.locator('.cv-properties').waitFor({state: 'hidden'});    // 그다음 서랍
  assert.deepEqual(errors, []);
});

test('가려져 보이지 않는 링크는 눌리지 않고, 링크를 두 번 눌러도 고른 장에 머문다', options, async t => {
  const cover = (id, more) => ({id, t: 'shape', shape: 'rect', x: 50, y: 60, w: 40, h: 40, color: '#e8590c', ...more});
  const {page, errors} = await open(t, [
    {id: 'pcover00001', items: [words('etitle000001', '가림판'), button('ebutton00001', '정답 보기', 50, '#pquiz000001'), cover('ecover00001', {ex: 'fade'})]},
    {id: 'pmenu000001', items: [words('etitle000002', '차례'), button('ebutton00002', '퀴즈로', 50, '#pquiz000001'), cover('ebadge00001', {x: 60, y: 52, w: 6, h: 8})]},
    {id: 'pmiddle0001', items: [words('etitle000003', '가운데 장')]},
    {id: 'pquiz000001', items: [words('etitle000004', '퀴즈 장'), button('ebutton00003', '돌아가기', 50, '#back')]},
    {id: 'plast000001', items: [words('etitle000005', '끝 장')]}]);
  const count = () => page.locator('.cv-show-count').innerText(), on = async say => { await page.waitForTimeout(700); assert.match(await count(), say); };
  await page.getByRole('button', {name: /발표/}).first().click(); await page.locator('.cv-show-stage .fe-card').first().waitFor();
  const b = await page.locator('.cv-show-stage').boundingBox(), at = [b.x + b.width * 0.5, b.y + b.height * 0.6];
  await page.mouse.click(...at); await on(/^1 \/ 5/);                                   // 가림판만 사라진다
  await page.mouse.click(...at); await on(/^4 \/ 5/);                                   // 드러난 링크는 눌린다
  await page.keyboard.press('Home'); await on(/^1 \/ 5/); await page.keyboard.press('ArrowRight'); await on(/^2 \/ 5/);      // 다시 온 장의 가림판은 걷혀 있다
  await page.mouse.dblclick(b.x + b.width * 0.6, b.y + b.height * 0.52, {delay: 30}); await on(/^4 \/ 5/);      // 링크 위에 얹은 작은 조각을 눌러도 간다
  await page.mouse.dblclick(...at, {delay: 30}); await on(/^2 \/ 5/);
  assert.deepEqual(errors, []);
});

test('가운데에 퀴즈 장을 넣으면 뒤 장의 쪽 번호가 밀린다', options, async t => {
  const four = `const {placeMarks}=await import('/app/page-marks.js');const r=newRecord('16:9');r.name='확인';r.slides=placeMarks([1,2,3,4].map(n=>({id:'ppage000000'+n,bg:'#ffffff',items:[{id:'etitle00000'+n,t:'text',text:'제목 '+n,x:50,y:30,w:80,size:6,align:'c'}]})),{number:'nt',aspect:16/9}).slides;await putDesign(r);window.saved=async()=>(await getDesign(r.id)).slides;`;
  const {page, errors, slide} = await open(t, null, undefined, four);
  await slide(1); await page.locator('.cv-tray-menu summary').click(); await page.locator('[data-add-quiz]').click(); await page.locator('.quiz-setup').waitFor();
  await page.fill('[data-quiz-question]', '식물이 자라는 데 꼭 필요한 것은?');
  const inputs = page.locator('.quiz-setup-choice input[type=text]'); for (let i = 0; i < await inputs.count(); i++) await inputs.nth(i).fill(`보기 ${i + 1}`);
  await page.locator('.quiz-setup-choice input[type=radio]').nth(1).check(); await page.locator('[data-quiz-apply]').click();
  await until(page, s => s.map(p => p.activity ? '퀴즈' : p.items.filter(it => it.foot).map(it => it.text).join()).join('|') === '1 / 5|2 / 5|퀴즈|4 / 5|5 / 5', '밀린 번호');
  assert.deepEqual(errors, []);
});

test('날짜로 시작하는 줄은 목록으로 바꿔도 날짜가 남고, Esc 뒤의 목록 단추는 글 전체에 듣는다', options, async t => {
  const days = '3. 2.(월) 입학식\n3. 5.(목) 학부모 총회\n4. 8.(수) 과학 행사', {page, errors, at} = await open(t, [{id: 'pdays000001', items: [words('edays0000001', days, {size: 3, w: 60, align: 'l'}), words('elines000001', '첫 줄\n둘째 줄\n셋째 줄', {size: 3, y: 65, w: 60, align: 'l'})]}]);
  const list = async kind => { const pick = page.locator(`[data-list="${kind}"]`); if (!await pick.count()) await page.locator('.fe-bar button[aria-label="목록"]').first().click(); await pick.click(); }, text = n => s => s[0].items[n].text.replace(/\u200b/g, '');
  await page.mouse.dblclick(...await at(30, 20)); await page.keyboard.press('Control+End'); await page.keyboard.press('Enter'); await page.keyboard.type('- 실내화'); await free(page);
  await until(page, s => text(0)(s) === `${days}\n• 실내화`, '날짜 밑의 목록');
  await page.mouse.dblclick(...await at(30, 65)); await page.keyboard.press('Control+End'); await list('dot'); await until(page, s => text(1)(s) === '첫 줄\n둘째 줄\n• 셋째 줄', '한 줄만');
  await page.keyboard.press('Escape'); await list('num'); await until(page, s => text(1)(s) === '1. 첫 줄\n2. 둘째 줄\n3. 셋째 줄', '글 전체');
  assert.deepEqual(errors, []);
});

// 나눠 담은 PPT(여러 파트): 쪽 번호는 전체 차례로 세고, 앞 파트에 장을 더하면 아직 열지 않은 파트의 번호도 목록과 발표에서 맞는다.
test('여러 파트로 된 자료에서는 쪽 번호를 전체 차례로 센다', options, async t => {
  const parts = `const {migrateRecord}=await import('/app/designs.js'),{placeMarks}=await import('/app/page-marks.js'),sha='a'.repeat(64),asset='a'+sha.slice(0,24);
const P=(n,k)=>({id:'p'+n+'x'+k+'0000000',bg:'#ffffff',items:[{id:'e'+n+'x'+k+'0000000',t:'text',text:'파트 '+n+'의 '+k,x:50,y:40,w:60,size:6}]}),all=placeMarks([P(1,1),P(1,2),P(2,1),P(2,2),P(2,3)],{number:'nt',aspect:16/9}).slides;
const part=(n,slides)=>migrateRecord({id:'d'+String(n).repeat(24),schemaVersion:1,revision:0,name:'캠프 · '+n,size:{width:1280,height:720,unit:'px'},source:{kind:'pptx',sourceDocumentId:'s'+sha.slice(0,24),assetId:asset,filename:'캠프.pptx',sha256:sha},assetRefs:[asset],assets:[{id:asset,kind:'source',mimeType:'application/vnd.openxmlformats-officedocument.presentationml.presentation',sha256:sha}],slides,updatedAt:0});
await putDesign(part(1,all.slice(0,2)));await putDesign(part(2,all.slice(2)));window.marks=async()=>(await Promise.all([1,2].map(n=>getDesign('d'+String(n).repeat(24))))).map(r=>r.slides.map(s=>s.items.filter(it=>it.foot).map(it=>it.text).join()));`;
  const {page, errors} = await open(t, null, undefined, parts);
  await page.waitForFunction(() => document.querySelectorAll('[data-material-page]').length === 5);
  const list = () => page.locator('[data-material-page]').evaluateAll(nodes => nodes.map(n => [...n.querySelectorAll('.fi')].map(x => x.textContent.trim()).find(x => /^\d+ \/ \d+$/.test(x))));
  assert.deepEqual(await list(), ['1 / 5', '2 / 5', '3 / 5', '4 / 5', '5 / 5']);
  await page.locator('[data-material-page="0"]').click(); await page.locator('[data-material-add]').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-material-page]').length === 6);
  assert.deepEqual(await list(), ['1 / 6', '2 / 6', '3 / 6', '4 / 6', '5 / 6', '6 / 6'], '아직 열지 않은 파트의 번호도 목록에서 맞다');
  await page.getByRole('button', {name: /발표/}).first().click(); await page.locator('.cv-show-stage .fe-card').first().waitFor();
  await page.keyboard.press('End'); await page.locator('.cv-show-stage .fe-card').last().getByText('6 / 6', {exact: true}).waitFor(); await page.keyboard.press('Escape');
  if (await page.locator('.cv-show').count()) await page.keyboard.press('Escape'); await page.locator('.cv-show').waitFor({state: 'detached'});
  // 그 파트를 열면 저장된 번호도 맞춰진다
  await page.locator('[data-material-page="4"]').click();
  const kept = () => page.evaluate(async () => (await window.marks()).map(v => v.join()).join('|')), want = '1 / 6,2 / 6,3 / 6|4 / 6,5 / 6,6 / 6';
  for (let k = 0; k < 80 && await kept() !== want; k++) await page.waitForTimeout(100);
  assert.equal(await kept(), want);
  assert.deepEqual(errors, []);
});
