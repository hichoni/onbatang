// HTML 고치기의 여러 기능을 섞어 쓸 때(브라우저): 여러 개 고르기와 장 목록, 낱말과 숨기기, 되살리기와 저장, 실행 취소의 차례, 칸의 자리.
import test from 'node:test';
import assert from 'node:assert/strict';
import {alone, base, drag, leave, nothing, opened, options, pick, retype, save, setup, start, stored} from './html-edit-kit.mjs';

const names = ['가', '나', '다', '라', '마', '바'], T = names.map(n => `${n} 장 새솔 이야기`);
const six = base(`<style>.scene{position:absolute;inset:0;display:none;background:#fff}.scene.on{display:block}.scene h2{position:absolute;left:200px;top:150px;font-size:90px}.scene p{position:absolute;left:200px;top:400px;font-size:50px}.scene i{position:absolute;left:1200px;top:300px;width:300px;height:200px;background:#5a5}</style>
${names.map((n, i) => `<div class="scene" id="s${i}"><h2 id="h${i}">${T[i]}</h2><p id="p${i}">우리 새솔 ${n}</p><i id="b${i}"></i></div>`).join('')}<script>
let at=0;const S=[...document.querySelectorAll('.scene')];function go(n){n=Math.max(0,Math.min(5,n));S[at].classList.remove('on');S[at=n].classList.add('on');dispatchEvent(new Event('onbatang:change'))}
window.onbatangPresentation={getState:()=>({index:at,total:6,title:'',notes:'메모 '+at,cues:S.map((s,i)=>({title:s.querySelector('h2').textContent,notes:'메모 '+i}))}),go};go(0);
addEventListener('keydown',e=>{const b={ArrowRight:1,ArrowLeft:-1}[e.key];if(b)go(at+b)})</script>`);
const soon = (page, ms = 150) => page.waitForTimeout(ms), button = (page, name) => page.getByRole('button', {name, exact: true}), text = (doc, s) => doc.locator(s).evaluate(n => n.innerText.replace(/\u00a0/g, ' '));
const chip = (page, key) => page.locator(`.cv-hx-chips li[data-key="${key}"] .cv-hx-chip`), now = doc => doc.evaluate(() => [...document.querySelectorAll('.scene')].findIndex(n => n.classList.contains('on')));
/** 장 목록을 '원래 번호' 차례로. 숨긴 장 뒤에는 - 를 붙인다. */
const row = page => page.locator('.cv-hx-chips li').evaluateAll(l => l.map(n => n.dataset.key + (n.classList.contains('off') ? '-' : '')).join(' '));
const menu = async (page, key, name) => { await page.locator(`.cv-hx-chips li[data-key="${key}"] .cv-hx-more`).click(); await page.locator('.cv-hx-menu').getByRole('button', {name, exact: true}).click(); await soon(page); };
const several = async (page, press, first, ...more) => { await press(first); await page.keyboard.down('Shift'); for (const s of more) await press(s); await page.keyboard.up('Shift'); await soon(page); };
const change = async (page, from, to) => { await page.getByLabel('찾을 말').fill(from); await soon(page, 350); await page.getByLabel('바꿀 말').fill(to); await soon(page, 50); await button(page, '모두 바꾸기').click(); await soon(page, 250); };
const picked = page => page.locator('.cv-hx-picked b').allTextContents(), state = page => page.locator('.cv-hx-state span').allTextContents(), note = page => page.getByLabel(/^발표자 노트/), listed = page => page.locator('.cv-hx-list li span').allTextContents();
const kept = page => page.evaluate(async () => (await (await import('/app/html-edit/drafts.js')).listDrafts()).map(d => d.count));
/** 창을 닫은 뒤 새 창에서 고치던 것을 이어서 연다. */
async function resume(context, url, errors, before) { const page = await context.newPage(); page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(String(e))); await before?.(page); await page.goto(url); await page.waitForFunction(() => window.ready); await pick(page); await page.locator('.cv-hx-drafts li').getByRole('button', {name: '이어서 하기'}).click(); return {page, ...await opened(page)}; }

test('여러 개를 고른 채 장을 옮기고, 장 목록에서 누른 글쇠는 고른 것을 건드리지 않는다', options, async t => {
  const {page, doc, press, errors} = await setup(t, six); await soon(page, 400);
  await several(page, press, '#h0', '#p0', '#b0'); assert.deepEqual(await picked(page), ['3개를 골랐어요']);
  const a = await chip(page, 4).boundingBox(), b = await chip(page, 1).boundingBox(); await drag(page, [a.x + 20, a.y + 15], [b.x + 4 - a.x - 20, 0]); await soon(page, 300);
  assert.equal(await row(page), '0 4 1 2 3 5'); assert.deepEqual([await picked(page), await now(doc)], [['3개를 골랐어요'], 0]);
  await chip(page, 4).focus(); await page.keyboard.press('Delete'); await soon(page); assert.ok(await doc.locator('#h0').isVisible()); assert.deepEqual(await listed(page), []); assert.deepEqual(await picked(page), ['3개를 골랐어요']);
  // 장 목록에 초점이 있으면 화살표로 옆의 장으로 간다
  await chip(page, 0).focus(); await page.keyboard.press('ArrowRight'); await soon(page, 300); assert.equal(await now(doc), 4); await page.keyboard.press('ArrowRight'); await soon(page, 300); assert.equal(await now(doc), 1); assert.deepEqual(await picked(page), []);
  assert.deepEqual(await listed(page), ['장 차례와 숨기기']); await button(page, '실행 취소').click(); await soon(page); assert.equal(await row(page), '0 1 2 3 4 5'); assert.deepEqual(errors, []);
});

test('길게 내려가는 쪽에서 고른 것이 든 칸을 숨기면 고른 것을 놓는다', options, async t => {
  const {page, press, errors} = await setup(t, base(names.map((n, i) => `<section style="height:900px"><h2 id="h${i}">${T[i]}</h2></section>`).join(''))); await soon(page, 500);
  await press('#h0'); assert.equal((await picked(page)).length, 1); await page.locator('.cv-hx-chips .cv-hx-more').first().click(); await page.locator('.cv-hx-menu').getByRole('button', {name: '숨기기', exact: true}).click(); await soon(page, 300);
  assert.deepEqual(await picked(page), []); assert.equal(await page.locator('.cv-hx-chips li.off').count(), 1); assert.deepEqual(errors, []);
});

test('색을 바꾸고 되돌리면 견본도 함께 돌아오고, 장 목록이나 막대에 초점이 있어도 모두 고르기가 된다', options, async t => {
  const {page, doc, press, errors} = await setup(t, base(`<style>:root{--main:#225588}</style><h1 id="t" style="padding:200px;color:var(--main)">제목</h1>${names.map(n => `<section style="height:700px"><p>${n}</p></section>`).join('')}`)), tint = page.getByLabel('전체 색 main'), ink = page.getByLabel('색', {exact: true}); await soon(page, 500);
  await tint.fill('#cc2200'); await soon(page); await page.keyboard.press('Control+z'); await soon(page); assert.equal(await tint.inputValue(), '#225588'); await page.keyboard.press('Control+y'); await soon(page); assert.equal(await tint.inputValue(), '#cc2200'); await page.keyboard.press('Control+z'); await soon(page);
  await press('#t'); await ink.fill('#00aa00'); await soon(page); assert.equal(await doc.locator('#t').evaluate(n => getComputedStyle(n).color), 'rgb(0, 170, 0)'); await page.keyboard.press('Control+z'); await soon(page); assert.equal(await ink.inputValue(), '#225588'); await page.keyboard.press('Control+Shift+z'); await soon(page); assert.equal(await ink.inputValue(), '#00aa00');
  // 숫자를 적고 Enter 를 누른 뒤의 Ctrl+Z 도 고친 것을 되돌린다
  const size = page.getByLabel('크기', {exact: true}), was = await size.inputValue(); await size.fill('70'); await page.keyboard.press('Enter'); await soon(page); await page.keyboard.press('Control+z'); await soon(page); assert.equal(await size.inputValue(), was); assert.equal(await doc.locator('#t').evaluate(n => getComputedStyle(n).fontSize), `${was}px`);
  const marked = () => page.evaluate(() => getSelection().toString().trim());
  await chip(page, await page.locator('.cv-hx-chips li').first().getAttribute('data-key')).focus(); await page.keyboard.press('Control+a'); await soon(page); assert.match((await picked(page))[0], /개를 골랐어요/); assert.equal(await marked(), '');
  await button(page, '눌러 보기').click(); await button(page, '눌러 보기').focus(); await page.keyboard.press('Control+a'); await soon(page); assert.equal(await marked(), ''); assert.deepEqual(errors, []);
});

test('오른쪽 글 칸은 Esc로 나가고, 한 줄짜리 벡터 글은 줄이 바뀌지 않으며, 눌러 보기에서는 새로 넣지 않는다', options, async t => {
  const {page, doc, press, errors} = await setup(t, base('<svg width="1600" height="700" font-size="80"><text id="v" x="100" y="150">한 줄 글</text><text id="w"><tspan x="100" y="350">첫 줄</tspan><tspan x="100" y="450">둘째 줄</tspan></text></svg>')), area = page.getByLabel('글 내용'), inside = () => page.evaluate(() => document.activeElement.localName);
  await press('#v'); await area.click(); await page.keyboard.press('Control+a'); await page.keyboard.type('바꾼 글'); await page.keyboard.press('Enter'); await soon(page); assert.equal(await area.inputValue(), '바꾼 글'); assert.match(await page.locator('#toast.show').textContent(), /한 줄/);
  await area.evaluate(n => { n.value = '붙인 글\n둘째'; n.dispatchEvent(new Event('input', {bubbles: true})); }); await soon(page); assert.equal(await area.inputValue(), '붙인 글 둘째'); assert.equal(await text(doc, '#v').catch(() => doc.locator('#v').textContent()), '붙인 글 둘째');
  await page.keyboard.press('Escape'); assert.equal(await inside(), 'body'); assert.equal((await picked(page)).length, 1); await page.keyboard.press('Escape'); await soon(page); assert.deepEqual(await picked(page), []);
  // 여러 줄로 된 글은 줄을 나눌 수 있다
  await press('#w'); await button(page, '바깥 칸 고르기').click(); await soon(page); await area.focus(); await page.keyboard.press('Control+End'); await page.keyboard.press('Enter'); assert.equal(await area.inputValue(), '첫 줄\n둘째 줄\n'); await page.keyboard.press('Escape'); assert.equal(await inside(), 'body');
  await button(page, '눌러 보기').click(); for (const name of ['글 넣기', '그림 넣기']) assert.equal(await button(page, name).isDisabled(), true, name); await button(page, '고치기').click(); for (const name of ['글 넣기', '그림 넣기']) assert.equal(await button(page, name).isDisabled(), false, name); assert.deepEqual(errors, []);
});

test('화면을 덮은 그림을 골라도 회색 바깥이나 단추로 놓을 수 있고, 치던 글은 남는다', options, async t => {
  const {page, doc, press, at, errors} = await setup(t, six), gray = async () => { const d = await page.locator('.cv-hx-desk').boundingBox(), f = await page.locator('.cv-hx-frame').boundingBox(); assert.ok(f.y - d.y > 10); await page.mouse.click(d.x + 30, d.y + 4); await soon(page); }; await soon(page, 400);
  await press('#h0'); assert.equal((await picked(page)).length, 1); await gray(); assert.deepEqual(await picked(page), []); assert.equal(await note(page).count(), 1);
  await press('#b0'); await button(page, '고른 것 놓기').click(); await soon(page); assert.deepEqual(await picked(page), []); await several(page, press, '#h0', '#p0'); await button(page, '고른 것 놓기').click(); await soon(page); assert.deepEqual(await picked(page), []);
  const h = await at('#h0'); await page.mouse.dblclick(h.x + 40, h.y + h.h / 2); await page.keyboard.type('치던 글'); await gray(); assert.equal(await text(doc, '#h0'), '치던 글'); assert.deepEqual(await picked(page), []); assert.deepEqual(await listed(page), ['글: 치던 글']); assert.deepEqual(errors, []);
});

test('낱말을 바꾼 뒤 장을 숨기고 옮겨 저장하고, 다시 열어도 그대로다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, six); await soon(page, 400); await retype(page, at, '#h0', '직접 고친 새솔');
  await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Escape'); await soon(page); await change(page, '새솔', '푸른'); assert.equal(await chip(page, 2).innerText().then(v => v.replace(/\s+/g, ' ')), '3 다 장 푸른 이야기');
  await chip(page, 2).click(); await soon(page, 300); await menu(page, 2, '발표에서 숨기기'); await chip(page, 5).focus(); await page.keyboard.press('Alt+ArrowLeft'); await soon(page); assert.equal(await row(page), '0 1 2- 3 5 4');
  // 숨긴 장에 있는 글도 찾아서 간다
  await chip(page, 0).click(); await soon(page, 300); await page.getByLabel('찾을 말').fill('우리 푸른 다'); await soon(page, 350); await page.getByTitle('이 글이 있는 자리로 가요').click(); await soon(page, 400); assert.equal(await now(doc), 2);
  const html = await save(page); assert.deepEqual(await state(page), ['저장했어요']); const v = await alone(context, html), seen = [];
  for (let i = 0; i < 5; i++) { const n = await now(v); seen.push(`${n} ${await text(v, '#h' + n)} ${await text(v, '#p' + n)}`); await v.keyboard.press('ArrowRight'); await soon(v, 60); }
  assert.deepEqual(seen, ['0 직접 고친 푸른 우리 푸른 가', '1 나 장 푸른 이야기 우리 푸른 나', '3 라 장 푸른 이야기 우리 푸른 라', '5 바 장 푸른 이야기 우리 푸른 바', '4 마 장 푸른 이야기 우리 푸른 마']);
  await leave(page); await page.locator('[data-html-edit-input]').setInputFiles({name: '다시.html', mimeType: 'text/html', buffer: Buffer.from(html)}); await opened(page); await soon(page, 400);
  assert.equal(await row(page), '0 1 2- 3 5 4'); assert.equal((await listed(page)).length, 13); assert.deepEqual(await state(page), []); assert.deepEqual(errors, []);
});

test('글, 옮기기, 낱말, 노트, 숨기기, 차례, 색을 섞어 고친 뒤 하나씩 되돌리고 다시 한다', options, async t => {
  const {page, doc, at, press, errors} = await setup(t, six); await soon(page, 400);
  const clear = async () => { await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Escape'); await soon(page, 120); };
  const look = async () => [await row(page), await text(doc, '#h0'), await text(doc, '#p3'), await doc.evaluate(() => ['#h0', '#b0'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().left)).join()), await doc.locator('#p0').evaluate(n => getComputedStyle(n).color), await note(page).inputValue()].join(' | ');
  const steps = [await look()], did = async job => { await job(); await soon(page); await clear(); steps.push(await look()); assert.notEqual(steps.at(-1), steps.at(-2)); };
  await did(() => retype(page, at, '#h0', '고친 새솔 제목'));
  await did(async () => { await several(page, press, '#h0', '#b0'); await page.keyboard.press('Shift+ArrowRight'); });
  await did(() => change(page, '새솔', '푸른'));
  await did(() => note(page).fill('새 노트'));
  await did(() => menu(page, 0, '발표에서 숨기기'));
  await did(async () => { await chip(page, 0).focus(); await page.keyboard.press('Alt+ArrowRight'); });
  await did(async () => { await several(page, press, '#h0', '#p0'); await page.getByLabel('글자색').fill('#cc2200'); });
  // 한글로 치는 중이면 글쇠의 글자가 'ㅋ', 'ㅛ' 로 온다. 바깥 단추에 초점이 있어도 자리로 알아본다
  const hit = (key, code) => page.evaluate(([key, code]) => { const e = new KeyboardEvent('keydown', {key, code, ctrlKey: true, bubbles: true, cancelable: true}); document.querySelector('.cv-hx-bar button').dispatchEvent(e); return e.defaultPrevented; }, [key, code]);
  for (let i = steps.length - 2; i >= 0; i--) { assert.ok(await hit('ㅋ', 'KeyZ')); await soon(page); assert.equal(await look(), steps[i], `되돌림 ${i}`); }
  assert.ok(await button(page, '실행 취소').isDisabled()); assert.deepEqual(await state(page), []);
  for (let i = 1; i < steps.length; i++) { assert.ok(await hit('ㅛ', 'KeyY')); await soon(page); assert.equal(await look(), steps[i], `다시 ${i}`); }
  assert.ok(await hit('ㄹ', 'KeyF')); assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), '찾을 말'); assert.ok(await hit('ㄴ', 'KeyS')); await soon(page, 400); assert.deepEqual(await state(page), ['저장했어요']); assert.deepEqual(errors, []);
});

test('되살리자마자 저장해도 바꾼 글꼴이 파일에 들어가고, 처음 모습으로 돌아오면 임시로 적은 것을 지운다', options, async t => {
  const {page, context, errors} = await start(t), url = page.url(); await pick(page, 'class-numbers'); await opened(page); await soon(page, 800);
  await page.getByLabel(/^글꼴 바꾸기: 도현/).selectOption({label: '주아'}); await soon(page, 1500); assert.deepEqual(await listed(page), ['글꼴 바꾸기']);
  // 다른 글꼴로 바꿔 둔 이름은 글 하나에 다시 고를 수 없다. 골라도 바꾼 글꼴로 보이기 때문이다
  const {at, doc} = await opened(page), id = await doc.evaluate(() => [...document.querySelectorAll('[data-oe]')].find(n => !n.children.length && /숫자로/.test(n.textContent) && n.getBoundingClientRect().width > 100).getAttribute('data-oe')), r = await at(`[data-oe="${id}"]`); await page.mouse.click(r.x + 40, r.y + r.h / 4); await soon(page, 200);
  const one = page.getByLabel('글꼴', {exact: true}), face = () => one.evaluate(n => n.selectedOptions[0].textContent); assert.equal(await face(), '주아'); await one.selectOption({label: '도현'}); await soon(page, 300); assert.match(await page.locator('#toast').textContent(), /‘도현’ 글꼴은 .*‘주아’/); assert.equal(await face(), '주아');
  await page.close(); const two = await resume(context, url, errors, p => p.route('**/fonts/jua*', async v => { await new Promise(f => setTimeout(f, 2000)); await v.continue(); })), p = two.page;
  assert.deepEqual(await state(p), ['고치는 중']); await button(p, '저장').click(); await p.waitForFunction(() => /저장했어요/.test(document.querySelector('.cv-hx-state').textContent)); const html = (await stored(p))[0]; assert.match(html, /data-onba-html-font-as="Onbatang HTML do-hyeon"/); assert.deepEqual(await kept(p), []);
  // 고쳐서 저장한 파일을 다시 열어 더 고치다 되살린 뒤, 그 파일의 모습으로 되돌린다
  await leave(p); await p.locator('[data-html-edit-input]').setInputFiles({name: '다시.html', mimeType: 'text/html', buffer: Buffer.from(html)}); await opened(p); await soon(p, 500); await p.getByLabel(/^발표자 노트/).fill('더 적은 노트'); await soon(p, 1000); assert.deepEqual(await kept(p), [2]); await p.close();
  const three = await resume(context, url, errors), q = three.page; await soon(q, 300); await button(q, '실행 취소').click(); await soon(q, 1000); assert.deepEqual([await state(q), await kept(q), await listed(q)], [[], [], ['글꼴 바꾸기']]);
  // 나갈 때 묻는 말: 임시로 남을 때만 이어서 할 수 있다고 한다
  const said = []; q.on('dialog', d => { said.push(d.message()); void d.dismiss(); }); const ask = async () => { await button(q, '나가기').click(); await soon(q, 300); return said.at(-1); };
  await q.getByLabel(/^발표자 노트/).fill('또 적은 노트'); assert.match(await ask(), /이 기기에 남아서 나중에 이어서 할 수 있어요/); await button(q, '실행 취소').click(); await button(q, '되돌리기').click(); await soon(q); assert.deepEqual(await listed(q), []); assert.equal(await ask(), '저장하지 않은 내용이 있어요. 그대로 나갈까요?'); assert.deepEqual(errors, []);
});

test('스크립트가 글자마다 쪼갠 글을 이어서 고쳐도 빈칸이 사라지지 않는다', options, async t => {
  const {page, doc, at, errors} = await setup(t, base(`<h1 id="a" style="padding:80px"></h1><script>document.getElementById('a').innerHTML=[...'새솔 봄길 이야기'].map(c=>'<span>'+(c===' '?'&nbsp;':c)+'</span>').join('')</script>`)); await soon(page, 400);
  const r = await at('#a'); await page.mouse.dblclick(r.x + 120, r.y + r.h / 2); await soon(page); await page.keyboard.press('End'); await page.keyboard.type('들'); await page.keyboard.press('Escape'); await soon(page); await page.keyboard.press('Escape'); await soon(page);
  const seen = [await text(doc, '#a')]; for (const [from, to] of [['새솔', '푸른'], ['봄길 이야기들', '봄'], ['푸른 봄', '새로운 글 하나'], ['글', '말']]) { await change(page, from, to); seen.push(await text(doc, '#a')); }
  assert.deepEqual(seen, ['새솔 봄길 이야기들', '푸른 봄길 이야기들', '푸른 봄', '새로운 글 하나', '새로운 말 하나']);
  for (const want of [...seen.slice(0, -1).reverse(), '새솔 봄길 이야기']) { await button(page, '실행 취소').click(); await soon(page); assert.equal(await text(doc, '#a'), want); } assert.deepEqual(errors, []);
});

// 장에 바로 적힌 글(#s)과 그 장에 따로 넣은 글을 나누어 읽는다. [장의 글, 넣은 글들, 넣은 글의 크기]
const apart = root => { const s = root.querySelector('#s'), own = s.cloneNode(true), list = [...s.querySelectorAll('[data-oe^="n"]')].filter(n => !n.getAttribute('data-oe').includes('-')); own.querySelectorAll('[data-oe^="n"],[data-oe-off]').forEach(n => n.remove()); return [own.textContent.replace(/\s+/g, ' ').trim(), list.map(n => n.textContent), list.map(n => (n.isConnected && n.ownerDocument.defaultView ? getComputedStyle(n).fontSize : ''))]; };
const plain = base('<style>html,body{height:100%;overflow:hidden}section{position:absolute;inset:0;padding:80px;background:#fff}</style><section id="s">안녕하세요 직접 적은 글</section>');
const NEW = '새 글을 적어 주세요', seenIn = doc => doc.evaluate(`(${apart})(document)`), baked = (page, html) => page.evaluate(`(${apart})(new DOMParser().parseFromString(${JSON.stringify(html)}, 'text/html'))`).then(v => v.slice(0, 2));
/** 장의 글을 고친다. keys 는 글을 모두 고른 상태에서 누를 것 */
const slideText = async (page, at, ...keys) => { const r = await at('#s'); await page.mouse.dblclick(r.x + 200 * r.k, r.y + 110 * r.k); await soon(page, 60); for (const k of keys) if (k.startsWith('+')) await page.keyboard.press(k.slice(1)); else await page.keyboard.type(k); await page.keyboard.press('Escape'); await soon(page); await page.keyboard.press('Escape'); await soon(page); };

test('장에 바로 적힌 글과 그 장에 넣은 글은 서로 건드리지 않는다', options, async t => {
  const {page, context, doc, at, press, errors} = await setup(t, plain); await soon(page, 300);
  const same = async (want, name) => { assert.deepEqual((await seenIn(doc)).slice(0, 2), want, `${name}: 고치는 화면`); const html = await save(page), one = await alone(context, html), look = await seenIn(one.mainFrame()); assert.deepEqual(look.slice(0, 2), want, `${name}: 저장본`); assert.ok(look[2].every(v => v === '48px'), `${name}: 넣은 글의 크기`); await one.close(); assert.deepEqual(await baked(page, html), want, `${name}: 파일에 적힌 글`); return html; };
  await slideText(page, at, '여러분 안녕'); await button(page, '글 넣기').click(); await soon(page, 200); await same(['여러분 안녕', [NEW]], '고친 뒤 넣기');
  await slideText(page, at, '+Control+Home', '1반 '); await same(['1반 여러분 안녕', [NEW]], '넣은 뒤 이어서 고치기');
  await slideText(page, at, '모두 새로 적은 글'); await same(['모두 새로 적은 글', [NEW]], '모두 지우고 다시 적기');
  await retype(page, at, '#s [data-oe^="n"]', '넣은 글도 고침'); const html = await same(['모두 새로 적은 글', ['넣은 글도 고침']], '넣은 글을 고치기');
  await nothing(page); await page.locator('.cv-hx-list li').filter({hasText: '글: 모두'}).getByRole('button', {name: '되돌리기'}).click(); await soon(page); await same(['안녕하세요 직접 적은 글', ['넣은 글도 고침']], '장의 글만 되돌리기'); await button(page, '실행 취소').click(); await soon(page);
  await press('#s [data-oe^="n"]'); await button(page, '지우기').click(); await soon(page); await same(['모두 새로 적은 글', []], '넣은 글을 지우기'); await nothing(page); assert.deepEqual(await listed(page), ['글: 모두 새로 적은 글']);
  // 저장한 파일을 다시 열어 이어서 고친다
  await leave(page); await page.locator('[data-html-edit-input]').setInputFiles({name: '다시.html', mimeType: 'text/html', buffer: Buffer.from(html)}); const two = await opened(page); await soon(page, 300);
  assert.deepEqual((await seenIn(two.doc)).slice(0, 2), ['모두 새로 적은 글', ['넣은 글도 고침']]); await slideText(page, two.at, '+Control+Home', '앞에 '); assert.deepEqual((await seenIn(two.doc)).slice(0, 2), ['앞에 모두 새로 적은 글', ['넣은 글도 고침']]);
  await nothing(page); await page.locator('.cv-hx-list li').filter({hasText: '글: 앞에'}).getByRole('button', {name: '되돌리기'}).click(); await soon(page); assert.deepEqual((await seenIn(two.doc)).slice(0, 2), ['안녕하세요 직접 적은 글', ['넣은 글도 고침']]); assert.deepEqual(errors, []);
});

test('글을 먼저 넣고 장의 글을 고치거나 낱말을 바꾸어도 넣은 글이 남는다', options, async t => {
  const {page, context, doc, at, errors} = await setup(t, plain); await soon(page, 300); await button(page, '글 넣기').click(); await soon(page, 200); await page.keyboard.press('Escape'); await soon(page);
  const same = async (want, name) => { assert.deepEqual((await seenIn(doc)).slice(0, 2), want, `${name}: 고치는 화면`); const html = await save(page), one = await alone(context, html); assert.deepEqual((await seenIn(one.mainFrame())).slice(0, 2), want, `${name}: 저장본`); await one.close(); assert.deepEqual(await baked(page, html), want, `${name}: 파일에 적힌 글`); };
  await slideText(page, at, '우리 글 모음'); await same(['우리 글 모음', [NEW]], '넣은 뒤 고치기');
  await change(page, '글', '말'); await same(['우리 말 모음', ['새 말을 적어 주세요']], '낱말 바꾸기'); assert.deepEqual(errors, []);
});

test('장의 글을 치다가 커서가 넣은 글로 넘어가도 친 글은 장의 글에 남고, 넣은 글을 누르면 그 글로 옮겨 간다', options, async t => {
  const {page, context, doc, at, errors} = await setup(t, plain); await soon(page, 300); await button(page, '글 넣기').click(); await soon(page, 200); await page.keyboard.press('Escape'); await soon(page); await page.keyboard.press('Escape'); await soon(page);
  const same = async (want, name) => assert.deepEqual((await seenIn(doc)).slice(0, 2), want, name);
  await slideText(page, at, '+End', ' 끝'); await same(['안녕하세요 직접 적은 글 끝', [NEW]], 'End');
  await slideText(page, at, '+Control+End', '!'); await same(['안녕하세요 직접 적은 글 끝!', [NEW]], 'Ctrl+End');
  await slideText(page, at, '+Home', '+ArrowDown', '?'); await same(['안녕하세요 직접 적은 글 끝!?', [NEW]], '아래 화살표');
  await slideText(page, at, '+Control+a', '+Backspace', '새로 적음'); await same(['새로 적음', [NEW]], '모두 지우고 적기');
  // 치는 중에 넣은 글을 누르면 치던 글을 마치고 넣은 글을 고른다
  const r = await at('#s'); await page.mouse.dblclick(r.x + 200 * r.k, r.y + 110 * r.k); await soon(page, 60); await page.keyboard.press('End'); await page.keyboard.type('!'); await retype(page, at, '#s [data-oe^="n"]', '넣은 글도 고침'); await same(['새로 적음!', ['넣은 글도 고침']], '넣은 글을 눌러 고치기');
  const one = await alone(context, await save(page)); assert.deepEqual((await seenIn(one.mainFrame())).slice(0, 2), ['새로 적음!', ['넣은 글도 고침']], '저장본'); assert.deepEqual(errors, []);
});

test('좁은 화면에서도 저장은 첫 줄 오른쪽 끝에 있고, 움직임을 이어서 돌리는 단추는 이름으로 알 수 있다', options, async t => {
  const {page, errors} = await setup(t, six, {width: 1024, height: 768}); await soon(page, 400); page.on('dialog', d => void d.accept()); assert.equal(await button(page, '움직임 이어서').count(), 1);
  const look = async (size, what) => {
    await page.setViewportSize(size); await soon(page, 200); const b = await page.locator('.cv-hx-bar').boundingBox(), s = await button(page, '저장').boundingBox(), first = await button(page, '나가기').boundingBox();
    assert.ok(Math.abs(s.y - first.y) < 2 && b.x + b.width - s.x - s.width < 20, `${what} ${size.width} ${JSON.stringify([b, s, first])}`);
    for (const r of await page.locator('.cv-hx-bar button:visible').evaluateAll(all => all.map(n => { const r = n.getBoundingClientRect(); return [n.textContent, r.left, r.right]; }))) assert.ok(r[1] >= 0 && r[2] <= size.width, `${what} ${size.width} ${r}`);
  };
  for (const size of [{width: 1024, height: 768}, {width: 900, height: 700}, {width: 1280, height: 720}]) await look(size, '발표'); await page.setViewportSize({width: 1024, height: 768}); await leave(page);
  await pick(page, 'class-page'); await opened(page); await soon(page, 400); await look({width: 1024, height: 768}, '긴 쪽'); assert.deepEqual(errors, []);
});

test('위 막대는 한 줄이고, 알림은 오른쪽 칸과 장 목록을 가리지 않는다', options, async t => {
  const before = page => page.addInitScript(() => { const open = IDBFactory.prototype.open; IDBFactory.prototype.open = function (name, ...a) { if (/-html-edit$/.test(name) && name !== 'html-edit') throw new DOMException('막힘', 'SecurityError'); return open.call(this, name, ...a); }; });
  const {page, at, errors} = await setup(t, six, {width: 1280, height: 720}, {before}); await soon(page, 400); await retype(page, at, '#h0', '고친 제목'); await page.waitForFunction(() => document.querySelector('.cv-hx-note')); assert.deepEqual(await state(page), ['고치는 중', '임시 저장 안 됨']);
  const box = s => page.locator(s).first().boundingBox(), apart = (a, b) => a.x + a.width <= b.x + 0.5 || b.x + b.width <= a.x + 0.5 || a.y + a.height <= b.y + 0.5 || b.y + b.height <= a.y + 0.5;
  for (const size of [{width: 1280, height: 720}, {width: 1600, height: 900}]) {
    await page.setViewportSize(size); await soon(page, 200); assert.ok((await box('.cv-hx-bar')).height < 60, `${size.width} 막대`);
    for (const s of ['.cv-hx-beta', '.cv-hx-bar .cv-seg', '.cv-hx-name']) assert.ok(apart(await box('.cv-hx-note'), await box(s)), `${size.width} ${s}`);
    await menu(page, 0, await row(page).then(v => v.startsWith('0-')) ? '다시 보이기' : '발표에서 숨기기'); await page.evaluate(async () => (await import('/app/ui.js')).toast('방금 저장한 파일 안에는 숨긴 장도 그대로 남아 있어요.', 5000)); await soon(page, 400);
    for (const s of ['.cv-hx-deck', '.cv-hx-panel', '.cv-hx-bar']) assert.ok(apart(await box('#toast'), await box(s)), `${size.width} 알림 ${s}`);
  }
  assert.deepEqual(errors, []);
});

test('고른 것의 글이 길어도 오른쪽 칸이 옆으로 넘치지 않고, 칸과 칸의 글은 띄어 보인다', options, async t => {
  const {page, press, errors} = await setup(t, base(`<section style="position:absolute;inset:0;background:#fff"><p id="long" style="width:1500px">${'봄이 오면 숲길을 걸으며 새로 돋은 잎을 살펴보고 '.repeat(4)}</p><div id="card" style="margin-top:60px;width:700px;padding:40px;background:#eef"><h2>활동지 만들기</h2><p>수업 목표를 정해요</p><p><span style="display:inline-block">모</span><span style="display:inline-block">둠</span> 이름</p></div></section>`));
  const box = s => page.locator(s).first().boundingBox();
  for (const size of [{width: 1024, height: 768}, {width: 1440, height: 860}]) {
    await page.setViewportSize(size); await soon(page, 200); await press('#long'); assert.equal(await page.locator('.cv-hx-panel').evaluate(n => n.scrollWidth - n.clientWidth), 0, `${size.width}`); const panel = await box('.cv-hx-panel');
    for (const name of ['지우기', '고른 것 놓기']) { const r = await button(page, name).boundingBox(); assert.ok(r.x + r.width <= panel.x + panel.width, `${size.width} ${name}`); }
  }
  const frame = await box('.cv-hx-frame'), k = frame.width / 1920, c = await page.frames()[1].evaluate(() => { const r = document.getElementById('card').getBoundingClientRect(); return [r.right - 15, r.bottom - 15]; }); await page.mouse.click(frame.x + c[0] * k, frame.y + c[1] * k); await soon(page); assert.equal(await page.locator('.cv-hx-picked span').textContent(), '활동지 만들기 수업 목표를 정해요 모둠 이름'); assert.deepEqual(errors, []);
});

test('숫자 예시를 열어도 위 막대가 한 줄에 들어간다', options, async t => {
  const {page, errors} = await start(t, {width: 1440, height: 860}); await pick(page, 'class-numbers'); await opened(page);
  for (const width of [1280, 1399, 1400, 1440, 1470, 1480, 1600]) { await page.setViewportSize({width, height: 860}); await soon(page, 200); assert.ok((await page.locator('.cv-hx-bar').boundingBox()).height < 60, `${width} 막대`); }
  assert.deepEqual(errors, []);
});
