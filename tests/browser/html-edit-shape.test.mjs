// HTML 고치기의 도형(브라우저): 도형과 선 넣기, 안에 글 쓰기, 작은 벡터 그림을 통째로 고르기, 색과 두께, 앞뒤 차례.
import test from 'node:test';
import assert from 'node:assert/strict';
import {alone, base, drag, leave, nothing, opened, options, pick, save, setup, start} from './html-edit-kit.mjs';

const soon = (page, ms = 120) => page.waitForTimeout(ms), button = (page, name) => page.getByRole('button', {name, exact: true}), field = (page, name) => page.locator(`.cv-hx-panel [aria-label="${name}"]`), undo = async page => { await button(page, '실행 취소').click(); await soon(page); };
const put = async (page, id) => { await button(page, '도형 넣기').click(); await page.locator(`.cv-hx-shapes [data-shape="${id}"]`).click(); await soon(page); }, picked = page => page.locator('.cv-hx-picked b').textContent(), SHAPE = id => `[data-onba-shape="${id}"]`;
const paint = async (page, name, value) => { await field(page, name).fill(value); await soon(page); }, close = (a, b, gap = 1, text = '') => assert.ok(Math.abs(a - b) <= gap, `${text} ${a} / ${b}`), again = async (page, html) => { await leave(page); await page.locator('[data-html-edit-input]').setInputFiles({name: '다시.html', mimeType: 'text/html', buffer: Buffer.from(html)}); return opened(page); };
const stage = base(`<style>#page{position:absolute;inset:0;background:#fffdf5}.card{position:absolute;width:400px;height:400px;background:#dde}</style><section id="page"><h1 id="title" style="position:absolute;left:100px;top:60px">우리 반 약속</h1></section>`);

test('세 묶음의 도형을 모두 넣어도 화면과 저장본, 다시 연 화면에서 크기와 색이 같고, 같은 자리에는 비켜 놓인다', {...options, timeout: 180000}, async t => {
  const {page, doc, context, errors} = await setup(t, stage), k = await page.locator('.cv-hx-frame').evaluate(n => n.getBoundingClientRect().width / n.offsetWidth);
  const look = f => f.evaluate(() => [...document.querySelectorAll('[data-onba-shape]')].map(n => { const box = v => { const r = v.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); }, s = getComputedStyle(n), svg = n.localName === 'svg';
    return [n.dataset.onbaShape, box(n), svg ? s.color : s.backgroundColor, svg ? [...n.querySelectorAll('*')].map(v => `${v.localName} ${getComputedStyle(v).fill} ${getComputedStyle(v).stroke} ${box(v)}`).join('|') : s.borderRadius].join(' / '); }));
  await button(page, '도형 넣기').click(); const ids = await page.locator('.cv-hx-shapes [data-shape]').evaluateAll(all => all.map(n => n.dataset.shape)); await page.keyboard.press('Escape'); assert.equal(ids.length, 29);
  for (const id of ids) await put(page, id); const want = await look(doc); assert.deepEqual(want.map(v => v.split(' / ')[0]), ids);
  // 가운데를 24px 씩(보이는 크기로) 비킨다
  const at = await doc.evaluate(() => [...document.querySelectorAll('[data-onba-shape]')].slice(0, 3).map(n => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })); at.forEach(([x, y], i) => { close(x, 960 + i * 24 / k, 1.5); close(y, 540 + i * 24 / k, 1.5); });
  assert.deepEqual(await doc.evaluate(() => { const all = [...document.querySelectorAll('[data-onba-shape]')].map(n => n.getBoundingClientRect()); return [all.filter(r => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).length, new Set(all.map(r => [r.left + r.width / 2, r.top + r.height / 2].map(Math.round).join())).size]; }), [0, 29], '많이 넣어도 화면 안에 있고 서로 비켜 있다');
  const of = id => want[ids.indexOf(id)]; assert.match(of('rect'), /,346,346 \/ rgb\(28, 126, 214\) \/ 0px$/); assert.match(of('circle'), /50%$/); assert.match(of('line'), /,648,6 \/ rgb\(38, 49, 143\)/); assert.match(of('arrow'), /,432,238 \/ rgb\(38, 49, 143\) \/ polygon rgb\(38, 49, 143\)/);
  assert.equal(of('quote').split('|').length, 2); assert.equal(of('dash').split('|').length, 8); for (const v of of('dash').split('|')) assert.doesNotMatch(v, /,0,0$/, '조각이 모두 보인다');
  const html = await save(page), one = await alone(context, html); assert.deepEqual(await look(one), want); await one.close();
  const {doc: next} = await again(page, html); assert.deepEqual(await look(next), want); assert.equal(await page.locator('.cv-hx-list li').count(), 29); assert.equal((await page.locator('.cv-hx-list li span').allTextContents())[0], '넣은 반짝임'); assert.deepEqual(errors, []);
});

test('네모 안에 글을 쓰고 다시 열어 고치며, 화살표에는 글 상자를 올리라고 알리고, 색과 두께를 바꾼다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, stage), rect = SHAPE('rect'), text = f => f.locator(rect).evaluate(n => n.innerText), look = (f, s, ...names) => f.locator(s).evaluate((n, names) => names.map(v => getComputedStyle(n)[v]), names), toast = page.locator('#toast');
  await put(page, 'rect'); assert.equal(await picked(page), '네모'); await page.keyboard.press('Shift+ArrowLeft'); await soon(page);
  // 비어 있어도 Enter 로 쓰고, 글은 가운데에 온다
  await page.keyboard.press('Enter'); await soon(page); assert.equal(await doc.locator(rect).getAttribute('contenteditable'), 'true'); await page.keyboard.press('Escape'); await soon(page); assert.equal(await doc.locator(rect).evaluate(n => n.childNodes.length), 0, '쓰지 않고 마치면 빈 그대로다');
  await button(page, '글 쓰기').click(); await soon(page); await page.keyboard.type('첫 줄'); await page.keyboard.press('Enter'); await page.keyboard.type('둘째 줄'); await page.keyboard.press('Escape'); await soon(page); assert.equal(await text(doc), '첫 줄\n둘째 줄');
  const middle = f => f.locator(rect).evaluate(n => { const r = document.createRange(); r.selectNodeContents(n); const a = r.getBoundingClientRect(), b = n.getBoundingClientRect(); return [(a.top + a.bottom - b.top - b.bottom) / 2, b.width, b.height].map(Math.round); }), was = await middle(doc); close(was[0], 0, 2); assert.deepEqual(was.slice(1), [346, 346]);
  assert.equal(await picked(page), '네모'); await paint(page, '도형 색', '#aa3300'); await button(page, '왼쪽').click(); await soon(page); assert.deepEqual(await look(doc, rect, 'backgroundColor', 'color', 'textAlign'), ['rgb(170, 51, 0)', 'rgb(255, 255, 255)', 'left']);
  // 글을 얹으려고 넣은 글 상자는 도형 한가운데에 온다
  await nothing(page); await put(page, 'arrow'); const arrow = await at(SHAPE('arrow')); await page.mouse.dblclick(arrow.x + arrow.w / 2, arrow.y + arrow.h / 2); await soon(page); assert.match(await toast.textContent(), /글 상자를 위에 올려/); assert.equal(await page.locator('.cv-hx.typing').count(), 0); assert.equal(await picked(page), '화살표');
  await paint(page, '도형 색', '#118844'); assert.deepEqual(await look(doc, `${SHAPE('arrow')} polygon`, 'fill'), ['rgb(17, 136, 68)']); assert.equal(await field(page, '둥근 모서리').count() + await field(page, '바탕색').count(), 0);
  await button(page, '글 넣기').click(); await soon(page, 200); await page.keyboard.type('화살표 위의 글'); await page.keyboard.press('Escape'); await soon(page);
  const spot = s => doc.locator(s).evaluate(n => { const r = n.getBoundingClientRect(); return r.top + r.height / 2; }); close(await spot('[data-oe^="n"]:not([data-onba-shape])'), 540, 2);
  // 선: 두께와 길이를 바꾸고, 조금 빗나가게 눌러도 골라진다. 글은 쓸 수 없다
  await nothing(page); await put(page, 'line'); assert.equal(await field(page, '크기').count(), 0); await field(page, '두께').fill('12'); await page.keyboard.press('Enter'); await soon(page); assert.deepEqual(await look(doc, SHAPE('line'), 'height', 'width'), ['12px', '648px']);
  await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Shift+ArrowDown'); for (let i = 0; i < 30; i++) await page.keyboard.press('Shift+ArrowDown'); await soon(page); let r = await at(SHAPE('line')); await drag(page, [r.x + r.w + 11, r.y + r.h / 2], [100 * r.k, 0]); close((await at(SHAPE('line'))).w / r.k, 748, 3); r = await at(SHAPE('line'));
  await nothing(page); await page.mouse.click(r.x + 40, r.y - 4); await soon(page); assert.equal(await picked(page), '선'); await page.keyboard.press('Enter'); await soon(page); assert.equal(await page.locator('.cv-hx.typing').count(), 0);
  // 여럿을 고르면 도형마다 맞는 곳에 색을 입힌다
  await page.keyboard.press('Control+a'); await soon(page); await paint(page, '도형 색', '#224466'); assert.deepEqual([...await look(doc, rect, 'backgroundColor', 'color'), ...await look(doc, SHAPE('arrow'), 'color', 'backgroundColor')], ['rgb(34, 68, 102)', 'rgb(255, 255, 255)', 'rgb(34, 68, 102)', 'rgba(0, 0, 0, 0)']); await undo(page); assert.deepEqual(await look(doc, rect, 'backgroundColor'), ['rgb(170, 51, 0)']);
  const html = await save(page), one = await alone(context, html); assert.equal(await text(one), '첫 줄\n둘째 줄'); assert.deepEqual(await middle(one), await middle(doc)); await one.close();
  const more = await again(page, html), box = await more.at(rect); await page.mouse.dblclick(box.x + 12, box.y + 12); await soon(page); assert.equal(await page.locator('.cv-hx.typing').count(), 1); await page.keyboard.type('다시 연 뒤에 길게 고친 글은 칸이 아래로 늘어나서 넘치지 않고 모두 보여요. '.repeat(4)); await page.keyboard.press('Escape'); await soon(page);
  const [gap, , high] = await middle(more.doc); assert.ok(high > 400, `${high}`); close(gap, 0, 2); assert.match(await alone(context, await save(page)).then(text), /^다시 연 뒤에/); assert.deepEqual(errors, []);
});

const icons = stage.replace('</section>', `<div class="card" id="card" style="left:100px;top:300px"><svg id="line" viewBox="0 0 24 24" width="120" height="120" style="position:absolute;left:40px;top:40px;color:#dd3333;transition:color .4s" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3h18"/><path id="low" d="M3 21h18"/></svg></div>
<svg id="one" viewBox="0 0 24 24" width="200" height="200" fill="#22aa77" style="position:absolute;left:600px;top:300px"><title>세모</title><path id="tri" d="M12 2l10 20H2z"/></svg>
<svg id="two" viewBox="0 0 24 24" width="200" height="200" style="position:absolute;left:900px;top:300px"><rect id="left" x="1" y="1" width="10" height="22" fill="#ee8800"/><rect id="right" x="13" y="1" width="10" height="22" fill="#0088ee"/></svg>
<svg id="chart" viewBox="0 0 100 100" width="200" height="200" style="position:absolute;left:1200px;top:300px"><rect id="bar" x="10" y="30" width="60" height="60" fill="#668"/><text id="name" x="10" y="20" font-size="16">책</text></svg>
<p id="under" style="position:absolute;left:600px;top:700px">그림 밑의 글</p><svg id="deco" viewBox="0 0 100 20" width="300" height="60" style="position:absolute;left:600px;top:700px" fill="none" stroke="#c39"><path d="M0 1h100"/></svg></section>`);
test('아이콘은 한 번 누르면 통째로, 두 번 누르면 조각이 골라지고, 색은 그림이 쓰는 방식에 맞게 바뀐다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, icons), mark = () => page.evaluate(() => document.querySelector('.cv-hx-picked')?.innerText.trim() || ''), click = async (id, fx = 0.5, fy = 0.5, n = 1) => { const r = await at('#' + id); await page.mouse.click(r.x + r.w * fx, r.y + r.h * fy, {clickCount: n}); await soon(page); };
  const twice = async (id, fx, fy) => { const r = await at('#' + id); await page.mouse.dblclick(r.x + r.w * fx, r.y + r.h * fy); await soon(page); }, shade = (id, name) => doc.locator('#' + id).evaluate((n, name) => getComputedStyle(n)[name], name);
  /** 고른 것을 흐리게 해 보아 어느 요소인지 안다 */
  const who = async () => { await field(page, '진하기').fill('50'); await page.keyboard.press('Enter'); await soon(page); const id = await doc.evaluate(() => [...document.querySelectorAll('body *')].filter(n => getComputedStyle(n).opacity === '0.5').map(n => n.id).join()); await undo(page); return id; };
  // 선 사이의 빈틈을 눌러도 뒤의 칸이 아니라 아이콘이 골라진다
  await click('line'); assert.equal(await who(), 'line'); assert.match(await mark(), /벡터 그림\s+두 번 누르면/); assert.equal(await field(page, '그림 색').inputValue(), '#dd3333'); await paint(page, '그림 색', '#0000ff'); await soon(page, 500); assert.equal(await shade('low', 'stroke'), 'rgb(0, 0, 255)');
  await twice('line', 0.5, 0.75); assert.equal(await who(), 'low', '가장 가까운 조각'); assert.equal(await picked(page), '도형'); await click('line', 0.5, 0.125); assert.notEqual(await who(), 'line', '들어가 있는 동안에는 조각을 고른다'); await click('card', 0.9, 0.9); assert.equal(await who(), 'card'); await click('line', 0.5, 0.125); assert.equal(await who(), 'line');
  await click('one', 0.5, 0.7); assert.equal(await who(), 'one'); assert.equal(await field(page, '그림 색').inputValue(), '#22aa77'); await paint(page, '그림 색', '#992255'); assert.equal(await shade('tri', 'fill'), 'rgb(153, 34, 85)');
  await click('two', 0.25); assert.equal(await who(), 'two'); assert.equal(await field(page, '그림 색').count(), 0); assert.match(await page.locator('.cv-hx-panel').innerText(), /조각마다 색이 정해진 그림이에요/); await page.locator('.cv-hx-frame').focus(); await page.keyboard.press('Enter'); await soon(page); assert.match(await who(), /^(left|right)$/); await twice('two', 0.25, 0.5); assert.equal(await who(), 'left'); await paint(page, '채우기', '#111111'); assert.deepEqual([await shade('left', 'fill'), await shade('right', 'fill')], ['rgb(17, 17, 17)', 'rgb(0, 136, 238)']);
  // 안에 글이 있는 그림은 조각을 고르고, 빈틈으로 보이는 글은 그 글을 고른다
  await click('bar', 0.8, 0.8); assert.equal(await who(), 'bar'); await click('name'); assert.equal(await picked(page), '글'); const p = await at('#under'); await page.mouse.click(p.x + 30, p.y + p.h / 2); await soon(page); assert.equal(await who(), 'under');
  const one = await alone(context, await save(page)); assert.deepEqual(await one.evaluate(() => ['low', 'tri', 'left'].map(id => { const s = getComputedStyle(document.getElementById(id)); return id === 'low' ? s.stroke : s.fill; })), ['rgb(0, 0, 255)', 'rgb(153, 34, 85)', 'rgb(17, 17, 17)']); assert.deepEqual(errors, []);
});

test('화면을 덮은 벡터 무대에서는 안의 조각이 골라지고, 넣은 도형은 커도 통째로 골라진다', options, async t => {
  const {page, doc, at, press, errors} = await setup(t, base('<svg id="all" viewBox="0 0 1920 1080" style="position:absolute;inset:0;width:100%;height:100%"><rect width="1920" height="1080" fill="#fff"/><circle id="sun" cx="400" cy="300" r="120" fill="#f80"/><rect id="box" x="800" y="200" width="300" height="200" fill="#08f"/></svg>')), fill = id => doc.locator(id).evaluate(n => getComputedStyle(n).fill);
  await press('#sun'); assert.equal(await picked(page), '도형'); await paint(page, '채우기', '#123456'); assert.deepEqual([await fill('#sun'), await fill('#box')], ['rgb(18, 52, 86)', 'rgb(0, 136, 255)']);
  await put(page, 'star'); await field(page, '크기').fill('250'); await page.keyboard.press('Enter'); await soon(page); await nothing(page); const r = await at(SHAPE('star')); assert.ok(r.w * r.h > 0.3 * 1920 * 1080 * r.k * r.k); await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2); await soon(page); assert.equal(await picked(page), '별'); assert.deepEqual(errors, []);
});

test('맨 앞으로와 맨 뒤로: 놓인 자리는 그대로고, 장의 바탕 뒤로 숨지 않으며, 저장본도 같다', options, async t => {
  const {page, doc, at, press, context, errors} = await setup(t, stage.replace('</section>', '<div class="card" id="a" style="left:300px;top:300px;background:#e55"></div><div class="card" id="b" style="left:500px;top:400px;background:#5a5;z-index:7"></div><div id="c" style="width:300px;height:300px;margin:450px 0 0 700px;background:#55e"></div></section>'));
  // 셋이 겹친 자리(750, 500)에서 위에 있는 차례
  const order = f => f.evaluate(() => document.elementsFromPoint(750, 600).map(n => n.id).filter(Boolean).join()), spots = f => f.evaluate(() => ['a', 'b', 'c'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left, r.top].map(Math.round).join(); }).join('|'));
  await doc.evaluate(() => { document.getElementById('a').style.width = '600px'; }); const first = await order(doc), where = await spots(doc); assert.equal(first, 'b,a,c,page');
  await press('#a'); const r = await at('#a'); await page.mouse.click(r.x + 20, r.y + 20); await soon(page); await button(page, '맨 앞으로').click(); await soon(page); assert.equal(await order(doc), 'a,b,c,page'); assert.equal(await spots(doc), where, '절대 자리로 놓인 것이 움직이지 않는다'); await button(page, '맨 앞으로').click(); await soon(page); await undo(page); assert.equal(await order(doc), first, '이미 맨 앞이면 더 적지 않는다');
  const c = await at('#c'); await page.mouse.click(c.x + c.w - 10, c.y + c.h - 10); await soon(page); await button(page, '맨 앞으로').click(); await soon(page); assert.equal(await order(doc), 'c,b,a,page'); assert.equal(await spots(doc), where); await button(page, '맨 뒤로').click(); await soon(page); assert.equal(await order(doc), 'b,a,c,page'); assert.equal(await spots(doc), where);
  await page.mouse.click(r.x + 20, r.y + 20); await soon(page); await button(page, '맨 뒤로').click(); await soon(page); assert.equal(await order(doc), 'b,c,a,page'); const one = await alone(context, await save(page)); await one.evaluate(() => { document.getElementById('a').style.width = '600px'; }); assert.equal(await order(one), 'b,c,a,page'); assert.equal(await spots(one), where); assert.deepEqual(errors, []);
});

test('도형 고르는 창은 글쇠로도 쓰고, 고른 것을 건드리지 않으며, 눌러 보기에서는 열리지 않는다', options, async t => {
  const {page, doc, press, errors} = await setup(t, stage.replace('</section>', '<div class="card" id="a" style="left:300px;top:300px"></div></section>'), {width: 1280, height: 720}), open = button(page, '도형 넣기'), menu = page.locator('.cv-hx-shapes'), left = () => doc.locator('#a').evaluate(n => n.getBoundingClientRect().left), focus = () => page.evaluate(() => document.activeElement.textContent);
  assert.ok((await page.locator('.cv-hx-bar').boundingBox()).height < 60, '막대는 한 줄이다'); await press('#a'); await open.focus(); await page.keyboard.press('Enter'); await soon(page); assert.equal(await open.getAttribute('aria-expanded'), 'true'); assert.equal(await focus(), '네모');
  const box = await menu.boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= 1280 && box.y + box.height <= 720, JSON.stringify(box));
  for (const [key, name] of [['ArrowRight', '둥근 네모'], ['ArrowDown', '육각형'], ['ArrowDown', '가는 화살표'], ['ArrowUp', '육각형'], ['ArrowLeft', '마름모']]) { await page.keyboard.press(key); assert.equal(await focus(), name); }
  await page.keyboard.press('Delete'); await page.keyboard.press('Backspace'); await soon(page); assert.equal(await left(), 300); assert.equal(await doc.locator('#a').isVisible(), true); await page.keyboard.press('Escape'); await soon(page); assert.equal(await menu.count(), 0); assert.equal(await focus(), '도형 넣기'); assert.equal(await page.locator('.cv-hx-picked').count(), 1, '고른 것은 그대로다');
  await open.click(); await press('#title'); assert.equal(await menu.count(), 0, '화면을 누르면 닫힌다'); await open.click(); await open.click(); assert.equal(await menu.count(), 0); await press('#a'); await open.click(); await open.focus(); await page.keyboard.press('Escape'); await soon(page); assert.deepEqual([await menu.count(), await page.locator('.cv-hx-picked').count()], [0, 1]); await open.click(); await button(page, '그림 넣기').focus(); await soon(page); assert.equal(await menu.count(), 0, '다른 단추로 가면 닫힌다');
  await open.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); await soon(page); assert.equal(await picked(page), '둥근 네모'); assert.equal(await page.evaluate(() => document.activeElement.localName), 'iframe'); await undo(page); assert.equal(await doc.locator(SHAPE('round')).count(), 0);
  await button(page, '눌러 보기').click(); assert.equal(await open.isDisabled(), true); assert.deepEqual(errors, []);
});

test('글 넣기는 놓이는 자리의 바탕을 보고 글자색을 정한다: 어두운 색, 무늬, 벡터, 그림 위에서는 밝게', options, async t => {
  const dark = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#081020"/></svg>');
  const at = [['#ffffff', '#222'], ['#14213d', '#fff'], ['linear-gradient(135deg,#0b1e3f,#28406e)', '#fff'], [`url('${dark}')`, '#fff'], ['', '']], scenes = at.map(([bg, ink], i) => `<section class="s" style="${bg ? `background:${bg};background-size:cover` : ''};color:${ink}"><h1>${i + 1} 장</h1>${i === 4 ? '<svg viewBox="0 0 1920 1080" width="1920" height="1080" style="position:absolute;left:0;top:0"><rect width="1920" height="1080" fill="#102a43"/><rect x="560" y="340" width="800" height="400" fill="#fffbe6"/></svg>' : ''}</section>`).join('');
  const {page, doc, errors} = await setup(t, base(`<style>.s{position:absolute;inset:0;display:none}.s.on{display:block}</style>${scenes}<script>let at=0;const all=[...document.querySelectorAll('.s')];window.onbatangPresentation={getState:()=>({index:at,total:5,title:'',notes:'',cues:[]}),go:i=>{at=i;all.forEach((n,k)=>n.classList.toggle('on',k===i));dispatchEvent(new Event('onbatang:change'))}};onbatangPresentation.go(0)</script>`)), got = [];
  for (let i = 0; i < 5; i++) { if (i) { await button(page, '다음 장').click(); await soon(page, 250); } await button(page, '글 넣기').click(); await soon(page, 250); await page.keyboard.type('새 글'); await page.keyboard.press('Escape'); await soon(page); got.push(await doc.evaluate(() => getComputedStyle([...document.querySelectorAll('[data-oe^="n"]')].find(n => n.offsetWidth)).color)); await nothing(page); }
  const ink = 'rgb(29, 36, 51)', white = 'rgb(255, 255, 255)'; assert.deepEqual(got, [ink, white, white, white, ink]); assert.deepEqual(errors, []);
});

const pages = (root, scenes) => base(`<style>:root{${root}}.s{position:absolute;inset:0;display:none}.s.on{display:block}</style>${scenes.map(bg => `<section class="s" style="background:${bg}"><h1>제목</h1></section>`).join('')}<script>let at=0;const all=[...document.querySelectorAll('.s')];window.onbatangPresentation={getState:()=>({index:at,total:all.length}),go:i=>{at=i;all.forEach((n,k)=>n.classList.toggle('on',k===i));dispatchEvent(new Event('onbatang:change'))}};onbatangPresentation.go(0)</script>`);
const lastShape = doc => doc.evaluate(() => { const n = [...document.querySelectorAll('[data-onba-shape]')].filter(v => v.getBoundingClientRect().width).at(-1), s = getComputedStyle(n); return n.localName === 'svg' ? s.color : `${s.backgroundColor} ${s.color}`; });
const tints = async (t, source, ...ids) => { const made = await setup(t, source), got = []; for (const [i, id] of ids.entries()) { if (i) { await button(made.page, '다음 장').click(); await soon(made.page, 250); } await nothing(made.page); await put(made.page, id); got.push(await lastShape(made.doc)); } return {...made, got}; };
const white = 'rgb(255, 255, 255)', inky = 'rgb(29, 36, 51)', yellow = 'rgb(255, 212, 59)', paper = 'rgb(255, 243, 196)';
test("도형이 바탕과 비슷한 색이면 발표의 색 가운데 잘 보이는 것으로 넣는다('숫자로 본 우리 반'의 노란 장에 넣은 노란 별)", options, async t => {
  const {page, errors} = await start(t); await pick(page, 'class-numbers'); const {doc} = await opened(page); await page.waitForTimeout(800); await put(page, 'star'); assert.equal(await lastShape(doc), 'rgb(203, 66, 38)');
  await page.keyboard.press('Control+d'); await soon(page, 250); assert.equal(await lastShape(doc), 'rgb(203, 66, 38)', '복제해도 그 색이다'); assert.deepEqual(errors, []);
});
test('도형의 색은 바탕에 묻힐 때만 바뀌고, 안의 글도 새 색 위에서 읽히며, 저장본에서도 같다', options, async t => {
  const {page, context, got, errors} = await tints(t, pages('--bg:#1c6fc4;--paper:#fff3c4;--dark:#20304a', ['#1c6fc4', '#ffffff', '#fff8dc', '#101a33']), 'rect', 'rect', 'star', 'arrow');
  assert.deepEqual(got, [`${paper} ${inky}`, `rgb(28, 126, 214) ${white}`, yellow, 'rgb(28, 111, 196)']); assert.equal(await lastShape(await alone(context, await save(page))), got[0]); assert.deepEqual(errors, []);
});
test('발표에 정해 둔 색이 없으면 온바탕 도형의 다른 색을 쓰고, 무늬 그림처럼 바탕을 알 수 없으면 그대로 둔다', options, async t => {
  const photo = `url('data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><rect width="9" height="9" fill="#ffd43b"/></svg>')}')`;
  const {got, errors} = await tints(t, pages('', ['#f4c04a', photo, '#1c7ed6']), 'star', 'star', 'circle'); assert.deepEqual(got, ['rgb(112, 72, 232)', yellow, `${yellow} ${inky}`]); assert.deepEqual(errors, []);
});
test('먼저 넣은 도형이 새 도형을 다 담을 만큼 크면 그것도 바탕으로 본다', options, async t => {
  const {page, doc, errors} = await setup(t, stage); await put(page, 'star'); await nothing(page); await put(page, 'star'); assert.equal(await lastShape(doc), 'rgb(255, 212, 59)', '나란히 옮겨 놓을 같은 도형은 같은 색이다'); await undo(page); await undo(page);
  await nothing(page); await put(page, 'rect'); await paint(page, '도형 색', '#ffd43b'); await field(page, '크기').fill('300'); await soon(page, 250); await nothing(page); await put(page, 'star'); assert.equal(await lastShape(doc), 'rgb(224, 49, 49)'); assert.deepEqual(errors, []);
});

test('겹쳐 넣은 것의 앞뒤는 지웠다 되돌리거나 글이 바뀌는 장을 다녀와도 넣은 차례 그대로이고, 저장본도 같다', options, async t => {
  // 둘째 장의 숫자는 별을 넣은 뒤에 바뀐다. 넣은 때와 글이 달라진 별만 다른 장에서 빠졌다가 다시 들어온다.
  const count = pages('', ['#ffffff', '#ffffff']).replace('go(0)</script>', "go(0);let k=0;addEventListener('onbatang:change',()=>{all[1].querySelector('h1').textContent=k++?'책 9권':'책 1권'})</script>"), {page, doc, context, errors} = await setup(t, count), turn = async name => { await button(page, name).click(); await soon(page, 250); };
  const order = f => f.evaluate(() => [...document.querySelectorAll('[data-onba-shape]')].filter(n => n.getBoundingClientRect().width).map(n => n.dataset.onbaShape).join()), top = f => f.evaluate(() => document.elementsFromPoint(innerWidth / 2, innerHeight / 2).find(n => n.closest('[data-onba-shape]')).closest('[data-onba-shape]').dataset.onbaShape);
  await turn('다음 장'); await put(page, 'star'); await turn('이전 장'); await turn('다음 장'); await nothing(page); await put(page, 'rect'); await nothing(page); await put(page, 'circle'); assert.equal(await order(doc), 'star,rect,circle');
  for (let i = 0; i < 2; i++) { await turn('이전 장'); await turn('다음 장'); assert.equal(await order(doc), 'star,rect,circle', '장을 다녀온 뒤'); }
  await page.keyboard.press('Control+z'); await soon(page); await page.keyboard.press('Control+z'); await soon(page); assert.equal(await order(doc), 'star');
  await page.keyboard.press('Control+y'); await page.keyboard.press('Control+y'); await soon(page); assert.equal(await order(doc), 'star,rect,circle'); const front = await top(doc);
  // 맨 뒤의 별을 지우고 되돌린다
  await nothing(page); await page.locator('.cv-hx-frame').focus(); for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); await soon(page); if (/별/.test(await picked(page))) break; } assert.match(await picked(page), /별/);
  await page.keyboard.press('Delete'); await soon(page); assert.equal(await order(doc), 'rect,circle'); await undo(page); assert.equal(await order(doc), 'star,rect,circle', '지운 것을 되돌린 뒤'); assert.equal(await top(doc), front);
  const shown = await alone(context, await save(page)); await shown.evaluate(() => window.onbatangPresentation.go(1)); await soon(shown, 300); assert.equal(await order(shown), 'star,rect,circle'); assert.equal(await top(shown), front); assert.deepEqual(errors, []);
});

test('긴 쪽에 넣거나 붙인 것은 위에 붙는 머리줄을 덮지 않고, 저장본도 같다', options, async t => {
  const long = base(`<style>header{position:sticky;top:0;z-index:10;height:90px;background:#123}section{height:900px;background:#fff}.made{position:relative}</style><header id="head"></header><section id="a"></section><section id="b" class="made"></section><section id="c"><a id="float" style="position:fixed;right:20px;bottom:20px;z-index:20;width:120px;height:120px;background:#c33"></a><i style="position:absolute;z-index:-1;width:300px;height:300px;background:#0a0"></i></section><section></section>`), {page, doc, at, context, errors} = await setup(t, long);
  const top = f => f.evaluate(() => { const n = document.querySelector('[data-oe^="n"]'), r = n.getBoundingClientRect(); scrollBy({top: r.top - 40, behavior: 'instant'}); const v = n.getBoundingClientRect(), hit = document.elementsFromPoint(v.left + v.width / 2, 60).filter(n => n.localName !== 'onba-edit-ui')[0]; return [v.top < 60 && v.bottom > 60, hit.id]; });
  // 떠 있는 단추나 뒤로 보낸 장식이 든 칸(c)은 앞뒤 차례를 가두지 않는다
  for (const id of ['a', 'b', 'c']) {
    await doc.evaluate(id => document.getElementById(id).scrollIntoView({behavior: 'instant'}), id); await soon(page); await put(page, 'rect'); assert.equal(await doc.evaluate(() => document.querySelector('[data-oe^="n"]').parentElement.id), id); assert.equal(await doc.evaluate(id => getComputedStyle(document.getElementById(id)).isolation, id), id === 'c' ? 'auto' : 'isolate'); assert.deepEqual(await top(doc), [true, 'head'], id);
    const shown = await alone(context, await save(page)); assert.deepEqual(await top(shown), [true, 'head'], `저장본 ${id}`); await shown.close(); await page.locator('.cv-hx-frame').focus(); await undo(page); assert.equal(await doc.locator('[data-oe^="n"]').count(), 0);
  }
  assert.deepEqual(errors, []);
});

test('글이 든 네모를 아래에서 줄여도 글이 밖으로 넘치지 않는다', options, async t => {
  const {page, doc, at, context, errors} = await setup(t, stage), fits = f => f.locator(SHAPE('rect')).evaluate(n => { const r = document.createRange(); r.selectNodeContents(n); const a = n.getBoundingClientRect(), b = r.getBoundingClientRect(); return [b.top >= a.top - 1, b.bottom <= a.bottom + 1]; });
  const pull = async by => { const r = await at(SHAPE('rect')); await drag(page, [r.x + r.w / 2, r.y + r.h], [0, by]); await soon(page); return (await at(SHAPE('rect'))).h / r.k; };
  await put(page, 'rect'); const full = (await at(SHAPE('rect'))), tall = full.h / full.k; close(await pull(40), tall + 40 / full.k, 3); close(await pull(-80), tall - 40 / full.k, 3); await button(page, '글 쓰기').click(); await page.keyboard.type('우리 반이 함께 지킬 약속을 모둠마다 하나씩 정하고 칠판에 크게 적어 봅시다'); await page.keyboard.press('Escape'); await soon(page);
  assert.ok(await pull(-400) > 60); assert.deepEqual(await fits(doc), [true, true]); const shown = await alone(context, await save(page)); assert.deepEqual(await fits(shown), [true, true]); assert.deepEqual(errors, []);
});

test('도형이나 빈 표 칸을 고른 채 글자를 치면 바로 그 안에 적히고, 옮기고 지우는 글쇠는 전처럼 듣는다', options, async t => {
  const {page, doc, context, at, press, errors} = await setup(t, stage.replace('</section>', '<table style="position:absolute;left:100px;top:300px"><tr><td id="cell" style="width:200px;height:90px;border:1px solid #333"></td></tr></table></section>')), said = (f, s = SHAPE('rect')) => f.locator(s).evaluate(n => n.innerText.trim()), spot = () => doc.locator(SHAPE('rect')).evaluate(n => n.getBoundingClientRect().left);
  await put(page, 'rect'); const x = await spot(); await page.keyboard.press('ArrowRight'); await soon(page); close(await spot(), x + 1, 0.1); await page.keyboard.type('Hello 1'); await soon(page); assert.equal(await page.locator('.cv-hx.typing').count(), 1); await page.keyboard.press('Escape'); await soon(page); assert.equal(await said(doc), 'Hello 1');
  // 이미 글이 있으면 뒤에 이어 적는다. 실행 취소는 한 번에 하나씩이다
  await page.keyboard.type('23'); await page.keyboard.press('Escape'); await soon(page); assert.equal(await said(doc), 'Hello 123'); await undo(page); assert.equal(await said(doc), 'Hello 1'); await page.locator('.cv-hx-frame').focus(); await soon(page);
  for (const key of ['Control+b', 'Control+Backspace', 'Space']) { await page.keyboard.press(key); await soon(page); assert.deepEqual([await page.locator('.cv-hx.typing').count(), await said(doc)], [0, 'Hello 1'], key); }
  // 한글은 조합하는 첫 글쇠부터 그 안에 들어간다
  const cdp = await context.newCDPSession(page); await cdp.send('Input.imeSetComposition', {text: '하', selectionStart: 1, selectionEnd: 1}); await soon(page); assert.equal(await page.locator('.cv-hx.typing').count(), 1); await cdp.send('Input.insertText', {text: '학교'}); await page.keyboard.press('Escape'); await soon(page); assert.equal(await said(doc), 'Hello 1학교');
  await page.keyboard.press('Control+d'); await soon(page, 250); assert.equal(await doc.locator(SHAPE('rect')).count(), 2); await page.keyboard.press('Delete'); await soon(page); assert.equal(await doc.locator(SHAPE('rect')).count(), 1); assert.equal(await doc.locator('[contenteditable]').count(), 0);
  await press('#cell'); await page.keyboard.type('3교시'); await page.keyboard.press('Escape'); await soon(page); assert.equal(await said(doc, '#cell'), '3교시'); await press('#title'); await page.keyboard.type('x'); await soon(page); assert.equal(await said(doc, '#title'), '우리 반 약속', '글은 두 번 눌러 고친다');
  const shown = await alone(context, await save(page)); assert.deepEqual([await said(shown), await said(shown, '#cell'), await shown.locator('[contenteditable]').count()], ['Hello 1학교', '3교시', 0]); assert.deepEqual(errors, []);
});

test('글을 치는 칸에서는 글쇠를 듣지 않는 발표도, 도형을 고른 채 다음 장으로 넘어간다', options, async t => {
  const {page, doc, errors} = await setup(t, base(`<style>.s{position:absolute;inset:0;display:none}.s.on{display:block}</style><section class="s on"><h1>첫 장</h1></section><section class="s"><h1>둘째 장</h1></section><script>addEventListener('keydown',e=>{if(e.target.isContentEditable)return;const all=[...document.querySelectorAll('.s')],at=all.findIndex(n=>n.classList.contains('on')),to=at+(e.key==='ArrowRight')-(e.key==='ArrowLeft');if(all[to])all.forEach((n,i)=>n.classList.toggle('on',i===to))})</script>`));
  await put(page, 'rect'); await soon(page); assert.equal(await doc.locator('[contenteditable]').count(), 1); await button(page, '다음 장').click(); await soon(page, 250); assert.equal(await doc.locator('.s.on h1').innerText(), '둘째 장'); assert.deepEqual(errors, []);
});
