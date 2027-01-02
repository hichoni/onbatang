// 파워포인트로 내보내기와 가져오기: 글을 담은 도형, 목록, 누르면 가는 곳(링크), 쪽 번호.
import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync, zipSync} from 'fflate';
import {DOMParser} from '@xmldom/xmldom';
import {createPptx, PPTX_MIME} from '../app/pptx.js';
import {convertPptx, inspectPptx} from '../app/pptx-import/converter.js';
import {createPptxImportWorkflow, renderImportedMath} from '../app/pptx-import/workflow.js';
import {cleanDesign} from '../src/model.js';
import {wordsPad} from '../src/shapes.js';

const dec = new TextDecoder(), enc = new TextEncoder();
const size = {width: 12192000, height: 6858000, unit: 'emu'}, CQ = 121920;      // 카드 너비의 1%
const png = new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')], {type: 'image/png'});
const page = (items, more = {}) => ({id: 'ppage00001', bg: '#ffffff', items, ...more});
const words = (more = {}) => ({id: 'ewords0001', t: 'text', text: '도형 안의 글', x: 50, y: 50, w: 40, h: 30, size: 3, font: 'gothic', color: '#ffffff', bgc: '#1c7ed6', align: 'c', valign: 'middle', shape: 'rect', ...more});
const box = (more = {}) => ({id: 'etext00001', t: 'text', text: '글', x: 50, y: 50, w: 60, size: 4, font: 'gothic', color: '#112233', align: 'l', ...more});
async function open(slides, more = {}) {
  const made = await createPptx({slides, size, renderItem: async () => png, renderSlide: async () => png, ...more}), parts = unzipSync(made.bytes);
  for (const [name, bytes] of Object.entries(parts)) if (/\.(xml|rels)$/.test(name)) {
    const wrong = [], doc = new DOMParser({errorHandler: (level, text) => wrong.push(text)}).parseFromString(dec.decode(bytes), 'application/xml');
    assert.deepEqual(wrong, [], name); assert.ok(doc.documentElement, name);
  }
  return {...made, parts, slide: (n = 1) => dec.decode(parts[`ppt/slides/slide${n}.xml`]), rels: (n = 1) => dec.decode(parts[`ppt/slides/_rels/slide${n}.xml.rels`])};
}
const back = async (bytes) => (await convertPptx(new File([bytes], 'a.pptx', {type: PPTX_MIME}))).document.slides.map((s) => cleanDesign(s));
const insets = (xml) => Object.fromEntries([...xml.match(/<a:bodyPr [^>]*>/)[0].matchAll(/([lrtb])Ins="(-?\d+)"/g)].map((m) => [m[1], Number(m[2])]));
const near = (a, b, gap = 2) => assert.ok(Math.abs(a - b) <= gap, `${a} ≠ ${b}`);

test('글을 담은 네모는 글까지 한 도형이 된다: 채움, 테두리, 여백, 세로 맞춤', async () => {
  const item = words({line: 0.5, lc: '#123456', valign: 'bottom', rot: 15, op: 80}), xml = (await open([page([item])])).slide();
  assert.equal(xml.match(/<p:sp>/g).length, 1); assert.doesNotMatch(xml, /txBox="1"|<p:pic>/);
  assert.match(xml, /rot="900000".*<a:prstGeom prst="rect">.*<\/a:prstGeom><a:solidFill><a:srgbClr val="1C7ED6"><a:alpha val="80000"\/>.*<a:ln w="60960"><a:solidFill><a:srgbClr val="123456">.*<\/p:spPr><p:txBody>/);
  assert.match(xml, /anchor="b"/); assert.match(xml, /<a:srgbClr val="FFFFFF">.*도형 안의 글/);
  const pad = wordsPad(item, 16 / 9), got = insets(xml);
  for (const side of ['l', 't', 'r', 'b']) near(got[side], pad[side] * CQ);
});
test('속이 빈 도형은 noFill 이고 테두리가 남는다', async () => {
  const xml = (await open([page([words({bgc: '', color: '#1d2433', line: 0.4, lc: '#e03131'})])])).slide();
  assert.match(xml, /<\/a:prstGeom><a:noFill\/><a:ln w="48768"><a:solidFill><a:srgbClr val="E03131">/);
});
test('동그라미와 둥근 네모는 PowerPoint 가 이미 좁혀 둔 만큼을 여백에서 뺀다', async () => {
  const circle = words({shape: 'circle', line: 1, lc: '#000000'}), round = words({shape: 'round', r: 40}), pill = words({shape: 'pill', h: 12});
  const of = async (item) => (await open([page([item])])).slide(), inner = (1 - Math.SQRT1_2) / 2;
  const a = await of(circle), pc = wordsPad(circle, 16 / 9); assert.match(a, /prst="ellipse"/);
  near(insets(a).l, pc.l * CQ - 40 * CQ * inner); near(insets(a).t, pc.t * CQ - 30 * 68580 * inner);
  const b = await of(round), pr = wordsPad(round, 16 / 9); assert.match(b, /prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 20000"/);
  near(insets(b).l, pr.l * CQ - 30 * 68580 * .4 * inner);
  for (const v of Object.values(insets(await of(pill)))) assert.ok(v >= 0);
});
test('뒤집은 도형의 글은 바로 선다(flipV 를 적지 않는다). 글이 없는 도형은 예전대로 뒤집는다', async () => {
  const xml = (await open([page([words({fx: true, fy: true}), {id: 'eshape0001', t: 'shape', shape: 'rect', x: 20, y: 20, w: 10, h: 10, color: '#112233', fy: true}])])).slide();
  assert.equal(xml.match(/flipV="1"/g).length, 1); assert.doesNotMatch(xml, /flipH/);
});
test('PowerPoint 에 그대로 옮길 수 없는 도형은 그림 위에 글상자를 얹는다', async () => {
  const asked = [], item = words({shape: 'star', w: 40, h: 60, fy: true, rot: 10, bgc: '#ffd43b', color: '#1d2433'});
  const made = await open([page([item])], {renderItem: async (design, index) => { asked.push(design.items[index]); return {blob: png, bounds: {x: .3, y: .2, w: .4, h: .6}}; }}), xml = made.slide();
  assert.deepEqual([asked[0].t, asked[0].shape, asked[0].color, asked[0].fy, asked[0].text], ['shape', 'star', '#ffd43b', true, undefined], '그림에는 글이 없다');
  assert.ok(xml.indexOf('<p:pic>') < xml.indexOf('<p:sp>')); assert.match(xml, /txBox="1"/); assert.doesNotMatch(xml, /flipV/);
  assert.match(xml, /<a:xfrm rot="600000"><a:off x="3657600" y="1371600"\/><a:ext cx="4876800" cy="4114800"\/><\/a:xfrm><a:prstGeom prst="rect"><a:avLst\/><\/a:prstGeom><a:noFill\/>/);
  const pad = wordsPad(item, 16 / 9), got = insets(xml); for (const side of ['l', 't', 'r', 'b']) near(got[side], pad[side] * CQ);
  assert.ok(made.warnings.some((w) => w.code === 'ELEMENT_RASTERIZED'));
});

test('목록: 머리표와 번호는 PowerPoint 의 것으로 적고 글에서는 뗀다', async () => {
  const text = '• 하나\n\u2003◦ 둘\n3. 셋\n\u2003가. 넷\n\u2003\u20031) 다섯\n4. 여섯\n맺는 말\n✓ 확인', made = await open([page([box({text, list: true, runs: [{s: 2, e: 4, b: true}]})])]), xml = made.slide();
  const rows = [...xml.matchAll(/<a:p>(.*?)<\/a:p>/g)].map((m) => m[1]), em = 4 * CQ, wide = 1.51;
  assert.deepEqual(rows.map((row) => [...row.matchAll(/<a:t [^>]*>([^<]*)</g)].map((m) => m[1]).join('')), ['하나', '둘', '셋', '가. 넷', '다섯', '여섯', '맺는 말', '확인']);
  assert.match(rows[0], new RegExp(`<a:pPr algn="l" hangingPunct="0" marL="${Math.round(wide * em)}" indent="-${Math.round(wide * em)}"><a:lnSpc>.*</a:spcAft><a:buFont typeface="Arial"/><a:buChar char="•"/></a:pPr><a:r><a:rPr [^>]*b="1"`));
  assert.match(rows[1], new RegExp(`marL="${Math.round(wide * 2 * em)}" indent="-${Math.round(wide * em)}" lvl="1".*<a:buChar char="◦"/></a:pPr>`));
  assert.match(rows[2], /<a:buAutoNum type="arabicPeriod" startAt="3"\/><\/a:pPr>/);
  assert.match(rows[3], /lvl="1"/); assert.doesNotMatch(rows[3], /buChar|buAutoNum/);
  assert.match(rows[4], /lvl="2".*<a:buAutoNum type="arabicParenR"\/><\/a:pPr>/);
  assert.match(rows[5], /<a:buAutoNum type="arabicPeriod" startAt="3"\/>/, '이어지는 줄에도 같은 시작 번호');
  assert.doesNotMatch(rows[6], /marL|bu(Char|AutoNum|Font)/);
  assert.match(rows[7], /<a:buFont typeface="Segoe UI Symbol"\/><a:buChar char="✓"\/>/);
});
test('목록 표시가 없으면 머리표로 시작해도 글자 그대로다', async () => {
  const xml = (await open([page([box({text: '• 하나\n1. 둘'})])])).slide();
  assert.match(xml, />• 하나</); assert.match(xml, />1\. 둘</); assert.doesNotMatch(xml, /marL|buChar|buAutoNum|hlinkClick/);
});
test('도형 안의 목록과 쪽 번호의 글도 나간다', async () => {
  const xml = (await open([page([words({text: '1. 가\n2. 나', list: true, align: 'l'}), box({text: '3 / 12', foot: 'nt'})])])).slide();
  assert.equal(xml.match(/<a:buAutoNum type="arabicPeriod"\/>/g).length, 2); assert.match(xml, />3 \/ 12</);
});

test('링크: 주소, 다른 장, 다음 장은 조각 전체에 걸린다', async () => {
  const shape = {id: 'eshape0001', t: 'shape', shape: 'rect', x: 20, y: 20, w: 10, h: 10, color: '#112233', go: '#ppage00003'};
  const items = [box({go: 'https://example.com/a?b=1&c=2'}), shape, words({go: '#next'}), words({id: 'ewords0002', shape: 'star', go: 'mailto:a@example.com'}), {id: 'eemoji0001', t: 'emoji', ch: '🌻', x: 80, y: 80, w: 10, go: '#back'}];
  const made = await open([page(items), page([box({go: '#prev'})], {id: 'ppage00002'}), page([box({go: '#first'})], {id: 'ppage00003'})]), xml = made.slide(), rels = made.rels();
  const link = (name) => xml.match(new RegExp(`name="${name}"[^>]*>(<a:hlinkClick [^>]*/>)</p:cNvPr>`))?.[1];
  const target = (id) => rels.match(new RegExp(`Id="${/r:id="(\w+)"/.exec(link(id))[1]}"[^>]*/>`))[0];
  assert.match(target('etext00001'), /\/hyperlink" Target="https:\/\/example\.com\/a\?b=1&amp;c=2" TargetMode="External"/);
  assert.match(link('eshape0001'), /action="ppaction:\/\/hlinksldjump"/); assert.match(target('eshape0001'), /relationships\/slide" Target="slide3\.xml"\/>/);
  assert.equal(link('ewords0001'), '<a:hlinkClick r:id="" action="ppaction://hlinkshowjump?jump=nextslide"/>');
  assert.match(target('ewords0002'), /mailto:a@example\.com/); assert.equal(link('ewords0002'), link('ewords0002 글'), '그림과 그 위의 글이 같은 곳으로 간다');
  assert.match(link('eemoji0001'), /jump=lastslideviewed/);
  assert.match(made.slide(2), /jump=previousslide/); assert.match(made.slide(3), /jump=firstslide/);
  assert.ok(!made.warnings.some((w) => /^LINK_/.test(w.code)));
});
test('숨긴 장이나 없는 장으로 가는 링크는 빼고 알린다. 그림 PPTX 에는 링크를 넣지 못한다고 알린다', async () => {
  const slides = [page([box({go: '#ppage00002'}), box({id: 'etext00002', go: '#pgone00001'})]), page([], {id: 'ppage00002', hidden: true})], made = await open(slides);
  assert.doesNotMatch(made.slide(), /hlinkClick/); assert.doesNotMatch(made.rels(), /slide2\.xml/);
  assert.deepEqual(made.warnings.filter((w) => w.code === 'LINK_TARGET_MISSING').map((w) => w.elementId), ['etext00001', 'etext00002']);
  const image = await open(slides, {mode: 'image'}); assert.doesNotMatch(image.slide(), /hlinkClick/); assert.equal(image.warnings.filter((w) => w.code === 'LINK_OMITTED').length, 1);
});

test('내보낸 목록과 링크는 다시 가져와도 목록과 링크다', async () => {
  const text = '1. 하나\n\u2003가. 둘\n\u2003나. 셋\n2. 넷\n\n• 다섯\n\u2003◦ 여섯', slides = [page([box({text, list: true, h: 60, runs: [{s: 21, e: 22, b: true}]}), {id: 'eshape0001', t: 'shape', shape: 'rect', x: 20, y: 20, w: 10, h: 10, color: '#112233', go: '#ppage00002'}]), page([box({go: 'https://example.com/a?b=1&c=2'}), box({id: 'etext00002', go: '#last'})], {id: 'ppage00002'})];
  const [first, second] = await back((await open(slides)).bytes), list = first.items.find((i) => i.t === 'text');
  assert.equal(list.text, text); assert.equal(list.list, true); assert.deepEqual(list.runs, [{s: 21, e: 22, b: true}]);
  assert.equal(first.items.find((i) => i.t === 'shape').go, `#${second.id}`);
  assert.deepEqual(second.items.map((i) => i.go), ['https://example.com/a?b=1&c=2', '#last']);
});
const edited = async (paragraphs, more = (xml) => xml) => {
  const made = await open([page([box({h: 40})])]), parts = {...made.parts}, name = 'ppt/slides/slide1.xml';
  parts[name] = enc.encode(more(made.slide().replace(/<a:p>.*<\/a:p>/s, paragraphs)));
  const got = await convertPptx(new File([zipSync(parts)], 'a.pptx', {type: PPTX_MIME}));
  return {item: got.document.slides[0].items[0], codes: got.report.warnings.map((w) => w.code)};
};
const para = (attrs, mark, text) => `<a:p><a:pPr ${attrs}>${mark}</a:pPr><a:r><a:rPr lang="ko-KR" sz="1800"/><a:t>${text}</a:t></a:r></a:p>`, dot = '<a:buFont typeface="Arial"/><a:buChar char="•"/>';
test('빈 줄로 나눈 번호 목록은 내보냈다 가져와도 번호가 같다', async () => {
  for (const text of ['1. 가위\n2. 풀\n\n1. 모으기\n2. 나누기', '1. 가위\n\n5. 풀\n6. 자', '1. 가\n2. \n3. 나', '1. 가\n\u2003가. 나\n\n1. 다\n\u2003가. 라']) assert.equal((await back((await open([page([box({text, list: true, h: 60})])])).bytes))[0].items[0].text, text);
});
test('가져오기: 들여쓰기까지 온바탕의 목록과 맞는 것만 목록이 되고, 다르면 지금처럼 글자로 둔다', async () => {
  const hang = 'marL="285750" indent="-285750"';                                   // PowerPoint 가 18pt 글에 넣는 머리표
  const list = await edited(para(hang, dot, '하나') + para(hang, dot, '둘'));
  assert.deepEqual([list.item.text, list.item.list], ['• 하나\n• 둘', true]); assert.ok(!list.codes.includes('BULLETS_AS_TEXT'));
  for (const body of [
    para('', dot, '하나'),                                                          // 들여쓰기가 없다
    para('marL="742950" indent="-285750"', dot, '하나'),                            // 첫 단계인데 더 들였다
    para(hang, '<a:buFont typeface="Wingdings"/><a:buChar char="l"/>', '하나'),     // 온바탕에 없는 머리표(●)
    para(hang, dot, '하나') + para('marL="742950" indent="-285750" lvl="1"', dot, '둘'),   // 둘째 단계의 머리표가 다르다
  ]) { const {item, codes} = await edited(body); assert.equal(item.list, undefined, body); assert.ok(codes.includes('BULLETS_AS_TEXT')); assert.doesNotMatch(item.text, /\u2003/); }
  assert.equal((await edited(para('', '', '1. 그냥 적은 번호'))).item.list, undefined);
});
test('가져오기: 받지 않는 주소와 글자 일부의 링크는 빼고 알린다', async () => {
  const link = (attrs) => (xml) => xml.replace(/(<p:cNvPr id="2"[^>]*)\/>/, `$1><a:hlinkClick ${attrs}/></p:cNvPr>`);
  for (const attrs of ['r:id="" action="ppaction://hlinkshowjump?jump=endshow"', 'r:id="" action="ppaction://media"', 'r:id="rId1" action="ppaction://program"']) {
    const {item, codes} = await edited(para('', '', '글'), link(attrs)); assert.equal(item.go, undefined, attrs); assert.ok(codes.includes('LINK_OMITTED'), attrs);
  }
  assert.equal((await edited(para('', '', '글'), link('r:id="" action="ppaction://hlinkshowjump?jump=nextslide"'))).item.go, '#next');
  const word = await edited('<a:p><a:r><a:rPr lang="ko-KR" sz="1800"><a:hlinkClick r:id="" action="ppaction://hlinkshowjump?jump=nextslide"/></a:rPr><a:t>글</a:t></a:r></a:p>');
  assert.equal(word.item.go, undefined); assert.ok(word.codes.includes('LINK_OMITTED'));
  const bad = await open([page([box({go: 'https://example.com/'})])]), parts = {...bad.parts}, name = 'ppt/slides/_rels/slide1.xml.rels';
  parts[name] = enc.encode(bad.rels().replace('https://example.com/', 'file:///C:/a.exe'));
  const got = await convertPptx(new File([zipSync(parts)], 'a.pptx', {type: PPTX_MIME}));
  assert.equal(got.document.slides[0].items[0].go, undefined); assert.ok(got.report.warnings.some((w) => w.code === 'EXTERNAL_LINK_OMITTED'));
});
test('가져오기: 선에 걸린 주소도 남기고, 남긴 링크를 뺐다고 알리지 않는다', async () => {
  const made = await open([page([{id: 'eshape0001', t: 'shape', shape: 'line', x: 50, y: 50, w: 40, h: 1, color: '#112233', go: 'https://example.com/'}])]), parts = {...made.parts}, name = 'ppt/slides/slide1.xml', link = /<a:hlinkClick [^>]*>/.exec(made.slide())[0];
  parts[name] = enc.encode(made.slide().replace(/<p:sp>.*<\/p:sp>/s, `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="2" name="선">${link}</p:cNvPr><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm><a:off x="1000000" y="1000000"/><a:ext cx="3000000" cy="0"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="25400"><a:solidFill><a:srgbClr val="112233"/></a:solidFill></a:ln></p:spPr></p:cxnSp>`));
  const got = await convertPptx(new File([zipSync(parts)], 'a.pptx', {type: PPTX_MIME}));
  assert.equal(got.document.slides[0].items[0].go, 'https://example.com/'); assert.ok(!got.report.warnings.some((w) => /LINK_OMITTED/.test(w.code)));
});
test('가져오기: 고르지 않은 쪽으로 가는 링크는 빼고 알린다', async () => {
  const made = await open([page([box({go: '#ppage00002'}), box({id: 'etext00002', go: '#ppage00003'}), box({id: 'etext00003', go: '#next'})]), page([], {id: 'ppage00002'}), page([], {id: 'ppage00003'})]), file = new File([made.bytes], 'a.pptx', {type: PPTX_MIME});
  const saved = [], flow = createPptxImportWorkflow({convert: convertPptx, imports: {saveConvertedDocument: async ({input}) => { saved.push(input); return {document: input.document, report: input.report}; }}});
  await flow.saveAll({file, inspection: await inspectPptx(file), selectedPages: [1, 3]});
  const [{document, report}] = saved;
  assert.deepEqual(document.slides[0].items.map((i) => i.go), [undefined, `#${document.slides[1].id}`, '#next']);
  assert.deepEqual(report.warnings.filter((w) => w.code === 'LINK_TARGET_MISSING').map((w) => w.pageNumber), [1]);
});
test('가져온 수식을 온바탕 수식으로 바꿔도 링크가 남는다', async () => {
  const document = {slides: [{source: {pageNumber: 1}, items: [{id: 'emath00001', t: 'image', layout: 'slide', go: '#next'}]}]};
  await renderImportedMath(document, [{id: 'emath00001', pageNumber: 1, tex: 'x', emH: 5, aspect: 1, ax: 'c', ay: 'c', box: {x: 50, y: 50, w: 20, h: 20}, inset: {l: 0, r: 0, t: 0, b: 0}}], {load: async () => ({MathJax: {}, renderTex: () => ({m: {vb: [0, 0, 1000, 1000]}})})});
  assert.deepEqual([document.slides[0].items[0].t, document.slides[0].items[0].go], ['math', '#next']);
});
