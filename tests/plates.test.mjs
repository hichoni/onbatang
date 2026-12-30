// 틀 그림(app/plates): 파일과 크기 목록이 맞고, 너무 크지 않고, 틀을 바꿀 때 내 사진이 그림 자리에 들어간다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { PLATE_SIZES } from '../app/plates/list.js';
import { hasPlate, plateRatio, plateUrl, isPlateFile, loadPlates } from '../app/plates/index.js';
import { STUDIO_LAYOUTS } from '../app/studio/index.js';
import { THEME_DECKS, OCCASION_DECKS } from '../app/decks/index.js';
import { RATIOS, migrateRecord, newRecord } from '../app/designs.js';
import { fillPhotos, underLayout, cleanItem, configure } from '../src/model.js';

const dir = new URL('../app/plates/', import.meta.url);
test('그림 파일과 크기 목록이 하나도 빠짐없이 맞고, 쓰지 않는 그림이 없다', async () => {
  const names = (await readdir(dir)).filter((n) => !n.endsWith('.js')).sort();
  assert.deepEqual(names, Object.keys(PLATE_SIZES).map((id) => `${id}.webp`).sort());
  const used = new Set([...STUDIO_LAYOUTS, ...THEME_DECKS, ...OCCASION_DECKS].flatMap((l) => RATIOS.flatMap((r) => l.items(r.aspect))).filter((it) => it.t === 'image').map((it) => /([\w-]+)\.webp$/.exec(it.url)[1]));
  assert.deepEqual(Object.keys(PLATE_SIZES).filter((id) => !used.has(id)), []);
  const sizes = {};
  for (const id of Object.keys(PLATE_SIZES)) {
    const file = new URL(`${id}.webp`, dir), { size } = await stat(file), head = await readFile(file);
    assert.equal(head.toString('latin1', 8, 12), 'WEBP', id);
    assert.ok(size <= 260 * 1024, `${id}: ${Math.round(size / 1024)}KB`);
    const deck = id.split('-')[0]; sizes[deck] = (sizes[deck] || 0) + size;
  }
  for (const [deck, size] of Object.entries(sizes)) assert.ok(size <= 1100 * 1024, `${deck}: ${Math.round(size / 1024)}KB`);
});

test('그림마다 설명이 있고, 틀 그림이 아닌 주소는 받지 않는다', () => {
  for (const l of STUDIO_LAYOUTS) for (const it of l.items(16 / 9)) if (it.t === 'image') assert.ok(it.alt?.length >= 4 && isPlateFile(it.url) && it.deco, `${l.id}: ${it.alt}`);
  const id = Object.keys(PLATE_SIZES)[0];
  assert.ok(hasPlate(id) && plateRatio(id) > 0 && isPlateFile(plateUrl(id)));
  assert.equal(isPlateFile(plateUrl(id).replace('.webp', '-x.webp')), false);
  assert.equal(isPlateFile('https://example.com/plates/' + id + '.webp'), false);
  assert.equal(loadPlates([{ t: 'text', text: '글' }]), null, '그림이 없는 틀은 기다리지 않는다');
});

test('틀을 바꾸면 내 사진이 그림 자리로 들어가고, 바탕 그림과 오려 낸 그림과 잠근 사진은 그대로다', () => {
  configure({ aspect: 16 / 9 });
  const url = 'https://example.com/a.png', image = (more) => cleanItem({ t: 'image', url, x: 50, y: 50, w: 40, h: 40, ...more });
  const full = image({ w: 100, h: 100, deco: true }), slot = image({ x: 20, w: 30, h: 60, mask: 'round', deco: true, alt: '틀의 그림' }), cut = image({ x: 80, deco: 'cut' });
  const mine = image({ url: 'https://example.com/mine.png', x: 60, crop: { x: 0, y: 0, w: 0.5, h: 0.5 }, alt: '내 사진' }), held = image({ url: 'https://example.com/held.png', lock: true });
  const r = fillPhotos([held, mine], [full, slot, cut]);
  assert.deepEqual(r.photos, [held]);
  assert.equal(r.items[0], full); assert.equal(r.items[2], cut);
  assert.deepEqual([r.items[1].url, r.items[1].x, r.items[1].w, r.items[1].h, r.items[1].mask, r.items[1].alt, r.items[1].deco, r.items[1].crop], [mine.url, 20, 30, 60, 'round', '내 사진', undefined, undefined]);
  assert.equal(slot.url, url, '틀은 바뀌지 않는다');
  assert.deepEqual(fillPhotos([mine], [full, cut]), { photos: [mine], items: [full, cut] }, '자리가 없으면 그대로 남는다');
  assert.deepEqual(underLayout([mine], [full, cut]), [full, mine, cut], '가득 깔린 그림 뒤에 숨지 않는다');
  assert.deepEqual(underLayout([mine], [slot, cut]), [mine, slot, cut]);
});

test('저장하고 다시 열어도 틀에 딸린 그림의 표시와 차트의 직접 고른 색이 남는다', () => {
  configure({ aspect: 16 / 9 });
  const url = 'https://example.com/a.png', items = [
    cleanItem({ t: 'image', url, x: 50, y: 50, w: 40, h: 40, deco: true, alt: '틀의 그림' }), cleanItem({ t: 'image', url, x: 50, y: 50, w: 40, h: 40, deco: 'cut' }), cleanItem({ t: 'image', url, x: 50, y: 50, w: 40, h: 40 }),
    cleanItem({ t: 'chart', x: 50, y: 50, w: 40, h: 40, kind: 'bar', labels: ['가'], series: [{ name: '수', values: [1] }], colors: ['#d83a1e'] })];
  const kept = migrateRecord({ ...newRecord('16:9'), slides: [{ items }] }).slides[0].items;
  assert.deepEqual(kept.map((it) => it.deco), [true, 'cut', undefined, undefined]);
  assert.deepEqual(kept[3].colors, ['#d83a1e']);
});
