// HTML 고치기의 '낱말 바꾸기'와 '글꼴 바꾸기'(브라우저): 찾은 수만큼 바뀌고, 화면과 저장본이 같고, 되돌리면 원본이 되는지 본다. 고친 글이 길어져 잘렸을 때 알리고 줄이는 것도 여기서 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {alone, base, opened, openLong, options, pick, retype, save, setup, start, words} from './html-edit-kit.mjs';

const wait = (page, ms = 300) => page.waitForTimeout(ms);
const box = page => page.locator('.cv-hx-words'), places = page => box(page).locator('.cv-hx-places li'), go = page => box(page).locator('.btn');
const ask = async (page, word, to = '') => { await page.getByLabel('찾을 말').fill(word); await page.getByLabel('바꿀 말').fill(to); await wait(page); };

test('셈: 예시 셋의 낱말이 찾은 수만큼 바뀌고, 다시 열어 되돌리면 원본과 같다', options, async t => {
  const {page, errors} = await start(t);
  const samples = await page.evaluate(async list => {
    const {openSource} = await import('/app/html-edit/source.js'), {findWords, replaceWords} = await import('/app/html-edit/words.js'), out = [];
    const read = html => { const d = new DOMParser().parseFromString(html, 'text/html'); d.querySelectorAll('script,style').forEach(n => n.remove()); return d.body.textContent; }, times = (text, word) => text.split(word).length - 1;
    for (const [id, word, to] of list) {
      const html = await (await fetch(`/app/html-edit/samples/${id}.html`)).text(), source = openSource(html), found = findWords(source, word, []), sum = found.places.reduce((n, p) => n + p.count, 0), made = replaceWords(source, word, to, []), saved = source.build(made.edits);
      out.push([id, sum > 0 && sum === made.count && made.skipped.length === 0, times(read(html), word) - sum, times(read(saved), word), times(read(saved), to) - times(read(html), to) - sum, read(openSource(saved).build([])) === read(html), saved.includes('data-onba-html-font-as')]);
    }
    return out;
  }, [['spring-walk', '고사리', '민들레'], ['class-numbers', '우리 반', '3학년'], ['class-page', '교실', '배움터'], ['class-page', '5학년 1반', '4학년 2반']]);
  for (const [id, ok, missed, left, wrong, same, font] of samples) assert.deepEqual([ok, missed, left, wrong, same, font], [true, 0, 0, 0, true, false], id);

  // 이미 고친 글, 새로 넣은 글, 스크립트가 만든 요소에서 고친 글, 여러 줄 벡터 글, 나뉜 글, 스크립트 안의 말
  const r = await page.evaluate(async html => {
    const {openSource} = await import('/app/html-edit/source.js'), {findWords, replaceWords} = await import('/app/html-edit/words.js'), source = openSource(html), id = s => source.inside.doc.querySelector(s).getAttribute('data-oe'), path = {from: '', steps: []};
    const edits = [
      {id: id('#a'), sig: 'h2|새솔새솔', css: {color: 'blue'}, html: `우리 새솔 <b data-oe="${id('#b')}">새솔</b>`}, {id: id('#c'), sig: 'p|가운데', css: {display: 'none'}},
      {id: 'nq1', css: {}, html: '새솔 소식', add: {tag: 'div', attrs: {}, path: {from: id('#home'), steps: []}}}, {id: 'nq2', css: {}, html: '새솔 둘', add: {tag: 'p', attrs: {}, path}},
      {id: 'g1', sig: 'p|옛글', css: {}, html: '새솔 셋', path: {from: id('#home'), steps: [['p', 1]]}}, {id: id('#lines'), sig: 'text|첫줄둘째줄', css: {}, svg: true, text: '새솔 하나\n둘\n새솔 셋'}, {id: 'all-notes', css: {}, notes: {total: 1, list: {0: '새솔'}}}];
    const found = findWords(source, '새솔', edits), made = replaceWords(source, '새솔', 'A&B <i>', edits), again = replaceWords(source, 'A&B  <i>', '끝', made.edits), one = replaceWords(source, '새솔', '하나', edits, ['nq1']), get = (list, k) => list.find(e => e.id === k), key = Object.fromEntries(['a', 'b', 'q', 'lines', 'row', 'wrap'].map(k => [k, id('#' + k)]));
    const doc = new DOMParser().parseFromString(source.build(made.edits), 'text/html'), back = new DOMParser().parseFromString(openSource(source.build(again.edits)).build([]), 'text/html');
    return {ids: found.places.map(p => [p.id, p.count, p.words]), key, broken: found.broken, code: found.code, count: made.count, inner: made.edits.some(e => e.id === key.b), a: get(made.edits, key.a), n: get(made.edits, 'nq1').html, n2: get(made.edits, 'nq2').html, g: get(made.edits, 'g1').html, lines: get(made.edits, key.lines), row: get(made.edits, key.row), wrap: get(made.edits, key.wrap).html, notes: get(made.edits, 'all-notes').notes.list[0],
      text: ['#a', '#q', '#wrap'].map(s => doc.querySelector(s).textContent), tags: doc.querySelector('#q').children.length, again: [again.count, get(again.edits, key.a).html, get(again.edits, 'nq2').html], one: [one.count, get(one.edits, 'nq1').html, get(one.edits, 'nq2').html, one.edits.length], back: [back.querySelector('#a').innerHTML, back.querySelector('#q').textContent, back.querySelector('#lines').children.length], none: findWords(source, ' ', edits), long: findWords(source, '새솔초', edits).places.length};
  }, base(`<div id="home"><h2 id="a">새솔 <b id="b">새솔</b></h2><p id="c">가운데 새솔</p><p id="d">새<br>솔 반</p><p id="wrap"><span>새</span>솔 옆의 새솔</p></div><p id="q">새솔 &lt;학교&gt;</p><table><tr><td>새</td><td>솔</td></tr></table>
<svg viewBox="0 0 900 400"><text id="lines" y="40"><tspan x="0" y="40">첫 줄</tspan><tspan x="0" y="90">둘째 줄</tspan></text><text y="200">앞의 <tspan id="row" fill="red">새솔</tspan> 뒤</text><text y="300">새솔 <tspan>섞인</tspan> 글</text></svg><script>const school='새솔 학교';</script>`));
  const {key} = r;
  assert.deepEqual(r.ids, [[key.a, 2, '우리 새솔 새솔'], [key.wrap, 1, '새솔 옆의 새솔'], ['nq1', 1, '새솔 소식'], [key.q, 1, '새솔 <학교>'], [key.lines, 2, '새솔 하나 둘 새솔 셋'], [key.row, 1, '새솔'], ['nq2', 1, '새솔 둘'], ['g1', 1, '새솔 셋']]);
  assert.deepEqual([r.count, r.broken, r.code, r.inner, r.notes, r.long], [10, 3, 1, false, '새솔', 0], '못 바꾸는 것: 줄바꿈으로 나뉜 것, 꾸민 글자로 나뉜 것, 꾸민 글자가 섞인 벡터 글');
  assert.deepEqual(r.a, {id: key.a, sig: 'h2|새솔새솔', css: {color: 'blue'}, html: `우리 A&amp;B &lt;i&gt; <b id="b" data-oe="${key.b}">A&amp;B &lt;i&gt;</b>`});
  assert.deepEqual([r.n, r.n2, r.g, r.text, r.tags], ['A&amp;B &lt;i&gt; 소식', 'A&amp;B &lt;i&gt; 둘', 'A&amp;B &lt;i&gt; 셋', ['우리 A&B <i> A&B <i>', 'A&B <i> <학교>', '새솔 옆의 A&B <i>'], 0]);
  assert.deepEqual(r.lines, {id: key.lines, sig: 'text|첫줄둘째줄', css: {}, svg: true, text: 'A&B <i> 하나\n둘\nA&B <i> 셋'}); assert.deepEqual(r.row, {id: key.row, sig: 'tspan|새솔', css: {}, svg: true, text: 'A&B <i>'});
  assert.deepEqual(r.again, [10, `우리 끝 <b id="b" data-oe="${key.b}">끝</b>`, '끝 둘']); assert.deepEqual(r.one, [1, '하나 소식', '새솔 둘', 7]); assert.deepEqual(r.back, ['새솔 <b id="b">새솔</b>', '새솔 <학교>', 2]); assert.deepEqual(r.none, {places: [], broken: 0, code: 0});
  assert.deepEqual(errors, []);
});

test('발표가 스스로 그리는 글은 하나씩 고치라고 알려 준다', options, async t => {
  const {page, errors} = await start(t); await pick(page, 'class-numbers'); await opened(page); await ask(page, '4월');
  assert.deepEqual(await box(page).locator('p').allTextContents(), ['한 번에 바꿀 수 있는 글에는 없어요.', '발표를 움직이는 코드 안에도 1곳 있어요. 화면에 보이는 글이면 하나씩 골라 고쳐 주세요.']); assert.equal(await go(page).isVisible(), false); assert.deepEqual(errors, []);
});

test('화면: 찾아서 체크를 뺀 곳만 남기고 바꾸며, 실행 취소 한 번에 돌아오고, 저장본도 같다', options, async t => {
  const html = base(`<h1 id="a">새솔 이야기</h1><p id="b">우리 새솔, 새솔!</p><p id="c">남길 새솔</p><p id="d"></p><h2 id="s">새솔 봄</h2><svg width="900" height="200"><text id="v" y="50" font-size="40"><tspan x="0" y="50">새솔 첫 줄</tspan><tspan x="0" y="110">새솔 둘째 줄</tspan></text></svg><script>document.getElementById('d').textContent='새솔 코드';const s=document.getElementById('s');s.innerHTML=[...s.textContent].map(c=>'<span>'+c+'</span>').join('');</script>`);
  const {page, doc, at, press, context, errors} = await setup(t, html), text = (s, frame = doc) => frame.locator(s).evaluate(n => { const box = n.cloneNode(true); box.querySelectorAll('[data-oe-off]').forEach(v => v.remove()); return box.textContent; }), all = async f => Promise.all(['#a', '#b', '#c', '#d', '#s', '#v'].map(s => f(s)));
  await retype(page, at, '#a', '새솔 새 제목'); await page.keyboard.press('Escape'); await wait(page, 100); const before = await all(text);
  // 고른 것이 있어도, 발표 화면에 초점이 있어도 Ctrl+F 로 찾을 말 칸에 간다
  await press('#c'); assert.equal(await box(page).count(), 0); await page.keyboard.press('Control+f'); await wait(page, 150); assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), '찾을 말');
  await page.keyboard.type('없는 말'); await wait(page); assert.match(await box(page).locator('p').first().textContent(), /찾는 말이 없어요/); assert.equal(await go(page).isVisible(), false);
  await ask(page, '새솔'); assert.equal(await go(page).textContent(), '모두 지우기'); await page.getByLabel('바꿀 말').fill('A&B<i>');
  assert.equal(await go(page).textContent(), '모두 바꾸기'); assert.equal(await places(page).count(), 6); assert.deepEqual(await box(page).locator('p').allTextContents(), ['6곳에서 7번 찾았어요. 글을 누르면 그 자리로 가요.', '발표를 움직이는 코드 안에도 1곳 있어요. 화면에 보이는 글이면 하나씩 골라 고쳐 주세요.']);
  await places(page).filter({hasText: '남길'}).getByRole('checkbox').uncheck(); assert.equal(await go(page).textContent(), '고른 5곳 바꾸기'); await go(page).click(); await wait(page);
  const after = ['A&B<i> 새 제목', '우리 A&B<i>, A&B<i>!', '남길 새솔', '새솔 코드', 'A&B<i> 봄', 'A&B<i> 첫 줄A&B<i> 둘째 줄']; assert.deepEqual(await all(text), after); assert.match(await box(page).locator('p').first().textContent(), /^5곳을 바꿨어요/);
  await page.keyboard.press('Control+z'); await wait(page, 150); assert.deepEqual(await all(text), before, '한 번에 돌아온다'); await page.getByRole('button', {name: '다시 실행'}).click(); await wait(page, 150); assert.deepEqual(await all(text), after);
  // 이어서 한 번 더. 바꿀 말 칸에서 Enter 를 눌러도 되고, 바로 Ctrl+Z 로 돌아온다
  await ask(page, 'A&B<i>', '푸른'); await page.keyboard.press('Enter'); await wait(page); const last = after.map(v => v.replaceAll('A&B<i>', '푸른')); assert.deepEqual(await all(text), last);
  await page.keyboard.press('Control+z'); await wait(page, 150); assert.deepEqual(await all(text), after); await page.keyboard.press('Control+y'); await wait(page, 150);
  const own = await alone(context, await save(page)); assert.deepEqual(await all(s => text(s, own)), last); assert.deepEqual([await own.locator('#v tspan').count(), await own.locator('#s span').count()], [2, 4], '발표가 글자마다 쪼개는 글은 새 글로 다시 쪼갠다');
  assert.deepEqual(errors, []);
});

test('찾은 글을 누르면 그 장으로 가고, 눌러 보기에서는 보이지 않는다', options, async t => {
  const {page, errors} = await start(t, {width: 1280, height: 720}); await pick(page, 'spring-walk'); const {doc} = await opened(page), number = () => page.locator('.cv-hx-page').textContent();
  await ask(page, '솔방울'); assert.equal(await places(page).count(), 1); await places(page).getByRole('button').click(); await wait(page, 1000);
  assert.equal(await number(), '4 / 6'); assert.equal(await doc.evaluate(() => document.getAnimations().some(a => a.effect.target?.textContent === '솔방울' && /outline/.test(Object.keys(a.effect.getKeyframes()[0]).join()))), true, '그 글을 잠깐 표시한다'); assert.equal(await page.getByLabel('찾을 말').inputValue(), '솔방울', '찾던 것이 남아 있다');
  await page.getByRole('button', {name: '눌러 보기'}).click(); assert.equal(await box(page).count(), 0); await page.getByRole('button', {name: '고치기', exact: true}).click(); assert.equal(await places(page).count(), 1);
  assert.deepEqual(errors, []);
});

test('글꼴 바꾸기: 원본이 굵기마다 정해 둔 글꼴과 기기 글꼴, 벡터 글과 캔버스 글까지 바뀌고, 저장본과 되돌리기가 맞는다', {...options, timeout: 180000}, async t => {
  const data = async name => `url("data:font/woff2;base64,${(await readFile(new URL(`../../app/fonts/${name}.woff2`, import.meta.url))).toString('base64')}") format("woff2")`, [dodum, gugi, jua] = await Promise.all(['gowun-dodum', 'gugi', 'jua'].map(data));
  const face = (name, src, more = '') => `@font-face{font-family:"${name}";src:${src};${more}}`, words = '가나다라 한글 ABC', line = (id, style) => `<p><span id="${id}" style="${style}">${words}</span></p>`;
  const html = base(`${line('w400', "font-family:'원래 체',monospace")}${line('w700', "font-family:'원래 체',monospace;font-weight:700")}${line('system', "font-family:'Malgun Gothic',monospace")}${line('generic', 'font-family:sans-serif')}<p>정하지 않은 글</p>
<svg width="1200" height="80"><text id="svg" y="60" style="font:700 48px '원래 체',monospace">${words}</text></svg><canvas id="canvas"></canvas>${line('ra', "font-family:'보통 자',monospace")}${line('rb', "font-family:'굵은 자',monospace")}${line('rn', "font-family:'새 자',monospace")}`)
    .replace('<style>', () => `<style>${face('원래 체', dodum, 'font-weight:400')}${face('원래 체', gugi, 'font-weight:700')}${face('보통 자', dodum)}${face('굵은 자', gugi)}${face('새 자', jua)}span{font-synthesis:none;white-space:nowrap}`);
  // 글자 너비를 자로 재어 어느 글꼴로 그려졌는지 안다
  const which = frame => frame.evaluate(async words => {
    const wide = id => { const n = document.getElementById(id); return n.getComputedTextLength?.() ?? n.getBoundingClientRect().width; }, x = document.getElementById('canvas').getContext('2d'), draw = f => { x.font = f; return x.measureText(words).width; }; draw("400 48px '원래 체'"); draw("700 48px '원래 체'"); await document.fonts.ready; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 100)));
    const name = v => ['ra', 'rb', 'rn'].find(k => Math.abs(wide(k) - v) < 1) || 'x'; return [...['w400', 'w700', 'svg', 'system'].map(k => name(wide(k))), name(draw("400 48px '원래 체'")), name(draw("700 48px '원래 체'"))].join();
  }, words);
  const {page, doc, context, errors} = await setup(t, html), faces = () => page.locator('.cv-hx-faces'), select = name => faces().getByLabel(`글꼴 바꾸기: ${name}`), first = 'ra,rb,rb,x,ra,rb', changed = 'rn,rn,rn,x,rn,rn', heads = frame => frame.evaluate(() => document.querySelectorAll('[data-onba-html-font-as]').length);
  await faces().waitFor(); assert.deepEqual([await which(doc), await select('원래 체 (글 3곳)').inputValue(), await select('Malgun Gothic (글 1곳)').count()], [first, '', 1]); assert.match(await faces().innerText(), /한 번에 바꿀 수 없는 글꼴: sans-serif \(글 1곳\), 기기 기본 글꼴 \(글 1곳\)\./);
  await select('원래 체').selectOption('jua'); await wait(page, 800); assert.equal(await which(doc), changed); assert.match(await faces().innerText(), /저장한 파일이 0\.\dMB쯤 커져요/); assert.deepEqual(await page.locator('.cv-hx-list li span').allTextContents(), ['글꼴 바꾸기']);
  await page.getByRole('button', {name: '실행 취소'}).click(); await wait(page); assert.deepEqual([await which(doc), await select('원래 체').inputValue(), await heads(doc)], [first, '', 0]); await page.getByRole('button', {name: '다시 실행'}).click(); await wait(page); await select('Malgun Gothic').selectOption('jua'); await wait(page, 500); assert.equal(await which(doc), 'rn,rn,rn,rn,rn,rn');
  // 저장본은 혼자서도 같고, 글꼴 자료는 이름마다 한 번만 든다. 화면에 늦게 들어온 같은 이름의 글꼴도 덮는다
  const saved = await save(page), own = await alone(context, saved); assert.equal(await which(own), 'rn,rn,rn,rn,rn,rn'); assert.equal(await heads(own), 3); assert.equal(saved.split(jua).length - 1, 3, '자에 쓴 것 하나와 바꾼 이름 둘');
  await own.evaluate(css => { const s = document.createElement('style'); s.textContent = css; document.body.append(s); document.getElementById('w700').style.fontWeight = '900'; }, face('원래 체', gugi, 'font-weight:900')); assert.equal(await which(own), 'rn,rn,rn,rn,rn,rn');
  // 다시 열면 고른 글꼴이 그대로 있고, 되돌려 저장하면 파일에 남는 것이 없다. 글꼴을 다시 받기 전에 저장해도 빠지지 않는다
  const kept = await page.evaluate(async html => { const {openSource} = await import('/app/html-edit/source.js'), s = openSource(html); return [s.build(s.edits), s.build([]), s.marked()].map(v => (v.match(/data-onba-html-font-as/g) || []).length); }, saved); assert.ok(kept[0] >= 3); assert.deepEqual(kept.slice(1), [0, 0]);
  await page.getByRole('button', {name: '나가기'}).click(); await page.locator('.cv-hx').waitFor({state: 'detached'}); await page.locator('[data-html-edit-input]').setInputFiles({name: '다시.html', mimeType: 'text/html', buffer: Buffer.from(saved)});
  const again = await opened(page); await wait(page, 600); assert.deepEqual([await which(again.doc), await select('원래 체').inputValue()], ['rn,rn,rn,rn,rn,rn', 'jua']);
  await page.locator('.cv-hx-list').getByRole('button', {name: '되돌리기'}).click(); await wait(page, 500); assert.equal(await which(again.doc), first); assert.deepEqual(errors, []);
});

// ---------- 길어져서 잘린 글 ----------
const card = page => page.locator('.cv-hx-over'), less = page => page.getByRole('button', {name: '다 보이게 글자 줄이기'}), sizes = (f, s) => f.locator(s).evaluateAll(all => all.map(n => Math.round(parseFloat(getComputedStyle(n).fontSize) * 10) / 10)), settle = page => wait(page, 700);
/** 글이 담긴 칸(box) 안에 글자가 다 들어 있는지: 넘친 만큼(px) */
const spill = (f, s, box) => f.evaluate(([s, box]) => { const v = (box ? document.querySelector(box) : {getBoundingClientRect: () => ({right: innerWidth, bottom: innerHeight})}).getBoundingClientRect(); return Math.round(Math.max(...[...document.querySelectorAll(s)].map(n => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().right - v.right; }))); }, [s, box]);
test("'숫자로 본 우리 반'의 제목을 길게 바꾸면 잘린다고 알리고, 한 번 눌러 제목의 두 줄을 같은 크기로 줄인다", options, async t => {
  const {page, context, errors} = await start(t); await pick(page, 'class-numbers'); const {doc, at} = await opened(page), title = '#cover svg text.title', undo = page.getByRole('button', {name: '실행 취소'}); await wait(page, 1200);
  const r = await at(`${title}:nth-of-type(3)`); await page.mouse.click(r.x + r.w * 0.12, r.y + r.h / 2); await wait(page, 100); const area = page.locator('textarea[aria-label="글 내용"]'); await area.fill('숫자로 읽은'); await settle(page); assert.equal(await card(page).isVisible(), false, '다 보이는 글은 알리지 않는다');
  await area.fill('우리 반 책 이야기'); await settle(page); assert.match(await card(page).innerText(), /‘우리 반 책 이야기’ 글이 길어서 다 보이지 않아요/); assert.deepEqual(await sizes(doc, title), [328, 328], '저절로 줄이지는 않는다'); assert.equal(await area.evaluate(n => n === document.activeElement), true, '치던 칸을 떠나지 않는다');
  await less(page).click(); await settle(page); const [one, two] = await sizes(doc, title); assert.equal(one, two); assert.ok(one > 260 && one < 310, `${one}`); assert.ok(await spill(doc, title) < -40); assert.equal(await card(page).isVisible(), false);
  await undo.click(); await settle(page); assert.deepEqual(await sizes(doc, title), [328, 328]); assert.equal(await card(page).isVisible(), true, '되돌리면 다시 알린다'); await page.getByRole('button', {name: '다시 실행'}).click(); await settle(page); assert.deepEqual(await sizes(doc, title), [one, one]);
  const shown = await alone(context, await save(page)); assert.deepEqual(await sizes(shown, title), [one, one]); assert.ok(await spill(shown, title) < -40); assert.deepEqual(errors, []);
});

const cuts = base(`<style>.scene{position:absolute;inset:0;overflow:hidden;visibility:hidden;background:#fff}.scene.on{visibility:visible}.scene h2,.one{white-space:nowrap}#h{position:absolute;left:120px;top:60px;font-size:150px;letter-spacing:6px;line-height:180px}#card{position:absolute;left:120px;top:320px;width:560px;height:120px;overflow:hidden}
#roll{position:absolute;left:0;top:560px;width:900px;overflow:hidden}#roll p{display:inline-block;white-space:nowrap;animation:roll 60s linear -25s infinite}@keyframes roll{from{transform:translateX(900px)}to{transform:translateX(-100%)}}#big{position:absolute;left:1500px;top:600px;font-size:260px;white-space:nowrap;color:#dde}
#wrap{position:absolute;left:1000px;top:320px;width:500px}.mask{overflow:hidden;width:900px;margin:40px 0 0 160px}.mask span{display:block;font-size:120px;white-space:nowrap}</style>
<section class="scene" id="s0"><h2 id="h">새솔 <b style="font-size:90px">봄</b> 소식</h2><div id="card"><p id="in" class="one">새솔 알림장</p></div><div id="roll"><p id="run">새솔 소식이 흘러갑니다</p></div><p id="big">새솔</p><p id="wrap">새솔 가정통신문은 월요일에 나가요</p></section>
<section class="scene" id="s1"><div class="mask"><span id="m0">새솔 학교</span></div><div class="mask"><span id="m1">봄 이야기</span></div></section>
<script>let at=0;const S=[...document.querySelectorAll('.scene')],go=i=>{at=i;S.forEach((n,k)=>n.classList.toggle('on',k===i));dispatchEvent(new Event('onbatang:change'))};window.onbatangPresentation={getState:()=>({index:at,total:2}),go};go(0)</script>`);
test('화면에서 바로 친 글이 장이나 가리는 칸 밖으로 잘리면 알리고 줄인다. 글자 사이와 줄 간격도 함께 줄고, 흘러가는 글과 걸친 글과 줄을 바꾸는 글은 그대로 둔다', options, async t => {
  const {page, doc, at, press, context, errors} = await setup(t, cuts), undo = page.getByRole('button', {name: '실행 취소'}), type = async (id, text) => { await retype(page, at, id, text, 0.1); await settle(page); };
  for (const [id, text] of [['#run', '새솔 소식이 더 길게 흘러갑니다 새솔 소식이 더 길게 흘러갑니다'], ['#big', '새솔초등학교'], ['#wrap', '새솔 가정통신문은 월요일에 나가고 화요일에는 학교 누리집에도 같은 글을 올려요']]) {
    await press(id); await page.getByRole('button', {name: '글 고치기'}).click(); await wait(page, 80); await page.keyboard.type(text); await page.keyboard.press('Escape'); await settle(page); assert.equal(await words(doc, id), text); assert.equal(await card(page).isVisible(), false, id);
  }
  await type('#in', '새솔 알림장은 저녁 여섯 시에 올려요'); assert.match(await card(page).innerText(), /‘새솔 알림장은 저녁/); await less(page).click(); await settle(page); assert.ok(await spill(doc, '#in', '#card') <= 0); const small = (await sizes(doc, '#in'))[0]; assert.ok(small >= 16 && small < 48, `${small}`);
  // 글자 사이와 줄 간격을 px 로 정해 둔 제목은 그것도 같은 비율로 준다
  await type('#h', '새솔초등학교 온 가족이 함께 읽는 봄 소식'); assert.equal(await card(page).isVisible(), true); const look = f => f.locator('#h').evaluate(n => { const s = getComputedStyle(n); return [s.fontSize, s.letterSpacing, s.lineHeight].map(parseFloat); }); await less(page).click(); await settle(page);
  const [fs, ls, lh] = await look(doc); assert.ok(fs < 110, `${fs}`); assert.ok(Math.abs(ls / fs - 6 / 150) < 0.002 && Math.abs(lh / fs - 180 / 150) < 0.01, [fs, ls, lh].join()); assert.ok(await spill(doc, '#h') < -40);
  const shown = await alone(context, await save(page)); assert.deepEqual(await look(shown), [fs, ls, lh]); assert.deepEqual(await sizes(shown, '#in'), [small]); await shown.close(); await undo.click(); await wait(page, 200); assert.deepEqual(await look(doc), [150, 6, 180]);
  // 그냥 두기로 닫으면 글을 또 고칠 때까지 알리지 않는다
  await page.getByRole('button', {name: '그냥 두기'}).click(); await settle(page); assert.equal(await card(page).isVisible(), false); await page.keyboard.press('Shift+ArrowDown'); await settle(page); assert.equal(await card(page).isVisible(), false); assert.deepEqual(errors, []);
});

test('낱말 바꾸기로 길어져 잘린 글도 알린다. 다른 장의 것은 그 장에 가면 알리고, 아주 긴 글은 줄이는 단추 대신 까닭을 적는다', options, async t => {
  const {page, doc, at, errors} = await setup(t, cuts); await page.locator('input[aria-label="찾을 말"]').fill('새솔'); await page.locator('input[aria-label="바꿀 말"]').fill('아름다운 새솔 언덕 초등학교'); await wait(page, 300); await page.getByRole('button', {name: '모두 바꾸기'}).click(); await wait(page, 900);
  assert.match(await card(page).innerText(), /글 2개가 길어서 다 보이지 않아요/); assert.equal(await card(page).evaluate(n => { const a = n.getBoundingClientRect(), b = n.parentElement.getBoundingClientRect(); return a.top >= b.top - 1 && a.bottom <= b.bottom + 1; }), true, '알림이 보이는 자리에 있다');
  await less(page).click(); await settle(page); assert.equal(await card(page).isVisible(), false); assert.ok(await spill(doc, '#in', '#card') <= 0 && await spill(doc, '#h') < 0); const [big, bold] = [...await sizes(doc, '#h'), ...await sizes(doc, '#h b')]; assert.ok(big < 150 && Math.abs(bold / big - 90 / 150) < 0.01, `안쪽 글도 같은 비율로 준다 ${big} ${bold}`);
  // 다음 장: 줄마다 칸으로 싼 제목도 두 줄을 함께 줄인다
  await page.getByRole('button', {name: '다음 장'}).click(); await wait(page, 1500); assert.match(await card(page).innerText(), /‘아름다운 새솔 언덕 초등학교 학교’/); await less(page).click(); await settle(page); const [a, b] = await sizes(doc, '.mask span'); assert.equal(a, b); assert.ok(a < 100 && await spill(doc, '#m0', '.mask') <= 0, `${a}`);
  await retype(page, at, '#m1', '아주 긴 글 '.repeat(40), 0.1); await wait(page, 900); assert.match(await card(page).innerText(), /글자를 줄여도 다 보이지 않아요/); assert.equal(await less(page).count(), 0); assert.deepEqual(errors, []);
});

test('아래로 긴 쪽에서 아래로 늘어난 글은 알리지 않는다', options, async t => {
  const {page, errors} = await start(t), {doc, at} = await openLong(page, base('<h1 style="padding:40px">봄 소식</h1><section style="height:700px;padding:40px"><p id="p">안내</p></section><section style="height:900px"></section>'));
  await retype(page, at, '#p', '아래로 길게 늘어나는 글입니다. '.repeat(40), 0.02); await settle(page); assert.ok(await doc.locator('#p').evaluate(n => n.offsetHeight) > 700); assert.equal(await card(page).isVisible(), false); assert.deepEqual(errors, []);
});

test('아래로 긴 쪽에서도 높이를 정해 두고 넘친 것을 숨기는 칸에서 잘린 글은 알리고 줄인다', options, async t => {
  const {page, errors} = await start(t), {doc, at} = await openLong(page, base('<h1 style="padding:40px">봄 소식</h1><div id="fix" style="margin:40px;width:600px;height:150px;overflow:hidden"><p id="f">안내</p></div><section style="height:1500px"></section>'));
  const over = () => doc.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('#f')); return Math.round(r.getBoundingClientRect().bottom - document.querySelector('#fix').getBoundingClientRect().bottom); });
  await retype(page, at, '#f', '우리 반 모두가 함께 만든 봄 소식을 가정에도 알려 드립니다. 월요일에 만나요', 0.02); await settle(page); assert.ok(await over() > 0); assert.equal(await card(page).isVisible(), true); await less(page).click(); await settle(page); assert.ok(await over() <= 0, `${await over()}`); assert.equal(await card(page).isVisible(), false); assert.deepEqual(errors, []);
});

test('아주 빨리 친 글도 화면에 바로 나오고, 잘리면 알리고, 다시 칠 때 끝까지 남아 있다', options, async t => {
  const {page, errors} = await start(t); await pick(page, 'class-numbers'); const {doc, at} = await opened(page), title = '#cover svg text.title:nth-of-type(3)', long = '우리 반 모두가 함께 세어 본 봄부터 겨울까지의 숫자 이야기', area = page.locator('textarea[aria-label="글 내용"]'), text = () => doc.locator(title).evaluate(n => n.textContent); await wait(page, 1200);
  const r = await at(title); await page.mouse.click(r.x + r.w * 0.12, r.y + r.h / 2); await area.click(); await page.keyboard.press('Control+a'); await page.keyboard.type(long); await wait(page, 100); assert.equal(await text(), long); await settle(page); assert.equal(await card(page).isVisible(), true);
  await page.keyboard.press('Tab'); await wait(page, 200); assert.equal(await area.inputValue(), long); assert.equal(await text(), long); assert.deepEqual(errors, []);
});

test('글꼴 창이 떠 있을 때의 글쇠와 붙여넣기는 발표에 닿지 않고, 글꼴 칸에서 Enter 와 F4 로 창을 연다', options, async t => {
  const {page, doc, press, errors} = await setup(t), win = page.locator('.fe-fontwin'), pick = page.locator('.cv-hx-panel .fe-fontbox select').first(), face = () => doc.evaluate(() => getComputedStyle(document.getElementById('title')).fontFamily);
  const many = () => doc.evaluate(() => document.body.querySelectorAll('*').length), shown = () => doc.evaluate(() => getComputedStyle(document.getElementById('title')).display);
  await press('#title'); await pick.waitFor(); await page.locator('.cv-hx-panel .fe-fontopen').first().click(); await win.waitFor(); await wait(page, 100);
  const pieces = await many(), row = () => page.evaluate(() => document.activeElement.dataset.font), first = await row();
  await page.keyboard.press('Delete'); assert.equal(await shown(), 'block', '고른 글이 지워지지 않는다');
  await page.keyboard.press('ArrowDown'); assert.notEqual(await row(), first, '화살표로 줄을 옮긴다');
  await page.evaluate(() => document.activeElement.dispatchEvent(Object.assign(new ClipboardEvent('paste', {bubbles: true, cancelable: true, clipboardData: Object.assign(new DataTransfer())})))); await wait(page, 100); assert.equal(await many(), pieces);
  const find = page.getByRole('searchbox', {name: '글꼴 찾기'}); await find.fill('주아'); await page.keyboard.press('Escape'); await win.waitFor({state: 'detached'}); assert.equal(await shown(), 'block');
  for (const key of ['Enter', 'F4']) { await pick.focus(); await page.keyboard.press(key); await win.waitFor(); await page.keyboard.press('Escape'); await win.waitFor({state: 'detached'}); }
  await pick.focus(); await page.keyboard.press('Enter'); await win.waitFor(); await find.fill('주아'); await page.keyboard.press('Enter'); await win.waitFor({state: 'detached'}); await wait(page); assert.match(await face(), /jua|주아/i);
  assert.deepEqual(errors, []);
});
