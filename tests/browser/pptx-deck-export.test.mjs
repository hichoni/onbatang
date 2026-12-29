// 그림이 있는 벌을 고칠 수 있는 PPTX 로 내려받기(app/pptx.js).
// 글: 화면에서 저절로 넘어가지 않은 줄은, 제목 글꼴이 없어 더 넓은 글꼴로 바뀌는 PC 에서도 넘어가지 않아야 한다.
// 그림: 비치는 곳이 없는 사진은 JPG 로, 비치는 그림은 그대로(PNG) 담는다. 다시 가져와도 자리와 글과 그림이 같다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';
import {unzipSync, strFromU8} from 'fflate';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const DECKS = ['sea', 'meal', 'farewell', 'field'];

async function open(t) {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (path === '/deck-export.html') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end('<!doctype html><link rel="stylesheet" href="/src/editor.css"><body>'); }
      const f = resolve(root, '.' + path);
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/deck-export.html`);
  await page.evaluate(async () => {
    const {setupApp, useFonts} = await import('/app/setup.js'), {ONBATANG_FONTS, ONBATANG_TITLE_FONT} = await import('/app/fonts.js');
    useFonts(ONBATANG_FONTS, ONBATANG_TITLE_FONT); setupApp('16:9');
    window.exported = async slides => {
      const {createPptx} = await import('/app/pptx.js'), {bytes} = await createPptx({slides});
      const reader = new FileReader(); reader.readAsDataURL(new Blob([bytes])); await new Promise(done => { reader.onload = done; });
      return reader.result.split(',')[1];
    };
    window.deckSlides = async id => {
      const {SHARED_LAYOUTS} = await import('/app/layouts.js'), {layoutItems} = await import('/src/model.js'), {loadPlates} = await import('/app/plates/index.js');
      return Promise.all(SHARED_LAYOUTS.filter(l => l.deck === id).map(async (l, i) => { await loadPlates(layoutItems(l.id)); return {id: `pdeckpage${i}`, bg: l.bg, items: layoutItems(l.id).map((it, k) => ({...it, id: `e${i}deckitem${k}`}))}; }));
    };
  });
  return {page, errors};
}
const parts = base64 => unzipSync(new Uint8Array(Buffer.from(base64, 'base64')));
const boxes = xml => new Map([...xml.matchAll(/<p:sp>.*?<\/p:sp>/gs)].filter(([sp]) => sp.includes('txBox="1"')).map(([sp]) => [/name="([^"]+)"/.exec(sp)[1], {
  wrap: /wrap="(\w+)"/.exec(sp)[1], align: /algn="(\w+)"/.exec(sp)[1], x: Number(/<a:off x="(-?\d+)"/.exec(sp)[1]), w: Number(/<a:ext cx="(\d+)"/.exec(sp)[1]), size: Number(/sz="(\d+)"/.exec(sp)[1]) * 127,
}]));

test('a line that did not wrap on screen cannot wrap in PowerPoint, even when the title font is missing', options, async t => {
  const {page, errors} = await open(t);
  let kept = 0, open_ = 0;
  for (const deck of DECKS) {
    const {file, texts} = await page.evaluate(async id => {
      const slides = await deckSlides(id), {itemView} = await import('/src/render.js');
      const file = await exported(slides), card = document.createElement('div'), texts = [];
      card.className = 'fe-card'; card.style.cssText = 'position:fixed;left:0;top:0;width:960px;height:540px'; document.body.append(card);
      for (const [i, slide] of slides.entries()) for (const it of slide.items.filter(it => it.t === 'text')) {
        const node = itemView({...it, rot: 0}); card.append(node); node.getBoundingClientRect(); await document.fonts.ready;
        const lines = Math.round(node.getBoundingClientRect().height / parseFloat(getComputedStyle(node).lineHeight));
        texts.push({i, id: it.id, text: it.text, x: it.x, w: it.w, align: it.align, wrapped: lines > it.text.split('\n').length}); node.remove();
      }
      card.remove(); return {file, texts};
    }, deck);
    const files = parts(file);
    for (const it of texts) {
      const box = boxes(strFromU8(files[`ppt/slides/slide${it.i + 1}.xml`])).get(it.id), name = `${deck} ${it.i + 1}: ${it.text}`;
      // 칸의 자리와 맞춤은 그대로다: 가운데와 오른쪽 맞춤은 칸을 기준으로 놓인다
      assert.ok(Math.abs(box.w - it.w * 91440) < 2 && Math.abs(box.x - (it.x - it.w / 2) * 91440) < 2, name);
      assert.equal(box.align, {l: 'l', c: 'ctr', r: 'r'}[it.align], name);
      if (it.wrapped) { assert.equal(box.wrap, 'square', name); continue; }
      // 맑은 고딕과 굴림의 한글은 한 자가 글자 크기만큼 넓다
      const longest = Math.max(...it.text.split('\n').map(line => [...line].reduce((sum, ch) => sum + (ch < 'ᄀ' ? 0.6 : 1), 0))) * box.size;
      if (box.wrap === 'none') kept++; else { open_++; assert.ok(longest < box.w, `${name}: ${Math.round(longest / box.w * 100)}% of the frame can wrap`); }
    }
  }
  // 자리가 넉넉한 글은 PowerPoint 에서 길게 고칠 때 저절로 줄이 바뀌게 둔다
  assert.ok(kept > 20 && open_ > kept, `${kept} kept, ${open_} open`);
  assert.deepEqual(errors, []);
});

// 저절로 줄이고 줄을 바꾼 제목은 글꼴 하나하나에 빠듯하게 맞춘 것이라, PowerPoint 가 줄을 다시 나누면 낱말이 끊기거나 줄이 는다
test('a title that was fitted on screen breaks at the same words in PowerPoint', options, async t => {
  const {page, errors} = await open(t);
  const TITLES = ['학부모 총회 안내', '도형의 넓이와 부피', '5학년 2반이 심은 강낭콩 관찰 일기'], IDS = ['deck-sea-cover', 'studio-blueprint-cover', 'deck-field-close', 'deck-share-cover'];
  const {file, pages} = await page.evaluate(async ([ids, titles]) => {
    const {layoutItems, layoutList, cleanItem} = await import('/src/model.js'), {fitRooms} = await import('/src/text-fit.js'), {itemView} = await import('/src/render.js'), {loadFonts} = await import('/app/deck-fit.js'), {loadPlates} = await import('/app/plates/index.js');
    const slides = [], pages = [];
    for (const id of ids) for (const words of titles) {
      await loadPlates(layoutItems(id)); const n = slides.length, items = layoutItems(id).map((it, k) => ({...it, id: `e${n}fitted${k}`})), at = items.reduce((a, it, i) => it.room && (a < 0 || it.size > items[a].size) ? i : a, -1);
      await loadFonts(items.filter(it => it.t === 'text').map(it => it.font));
      // 가운데 낱말만 색을 바꾼다: 줄을 나눈 뒤에도 그 낱말의 색이다
      const from = words.indexOf(' ') + 1, to = words.indexOf(' ', from), list = items.map((it, i) => i === at ? cleanItem({...it, text: words, runs: [{s: from, e: to, c: '#ff0000'}]}) : it), it = fitRooms(list, 16 / 9, v => v === list[at])[at];
      const card = document.createElement('div'), node = itemView({...it, rot: 0}), range = document.createRange(), lines = []; card.className = 'fe-card'; card.style.cssText = 'position:fixed;left:0;top:0;width:960px;height:540px'; card.append(node); document.body.append(card);
      const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT); let top = null;
      for (let text = walk.nextNode(); text; text = walk.nextNode()) for (const hit of text.data.matchAll(/\S+/g)) {
        range.setStart(text, hit.index); range.setEnd(text, hit.index + 1); const y = range.getBoundingClientRect().top;
        if (top === null || y > top + 2) lines.push([]); top = y; lines.at(-1).push(hit[0]);
      }
      card.remove(); pages.push({id: it.id, words, colored: words.slice(from, to), size: it.size, lines: lines.map(l => l.join(' '))}); slides.push({id: `pfitted${String(n).padStart(4, '0')}`, bg: layoutList().find(l => l.id === id).bg, items: items.map((v, i) => i === at ? it : v)});
    }
    return {file: await exported(slides), pages};
  }, [IDS, TITLES]);
  const files = parts(file); let folded = 0;
  for (const [n, want] of pages.entries()) {
    const xml = strFromU8(files[`ppt/slides/slide${n + 1}.xml`]), box = new RegExp(`<p:sp><p:nvSpPr><p:cNvPr id="\\d+" name="${want.id}"/>.*?</p:sp>`, 's').exec(xml)[0];
    const got = [...box.matchAll(/<a:p>.*?<\/a:p>/gs)].map(([p]) => [...p.matchAll(/<a:t[^>]*>([^<]*)<\/a:t>/g)].map(m => m[1]).join('').trim());
    assert.deepEqual(got, want.lines, JSON.stringify(want));
    assert.equal(/FF0000.*?<a:t[^>]*>([^<]*)<\/a:t>/s.exec(box)[1].trim(), want.colored);
    if (want.lines.length > 1) { folded++; if (/wrap="square"/.test(box)) assert.ok(Math.max(...want.lines.map(l => l.length)) * want.size < 90, JSON.stringify(want)); }
  }
  assert.ok(folded > 4, `${folded}`);
  assert.deepEqual(errors, []);
});

test('photos without transparency travel as JPG, cut-outs stay as they are, and both come back in place', options, async t => {
  const {page, errors} = await open(t);
  // 토기와 기와: 큰 사진, 비치는 큰 그림, 한 장에 두 번 놓은 사진이 다 있다. 모두 PNG 로 담으면 14.2MB 였다
  const {size, media, pictures} = await page.evaluate(async () => {
    const pixels = async source => {
      const image = await createImageBitmap(source), c = new OffscreenCanvas(image.width, image.height).getContext('2d');
      c.drawImage(image, 0, 0); return c.getImageData(0, 0, image.width, image.height).data;
    };
    // 두 그림의 차이: 색은 평균 제곱근(0~255), 비치는 정도는 가장 크게 다른 곳
    const apart = (a, b) => {
      if (a.length !== b.length) return {error: 999, alpha: 999};
      let sum = 0, alpha = 0; for (let k = 0; k < a.length; k++) { const d = a[k] - b[k]; if (k % 4 === 3) alpha = Math.max(alpha, Math.abs(d)); else sum += d * d; }
      return {error: Math.sqrt(sum / (a.length * 0.75)), alpha};
    };
    const {unzipSync, strFromU8} = await import('/node_modules/fflate/esm/browser.js'), {convertPptx} = await import('/app/pptx-import/client.js'), {designToBlob} = await import('/src/export.js');
    const slides = await deckSlides('history'), bytes = Uint8Array.from(atob(await exported(slides)), c => c.charCodeAt(0)), files = unzipSync(bytes);
    const file = new File([bytes], 'history.pptx', {type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'});
    const shown = async item => pixels((await designToBlob({bg: '#ffffff', items: [item]}, {width: 480, aspect: 16 / 9})).blob), pictures = [];
    for (const [i, slide] of slides.entries()) {
      const back = [0, 3, 4].includes(i) ? (await convertPptx(file, {selectedPages: [i + 1]})).document.slides[0].items.filter(it => it.t === 'image') : null;
      for (const it of slide.items.filter(it => it.t === 'image' && it.mask === 'none')) {
        const xml = strFromU8(files[`ppt/slides/slide${i + 1}.xml`]), rel = new RegExp(`name="${it.id}".*?r:embed="(rId\\d+)"`, 's').exec(xml)[1];
        const target = new RegExp(`Id="${rel}"[^>]*Target="\\.\\./([^"]+)"`).exec(strFromU8(files[`ppt/slides/_rels/slide${i + 1}.xml.rels`]))[1];
        const before = await pixels(await (await fetch(it.url)).blob()); let clear = false; for (let k = 3; k < before.length && !clear; k += 4) clear = before[k] < 255;
        const found = back?.find(b => ['x', 'y', 'w', 'h'].every(key => Math.abs(b[key] - it[key]) < 0.02));
        pictures.push({id: it.id, url: it.url.length, clear, target, ...apart(before, await pixels(new Blob([files[`ppt/${target}`]]))), again: back ? found ? apart(await shown(it), await shown(found)).error : 999 : 0});
      }
    }
    return {size: bytes.length, media: Object.keys(files).filter(name => name.startsWith('ppt/media/')).length, pictures};
  });
  assert.ok(size < 6e6, `${(size / 1e6).toFixed(1)}MB`);
  assert.equal(media, new Set(pictures.map(p => p.url)).size, 'a picture used twice is stored once'); assert.ok(media < pictures.length);
  assert.ok(pictures.some(p => p.clear) && pictures.some(p => !p.clear));
  for (const p of pictures) {
    if (p.clear) assert.ok(p.target.endsWith('.png') && p.error === 0, `${p.id} keeps every pixel`); else assert.ok(p.target.endsWith('.jpeg'), p.id);
    assert.ok(p.error < 3 && p.alpha === 0, `${p.id}: ${p.error.toFixed(2)} levels away from the picture on screen`);
    // 가져올 때 자르고 줄이느라 조금 달라진다. 다른 그림이거나 자리가 어긋나면 수십이 된다
    assert.ok(p.again < 8, `${p.id}: ${p.again.toFixed(2)} levels away after coming back`);
  }
  assert.deepEqual(errors, []);
});
