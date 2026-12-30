// HTML 고치기(브라우저): 문서 전체를 화면을 채우는 틀 하나(iframe srcdoc)에 담아 둔 파일. 안쪽 문서를 꺼내 고치고, 저장할 때 그 자리에만 다시 넣는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {base, drag, engines, leave, opened, options, retype, save, setup, start, visit, words} from './html-edit-kit.mjs';

const soon = (page, ms = 120) => page.waitForTimeout(ms), pack = html => html.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const inner = `<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><title>안쪽 & 발표</title><style>body{margin:0;font-size:48px}h1{position:absolute;left:100px;top:60px;margin:0}#box{position:absolute;left:100px;top:300px;width:200px;height:100px;background:#e33}#made{position:absolute;left:500px;top:300px}</style></head>
<body><h1 id="t" title="큰 &quot;제목&quot;">안쪽 &amp;amp; 제목</h1><div id="box"></div><div id="made"></div><script>let at=0;const draw=()=>{if(at>=0&&at<3)document.getElementById('made').innerHTML="<p class='a'>"+['첫째 <장>','둘째','셋째'][at].replace('<','&lt;')+'</p>';dispatchEvent(new Event('onbatang:change'))};window.onbatangPresentation={getState:()=>({index:at,total:3}),go:i=>{at=i;draw()}};draw();addEventListener('message',e=>{if(!e.data||e.data.look===undefined)return;at=e.data.look;draw();setTimeout(()=>e.source.postMessage({seen:['#t','#made p'].map(s=>document.querySelector(s).innerText).concat(Math.round(document.querySelector('#box').getBoundingClientRect().left))},'*'),150)});</script></body></html>`;
const HEAD = '<!doctype html>\r\n<html lang="ko">\n<head><meta charset="utf-8"><TITLE>겉 제목 &copy;</TITLE><!-- <iframe srcdoc="가짜"> --><style>html,body{margin:0;height:100%} iframe{width:100%;height:100%;border:0}</style></head>\n<body >\n  <iframe  title=\'발표\' sandbox="allow-scripts" srcdoc="', TAIL = '"  allow=autoplay ></iframe>\n\n</body></html>\n';
const file = (html, name = '겉과 속.html') => ({name, mimeType: 'text/html', buffer: Buffer.from(html)});
/** 틀 안의 발표를 i 번째로 넘기고 보이는 것을 대답받는다. 겹쳐 막은 틀은 시험 도구가 들여다보지 못한다. */
const ask = (outer, i) => outer.evaluate(i => new Promise(done => { addEventListener('message', e => { if (e.data?.seen) done(e.data.seen); }); document.querySelector('iframe').contentWindow.postMessage({look: i}, '*'); }), i);
/** 저장본에서 겉이 그대로인지 보고 안쪽 문서를 꺼낸다. */
const inside = async (page, made) => { assert.equal(made.slice(0, HEAD.length), HEAD); assert.equal(made.slice(-TAIL.length), TAIL); return page.evaluate(v => { const frames = new DOMParser().parseFromString(v, 'text/html').querySelectorAll('iframe'); if (frames.length !== 1 || frames[0].getAttribute('sandbox') !== 'allow-scripts') throw Error('겉의 틀이 달라졌다'); return frames[0].getAttribute('srcdoc'); }, made); };

test('전체가 틀 하나에 든 HTML: 안쪽을 꺼내 고치고, 저장본은 겉이 글자까지 그대로이며 다시 열어 이어 고친다', options, async t => {
  const whole = HEAD + pack(inner) + TAIL, {page, doc, at, press, errors} = await setup(t, whole);
  assert.equal(await words(doc, '#t'), '안쪽 &amp; 제목'); assert.equal(await page.locator('.cv-hx-frame').getAttribute('sandbox'), 'allow-scripts allow-forms allow-modals allow-downloads allow-presentation allow-pointer-lock');
  await retype(page, at, '#t', '새 "제목" & <글>'); const b = await at('#box'); await press('#box'); await drag(page, [b.x + b.w / 2, b.y + b.h / 2], [100, 60]); await retype(page, at, '#made p', '고친 첫 장');
  const made = await save(page), body = await inside(page, made); assert.ok(body.includes('안쪽 &amp; 발표') && body.includes('onba-html-edits-data'));
  const left = await doc.locator('#box').evaluate(n => n.getBoundingClientRect().left); assert.ok(left > 150);
  for (const [name, browser] of await engines(t)) for (const how of ['page', 'frame']) {
    const {page: shown, errors: broken, close} = await visit(t, browser, made, how), frame = shown.frames()[how === 'page' ? 0 : 1], seen = ['새 "제목" & <글>', '고친 첫 장', Math.round(left)];
    assert.deepEqual([await ask(frame, 0), await ask(frame, 1), await ask(frame, 0), broken], [seen, [seen[0], '둘째', seen[2]], seen, []], `${name} ${how}`); await close();
  }
  await leave(page); await page.locator('[data-html-edit-input]').setInputFiles(file(made)); const again = await opened(page); assert.equal(await page.locator('.cv-hx-list li').count(), 3); assert.equal(await words(again.doc, '#t'), '새 "제목" & <글>');
  await retype(page, again.at, '#t', '두 번째로 고친 제목'); const twice = await save(page), next = await inside(page, twice); assert.equal(next.split('onba-html-edits-data').length, body.split('onba-html-edits-data').length); assert.ok(next.includes('두 번째로 고친 제목'));
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await soon(page); for (let i = 0; i < 3; i++) { await page.locator('.cv-hx-list .btn').first().click(); await soon(page, 60); } assert.equal(await words(again.doc, '#t'), '안쪽 &amp; 제목'); assert.deepEqual(errors, []);
});

test('전체가 틀 하나에 든 HTML: 저장하지 않고 닫아도 이어서 고치고, 이어 고친 것도 겉까지 든 파일로 저장된다', options, async t => {
  const whole = HEAD + pack(inner) + TAIL, {page, at, errors} = await setup(t, whole); await retype(page, at, '#t', '고치던 제목'); await soon(page, 1200);
  await page.reload(); await page.locator('[data-html-edit-input]').waitFor({state: 'attached'}); await page.waitForFunction(() => window.ready); await page.locator('[data-html-edit-input]').setInputFiles(file(whole));
  await page.getByRole('button', {name: /이어서/}).first().click(); const again = await opened(page); assert.equal(await words(again.doc, '#t'), '고치던 제목');
  assert.ok((await inside(page, await save(page))).includes('고치던 제목')); assert.deepEqual(errors, []);
});

test('전체가 틀 하나에 든 HTML: 따옴표, 줄바꿈, 글자 모음이 달라도 안쪽만 바뀌고, 겉에 다른 것이 있으면 꺼내지 않는다', options, async t => {
  const {page} = await start(t), small = base('<h1 id="t">제목 \'하나\' &amp; "둘"</h1><pre>\n\n빈 줄</pre>'), look = 'html,body{margin:0;height:100%}iframe{width:100%;height:100%;border:0;display:block}', one = `<iframe srcdoc="${pack(small)}"></iframe>`, page0 = (body, head = '') => `<!doctype html><html><head><meta charset="utf-8"><style>${look}</style>${head}</head><body>${body}</body></html>`;
  const read = html => page.evaluate(async html => {
    const {openSource} = await import('/app/html-edit/source.js'), source = openSource(html), doc = source.inside.doc, node = doc.querySelector('#t'); if (!node) return {out: false, same: source.build([]) === html};
    const made = source.build([{id: node.getAttribute('data-oe'), css: {color: 'rgb(1, 2, 3)'}, html: "새 '제목' &amp; \"글\"", sig: `h1|${node.textContent.replace(/\s/g, '')}`}]), again = openSource(made), back = again.build([]), outer = new DOMParser().parseFromString(made, 'text/html');
    return {out: true, same: source.build([]) === html, made, text: again.inside.doc.querySelector('#t').textContent, edits: again.edits.map(e => e.html), frame: outer.querySelector('iframe').getAttribute('srcdoc').includes("새 '제목' &amp; \"글\""), back: openSource(back).inside.doc.querySelector('pre').textContent, chars: outer.querySelector('meta[charset]')?.getAttribute('charset')};
  }, html);
  const single = `<!doctype html><html><head><meta charset="utf-8"><title><iframe srcdoc="가짜"></title><style>${look}</style></head><body><IFRAME data-a = "x>y" SrcDoc = '${small.replace(/&/g, '&amp;').replace(/'/g, '&#39;').replace(/\n/g, '\r\n')}' ></IFRAME></body></html>`;
  for (const [name, html] of [['큰따옴표', page0(one)], ['작은따옴표와 CRLF', single], ['화면 단위', `<!doctype html><style>body{margin:0}iframe{position:fixed;inset:0;width:100vw;height:100vh;border:0}</style>${one}`], ['허락이 넓은 틀', page0(one.replace('<iframe', '<iframe sandbox="allow-scripts allow-same-origin" src="about:blank"'))]]) {
    const v = await read(html); assert.deepEqual([v.out, v.same, v.text, v.edits, v.frame, v.back], [true, true, "제목 '하나' & \"둘\"", ["새 '제목' &amp; \"글\""], true, '\n빈 줄'], name); const cut = html.toLowerCase().lastIndexOf('srcdoc'); assert.equal(v.made.slice(0, cut + 6), html.slice(0, cut + 6), name); assert.ok(v.made.endsWith(html.slice(html.toLowerCase().lastIndexOf('</iframe>') - 1)), name);
  }
  const korean = await read(page0(one).replace('utf-8', 'euc-kr')); assert.deepEqual([korean.out, korean.same, korean.chars], [true, false, 'utf-8'], '늘 utf-8 로 내보내므로 겉의 글자 모음 이름만 바꾼다');
  for (const [name, html] of Object.entries({
    '글이 더 있음': page0(`${one}<p>아래 글</p>`), '글자만 더 있음': page0(`설명 ${one}`), '스크립트가 있음': page0(one, '<script>1</script>'), '불러오면 도는 코드': page0(one.replace('<iframe', '<iframe onload="1"')), '틀이 둘': page0(one + one), '주소로 부르는 틀': page0('<iframe src="about:blank"></iframe>'),
    '스크립트를 막은 틀': page0(one.replace('<iframe', '<iframe sandbox=""')), '화면을 채우지 않는 틀': page0(one).replace('width:100%', 'width:600px'), '보안 설정': page0(one, '<meta http-equiv="Content-Security-Policy" content="script-src \'none\'">'), '겉의 기준 주소': page0(one, '<base href="https://example.com/">'), '빈 틀': page0('<iframe srcdoc=""></iframe>'), '보통 발표 속의 틀': base(`<h1>제목</h1>${one}`),
  })) { const v = await read(html); assert.deepEqual([v.out, v.same], [false, true], name); }
  // 큰 파일(그림이 든 6MB)도 오래 걸리지 않는다
  const [open, build] = await page.evaluate(async ([head, tail, html]) => {
    const {openSource} = await import('/app/html-edit/source.js'), big = html.replace('</h1>', `</h1><img src="data:image/png;base64,${'iVBORw0KGgo'.repeat(550000)}">${'<p>그림 &amp; "글"</p>'.repeat(3000)}`), whole = head + big.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + tail;
    const plain = performance.now(); openSource(big); const a = performance.now(), source = openSource(whole), b = performance.now(); source.build([{id: '1', css: {color: 'red'}}]); return [[a - plain, b - a], performance.now() - b];
  }, [HEAD, TAIL, inner]);
  t.diagnostic(`6MB: 그냥 여는 데 ${Math.round(open[0])}ms, 꺼내서 여는 데 ${Math.round(open[1])}ms, 저장할 글을 만드는 데 ${Math.round(build)}ms`); assert.ok(open[1] < open[0] * 4 + 1500, `${open}`);
});

test('안쪽을 꺼낼 수 없는 틀을 누르면 그 틀을 고르고, 안쪽은 고칠 수 없다고 알린다', options, async t => {
  const {page, doc, errors} = await setup(t, `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%}iframe{width:100%;height:100%;border:0}</style></head><body><script>1</script><iframe id="f" srcdoc="<button style='position:fixed;inset:0;width:100%' onclick='parent.postMessage(1,&quot;*&quot;)'>0</button>"></iframe></body></html>`);
  const box = await page.locator('.cv-hx-frame').boundingBox(), told = page.getByText('안쪽은 고칠 수 없어요'); await soon(page, 300); assert.equal(await told.count(), 0);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await soon(page, 300); assert.ok(await told.first().isVisible()); assert.match(await page.locator('.cv-hx-picked').textContent(), /안에 든 화면/); assert.equal(await doc.evaluate(() => document.activeElement.localName), 'body');
  // 눌러 보기에서는 안쪽을 그대로 누를 수 있다
  await doc.evaluate(() => { window.got = 0; addEventListener('message', e => { if (e.data === 1) got++; }); }); await page.getByRole('button', {name: '눌러 보기'}).click(); await soon(page); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await soon(page, 200); assert.equal(await doc.evaluate(() => window.got), 1); assert.deepEqual(errors, []);
});
