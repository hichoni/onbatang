// HTML 고치기의 원본 지키기와 저장(브라우저): 고쳐도 원본의 코드, 모습, 글자 모음이 그대로인지, 저장한 것과 저장하지 못한 것을 바르게 알리는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {alone, base, deck, drag, engines, leave, nothing, opened, openLong, options, png, retype, save, setup, start, stored, sure, visit, words} from './html-edit-kit.mjs';

const state = page => page.locator('.cv-hx-state').innerText();
const reopen = async (page, html) => { await leave(page); await page.locator('[data-html-edit-input]').setInputFiles({name: '다시.html', mimeType: 'text/html', buffer: Buffer.from(html)}); return opened(page); };
/** 글 앞에 더 적는다(안의 요소는 그대로 둔다) */
const before = async (page, at, selector, text) => { const r = await at(selector); await page.mouse.dblclick(r.x + 12, r.y + r.h / 2); await page.keyboard.press('Control+Home'); await page.keyboard.type(text); await page.keyboard.press('Escape'); await page.waitForTimeout(80); };
/** 저장소가 이 오류로 쓰기를 거절하게 한다. 빈 이름이면 풀어 준다. */
const refuse = (page, name) => page.evaluate(name => { const store = IDBObjectStore.prototype; window.put ||= store.put; store.put = name ? () => { throw new DOMException('Failed to execute put', name); } : window.put; }, name);
const button = (page, name) => page.getByRole('button', {name, exact: true});

test('고친 글 안의 원본 코드는 남고 새로 들어온 코드는 빠지며, 원본 요소의 모습은 원본대로 적힌다', options, async t => {
  const {page, context, errors} = await start(t);
  const source = base('<p id="p">보기 <b id="b" class="x" onclick="window.hit=1">여기</b><a id="a" href="javascript:void(window.went=1)">링크</a><img id="g" src="old.png" srcset="old2.png 2x"><iframe id="y" src="about:blank" title="영상"></iframe><script>window.kept=(window.kept||0)+1</script></p><div id="d"><svg id="v" viewBox="0 0 10 10"><foreignObject id="f" width="10" height="10"><i id="i">안</i></foreignObject></svg></div>');
  const made = await page.evaluate(async source => {
    const {openSource} = await import('/app/html-edit/source.js'), s = openSource(source), id = q => s.inside.doc.querySelector(q).getAttribute('data-oe'), at = q => ({from: id(q), steps: []});
    const html = `다시 <b data-oe="${id('#b')}" class="x on" style="opacity:0.13" onclick="window.bad=1">여기</b><a data-oe="${id('#a')}" href="#">링크</a><img data-oe="${id('#g')}" src="data:image/png;base64,AAAA"><iframe data-oe="${id('#y')}" src="about:blank" style="opacity:.2"></iframe><script>window.kept=(window.kept||0)+1<\/script><script>window.bad=2<\/script><i onclick="window.bad=3">새 글</i><u onclick="window.hit=1">새 줄</u><a href="javascript:window.bad=4">새 링크</a><iframe srcdoc="x"></iframe>`;
    const list = [{id: id('#g'), sig: 'img|old.png', css: {}, src: 'data:image/png;base64,BBBB'}, {id: id('#p'), sig: 'p|보기여기링크', css: {}, html}, {id: 'nsvg', css: {}, add: {tag: 'svg', attrs: {viewBox: '0 0 4 4'}, path: at('#d')}, html: '<circle r="2"></circle>'}, {id: 'nin', css: {}, add: {tag: 'em', attrs: {}, path: at('#i')}, html: '칸'}];
    const first = s.build(list), again = openSource(first), look = text => { const d = new DOMParser().parseFromString(text, 'text/html'), q = v => d.querySelector(v); return {b: ['class', 'style', 'onclick'].map(n => q('#b').getAttribute(n)), a: q('#a').getAttribute('href'), img: [q('#g').getAttribute('src'), q('#g').hasAttribute('srcset')], code: [...d.querySelectorAll('#p script')].map(n => n.textContent), extra: ['i', 'u', 'a:not([id])'].map(v => q('#p ' + v).outerHTML), frames: [...d.querySelectorAll('iframe')].map(n => [n.id, n.title, n.hasAttribute('style')]), svg: [q('[data-oe=nsvg]').namespaceURI.slice(-3), q('[data-oe=nsvg]').getAttribute('viewBox'), q('[data-oe=nin]').namespaceURI.slice(-4)]}; };
    let stopped = ''; try { s.build([...list, {id: '없는 번호', css: {}}]); } catch (error) { stopped = error.message; }
    return {html: first, first: look(first), second: look(again.build(again.edits)), ids: again.edits.map(e => [e.id, e.src]), back: again.build([]) === s.build([{id: 'root', css: {}}]).replace(/<script id="onba-html-edits-[\s\S]*?<\/script>/g, ''), src: again.inside.doc.querySelector('#g').getAttribute('src'), stopped};
  }, source);
  assert.deepEqual(made.first, {b: ['x', null, 'window.hit=1'], a: 'javascript:void(window.went=1)', img: ['data:image/png;base64,BBBB', false], code: ['window.kept=(window.kept||0)+1'], extra: ['<i>새 글</i>', '<u>새 줄</u>', '<a>새 링크</a>'], frames: [['y', '영상', false]], svg: ['svg', '0 0 4 4', 'html']});
  assert.deepEqual(made.second, made.first, '다시 열어 저장해도 같다'); assert.deepEqual(made.ids.map(v => v[1]), ['data:image/png;base64,BBBB', undefined, undefined, undefined], '고친 글 안에서 바꾼 그림은 따로 되돌릴 수 있게 남는다');
  assert.equal(made.src, 'old.png'); assert.equal(made.back, true, '모두 되돌리면 원본과 같다'); assert.match(made.stopped, /저장을 멈췄어요/, '다시 읽어 빠진 것이 있으면 멈춘다');
  const shown = await alone(context, made.html); await shown.locator('#b').click(); await shown.locator('#a').click(); await shown.waitForFunction(() => window.went); assert.deepEqual(await shown.evaluate(() => [window.hit, window.went, window.kept, window.bad]), [1, 1, 1, undefined]); assert.deepEqual(errors, []);
});

test('움직이는 중에 고친 글, 앞의 것을 지운 글, 복제한 벡터 그림이 화면과 저장본에서 제 모습이다', options, async t => {
  const {page, doc, at, press, context, errors} = await setup(t, base(`<style>.a{color:rgb(200,0,0)}.b{color:rgb(0,0,200)}</style><h1 id="t">봄 <b id="b" onclick="window.hit=1">소풍</b> 안내</h1><p id="s"><span style="color:rgb(200,0,0)">빨강</span><span style="color:rgb(0,0,200)">파랑</span></p><div id="m"></div>
<div id="c" style="display:flex;gap:20px"><svg id="v" viewBox="0 0 100 50" width="300" height="150"><rect width="100" height="50" fill="#39f"/></svg></div><script>const b=document.getElementById('b');let n=0;setInterval(()=>{n=(n+7)%90;b.style.opacity=.1+n/100;b.className='on'},30);document.getElementById('m').innerHTML='<p id="q"><span class="a">하나</span><span class="b">둘</span></p>'</script>`));
  await before(page, at, '#t', '새 '); assert.match(await words(doc, '#t'), /^새 봄 소풍/);
  const cut = async selector => { const r = await at(selector); await page.mouse.dblclick(r.x + 12, r.y + r.h / 2); await doc.evaluate(s => { const range = document.createRange(); range.selectNodeContents(document.querySelector(s + ' span')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); }, selector); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await page.waitForTimeout(80); };
  const left = (frame, selector) => frame.locator(selector + ' span').evaluateAll(list => list.filter(n => n.offsetWidth).map(n => n.textContent + getComputedStyle(n).color)), blue = 'rgb(0, 0, 200)', red = 'rgb(200, 0, 0)';
  await cut('#s'); assert.deepEqual(await left(doc, '#s'), ['파랑' + blue]); await cut('#q'); assert.deepEqual(await left(doc, '#q'), ['둘' + blue]);
  for (let i = 0; i < 2; i++) await button(page, '실행 취소').click(); await page.waitForTimeout(80); assert.deepEqual([await left(doc, '#s'), await left(doc, '#q')], [['빨강' + red, '파랑' + blue], ['하나' + red, '둘' + blue]]);
  for (let i = 0; i < 2; i++) await button(page, '다시 실행').click();
  await press('#v rect'); await button(page, '복제').click(); await page.waitForTimeout(150);
  const size = f => f.locator('#c > :nth-child(2) rect').evaluate(n => { const r = n.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }); assert.deepEqual(await size(doc), [300, 150]);
  const html = await save(page), kept = await page.evaluate(html => { const n = new DOMParser().parseFromString(html, 'text/html').getElementById('b'); return [n.getAttribute('style'), n.getAttribute('class'), n.getAttribute('onclick')]; }, html);
  assert.deepEqual(kept, [null, null, 'window.hit=1']); const shown = await alone(context, html); await shown.locator('#b').click();
  assert.equal(await shown.evaluate(() => window.hit), 1); assert.deepEqual([await words(shown, '#t'), await left(shown, '#s'), await left(shown, '#q'), await size(shown)], ['새 봄 소풍 안내', ['파랑' + blue], ['둘' + blue], [300, 150]]); assert.deepEqual(errors, []);
});

test('다른 글자 모음으로 적힌 파일도 한글이 깨지지 않고, 빈 줄로 시작하는 글이 저장할 때마다 줄지 않는다', options, async t => {
  // '한글' 을 euc-kr 로 적은 파일
  const korean = Buffer.from([0xc7, 0xd1, 0xb1, 0xdb]), file = Buffer.concat([Buffer.from('<!doctype html><html><head><meta http-equiv="Content-Type" content="text/html; charset=euc-kr"><title>t</title></head><body style="font-size:60px"><h1 id="t">'), korean, Buffer.from('</h1><pre id="p">\n\n\n\none</pre></body></html>')]);
  const {page, doc, at, context, errors} = await setup(t, file); assert.equal(await words(doc, '#t'), '한글');
  // 내려받은 바이트를 글자 모음을 모르는 채로 연다
  const got = async () => { const [d] = await Promise.all([page.waitForEvent('download'), button(page, 'HTML 내려받기').click()]); const body = await readFile(await d.path()), other = await context.newPage(); await other.route('**/kr.html', r => r.fulfill({body, contentType: 'text/html'})); await other.goto('http://localhost/kr.html'); const text = [await other.locator('#t').innerText(), await other.locator('#p').evaluate(n => n.textContent)]; await other.close(); return text; };
  assert.deepEqual(await got(), ['한글', '\n\n\none'], '고치지 않고 내려받아도 한글이 보인다'); await retype(page, at, '#t', '고친 한글', 0.05); assert.deepEqual(await got(), ['고친 한글', '\n\n\none']);
  const lines = await page.evaluate(async html => { const {openSource} = await import('/app/html-edit/source.js'), out = []; for (let i = 0; i < 3; i++) { const s = openSource(html); html = s.build([{id: 'root', css: {'--a': String(i)}}]); const d = new DOMParser().parseFromString(html, 'text/html'); out.push([d.querySelector('pre').textContent, d.querySelector('textarea').value, d.querySelector('template').content.textContent, d.querySelectorAll('meta').length]); } return out; }, base('<pre>\n\n\n셋</pre><textarea>\n\n둘</textarea><template><pre>\n\n둘</pre></template>'));
  assert.deepEqual(lines, Array(3).fill(['\n\n셋', '\n둘', '\n둘', 1])); assert.deepEqual(errors, []);
});

test('새로 넣은 큰 그림은 저장본에 한 번만 담기고, 다시 열어 저장해도 그대로다', options, async t => {
  const {page, doc, press, context, errors} = await setup(t), big = Buffer.concat([await png(page, '#3aa0a8'), Buffer.alloc(800000, 7)]), url = 'data:image/png;base64,' + big.toString('base64');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button(page, '그림 넣기').click()]); await chooser.setFiles({name: '큰 그림.png', mimeType: 'image/png', buffer: big}); await doc.locator('img').waitFor(); await page.waitForTimeout(200);
  const one = await save(page); assert.ok(one.length < url.length * 1.1, `${one.length} / ${url.length}`);
  const next = await reopen(page, one), same = f => f.locator('img').evaluateAll((list, url) => list.map(n => n.src === url && n.offsetWidth > 100), url); await page.waitForTimeout(200); assert.deepEqual(await same(next.doc), [true]); assert.deepEqual(await page.locator('.cv-hx-list li span').allTextContents(), ['넣은 그림']);
  // 복제한 그림도 두 번 담지 않는다
  await next.press('img'); await page.keyboard.press('Control+d'); await page.waitForTimeout(200); assert.deepEqual(await same(next.doc), [true, true]);
  await button(page, '저장').click(); await page.locator('.cv-hx-state', {hasText: '저장했어요'}).waitFor(); const two = (await stored(page)).find(v => v !== one); assert.ok(two.length < url.length * 2.1, `${two.length}`);
  assert.deepEqual(await same(await alone(context, two)), [true, true]); assert.ok(press); assert.deepEqual(errors, []);
});

/** 고친 목록으로 저장본을 만든다. list 는 요소를 찾는 at(선택자) → 자리, id(선택자) → 번호를 받아 고친 것들을 돌려주는 함수의 글이다. */
const built = (page, source, list, long) => page.evaluate(async ([source, list, long]) => {
  const {openSource} = await import('/app/html-edit/source.js'), s = openSource(source), id = q => s.inside.doc.querySelector(q).getAttribute('data-oe'), at = q => ({from: id(q), steps: []});
  try { return s.build((0, eval)(list)({at, id}), undefined, long); } catch (error) { return error.message; }
}, [source, String(list), long]);

test('저장본에 붙인 것은 발표가 준비를 마친 뒤에 들어간다: 사진이 두 번 나오지 않고, 발표가 원래 카드나 장으로 세지 않으며, 스크립트가 막히거나 인쇄할 때도 빠지지 않는다', {...options, timeout: 180000}, async t => {
  const {page, errors} = await start(t), photo = 'data:image/png;base64,' + Buffer.concat([await png(page, '#e03030'), Buffer.alloc(900000, 7)]).toString('base64');
  // 카드마다 자료를 채우고, 오른쪽 글쇠를 누를 때마다 카드를 하나씩 보이는 발표
  const source = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>body{margin:0;font-size:40px}.card{opacity:0}.card.on{opacity:1}.card img{width:200px}</style></head><body><main id="deck"><section class="slide" id="a"><div class="card"><p>봄</p></div><div class="card"><p>여름</p></div></section><section class="slide" id="b"><h2>둘째 장</h2></section></main>
<script>const data=['312명','24명'],cards=[...document.querySelectorAll('.card')];window.seen=[];const count=()=>seen.push([document.querySelectorAll('.card').length,document.querySelectorAll('#deck > *').length]);
cards.forEach((n,i)=>{n.querySelector('p').textContent=data[i].trim();n.classList.remove('on')});count();document.addEventListener('DOMContentLoaded',count);addEventListener('load',count);
let step=0;addEventListener('keydown',()=>{step++;cards.forEach((n,i)=>n.classList.toggle('on',i<step))});window.filled=true</script></body></html>`;
  const html = (await built(page, source, ({at}) => [
    {id: 'nphoto', css: {position: 'absolute', left: '40px', top: '400px'}, add: {tag: 'div', attrs: {class: 'card on'}, path: at('#b')}, html: '<img alt="" src="PHOTO">'},
    {id: 'nslide', css: {}, add: {tag: 'section', attrs: {class: 'slide'}, path: at('#deck')}, html: '<h2>복제한 장</h2>'},
    {id: 'nword', css: {color: '#ff0000'}, add: {tag: 'div', attrs: {}, path: at('#b')}, html: '넣은 글'}])).replaceAll('PHOTO', photo);
  const look = f => f.evaluate(() => ({seen: window.seen, filled: window.filled, photos: [...document.querySelectorAll('[data-oe="nphoto"] img')].map(n => n.offsetWidth), shown: [...document.querySelectorAll('.card')].map(n => getComputedStyle(n).opacity).join(), word: document.querySelector('[data-oe="nword"]')?.innerText, slides: document.querySelectorAll('.slide').length}));
  for (const [name, browser] of await engines(t)) {
    for (const how of ['page', 'frame']) {
      const s = await visit(t, browser, html, how); assert.deepEqual(await look(s.frame), {seen: [[2, 2], [2, 2], [2, 2]], filled: true, photos: [200], shown: '0,0,1', word: '넣은 글', slides: 3}, `${name} ${how}`);
      if (how === 'page') { await s.page.keyboard.press('ArrowRight'); assert.equal((await look(s.frame)).shown, '1,0,1', `${name}: 하나씩 보이는 카드에 붙인 것이 끼어들지 않는다`); } assert.deepEqual(s.errors, [], `${name} ${how}`); await s.close();
    }
    const off = await visit(t, browser, html, 'page', {javaScriptEnabled: false}); assert.deepEqual([await off.page.locator('[data-oe="nword"]').innerText(), await off.page.locator('[data-oe="nphoto"] img').count(), await off.page.locator('.slide').count()], ['넣은 글', 1, 3], `${name}: 스크립트가 막힌 곳`); await off.close();
    // 열자마자 인쇄하는 활동지: 브라우저는 인쇄할 모습을 만들기 직전에 beforeprint 를 알린다
    const print = await visit(t, browser, html.replace('window.filled=true', "addEventListener('load',()=>{dispatchEvent(new Event('beforeprint'));window.printed=document.querySelectorAll('[data-oe^=n]').length})")); assert.equal(await print.frame.evaluate(() => window.printed), 3, `${name}: 인쇄`); await print.close();
    // 바깥에서 받는 그림이 없어도 넣은 것은 나온다
    const late = await visit(t, browser, html.replace('<main', '<img src="/late" hidden><main'), 'page'); assert.equal((await look(late.frame)).word, '넣은 글', name); await late.close();
  }
  assert.deepEqual(errors, []);
});

test('표의 칸과 줄을 다른 장에 붙여 저장해도 글만 따로 남지 않고, 큰 표가 있는 장에 넣은 글은 엣지와 WebKit 에서 제자리다', {...options, timeout: 180000}, async t => {
  const source = base('<style>.s{position:absolute;inset:0;width:1920px;height:1080px;padding:60px;box-sizing:border-box;display:none;background:#fff}.s.on{display:block}table{width:1800px;height:800px;border-collapse:collapse;font-size:40px}td{padding:20px;border:1px solid #999}</style><section class="s on" id="a"><h2>모둠 표</h2><table><tbody id="rows"><tr id="row"><td id="cell">1모둠</td><td><b>자료</b> 찾기</td></tr><tr><td>2모둠</td><td>정리하기</td></tr></tbody></table></section><section class="s" id="b"><h2>둘째 장</h2></section><script>let at=0;const all=[...document.querySelectorAll(".s")];window.onbatangPresentation={getState:()=>({index:at,total:2,title:"",notes:"",cues:[]}),go:i=>{at=Math.max(0,Math.min(1,i));all.forEach((n,k)=>n.classList.toggle("on",k===at));dispatchEvent(new Event("onbatang:change"))}}</script>');
  const {page, doc, at, press, context, errors} = await setup(t, source), wait = (ms = 200) => page.waitForTimeout(ms), go = async name => { await button(page, name).click(); await wait(); }; await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  for (const [up, y] of [[0, -200], [1, 0]]) { await press('#cell'); if (up) await go('바깥 칸 고르기'); await page.keyboard.press('Control+c'); await wait(); await go('다음 장'); await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Control+v'); await wait(); if (y) { const r = await at('#b [data-oe^="n"]'); await drag(page, [r.x + r.w / 2, r.y + r.h / 2], [900 * r.k, 400 * r.k]); } await nothing(page); await go('이전 장'); }
  // 표가 화면의 반을 넘어도 넣은 글은 표가 아니라 장에 들어간다
  await go('글 넣기'); await page.keyboard.press('Control+a'); await page.keyboard.type('표 위의 글'); await page.keyboard.press('Escape'); await wait(); const r = await at('#a > [data-oe^="n"]'); await drag(page, [r.x + r.w / 2, r.y + r.h / 2], [0, 200 * r.k]);
  const look = f => f.evaluate(() => [0, 1].map(i => { onbatangPresentation.go(i); const s = document.querySelector('.s.on'); return {글: [...s.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join(''), 것: [...s.querySelectorAll('[data-oe^="n"]:not([data-oe*="-"])')].map(n => { const r = n.getBoundingClientRect(); return {이름: `${n.localName} ${n.textContent.trim()}`, 자리: [r.left, r.top, r.width, r.height].map(Math.round)}; })}; }));
  const near = (now, want, why) => { assert.deepEqual(now.map(v => [v.글, v.것.map(n => n.이름)]), want.map(v => [v.글, v.것.map(n => n.이름)]), why); now.forEach((v, i) => v.것.forEach((n, k) => assert.ok(n.자리.every((x, j) => Math.abs(x - want[i].것[k].자리[j]) <= 12), `${why} ${n.이름}: ${n.자리} / ${want[i].것[k].자리}`))); };
  await nothing(page); const want = await look(doc); assert.deepEqual(want.map(v => [v.글, v.것.map(n => n.이름)]), [['', ['div 표 위의 글']], ['', ['td 1모둠', 'tr 1모둠자료 찾기']]]); const html = await save(page);
  for (const [name, browser] of await engines(t)) for (const how of ['page', 'frame']) { const s = await visit(t, browser, html, how); near(await look(s.frame), want, `${name} ${how}`); assert.deepEqual(s.errors, []); await s.close(); }
  // 다시 열어 저장하기를 되풀이해도 글이 쌓이지 않고, 모두 되돌리면 처음 글만 남는다
  const next = await reopen(page, html); near(await look(next.doc), want, '다시 연 화면'); for (let n = await page.locator('.cv-hx-list li').count(); n; n--) { await page.locator('.cv-hx-list li').first().getByRole('button', {name: '되돌리기'}).click(); await wait(80); }
  const flat = f => page.evaluate(h => new DOMParser().parseFromString(h, 'text/html').documentElement.outerHTML, f); assert.equal(await flat(await save(page)), await flat(source)); assert.deepEqual(errors, []);
});

test('벡터 무대의 그림을 복제해 저장해도 다음 장이 그대로고, 원본의 짜임이 달라지는 저장은 멈춘다', options, async t => {
  const {page, errors} = await start(t), dot = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const source = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>벡터</title></head><body><svg id="s" viewBox="0 0 1920 1080"><g id="a"><g id="duo"><rect width="640" height="440" fill="#fff"/><image id="pic" href="${dot}" width="600" height="400"/><text y="620">사진 설명</text></g><foreignObject id="f" width="300" height="100"><div id="d">칸 <b>글</b></div></foreignObject></g><g id="b"><rect width="1920" height="1080" fill="#fee"/><text id="t" x="100" y="900">둘째 장</text></g></svg><table id="w"><tbody><tr id="r"><td>칸</td></tr><tr><td>다음 줄</td></tr></tbody></table><p id="p">문단</p></body></html>`;
  const html = await built(page, source, ({at, id}) => [
    {id: 'nduo', svg: true, css: {translate: '24px 24px'}, add: {tag: 'g', attrs: {}, path: at('#a')}, html: '<rect width="640" height="440" fill="#fff"></rect><image href="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" width="600" height="400"></image><text y="620">사진 설명</text>'},
    {id: 'npic', css: {}, add: {tag: 'svg', attrs: {viewBox: '0 0 10 10'}, path: at('#d')}, html: '<image href="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" width="10" height="10"></image>'},
    {id: id('#d'), sig: 'div|칸글', css: {}, html: `칸 <b data-oe="${id('#d b')}">새 글</b>`}]);
  const seen = await page.evaluate(async ([html, source]) => {
    const {openSource} = await import('/app/html-edit/source.js'), d = new DOMParser().parseFromString(html, 'text/html'), s = openSource(html), two = s.build(s.edits), v = openSource(two), NS = 'http://www.w3.org/2000/svg';
    return {vector: [...d.querySelectorAll('image')].map(n => n.namespaceURI === NS), html: d.querySelectorAll('img').length, next: [d.querySelector('#b').parentElement.id, d.querySelector('#t').parentElement.id, d.querySelector('#f b').textContent], back: s.build([]) === '<!DOCTYPE html>' + new DOMParser().parseFromString(source, 'text/html').documentElement.outerHTML || s.build([]), again: v.build(v.edits) === two};
  }, [html, source]);
  assert.deepEqual(seen, {vector: [true, true, true], html: 0, next: ['s', 'b', '새 글'], back: true, again: true});
  // 표의 줄에 바로 놓인 표는 다시 읽을 때 바깥 표를 닫아 그 뒤의 줄이 사라진다
  assert.match(await built(page, source, ({at}) => [{id: 'nbad', css: {}, add: {tag: 'table', attrs: {}, path: at('#r')}, html: ''}]), /저장을 멈췄어요/);
  // 문단 안에 넣은 칸도 원본의 문단을 둘로 나누지 않는다
  const inside = await built(page, source, ({at}) => [{id: 'nbox', css: {}, add: {tag: 'div', attrs: {}, path: at('#p')}, html: '넣은 칸'}]); assert.equal(await page.evaluate(html => new DOMParser().parseFromString(html, 'text/html').querySelectorAll('p').length, inside), 1);
  const s = await visit(t, (await engines(t))[0][1], inside); assert.equal(await s.frame.locator('#p').innerText().then(v => v.replace(/\s+/g, ' ')), '문단 넣은 칸'); assert.deepEqual(errors, []);
});

test('큰 사진이 든 칸을 여러 번 붙여도 사진을 두 번씩 담지 않고, 너무 커서 저장하지 못하면 내려받으라고 알린다', options, async t => {
  const {page, errors} = await start(t), photo = 'data:image/png;base64,' + Buffer.concat([await png(page, '#3aa0a8'), Buffer.alloc(800000, 7)]).toString('base64');
  const source = base('<main id="m" style="height:1000px;position:relative"><h1 id="t">제목</h1><pre id="q"></pre></main>'), many = (await built(page, source, ({at}) => [0, 1, 2].map(i => ({id: 'n' + i, css: {position: 'absolute', left: '0px', top: 200 + i * 200 + 'px'}, add: {tag: 'div', attrs: {}, path: at('#m')}, html: `<pre>\n\n칸 ${i}</pre><b data-oe="n${i}-1">글 ${i}</b><img alt="" width="150" src="PHOTO${'x'.repeat(200000)}">`})))).replaceAll('PHOTO' + 'x'.repeat(200000), photo);
  assert.ok(many.length < photo.length * 3.2, `${many.length} / ${photo.length}`);
  await page.locator('[data-html-edit-input]').setInputFiles({name: '큰.html', mimeType: 'text/html', buffer: Buffer.from(many)}); const {doc, at} = await opened(page), look = f => f.evaluate(() => [...document.querySelectorAll('[data-oe^=n]:not([data-oe*="-"])')].map(n => [n.querySelector('pre').textContent, n.querySelector('b').textContent, n.querySelector('img').src.length, n.offsetTop])), want = [0, 1, 2].map(i => [`\n칸 ${i}`, `글 ${i}`, photo.length, 200 + i * 200]);
  assert.deepEqual(await look(doc), want, '다시 연 고치기 화면'); await retype(page, at, '#t', '새 제목', 0.05); const html = await save(page); assert.ok(html.length < photo.length * 3.2, `${html.length}`);
  for (const [name, browser] of await engines(t)) { const s = await visit(t, browser, html); assert.deepEqual([await look(s.frame), await words(s.frame, '#t')], [want, '새 제목'], name); await s.close(); }
  // 브라우저가 한 번에 적을 수 있는 크기를 넘었을 때(엣지와 크롬의 오류 글)
  await retype(page, at, '#t', '또 새 제목', 0.05); await page.evaluate(() => { const store = IDBObjectStore.prototype; window.put ||= store.put; store.put = () => { throw new DOMException('The serialized keys and/or value are too large (size=133200064 bytes, max=133169152 bytes).', 'UnknownError'); }; });
  await button(page, '저장').click(); await page.locator('#toast.show').filter({hasText: /너무 커서.*HTML 내려받기/}).waitFor(); await refuse(page, ''); assert.match(await save(page), /또 새 제목<\/h1>/); assert.deepEqual(errors, []);
});

test('길게 내려가는 쪽을 고쳐 짧아져도, 저장본을 다시 열면 긴 쪽으로 열린다', options, async t => {
  const {page, errors} = await start(t), {press} = await openLong(page, base('<main><h1 id="t">안내</h1><div id="x" style="height:300px;background:#eef">지울 칸</div><div id="y" style="height:1000px;background:#fee">남을 칸</div></main>')), mode = () => page.evaluate(() => [document.querySelector('.cv-hx-frame').style.width, [...document.querySelectorAll('.cv-hx-bar button')].find(n => n.textContent === '이전 장').hidden]);
  assert.deepEqual(await mode(), ['1280px', true]); await press('#x'); await page.keyboard.press('Delete'); await page.waitForTimeout(150); await nothing(page); const html = await save(page); await reopen(page, html); assert.deepEqual(await mode(), ['1280px', true]);
  // 장이 있는 발표는 그대로다
  await leave(page); await page.locator('[data-html-edit-input]').setInputFiles({name: '장.html', mimeType: 'text/html', buffer: Buffer.from(await built(page, deck, ({id}) => [{id: id('#box'), css: {width: '300px'}}], false))}); await opened(page); assert.deepEqual(await mode(), ['1920px', false]); assert.deepEqual(errors, []);
});

test('그림이 늦게 와서 길어지는 쪽도 길게 내려가는 쪽으로 열리고, 한 장에 드는 것은 장으로 열린다', options, async t => {
  const {page, errors} = await start(t), mode = () => page.locator('.cv-hx-frame').evaluate(n => n.style.width), slow = createServer((_, res) => setTimeout(() => { res.setHeader('Content-Type', 'image/svg+xml'); res.end('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="2400"/>'); }, 700)); await new Promise(done => slow.listen(0, '127.0.0.1', done)); t.after(() => slow.close());
  for (const [body, want] of [[`<h1>안내</h1><img src="http://127.0.0.1:${slow.address().port}/a.svg">`, '1280px'], ['<h1>안내</h1><div style="height:2600px"></div>', '1280px'], ['<main style="height:1080px"><h1>한 장</h1></main>', '1920px']]) { await page.locator('[data-html-edit-input]').setInputFiles({name: '쪽.html', mimeType: 'text/html', buffer: Buffer.from(base(body))}); await opened(page); await page.waitForTimeout(600); assert.equal(await mode(), want, body); await leave(page); }
  assert.deepEqual(errors, []);
});

test('저장한 형편을 바르게 알린다: 내려받기는 저장이 아니고, 치던 글을 못 받으면 멈추며, 친 글은 다시 실행으로 돌아온다', options, async t => {
  // 발표의 스크립트가 고치는 화면보다 먼저 듣고 있다가, mute 이면 finish 를 가로막는다
  const {page, doc, at, errors} = await setup(t, deck.replace('<script>', "<script>addEventListener('message',e=>{if(window.mute&&e.data.type==='finish')e.stopImmediatePropagation()});")), saveBtn = button(page, '저장'), asks = () => page.evaluate(() => !dispatchEvent(new Event('beforeunload', {cancelable: true}))), toast = page.locator('#toast.show');
  assert.deepEqual([await state(page), await saveBtn.isDisabled(), await asks()], ['', true, false]);
  const r = await at('#title'); await page.mouse.dblclick(r.x + 60, r.y + r.h / 2); await page.waitForTimeout(80); assert.deepEqual([await state(page), await saveBtn.isDisabled(), await asks()], ['고치는 중', false, true], '치는 중에도 저장하지 않은 것이다');
  await page.keyboard.press('Escape'); await page.waitForTimeout(80); assert.deepEqual([await state(page), await saveBtn.isDisabled()], ['', true]);
  await retype(page, at, '#title', '하나'); await Promise.all([page.waitForEvent('download'), button(page, 'HTML 내려받기').click()]); await toast.filter({hasText: '온바탕에도 남기려면 저장을 눌러 주세요'}).waitFor();
  assert.deepEqual([await state(page), await saveBtn.isDisabled(), await asks()], ['고치는 중', false, true]); await save(page); assert.deepEqual([await state(page), await saveBtn.isDisabled(), await asks()], ['저장했어요', true, false]);
  // 알림은 고치는 화면 위에 보인다
  assert.equal(await toast.filter({hasText: '고친 HTML을 저장했어요.'}).evaluate(n => { const b = n.getBoundingClientRect(); n.style.pointerEvents = 'auto'; const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); n.style.pointerEvents = ''; return top === n && n.getAttribute('role'); }), 'status');
  // 치는 중에 바깥에서 실행 취소: 친 글이 버려지지 않는다
  const type = async text => { const r = await at('#title'); await page.mouse.dblclick(r.x + 60, r.y + r.h / 2); await page.keyboard.type(text); };
  await type('둘'); await button(page, '실행 취소').click(); await page.waitForTimeout(150); assert.equal(await words(doc, '#title'), '하나'); await page.keyboard.press('Control+y'); await page.waitForTimeout(100); assert.equal(await words(doc, '#title'), '둘');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(100); assert.equal(await words(doc, '#title'), '하나'); await type(''); await button(page, '실행 취소').click(); await page.waitForTimeout(150); assert.equal(await words(doc, '#title'), '하나', '친 것이 없으면 그 전의 일을 되돌리지 않는다');
  // 화면 안에서 누른 Ctrl+Z 와 Ctrl+Y
  await type('셋'); await page.keyboard.press('Control+z'); await page.waitForTimeout(60); assert.equal(await words(doc, '#title'), '하나'); await page.keyboard.press('Control+y'); await page.waitForTimeout(60); assert.equal(await words(doc, '#title'), '셋');
  // 치던 글을 마무리했다는 답이 오지 않는다
  await doc.evaluate(() => { window.mute = true; });
  await saveBtn.click(); await toast.filter({hasText: '치던 글을 마무리하지 못했어요. 잠시 뒤 다시 저장해 주세요.'}).waitFor(); assert.equal(await state(page), '저장하지 못했어요'); assert.doesNotMatch((await stored(page))[0], /셋<\/h1>/); await doc.evaluate(() => { window.mute = false; });
  // 자리가 모자라거나 저장소가 거절하면 한국어로 알리고, 풀리면 다시 저장된다
  await refuse(page, 'QuotaExceededError'); await saveBtn.click(); await toast.filter({hasText: '이 기기에 자리가 모자라요. HTML로 내려받아 두세요.'}).waitFor(); assert.deepEqual([await state(page), await saveBtn.isDisabled(), await asks()], ['저장하지 못했어요', false, true]);
  await refuse(page, 'UnknownError'); await saveBtn.click(); await toast.filter({hasText: '저장하지 못했어요. 잠시 뒤 다시 저장해 주세요.'}).waitFor(); await refuse(page, ''); assert.match(await save(page), /셋<\/h1>/); assert.equal(await state(page), '저장했어요'); await leave(page); assert.deepEqual(errors, []);
});

test('온바탕에 든 발표: 저장을 누르면 이 기기에 다 적힌 뒤에 알리고, 계정에 올리지 못한 것과 저장하지 못한 것을 나누어 알린다', options, async t => {
  const fixture = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {setStorageName,listDesigns} from '/app/store.js';setStorageName('html-keep');try{for(const k of ['home','editor','news-0.45'])localStorage.setItem('onbatang-tour-seen-v1:'+k,'1');}catch{}
window.pushed=[];window.records=listDesigns;await startMinican({storage:'html-keep',sync:{pull:async()=>({records:[],deleted:[]}),push:async r=>{if(window.offline)throw Error('offline');window.pushed.push(r.slides[0].web.html);},drop:async()=>{}}});window.ready=true;</script>`;
  const {page, errors} = await start(t, undefined, {path: '/keep.html', overlay: new Map([['keep.html', fixture]])}), toast = page.locator('#toast.show'); await page.waitForFunction(() => window.ready);
  await page.locator('[data-html-input]').setInputFiles({name: '시험 발표.html', mimeType: 'text/html', buffer: Buffer.from(deck)}); await page.locator('[data-html-edit]').click(); let {doc, at} = await opened(page);
  const keep = async () => { await button(page, '저장').click(); await page.waitForFunction(() => /^저장(했|하지)/.test(document.querySelector('.cv-hx-state').textContent)); return state(page); };
  await retype(page, at, '#title', '하나'); assert.equal(await keep(), '저장했어요'); assert.match((await stored(page))[0], /하나<\/h1>/, '알린 때에는 이미 적혀 있다'); assert.match(await page.evaluate(() => window.pushed.at(-1)), /하나<\/h1>/);
  // 이어서 또 저장된다(고치는 화면이 떠 있는 동안에도 열린 자료는 그대로다). 계정에만 못 올린 것은 저장한 것이다
  await page.evaluate(() => { window.offline = true; }); await retype(page, at, '#title', '둘'); assert.equal(await keep(), '저장했어요'); await toast.filter({hasText: '이 기기에는 저장했어요. 계정에는 아직 올리지 못했으니'}).waitFor(); assert.match((await stored(page))[0], /둘<\/h1>/); await page.evaluate(() => { window.offline = false; });
  await retype(page, at, '#title', '셋'); await refuse(page, 'QuotaExceededError'); assert.equal(await keep(), '저장하지 못했어요'); await toast.filter({hasText: '이 기기에 저장하지 못했어요.'}).waitFor(); assert.match((await stored(page))[0], /둘<\/h1>/);
  page.once('dialog', d => d.dismiss()); await button(page, '나가기').click(); await page.waitForTimeout(100); assert.equal(await page.locator('.cv-hx').count(), 1, '저장하지 못했으면 묻는다'); await refuse(page, '');
  await button(page, '저장').click(); await page.locator('.cv-hx-state', {hasText: '저장했어요'}).waitFor(); assert.match((await stored(page))[0], /셋<\/h1>/); await leave(page);
  // 창을 바로 새로 열어도 남아 있다
  await page.reload(); await page.waitForFunction(() => window.ready); assert.match((await stored(page))[0], /셋<\/h1>/); assert.ok(doc);
  // 첫 화면에서 바로 연 것도 계정에 올라간 것을 보고 알린다. 새 자료로 담기고, 이어서 저장하면 그 자료가 바뀐다
  await page.evaluate(() => { window.offline = true; }); await page.locator('[data-html-edit-input]').setInputFiles({name: '첫 화면.html', mimeType: 'text/html', buffer: Buffer.from(deck)}); ({at} = await opened(page));
  await retype(page, at, '#title', '넷'); assert.equal(await keep(), '저장했어요'); await toast.filter({hasText: '이 기기에는 저장했어요. 계정에는 아직 올리지 못했으니'}).waitFor(); assert.equal(await page.evaluate(() => window.pushed.some(v => /넷<\/h1>/.test(v))), false);
  await page.evaluate(() => { window.offline = false; }); await retype(page, at, '#title', '다섯'); assert.equal(await keep(), '저장했어요'); await toast.filter({hasText: '고친 HTML을 저장했어요.'}).waitFor(); assert.match(await page.evaluate(() => window.pushed.at(-1)), /다섯<\/h1>/, '알린 때에는 이미 올라가 있다'); assert.equal((await stored(page)).length, 2);
  assert.deepEqual(errors, []);
});

test('온바탕의 ‘글 수정’으로 바꾼 글과 모양이 발표에도, 다시 연 고치기 화면에도 남는다', {...options, timeout: 180000}, async t => {
  const long = '우리 학교 이번 학기 계획을 적은 아주 긴 글이에요. 첫 줄부터 끝 줄까지 모두 읽어야 뒤에 적은 날짜가 보여요. ', {page, context, errors} = await start(t);
  await page.locator('[data-html-input]').setInputFiles({name: '글.html', mimeType: 'text/html', buffer: Buffer.from(base(`<main style="height:1000px"><h1 id="h">처음 제목</h1><p id="a">첫째 글</p><p id="b">둘째 글</p><p id="c">셋째 글</p><p id="d">넷째 글</p><p id="e" style="font-size:20px">${long}3월</p></main>`))});
  const look = f => f.evaluate(() => [...['#h', '#a', '#b', '#c', '#d', '#e'].map(v => document.querySelector(v)), ...document.querySelectorAll('div[data-oe^="n"]')].map(n => n.innerText)), shown = async () => { const s = await alone(context, (await stored(page))[0]), v = await look(s.mainFrame()), color = await s.locator('#d').evaluate(n => getComputedStyle(n.firstElementChild || n).color); await s.close(); return [...v, color]; };
  const enter = async () => { await page.locator('[data-html-edit]').click(); const r = await opened(page); await page.waitForTimeout(300); return r; }, exit = async () => { await page.locator('.cv-hx').getByRole('button', {name: '저장', exact: true}).click(); await page.waitForFunction(() => /^저장했/.test(document.querySelector('.cv-hx-state').textContent)); await leave(page); await page.waitForTimeout(300); };
  /** 온바탕의 '글 수정'. list: [무엇을, 새 글, 글자색] */
  const fix = async list => {
    const old = (await stored(page))[0]; await button(page, '글 수정').click(); const box = page.getByRole('dialog', {name: 'HTML 글 수정', exact: true}), f = page.frameLocator('[data-html-text-frame]'); await box.getByRole('status').filter({hasText: '화면의 글을 눌러'}).waitFor();
    for (const [s, text, color] of list) { await sure(page, () => f.locator(s).click()); if (text) await f.getByRole('textbox', {name: '화면의 글 수정', exact: true}).fill(text); if (color) await box.getByLabel('글자 색깔').fill(color); await page.waitForTimeout(100); }
    await box.getByRole('button', {name: '저장', exact: true}).click(); await box.waitFor({state: 'hidden'}); for (let i = 0; i < 50 && (await stored(page))[0] === old; i++) await page.waitForTimeout(100);
  };
  let r = await enter(); for (const [s, text] of [['#h', '1학기 계획'], ['#a', '고친 첫째'], ['#d', '고친 넷째'], ['#e', long + '4월']]) await retype(page, r.at, s, text, 0.01);
  await r.press('#b'); await page.getByLabel('색', {exact: true}).fill('#cc2200'); await button(page, '글 넣기').click(); await page.waitForTimeout(200); await exit();
  await fix([['#h', '2학기 계획'], ['#a', '첫째 글'], ['#b', '새 둘째'], ['#d', '', '#0044cc'], ['#e', long + '9월'], ['div[data-oe^="n"]', '넣은 글도 바꿈']]);
  const want = ['2학기 계획', '첫째 글', '새 둘째', '셋째 글', '고친 넷째', (long + '9월').trim(), '넣은 글도 바꿈'], blue = 'rgb(0, 68, 204)'; assert.deepEqual(await shown(), [...want, blue], '글 수정으로 저장한 발표');
  r = await enter(); assert.deepEqual(await look(r.doc), want, '다시 연 고치기 화면'); await retype(page, r.at, '#c', '셋째만 고침', 0.01); await retype(page, r.at, '#b', '둘째를 또 고침', 0.01); assert.equal(await words(r.doc, '#b'), '둘째를 또 고침'); await exit();
  want[3] = '셋째만 고침'; want[2] = '둘째를 또 고침'; assert.deepEqual(await shown(), [...want, blue], '다른 글만 고쳐 다시 저장한 발표');
  // 하나씩 되돌리면 맨 처음 글로 돌아간다
  r = await enter(); for (const name of ['글: 2학기 계획', '글: 둘째를 또 고침']) await page.locator('.cv-hx-list li', {hasText: name}).getByRole('button', {name: '되돌리기'}).click(); await page.waitForTimeout(150); assert.deepEqual((await look(r.doc)).slice(0, 3), ['처음 제목', '첫째 글', '새 둘째']); assert.deepEqual(errors, []);
});

test('자기 자료를 스크립트 형식으로 찾는 발표가 저장본에서도 돌고, 전에 저장한 파일도 이어서 열린다', options, async t => {
  const {page, at, context, errors} = await setup(t, base(`<h1 id="t">제목</h1><ul id="u"></ul><script type="application/json">{"items":["하나","둘"]}</script><script>const d=JSON.parse(document.querySelector('script[type="application/json"]').textContent);document.getElementById('u').innerHTML=d.items.map(v=>'<li>'+v+'</li>').join('')</script>`));
  await retype(page, at, '#t', '새 제목', 0.03); const html = await save(page), shown = await context.newPage(), bad = []; shown.on('pageerror', e => bad.push(String(e))); await shown.setContent(html); await shown.waitForTimeout(150);
  assert.deepEqual([await shown.locator('h1,li').allInnerTexts(), bad], [['새 제목', '하나', '둘'], []]);
  const old = html.replace(/(<script id="onba-html-edits-data" type=")[^"]*/, '$1application/json'); assert.notEqual(old, html); const again = await reopen(page, old); assert.equal(await words(again.doc, '#t'), '새 제목'); assert.deepEqual(await page.locator('.cv-hx-list li span').allTextContents(), ['글: 새 제목']); assert.deepEqual(errors, []);
});

test('head 에 든 noscript 의 글과 그림이 화면에 나오지 않고 저장본에 그대로 남는다', options, async t => {
  const off = '<noscript class="a">자바스크립트를 켜 주세요 &amp; <img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="></noscript>', css = '<noscript><style>h1{color:red}</style></noscript>', body = '<noscript><p>본문의 안내</p></noscript>';
  const source = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>글 <noscript> 글</title><!-- <noscript>주석</noscript> --><script>window.word='<noscript>코드</noscript>'</script>${off}${css}<style>body{margin:0}h1{font-size:80px}</style></head><body><h1 id="h">제목</h1>${body}</body></html>`;
  const {page, doc, at, context, errors} = await setup(t, source); assert.equal(await words(doc, 'body'), '제목'); assert.equal(await doc.locator('body img').count(), 0); assert.equal(await doc.evaluate(() => window.word), '<noscript>코드</noscript>');
  const same = async (html, name) => { assert.ok(html.includes(off) && html.includes(css) && html.includes(body) && html.includes('<!-- <noscript>주석</noscript> -->'), `${name}: 원본 그대로`); assert.equal(html.split('자바스크립트를 켜').length, 2); assert.ok(!html.includes('onba-html-noscript')); const shown = await alone(context, html); assert.equal((await words(shown, 'body')).trim(), '새 제목', name); assert.equal(await shown.locator('head style').count(), 2, `${name}: 원본과 고친 모양`); await shown.close(); };
  await retype(page, at, '#h', '새 제목', 0.03); const html = await save(page); await same(html, '저장본'); const again = await reopen(page, html); assert.equal((await words(again.doc, 'body')).trim(), '새 제목');
  assert.equal(await page.evaluate(async html => (await import('/app/html-edit/source.js')).openSource(html).build([]), html), source.replace('<title>글 <noscript>', '<title>글 &lt;noscript&gt;'), '모두 되돌리면 원본과 같다'); assert.deepEqual(errors, []);
});

test('보안 문구(CSP)가 적힌 발표도 고친 모양이 저장본에 나오고, 넣을 수 없으면 저장할 때 알린다', options, async t => {
  const make = (policy, pass) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>보안</title><meta http-equiv="Content-Security-Policy" content="${policy}"><style${pass}>h1{font-size:80px;margin:40px}</style></head><body><h1 id="h">제목</h1><h1 id="k">둘</h1><script${pass}>window.ok=1</script></body></html>`, red = 'rgb(255, 0, 0)';
  const {page, context, errors} = await start(t), look = f => f.evaluate(() => [getComputedStyle(document.querySelector('#h')).color, document.querySelector('#k').textContent]); let first = true;
  const paint = async html => {
    if (!first) await leave(page); first = false; await page.locator('[data-html-edit-input]').setInputFiles({name: '보안.html', mimeType: 'text/html', buffer: Buffer.from(html)}); const r = await opened(page), v = await r.at('#h'); await retype(page, r.at, '#k', '고친 둘', 0.03);
    return {...r, color: async () => { await page.mouse.click(v.x + 20, v.y + v.h / 2); await page.waitForTimeout(80); await page.getByLabel('색', {exact: true}).first().fill('#ff0000'); await page.waitForTimeout(150); }};
  };
  const note = /보안 설정 때문에/;
  for (const [name, policy] of [['둘 다', `default-src 'none'; script-src 'nonce-abc'; style-src 'nonce-abc'; img-src data:`], ['스크립트만', `script-src 'nonce-abc'; style-src 'unsafe-inline'`], ['default-src', `default-src 'nonce-abc'`]]) {
    const r = await paint(make(policy, ' nonce="abc"')); await r.color(); assert.deepEqual(await look(r.doc), [red, '고친 둘'], `${name}: 고치는 화면`); const html = await save(page); assert.doesNotMatch(await page.locator('#toast').innerText(), note);
    const shown = await alone(context, html); assert.deepEqual([...await look(shown), await shown.evaluate(() => window.ok)], [red, '고친 둘', 1], `${name}: 저장본`); await shown.close();
  }
  const r = await paint(make(`script-src 'sha256-AAAA'; style-src 'unsafe-inline'`, '')); await save(page); assert.doesNotMatch(await page.locator('#toast').innerText(), note, '글만 고쳤으면 모두 남는다');
  await r.color(); const html = await save(page); assert.match(await page.locator('#toast').innerText(), note); const shown = await alone(context, html); assert.equal((await look(shown))[1], '고친 둘'); assert.deepEqual(errors, []);
});

test('글이 아주 긴 칸을 고쳐 저장하면 다시 열었을 때 처음 글로 되돌릴 수 없다고 알리고, 이어서 고칠 수 있다', options, async t => {
  const {page, at, errors} = await setup(t, base(`<h1 id="t">제목</h1><h2 id="l"><b style="display:none">${'가나다 '.repeat(52000)}</b>긴 칸</h2>`)), note = /처음 글로 되돌릴 수 없어요/, toast = page.locator('#toast');
  await retype(page, at, '#t', '새 제목', 0.01); await save(page); assert.doesNotMatch(await toast.innerText(), note);
  await before(page, at, '#l', '아주 '); const html = await save(page); assert.match(await toast.innerText(), note);
  const again = await reopen(page, html); assert.match(await words(again.doc, '#l'), /아주/); await before(page, again.at, '#l', '또 '); assert.match(await words(again.doc, '#l'), /또/); assert.deepEqual(errors, []);
});

test('고친 HTML을 저장한 뒤 다른 창에서 그 자료를 고쳤어도, 이어서 저장할 때 그것을 지우지 않는다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t);
  await retype(page, at, '#title', '첫 번째로 고친 제목'); await save(page);
  const other = await context.newPage(); await other.goto(page.url()); await other.waitForFunction(() => window.ready);
  const there = change => other.evaluate(async change => {
    const {putDesign} = await import('/app/store.js'), [r] = (await window.records()).filter(r => !/다른 창 것/.test(r.name));
    if (change === 'page') r.slides.push({id: 'pnew00000001', bg: 'paper', items: [{id: 'enew00000001', t: 'text', x: 50, y: 50, w: 60, size: 6, text: '다른 창에서 더한 장'}]});
    else r.slides[0].web.html = r.slides[0].web.html.replace('</body>', '<!--다른 창에서 고침--></body>');
    r.revision += 1; r.updatedAt += 1; await putDesign(r);
  }, change);
  const kept = () => page.evaluate(async () => (await window.records()).map(r => ({name: r.name, pages: r.slides.length, title: r.slides[0].web.html.includes('두 번째로 고친 제목') ? 2 : r.slides[0].web.html.includes('세 번째로 고친 제목') ? 3 : 1, theirs: r.slides[0].web.html.includes('다른 창에서 고침')})).sort((a, b) => a.name.length - b.name.length));
  // 다른 창에서 장을 더했으면 그 자료에 이 장만 바꿔 넣는다
  await there('page'); await page.bringToFront();
  await retype(page, at, '#title', '두 번째로 고친 제목'); await save(page);
  assert.deepEqual(await kept(), [{name: '시험 발표', pages: 2, title: 2, theirs: false}]);
  // 바로 이 장을 다른 창에서 고쳤으면 그쪽 것을 사본으로 남긴다
  await there('web'); await page.bringToFront();
  await retype(page, at, '#title', '세 번째로 고친 제목'); await save(page);
  assert.deepEqual(await kept(), [{name: '시험 발표', pages: 2, title: 3, theirs: false}, {name: '시험 발표 (다른 창 것)', pages: 2, title: 2, theirs: true}]);
  assert.equal(await words(doc, '#title'), '세 번째로 고친 제목'); assert.deepEqual(errors, []);
});
