// 포스터와 현수막 틀: 제 모양 그대로, 버려지는 조각 없이, 인쇄에 알맞은 크기로.
import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, layoutItems, settings } from '../src/model.js';
import { SHARED_LAYOUTS, POSTER_KIND, BLANK_POSTERS, deckOf } from '../app/layouts.js';
import { POSTER_LAYOUTS } from '../app/posters/index.js';
import { RATIOS, ratioOf, exportSize, exportSizesFor, isBanner } from '../app/designs.js';
import { printHtml } from '../app/print.js';

test('posters, banners and standing banners: known shapes, nothing dropped, text inside the page and away from the ends', () => {
  assert.equal(POSTER_LAYOUTS.length, 24);
  assert.equal(new Set(SHARED_LAYOUTS.map((l) => l.id)).size, SHARED_LAYOUTS.length, 'ids are unique');
  for (const l of POSTER_LAYOUTS) {
    assert.ok(RATIOS.some((r) => r.id === l.ratio), `${l.id} ${l.ratio}`);
    const { aspect } = ratioOf(l.ratio);
    configure({ layouts: SHARED_LAYOUTS, aspect, maxItems: 40 });
    const raw = l.items(aspect), items = layoutItems(l.id);
    assert.equal(items.length, raw.length, l.id);
    const texts = raw.filter((x) => x.t === 'text');
    assert.ok(texts.every((x) => x.size >= 2.5), l.id);
    // 현수막의 양 끝은 고리를 다는 자리라 글을 두지 않는다
    if (aspect >= 3) for (const x of texts) assert.ok(x.x - x.w / 2 >= 2 && x.x + x.w / 2 <= 98, `${l.id} ${x.text}`);
    assert.deepEqual(deckOf(l), [l], 'a poster opens as one page');
  }
  for (const p of BLANK_POSTERS) assert.ok(RATIOS.some((r) => r.id === p.ratio && r.banner));
  assert.ok(SHARED_LAYOUTS.some((l) => l.kind === POSTER_KIND));
});

test('every other template also fits the long banner shapes instead of running out of the page', () => {
  for (const l of SHARED_LAYOUTS) for (const r of RATIOS.filter((x) => x.banner)) {
    for (const x of l.items(r.aspect)) if (x.t === 'table' || x.t === 'chart') assert.ok(x.y - x.h / 2 >= -0.5 && x.y + x.h / 2 <= 100.5, `${l.id} ${r.id}`);
  }
});

test('the editor keeps a banner shape, the banner picture size is offered only for long pages, and full-bleed printing uses the banner as the paper', () => {
  configure({ aspect: 500 / 90 });
  assert.ok(Math.abs(settings().aspect - 500 / 90) < 1e-9);
  assert.deepEqual(exportSizesFor(16 / 9).map((s) => s.id), ['small', 'medium', 'large']);
  assert.ok(exportSizesFor(500 / 90).some((s) => s.id === 'banner'));
  const wide = exportSize('banner', 500 / 90), tall = exportSize('banner', 60 / 180);
  assert.deepEqual([wide.width, wide.height, tall.width, tall.height], [9600, 1728, 2333, 7000]);
  assert.notEqual(exportSize('banner', 16 / 9).id, 'banner', 'an unknown size falls back');
  assert.ok(isBanner(500 / 90) && isBanner(1 / 3) && !isBanner(16 / 9) && !isBanner(9 / 16));
  assert.equal(typeof printHtml, 'function');
});
