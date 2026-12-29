// 차트 글이 서로 겹치지 않는지(src/chart.js 의 "글이 서로 겹치지 않게"): 다섯 종류 × 항목 2~10개 × 0과 큰 수와 음수 × 계열 1~3개 × 상자 모양.
// 들어 있는 틀의 차트는 비켜 놓을 일이 없으니 제 모습 그대로여야 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};

async function open(t) {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (path === '/chart-labels.html') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end('<!doctype html><link rel="stylesheet" href="/src/editor.css"><body>'); }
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
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/chart-labels.html`);
  await page.evaluate(async () => {
    const {setupApp, useFonts} = await import('/app/setup.js'), {ONBATANG_FONTS, ONBATANG_TITLE_FONT} = await import('/app/fonts.js');
    useFonts(ONBATANG_FONTS, ONBATANG_TITLE_FONT); setupApp('16:9');
    const {chartView} = await import('/src/chart.js'), {paintCard} = await import('/src/render.js');
    const card = paintCard(document.createElement('div'), 'paper');
    card.className = 'fe-card'; card.style.cssText = 'position:fixed;left:0;top:0;width:960px;height:540px'; card.style.setProperty('--fe-ratio', String(16 / 9));
    document.body.append(card);
    window.draw = item => {
      const node = chartView(item);
      Object.assign(node.style, {left: '50%', top: '50%', width: `${item.w}%`, height: `${item.h}%`, transform: 'translate(-50%, -50%)'});
      card.replaceChildren(node);
      return node;
    };
    draw({kind: 'bar', labels: ['가', '나'], series: [{name: '수', values: [1, 2]}], w: 60, h: 50});
    await document.fonts.ready;
    // 글마다 잉크가 있는 네모(글자 크기의 .92 배 높이. 글 줄의 위아래 빈 곳은 뺀다)
    window.inked = node => [...node.querySelectorAll('.fc-val, .fc-names > span, .fc-ticks span, .fc-title, .fc-legend .fc-key, .fc-pie-val')].flatMap(n => {
      const range = document.createRange(), clip = n.getBoundingClientRect(), font = parseFloat(getComputedStyle(n).fontSize) * (n.getScreenCTM ? n.getScreenCTM().a : 1), hidden = getComputedStyle(n).overflow === 'hidden';
      range.selectNodeContents(n);
      return (n.getScreenCTM ? [clip] : [...range.getClientRects()]).filter(r => r.width > .5 && r.height > .5).map(r => {
        const mid = (r.top + r.bottom) / 2, half = Math.min(r.height, font * .92) / 2;
        return {n, text: `${n.getAttribute('class') || (n.closest('.fc-names') ? 'name' : 'tick')} ${n.textContent}`, left: hidden ? Math.max(r.left, clip.left) : r.left, right: hidden ? Math.min(r.right, clip.right) : r.right, top: mid - half, bottom: mid + half};
      });
    });
  });
  return page;
}

test('chart labels never run into each other or out of the box, from two to ten rows with zeros and large numbers', options, async t => {
  const page = await open(t);
  const {count, bad, kept} = await page.evaluate(() => {
    const names = ['화상으로', '전화로', '학교에서', '가정 방문', '학급 누리집', '편지', '알림장 답글', '학부모회', '공개수업 날', '기타'];
    const values = {mixed: [0, 287, 412, 0, 61, 1200, 3, 0, 85, 940], minus: [-12, 30, 0, -45, 18, -3, 0, 27, -8, 40], same: Array(10).fill(24), rising: [1, 3, 6, 10, 15, 21, 28, 36, 45, 55]};
    const bad = []; let count = 0, kept = 0;
    for (const kind of ['bar', 'hbar', 'line', 'pie', 'donut']) for (let n = 2; n <= 10; n++) for (const [set, all] of Object.entries(values)) for (const m of /pie|donut/.test(kind) ? [1] : [1, 2, 3])
      for (const big of [true, false]) for (const [w, h] of [[61.5, 46], [34, 64], [92, 30]]) {
        const series = Array.from({length: m}, (_, k) => ({name: ['처음', '가운데', '끝'][k], values: Array.from({length: n}, (_, i) => all[(i + k * 3) % 10])}));
        const node = draw({kind, labels: names.slice(0, n), series, unit: n % 2 ? '명' : '', big, w, h, ...(n % 2 ? {title: '우리 학교가 지난해에 한 일'} : {})});
        const box = node.getBoundingClientRect(), list = inked(node), hits = [];
        list.forEach((a, i) => {
          if (a.left < box.left - 1 || a.right > box.right + 1 || a.top < box.top - 1 || a.bottom > box.bottom + 1) hits.push(`${a.text} 밖`);
          for (const b of list.slice(i + 1)) if (a.n !== b.n && Math.min(a.right, b.right) - Math.max(a.left, b.left) > .5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .5) hits.push(`${a.text} × ${b.text}`);
        });
        count++;
        if (node.querySelector('.fc-val, .fc-pie-val')?.getBoundingClientRect().width) kept++;
        if (hits.length) bad.push(`${kind} ${n}개 ${set} 계열 ${m} ${big ? '크게 ' : ''}${w}x${h}: ${hits.slice(0, 2).join(', ')}`);
      }
    return {count, bad, kept};
  });
  assert.equal(bad.length, 0, `${bad.length}/${count}\n${bad.filter((_, i) => i % Math.ceil(bad.length / 12) === 0).join('\n')}`);
  assert.ok(kept > count * .95, `값을 지워서 비킨 것이 아니다: ${kept}/${count}`);
});

test('the charts of the templates keep their own size and place', options, async t => {
  const page = await open(t);
  const {count, moved} = await page.evaluate(async () => {
    const {SHARED_LAYOUTS} = await import('/app/layouts.js'), {layoutItems} = await import('/src/model.js');
    const places = node => [...node.querySelectorAll('.fc-plot, .fc-val, .fc-ticks span, .fc-names > span')].map(n => { const r = n.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    const moved = []; let count = 0;
    for (const layout of SHARED_LAYOUTS) for (const item of layoutItems(layout.id).filter(it => it.t === 'chart')) {
      const node = draw(item), now = places(node), body = node.querySelector('.fc-body'), values = node.querySelector('.fc-values');
      count++;
      // 비켜 놓는 계산을 걷어 낸 모습과 같아야 한다
      Object.assign(body.style, {paddingTop: '', paddingRight: '', rowGap: '', columnGap: ''});
      values?.style.setProperty('--fc-w', '99999px'); values?.style.setProperty('--fc-h', '99999px');
      const far = Math.max(...places(node).flatMap((q, i) => q.map((v, k) => Math.abs(v - now[i][k]))));
      if (far > .75 && !(layout.id === 'studio-riso-crowd' && far < 4)) moved.push(`${layout.id} ${far.toFixed(1)}px`);   // 이 틀은 20명과 18명이 맞닿아 있어서 값 글이 7% 줄었다
    }
    return {count, moved};
  });
  assert.ok(count >= 8, `차트가 있는 틀 ${count}`);
  assert.deepEqual(moved, []);
});
