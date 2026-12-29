// 첫 화면의 기본 틀(app/studio): 열여덟 벌, 벌마다 여덟 쪽. 모든 모양에서 장 안에 들어오고, 그림은 직접 그린 것(app/plates)만 쓴다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STUDIO_LAYOUTS } from '../app/studio/index.js';
import { ONBATANG_FONTS } from '../app/fonts.js';
import { RATIOS } from '../app/designs.js';

const groups = new Map();
for (const l of STUDIO_LAYOUTS) groups.set(l.studio, [...(groups.get(l.studio) || []), l]);

test('열여덟 벌이 여덟 쪽씩 있고, 벌마다 첫 쪽이 표지다', () => {
  assert.equal(groups.size, 18);
  assert.equal(new Set(STUDIO_LAYOUTS.map((l) => l.id)).size, 144);
  assert.equal(new Set(STUDIO_LAYOUTS.map((l) => l.group)).size, 18);
  for (const [id, list] of groups) {
    assert.equal(list.length, 8, id);
    assert.deepEqual(list.map((l) => l.cover === true), [true, ...Array(7).fill(false)], id);
    assert.ok(list.every((l) => l.name && l.hint && /^#|gradient|^[a-z]/i.test(String(l.bg?.color ?? l.bg?.id ?? l.bg))), id);
  }
});

test('모든 모양에서 요소가 40개를 넘지 않고, 글은 읽을 수 있는 크기이며, 실려 있는 글꼴만 쓴다', () => {
  const fonts = new Set(['', ...ONBATANG_FONTS.map((f) => f.id)]);
  for (const l of STUDIO_LAYOUTS) for (const { id, aspect } of RATIOS.filter((r) => !r.banner)) {
    const items = l.items(aspect), at = `${l.id} ${id}`;
    assert.ok(items.length >= 2 && items.length <= 40, `${at}: ${items.length}`);
    for (const it of items) {
      for (const key of ['x', 'y', 'w']) assert.ok(Number.isFinite(it[key]), `${at} ${it.t} ${key}`);
      assert.ok(it.x > -60 && it.x < 160 && it.y > -60 && it.y < 160, `${at}: ${JSON.stringify(it).slice(0, 90)}`);
      if (it.t !== 'text') continue;
      assert.ok(it.size >= 2.5, `${at}: ${it.text} ${it.size}`);
      assert.ok(fonts.has(it.font || ''), `${at}: ${it.font}`);
      assert.ok(it.x >= 0 && it.x <= 100 && it.y >= 0 && it.y <= 100, `${at}: ${it.text}`);
    }
  }
});
