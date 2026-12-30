// HTML 고치기(브라우저): 장 하나를 여러 조각으로 나누어 보이는 발표. 발표가 알려 주는 번호는 조각의 번호라, 같은 장에서도 조각마다 다르다.
// 어느 조각에서 고쳐도 그 장의 모든 조각에서 고친 대로 보이고, 글이 똑같은 다른 장에는 번지지 않아야 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {alone, base, drag, engines, leave, opened, options, png, retype, save, setup, visit} from './html-edit-kit.mjs';

const dot = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#3a7"/></svg>')}`;
// 글이 하나씩 나타나는 장, 제목이 같은 장, 그림만 있는 장, 제목이 한 글자인 장, 머리글만 있는 장이 섞여 있다. 조각마다 화면을 새로 쓴다.
const S = [{t: '봄 소풍', b: ['김밥', '물통', '모자']}, {t: '봄 소풍', b: ['우산']}, {pic: 1}, {t: '가'}, {t: '나'}, {}, {t: '여름 방학', b: ['수영', '낮잠']}];
const steps = S.flatMap((s, i) => Array.from({length: (s.b?.length || 0) + 1}, (_, k) => [i, k]));      // 0~3 | 4 5 | 6 | 7 | 8 | 9 | 10 11 12
/** more: 장마다 바탕에 더 넣을 것 */
const deck = ({number = true, more = ''} = {}) => base(`<style>.s{position:absolute;inset:0;padding:40px 100px;background:#fff}.s>*{display:block;width:max-content;margin:0 0 14px}h1{font-size:80px}ul{padding:0;list-style:none}.s>ul{display:flex;gap:30px}img{width:300px;height:200px}</style><div id="stage"></div>
<script>const S=${JSON.stringify(S)},P=${JSON.stringify(steps)};let at=0;
const draw=()=>{const [i,k]=P[at],s=S[i];document.getElementById('stage').innerHTML='<div class="s"><div class="top">새솔초 교육계획</div>'+(s.t?'<h1>'+s.t+'</h1>':'')+(s.pic?'<img src="${dot}">':'')+'<ul>'+(s.b||[]).slice(0,k).map(v=>'<li>'+v+'</li>').join('')+'</ul>${number ? `<b class="no">'+(i+1)+'</b><i class="step">'+(at+1)+' / '+P.length+'</i>` : ''}<button class="next">다음</button>${more}</div>';dispatchEvent(new Event('onbatang:change'))};
window.onbatangPresentation={getState:()=>({index:at,total:P.length,title:'',notes:'',cues:[]}),go:i=>{at=Math.max(0,Math.min(P.length-1,i));draw()}};draw();</script>`);
const ALL = steps.map((_, i) => i), soon = (page, ms = 120) => page.waitForTimeout(ms);
const go = async (page, frame, i) => { await frame.evaluate(n => window.onbatangPresentation.go(n), i); await soon(page); };
/** 조각을 차례로 넘기며 그 요소의 글을 적는다. 고치는 동안에는 발표의 시계가 멈춰 있을 수 있어 바깥에서 기다린다. */
const tour = async (frame, selector, order = ALL) => { const out = []; for (const i of order) { await frame.evaluate(n => window.onbatangPresentation.go(n), i); await new Promise(done => setTimeout(done, 30)); out.push(await frame.evaluate(s => [...document.querySelectorAll(s)].filter(n => n.getClientRects().length).map(n => n.textContent).join(), selector)); } return out; };
const back = [...ALL].reverse(), title = i => S[steps[i][0]].t || '';

test('조각이 여럿인 장: 어느 조각에서 고쳐도 그 장의 모든 조각에서 보이고, 제목이 같은 다른 장은 그대로다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, deck());
  await go(page, doc, 2); await retype(page, at, 'h1', '가을 소풍');
  const want = ALL.map(i => (i < 4 ? '가을 소풍' : title(i))), list = ALL.map(i => { const [s, k] = steps[i]; return (S[s].b || []).slice(0, k).map(v => (v === '김밥' ? '주먹밥' : v)).join(); });
  assert.deepEqual(await tour(doc, 'h1'), want); assert.deepEqual(await tour(doc, 'h1', back), [...want].reverse(), '거꾸로 넘겨도 같다');
  await go(page, doc, 3); await retype(page, at, 'li:first-child', '주먹밥'); assert.deepEqual(await tour(doc, 'ul'), list.map(v => v.replaceAll(',', '')));
  const made = await save(page);
  for (const order of [ALL, back, [2, 9, 0, 4, 1, 10, 3, 6]]) { const shown = await alone(context, made); assert.deepEqual(await tour(shown, 'h1', order), order.map(i => want[i])); assert.deepEqual(await tour(shown, 'li', order), order.map(i => list[i])); await shown.close(); }
  // 저장본을 다시 열어 다른 조각에서 이어 고친다. 고친 것은 그대로 두 개다.
  await leave(page); await page.locator('[data-html-edit-input]').setInputFiles({name: '다시.html', mimeType: 'text/html', buffer: Buffer.from(made)}); const again = await opened(page);
  assert.deepEqual(await tour(again.doc, 'h1'), want); await go(page, again.doc, 1); await retype(page, again.at, 'h1', '겨울 소풍');
  assert.deepEqual(await tour(again.doc, 'h1'), want.map(v => (v === '가을 소풍' ? '겨울 소풍' : v))); const n = await again.doc.evaluate(() => window.onbatangPresentation.getState().index); assert.equal(n, ALL.length - 1);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await soon(page); assert.equal(await page.locator('.cv-hx-list li').count(), 2); assert.deepEqual(errors, []);
});

test('조각이 여럿인 장: 첫 조각에서 고친 것도 뒤 조각에서 보이고, 되풀이되는 머리글과 번호와 단추는 그 장에서만 바뀐다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, deck());
  await retype(page, at, 'h1', '가을 소풍'); assert.deepEqual(await tour(doc, 'h1'), ALL.map(i => (i < 4 ? '가을 소풍' : title(i))));
  await go(page, doc, 11); for (const [selector, text] of [['.top', '우리 반 계획'], ['.no', '일곱'], ['.next', '계속']]) await retype(page, at, selector, text);
  const mine = i => steps[i][0] === 6, check = async (frame, order) => {
    assert.deepEqual(await tour(frame, '.top', order), order.map(i => (mine(i) ? '우리 반 계획' : '새솔초 교육계획'))); assert.deepEqual(await tour(frame, '.next', order), order.map(i => (mine(i) ? '계속' : '다음')));
    assert.deepEqual(await tour(frame, '.no', order), order.map(i => (mine(i) ? '일곱' : String(steps[i][0] + 1))));
  };
  await check(doc, ALL); await check(doc, back); const made = await save(page);
  for (const order of [ALL, back, [12, 10, 9, 4, 11]]) { const shown = await alone(context, made); await check(shown, order); await shown.close(); }
  assert.deepEqual(errors, []);
});

test('조각이 여럿인 장: 번호가 없는 발표에서 머리글만 있는 장이나 그림만 있는 장의 머리글을 고쳐도 둘레의 장에 번지지 않는다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, deck({number: false})), OLD = '새솔초 교육계획', only = (n, text) => ALL.map(i => (steps[i][0] === n ? text : OLD));
  await tour(doc, '.top', ALL.slice(0, 10)); await retype(page, at, '.top', '쉬는 시간'); assert.deepEqual(await tour(doc, '.top'), only(5, '쉬는 시간')); await page.keyboard.press('Control+z'); await page.locator('.cv-hx-frame').focus(); await soon(page);
  await page.getByRole('button', {name: '실행 취소'}).first().click().catch(() => {}); await soon(page); assert.deepEqual(await tour(doc, '.top'), only(-1));
  // 한 글자 제목뿐인 장, 그림만 있는 장
  for (const [i, slide] of [[7, 3], [6, 2]]) { await go(page, doc, i); await retype(page, at, '.top', '이 장만'); const shown = await alone(context, await save(page)); assert.deepEqual(await tour(doc, '.top'), only(slide, '이 장만')); assert.deepEqual(await tour(shown, '.top', back), only(slide, '이 장만').reverse()); await shown.close(); await go(page, doc, i); await page.keyboard.press('Control+z'); await soon(page); await page.keyboard.press('Control+z'); await soon(page); }
  assert.deepEqual(errors, []);
});

test('조각이 여럿인 장: 넣은 글, 지운 것, 옮긴 것, 바꾼 그림, 쪼갠 글도 그 장의 모든 조각에서 같다', options, async t => {
  // 셋째 장(그림)도 조각이 둘이고, 제목은 글자마다 쪼개 놓았다
  const rich = base(`<style>.s{position:absolute;inset:0;padding:60px}h1{font-size:90px}h1 span{display:inline-block}img{width:300px;height:200px;display:block}p{width:max-content}</style><div id="stage"></div><script>const T=['봄 소풍','봄 소풍','여름 방학'],P=[[0,0],[0,1],[0,2],[1,0],[1,1],[2,0],[2,1]],B=[['김밥을 싸요','물통을 챙겨요'],['우산을 챙겨요'],['수영을 해요']];let at=0;
const draw=()=>{const [i,k]=P[at];document.getElementById('stage').innerHTML='<div class="s"><h1>'+[...T[i]].map(c=>'<span>'+(c===' '?'\\u00a0':c)+'</span>').join('')+'</h1><img src="${dot}"><p class="tag">새솔초</p>'+B[i].slice(0,k).map(v=>'<p class="b">'+v+'</p>').join('')+'</div>';dispatchEvent(new Event('onbatang:change'))};
window.onbatangPresentation={getState:()=>({index:at,total:P.length}),go:i=>{at=i;draw()}};draw();</script>`), every = [0, 1, 2, 3, 4, 5, 6], mine = every.map(i => i < 3);
  const {page, doc, at, press, context, errors} = await setup(t, rich); await go(page, doc, 1);
  { const r = await at('h1'); await page.mouse.dblclick(r.x + 60, r.y + r.h / 2); await page.keyboard.press('Control+a'); await page.keyboard.type('가을 잔치'); await page.keyboard.press('Escape'); await soon(page); } const p = await at('.tag'); await press('.tag'); await drag(page, [p.x + p.w / 2, p.y + p.h / 2], [200, 0]);
  const [chooser] = await (async () => { await press('img'); return Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', {name: '그림 바꾸기'}).click()]); })(); await chooser.setFiles({name: '우리 반.png', mimeType: 'image/png', buffer: await png(page, '#3aa0a8')}); await soon(page, 300);
  await press('.b'); await page.keyboard.press('Delete'); await soon(page);
  await page.getByRole('button', {name: '글 넣기'}).click(); await soon(page, 200); await page.keyboard.press('Control+a'); await page.keyboard.type('새로 쓴 글'); await page.keyboard.press('Escape'); await soon(page);
  const look = async frame => { const out = []; for (const i of every) { await go(page, frame, i); out.push(await frame.evaluate(() => { const q = s => document.querySelector(s);
    return [q('h1').innerText.replace(/\s+/g, ' ').trim(), q('.tag').getBoundingClientRect().left > 100, q('img').src.startsWith('data:image/png'), [...document.querySelectorAll('.b')].filter(n => n.getClientRects().length).length, [...document.querySelectorAll('[data-oe^="n"]')].some(n => n.textContent.includes('새로 쓴 글'))]; })); } return out; };
  const want = every.map(i => [mine[i] ? '가을 잔치' : ['봄 소풍', '여름 방학'][i > 4 ? 1 : 0], mine[i], mine[i], [0, 0, 1, 0, 1, 0, 1][i], mine[i]]);
  assert.deepEqual(await look(doc), want); const shown = await alone(context, await save(page)); assert.deepEqual(await look(shown), want); assert.deepEqual(errors, []);
});

test('조각이 여럿인 장: 넣은 글은 칸의 높이가 없어도 다른 장에 번지지 않고, 장마다 칸이 따로 있으면 가지 않은 장에도 미리 놓인다', options, async t => {
  const write = async (page, doc, i) => { await go(page, doc, i); await page.getByRole('button', {name: '글 넣기'}).click(); await soon(page, 200); await page.keyboard.press('Control+a'); await page.keyboard.type('새 글'); await page.keyboard.press('Escape'); await soon(page); };
  // 1. 한 칸을 장마다 다시 쓰고, 속이 모두 절대 위치라 칸의 높이가 0 이거나 칸이 상자를 만들지 않는다. 첫째 장과 셋째 장은 제목이 같다.
  for (const look of ['position:absolute;left:0;top:0;width:1920px', 'display:contents']) {
    const {page, doc, context, errors} = await setup(t, base(`<style>.s{${look}}.s>*{position:absolute;left:100px}h1{top:0}p{top:300px}</style><div id="stage"></div><script>const T=['봄 소풍','여름','봄 소풍'],P=[[0,0],[0,1],[1,0],[2,0],[2,1]];let at=0;const draw=()=>{const [i,k]=P[at];document.getElementById('stage').innerHTML='<div class="s"><h1>'+T[i]+'</h1>'+(k?'<p>본문 '+'가나다'[i]+'</p>':'')+'</div>';dispatchEvent(new Event('onbatang:change'))};window.onbatangPresentation={getState:()=>({index:at,total:5}),go:i=>{at=i;draw()}};draw();</script>`));
    await write(page, doc, 0); const want = ['새 글', '새 글', '', '', '']; assert.deepEqual(await tour(doc, '[data-oe^="n"]', [0, 1, 2, 3, 4]), want, look);
    // 제목이 같은 다른 장부터 보면 1번이 같은 장인지 가릴 수 없다. 그때는 고친 조각에만 나오고, 다른 장에는 어느 차례로 보아도 나오지 않는다.
    const made = await save(page); for (const order of [[0, 1, 2, 3, 4], [3, 4, 0, 2], [4, 3, 2, 0]]) { const shown = await alone(context, made); assert.deepEqual(await tour(shown, '[data-oe^="n"]', order), order.map(i => want[i]), `${look} ${order}`); await shown.close(); }
    assert.deepEqual(errors, []); await leave(page); await page.close();
  }
  // 2. 장마다 칸이 따로 있다. 모든 장을 한꺼번에 인쇄하는 발표에서도 넣은 글이 빠지지 않게 첫 장에 있을 때부터 놓여 있다.
  for (const off of ['display:none', 'opacity:0', 'transform:translateX(-100%)']) {
    const {page, doc, context, errors} = await setup(t, base(`<style>.s{position:absolute;inset:0;background:#fff;${off}}.s.on{display:block;opacity:1;transform:none}</style>${['첫째 장', '둘째 장', '셋째 장'].map((v, i) => `<section class="s${i ? '' : ' on'}"><h1>${v}</h1></section>`).join('')}<script>let at=0;window.onbatangPresentation={getState:()=>({index:at,total:3}),go:i=>{at=i;document.querySelectorAll('.s').forEach((n,k)=>n.classList.toggle('on',k===i));dispatchEvent(new Event('onbatang:change'))}}</script>`));
    await write(page, doc, 2); const shown = await alone(context, await save(page)); await soon(shown, 200);
    assert.deepEqual(await shown.evaluate(() => [window.onbatangPresentation.getState().index, ...[...document.querySelectorAll('.s')].map(n => n.querySelectorAll('[data-oe^="n"]').length)]), [0, 0, 0, 1], off); assert.deepEqual(errors, []); await shown.close(); await leave(page); await page.close();
  }
});

test('조각이 여럿인 장: 저장본의 장 차례를 바꾸고 숨겨도 맞고, 옛 저장본은 지금처럼 고친 조각에서만 바뀐다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, deck()); await go(page, doc, 2); await retype(page, at, 'h1', '가을 소풍'); await page.getByRole('button', {name: '글 넣기'}).click(); await soon(page, 200); await page.keyboard.press('Control+a'); await page.keyboard.type('새 글'); await page.keyboard.press('Escape'); await soon(page);
  const made = await save(page), order = [10, 11, 12, 3, 2, 1, 0, 4, 5, 6, 7, 8, 9], hide = [1, 5];
  const [moved, old] = await page.evaluate(async ([made, order, hide]) => {
    const {openSource} = await import('/app/html-edit/source.js'), source = openSource(made), bare = source.edits.map(({ctx, ...e}) => (e.add ? {...e, ctx: ctx?.filter(v => !/^\s/.test(v)).slice(0, 12)} : e));
    return [source.build([...source.edits, {id: 'all-play', css: {}, play: {total: order.length, order, hide}}]), source.build(bare)];
  }, [made, order, hide]);
  const shown = await alone(context, moved), seat = order.filter(i => !hide.includes(i)); assert.equal(await shown.evaluate(() => window.onbatangPresentation.getState().total), seat.length);
  const want = seat.map(i => (i < 4 ? '가을 소풍' : title(i))); assert.deepEqual(await tour(shown, 'h1', seat.map((_, n) => n)), want); assert.deepEqual(await tour(shown, 'h1', seat.map((_, n) => n).reverse()), [...want].reverse());
  assert.deepEqual(await tour(shown, '[data-oe^="n"]', seat.map((_, n) => n)), seat.map(i => (i < 4 ? '새 글' : '')));
  const before = await alone(context, old); assert.deepEqual(await tour(before, 'h1'), ALL.map(i => (i === 2 ? '가을 소풍' : title(i)))); assert.deepEqual(errors, []);
});

test('조각이 여럿인 장: 장을 모두 만들어 두고 켜고 끄는 발표도 저장본의 모든 조각에서 같고, 고친 것은 그 장에만 있다', options, async t => {
  const built = base(`<style>.s{position:absolute;inset:0;padding:60px;visibility:hidden;background:#fff}.s.on{visibility:visible}p{opacity:0;width:max-content}p.show{opacity:1}.top{width:max-content}</style><div id="stage"></div><script>const B=[['봄 소풍','김밥','물통'],['봄 소풍','김밥','모자'],['여름 방학','수영']],P=B.flatMap((b,i)=>b.map((_,k)=>[i,k]));let at=0;
document.getElementById('stage').innerHTML=B.map(b=>'<div class="s"><div class="top">새솔초</div><h1>'+b[0]+'</h1>'+b.slice(1).map(v=>'<p>'+v+'</p>').join('')+'</div>').join('');const all=[...document.querySelectorAll('.s')];
const draw=()=>{const [i,k]=P[at];all.forEach((n,j)=>{n.classList.toggle('on',i===j);n.querySelectorAll('p').forEach((p,m)=>p.classList.toggle('show',m<k))});dispatchEvent(new Event('onbatang:change'))};window.onbatangPresentation={getState:()=>({index:at,total:P.length}),go:i=>{at=i;draw()}};draw();</script>`);
  const {page, doc, at, context, errors} = await setup(t, built); await go(page, doc, 5); await retype(page, at, '.s.on h1', '가을 소풍'); await retype(page, at, '.s.on p', '주먹밥'); await retype(page, at, '.s.on .top', '우리 반');
  const want = [0, 0, 0, 1, 1, 1, 2, 2].map(i => (i === 1 ? '우리 반가을 소풍주먹밥모자' : ['새솔초봄 소풍김밥물통', '', '새솔초여름 방학수영'][i])), all = want.map((_, i) => i);
  assert.deepEqual(await tour(doc, '.s.on', all), want); const made = await save(page); for (const order of [all, [4, 0, 7, 3, 5], [7, 5, 3, 1]]) { const shown = await alone(context, made); assert.deepEqual(await tour(shown, '.s.on', order), order.map(i => want[i])); await shown.close(); } assert.deepEqual(errors, []);
});

test('조각이 여럿인 장: 사람이 여는 것처럼 연 저장본에서 첫 조각부터 고친 대로 보이고 글쇠로 넘겨도 같다', options, async t => {
  const {page, doc, at} = await setup(t, deck({more: '<p class="foot">봄 소풍 안내</p>'}).replace('draw();</script>', "draw();addEventListener('keydown',e=>{if(e.key==='ArrowRight')onbatangPresentation.go(at+1)})</script>")); await go(page, doc, 3); await retype(page, at, 'h1', '가을 소풍'); await retype(page, at, '.foot', '가을 안내'); const made = await save(page);
  for (const [name, browser] of await engines(t)) for (const how of ['page', 'frame']) {
    const {page: shown, frame, errors, close} = await visit(t, browser, made, how), out = []; await frame.locator('.s').click({position: {x: 5, y: 5}});
    for (let i = 0; i < 7; i++) { out.push(await frame.evaluate(() => `${document.querySelector('h1')?.textContent || ''}|${document.querySelector('.foot').textContent}`)); await shown.keyboard.press('ArrowRight'); await soon(shown, 60); }
    assert.deepEqual(out, ['가을 소풍|가을 안내', '가을 소풍|가을 안내', '가을 소풍|가을 안내', '가을 소풍|가을 안내', '봄 소풍|봄 소풍 안내', '봄 소풍|봄 소풍 안내', '|봄 소풍 안내'], `${name} ${how}`); assert.deepEqual(errors, []); await close();
  }
});

// 조각마다 둘레의 글을 통째로 바꾸고, 장이 바뀌면 새 칸을 붙인 뒤 앞 칸을 0.4초 동안 밀어내는 발표. 진행자가 보는 메모는 숨겨 둔다. names: 장마다 붙인 이름(data-scene)
const B = [['시작', '인사'], ['차례', '하나'], ['추진 방향', '첫째', '둘째', '셋째'], ['추진 방향', '넷째', '다섯째'], ['쉬어 가기', '잠깐'], ['추진 방향', '여섯째', '일곱째'], ['마침', '끝']], Q = B.flatMap((b, i) => b.slice(1).map((_, k) => [i, k]));      // 0 | 1 | 2 3 4 | 5 6 | 7 | 8 9 | 10
const swapped = names => base(`<style>.scene{position:absolute;inset:0;background:#fff;transition:opacity .4s}text{font-size:80px}#memo{display:none}</style><div id="stage"></div><div id="memo"></div><script>const B=${JSON.stringify(B)},P=${JSON.stringify(Q)},N=${JSON.stringify(names)};let at=0,last=-1,box=null;
const draw=()=>{const [i,k]=P[at],b=B[i];document.getElementById('memo').textContent='진행자 메모 '+b[k+1]+' 다음에 천천히 넘기기';if(i!==last){const old=box;box=document.createElement('div');box.className='scene';if(N)box.dataset.scene=N[i];box.innerHTML='<svg viewBox="0 0 1920 1080" width="100%" height="100%"><g><text class="t" x="100" y="200">'+b[0]+'</text></g><g><text class="a" x="100" y="400"></text><text class="b" x="100" y="600"></text></g></svg>';document.getElementById('stage').append(box);if(old){old.style.opacity=0;setTimeout(()=>old.remove(),400)}last=i}
box.querySelector('.a').textContent=b[k+1];box.querySelector('.b').textContent=b[k+1]+' 약속을 지켜요';dispatchEvent(new Event('onbatang:change'))};window.onbatangPresentation={getState:()=>({index:at,total:P.length}),go:i=>{at=Math.max(0,Math.min(P.length-1,i));draw()}};draw();</script>`);
/** 고치는 화면의 단추로 넘긴다. 누르면 멈춘 발표가 다시 흐른다. */
const turn = async (page, doc, to, ms) => { const here = () => doc.evaluate(() => window.onbatangPresentation.getState().index); for (let i = await here(); i !== to; i = await here()) { await page.getByRole('button', {name: i < to ? '다음 장' : '이전 장'}).click(); await soon(page, ms); } };
const latest = async (frame, order, ms = 550) => { const out = []; for (const i of order) { await frame.evaluate(n => window.onbatangPresentation.go(n), i); await new Promise(done => setTimeout(done, ms)); out.push(await frame.evaluate(() => [...document.querySelectorAll('.scene')].at(-1).querySelector('.t').textContent)); } return out; };

test('조각이 여럿인 장: 조각마다 글이 통째로 바뀌어도, 고치면서 지나온 조각과 이름이 같은 장에서는 고친 대로 보인다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, swapped(['open', 'toc', 'plan', 'way', 'rest', 'more', 'end'])), all = Q.map((_, i) => i), title = i => (Q[i][0] === 2 ? '나아갈 길' : B[Q[i][0]][0]);
  await turn(page, doc, 3, 1300); await retype(page, at, '.scene:last-child .t', '나아갈 길'); const made = await save(page), kept = await page.evaluate(async html => { const {openSource} = await import('/app/html-edit/source.js'), [e] = openSource(html).edits; return [e.name, e.span, e.ctx.some(v => v.includes('메모'))]; }, made);
  assert.deepEqual(kept, ['plan', [2, 3], false], '이름과 지나온 조각은 적고, 숨은 메모는 적지 않는다');
  for (const order of [all, [...all].reverse(), [10, 4, 6, 2, 8, 3]]) { const shown = await alone(context, made); assert.deepEqual(await latest(shown, order), order.map(title), order.join()); await shown.close(); }
  for (const [name, browser] of await engines(t)) { const v = await visit(t, browser, made, 'page'), order = [0, 2, 4, 5, 3, 9]; assert.deepEqual(await latest(v.frame, order), order.map(title), name); assert.deepEqual(v.errors, []); await v.close(); }
  // 넣은 글은 무대에 놓여 장의 칸 안에 있지 않지만, 그 장의 모든 조각에서 보이고 다른 장에는 없다
  await turn(page, doc, 8, 1300); await page.getByRole('button', {name: '글 넣기'}).click(); await soon(page, 200); await page.keyboard.press('Control+a'); await page.keyboard.type('새 글'); await page.keyboard.press('Escape'); await soon(page, 1300);
  const two = await save(page), shown = await alone(context, two), put = []; for (const i of [...all, 9, 0, 9]) { await latest(shown, [i]); if (await shown.locator('[data-oe^="n"]').count()) put.push(i); } assert.deepEqual(put, [8, 9, 9, 9]); await shown.close();
  // 고치는 화면에서 거꾸로 넘겨도 같고, 빠르게 오간 뒤에도 같다
  await turn(page, doc, 4, 700); assert.equal(await doc.evaluate(() => [...document.querySelectorAll('.scene')].at(-1).querySelector('.t').textContent), '나아갈 길'); await turn(page, doc, 9, 30); await turn(page, doc, 2, 30); await soon(page, 700);
  assert.equal(await doc.evaluate(() => [...document.querySelectorAll('.scene')].at(-1).querySelector('.t').textContent), '나아갈 길'); assert.deepEqual(errors, []);
});

test('조각이 여럿인 장: 이름이 장의 종류이거나 이름이 없으면, 글이 같은 다른 장에 번지지 않는다', options, async t => {
  const all = Q.map((_, i) => i), {page, doc, at, context} = await setup(t, swapped(['cover', 'toc', 'content', 'content', 'section', 'content', 'end'])); await turn(page, doc, 5, 1300);
  await retype(page, at, '.scene:last-child .t', '나아갈 길'); const made = await save(page), wrong = async (frame, order) => (await latest(frame, order)).filter((v, n) => v === '나아갈 길' && Q[order[n]][0] !== 3);
  for (const order of [all, [...all].reverse(), [9, 2, 8, 4, 6, 3, 5]]) { const shown = await alone(context, made); assert.deepEqual(await wrong(shown, order), [], order.join()); assert.equal((await latest(shown, [5]))[0], '나아갈 길'); await shown.close(); }
  assert.equal(await page.evaluate(async html => { const {openSource} = await import('/app/html-edit/source.js'); return openSource(html).edits[0].name; }, made), undefined, '종류의 이름은 적지 않는다');
});

test('조각이 여럿인 장: 요소는 그대로 두고 글만 다시 쓰는 발표에서 제목이 같은 다음 장에 번지지 않는다', options, async t => {
  const T = [['시작'], ['추진 방향', '첫째 약속', '둘째 약속'], ['추진 방향', '셋째 약속', '넷째 약속'], ['끝']], R = T.flatMap((b, i) => b.map((_, k) => [i, k])), all = R.map((_, i) => i);      // 0 | 1 2 3 | 4 5 6 | 7
  const kept = base(`<style>h1,p{width:max-content;min-height:60px;margin:0 0 20px 80px}</style><div id="stage"></div><script>const T=${JSON.stringify(T)},P=${JSON.stringify(R)};let at=0;document.getElementById('stage').innerHTML='<h1></h1><p></p><p></p>';const all=[...document.querySelectorAll('h1,p')];
const draw=()=>{const [i,k]=P[at];all.forEach((n,m)=>{n.textContent=m<=k?T[i][m]||'':''});dispatchEvent(new Event('onbatang:change'))};window.onbatangPresentation={getState:()=>({index:at,total:P.length}),go:i=>{at=i;draw()}};draw();</script>`);
  const {page, doc, at, context, errors} = await setup(t, kept); await go(page, doc, 3); await retype(page, at, 'h1', '나아갈 길'); const others = v => v.filter((_, i) => R[i][0] !== 1), want = others(all.map(i => T[R[i][0]][0])), got = await tour(doc, 'h1', all);
  assert.deepEqual(others(got), want); assert.deepEqual([got[2], got[3]], ['나아갈 길', '나아갈 길']);
  const made = await save(page); for (const order of [all, [...all].reverse()]) { const shown = await alone(context, made), seen = await tour(shown, 'h1', order), by = all.map(i => seen[order.indexOf(i)]); assert.deepEqual(others(by), want); assert.deepEqual([by[2], by[3]], ['나아갈 길', '나아갈 길']); await shown.close(); }
  assert.deepEqual(errors, []);
});

test('조각이 여럿인 장: 멀리 떨어진 똑같은 장(차례를 되풀이하는 장)을 고쳐도 첫 장에 번지지 않는다', options, async t => {
  const L = ['오늘의 차례', '인사', '오늘의 차례', '계획', '오늘의 차례'], all = L.map((_, i) => i), again = base(`<div id="stage"></div><script>const L=${JSON.stringify(L)};let at=0;const draw=()=>{document.getElementById('stage').innerHTML='<div class="s"><h1>'+L[at]+'</h1>'+(at%2?'':'<p>인사 나누기</p><p>계획 듣기</p>')+'</div>';dispatchEvent(new Event('onbatang:change'))};window.onbatangPresentation={getState:()=>({index:at,total:L.length}),go:i=>{at=i;draw()}};draw();</script>`);
  const {page, doc, at, context, errors} = await setup(t, again); await go(page, doc, 4); await retype(page, at, 'h1', '끝내기 전에'); const want = [...L.slice(0, 4), '끝내기 전에'], made = await save(page); assert.deepEqual(await tour(doc, 'h1', all), want);
  for (const order of [all, [...all].reverse(), [2, 0, 4, 1, 3]]) { const shown = await alone(context, made); assert.equal(await shown.evaluate(() => document.querySelector('h1').textContent), L[0], '열자마자 보이는 첫 장'); assert.deepEqual(await tour(shown, 'h1', order), order.map(i => want[i])); await shown.close(); } assert.deepEqual(errors, []);
});
