// 인쇄용 문서를 실제 브라우저로 PDF 로 뽑아 종이 크기 · 쪽 수를 잰다: 빈 쪽이 더 나오지 않고 세로 자료는 세로 종이에 나온다. Chromium 에서만 된다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {printHtml} from '../../app/print.js';

const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH || process.env.MINICAN_BROWSER === 'webkit', timeout: 120000};
// PDF 의 쪽마다 종이 크기(pt)
const sheets = pdf => [...pdf.toString('latin1').matchAll(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)\s*\]/g)].map(m => (Number(m[1]) < Number(m[2]) ? 'tall' : 'wide') + ':' + [m[1], m[2]].map(v => Math.round(Number(v))).sort((a, b) => a - b).join('x'));

test('종이 방향과 쪽 수: 여백을 두든 꽉 차게 하든 장 수만큼만 나온다', options, async t => {
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const page = await browser.newPage();
  const picture = aspect => page.evaluate(a => {
    const c = document.createElement('canvas'); c.width = a >= 1 ? 1200 : Math.round(1200 * a); c.height = a >= 1 ? Math.round(1200 / a) : 1200;
    const x = c.getContext('2d'); x.fillStyle = '#286f62'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#e5af70'; x.fillRect(40, 40, c.width - 80, c.height - 80);
    return c.toDataURL('image/png');
  }, aspect);
  const urls = new Map();
  for (const a of [4 / 5, 16 / 9, 9 / 16, 1, 210 / 297, 297 / 210, 500 / 90, 60 / 180]) urls.set(a, await picture(a));
  const print = async (name, aspects, layout, extra) => {
    await page.setContent(printHtml('인쇄', aspects.map((aspect, i) => ({url: urls.get(aspect), aspect, notes: '', number: i + 1})), layout, extra), {waitUntil: 'load'});
    const pdf = await page.pdf({preferCSSPageSize: true, printBackground: false});
    if (process.env.PRINT_SHOTS) { await mkdir(process.env.PRINT_SHOTS, {recursive: true}); await writeFile(`${process.env.PRINT_SHOTS}/${name}.pdf`, pdf); }
    return sheets(pdf);
  };
  const tall = 'tall:595x842', wide = 'wide:595x842', full = {edge: 'full'};
  assert.deepEqual(await print('portrait', [4 / 5, 4 / 5, 4 / 5], 'slides'), [tall, tall, tall]);
  assert.deepEqual(await print('portrait-full', [4 / 5, 4 / 5, 4 / 5], 'slides', full), [tall, tall, tall]);
  assert.deepEqual(await print('landscape', [16 / 9, 16 / 9], 'slides'), [wide, wide]);
  assert.deepEqual(await print('landscape-full', [16 / 9, 16 / 9], 'slides', full), [wide, wide]);
  assert.deepEqual(await print('long-full', [9 / 16], 'slides', full), [tall]);
  assert.deepEqual(await print('square-full', [1], 'slides', full), [wide]);
  assert.deepEqual(await print('paper-full', [210 / 297, 210 / 297, 297 / 210], 'slides', full), [tall, tall, wide]);
  // 현수막과 배너: 여백 없이 뽑으면 그 비율의 종이(긴 쪽 500mm = 1417pt), 여백을 두면 A4
  assert.deepEqual(await print('banner-full', [500 / 90], 'slides', full), ['wide:255x1417']);
  assert.deepEqual(await print('stand-full', [60 / 180, 60 / 180], 'slides', full), ['tall:473x1417', 'tall:473x1417']);
  assert.deepEqual(await print('banner-margin', [500 / 90], 'slides'), [wide]);
  assert.deepEqual(await print('mixed', [16 / 9, 4 / 5, 4 / 5, 16 / 9], 'slides'), [wide, tall, tall, wide]);
  assert.deepEqual(await print('mixed-full', [4 / 5, 16 / 9, 4 / 5], 'slides', full), [tall, wide, tall]);
  assert.deepEqual(await print('six', [16 / 9, 16 / 9, 4 / 5, 16 / 9, 16 / 9, 16 / 9, 16 / 9], 'h6'), [tall, tall]);
  assert.deepEqual(await print('notes', [16 / 9, 16 / 9], 'notes'), [tall, tall]);
});
