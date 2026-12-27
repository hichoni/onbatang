import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { cleanItem, configure, settings, reshapeItems } from '../src/model.js';
import { shapeAsset } from '../src/shapes.js';
import { SHARED_LAYOUTS } from '../app/layouts.js';
import { videoSize, SHEET_MAX } from '../src/film.js';
import { GIF_LIMITS } from '../app/gif.js';

// 현수막(500:90)과 세로 배너(60:180)도 다른 모양의 장과 똑같이 다룬다.
test('비율의 한도는 어디서나 1:8 ~ 8:1 이다(옛 한도 1:4 ~ 4:1 이 남은 파일이 없다)', () => {
  for (const dir of ['src', 'app']) for (const name of readdirSync(new URL(`../${dir}/`, import.meta.url))) {
    if (!name.endsWith('.js') || /bundle|worker/.test(name)) continue;
    const code = readFileSync(new URL(`../${dir}/${name}`, import.meta.url), 'utf8');
    assert.doesNotMatch(code, /(aspect|value|\))\s*(>=|<)\s*0?\.25\s*(&&|\|\|)[^\n]{0,40}(<=|>)\s*4\b/i, `${dir}/${name}`);
  }
  configure({ aspect: 500 / 90 });
  assert.equal(settings().aspect, 500 / 90);
});

test('모양을 현수막으로 바꾸거나 되돌려도 도형 · 그림 · 사진이 찌그러지지 않는다', () => {
  const shape = (it, aspect) => (it.w * aspect) / it.h;
  let seen = 0;
  const it140 = (it) => it.h === 140;
  for (const [from, to] of [[16 / 9, 500 / 90], [16 / 9, 300 / 90], [16 / 9, 60 / 180], [60 / 180, 16 / 9], [1, 500 / 90]]) for (const fit of [true, false]) {
    for (const layout of SHARED_LAYOUTS.filter((l) => !l.paper && !l.poster)) {
      configure({ aspect: from });
      const items = layout.items(from).filter((it) => it.t === 'shape' || it.t === 'art').map((it) => cleanItem(it));
      configure({ aspect: to });
      reshapeItems(items, from, to, { fit }).forEach((now, i) => {
        const was = shape(items[i], from), is = shape(now, to);
        if (it140(now) && now.t === 'shape' && shapeAsset(now.shape).corner) { assert.ok(Math.abs(now.w - items[i].w * (fit ? Math.min(1, from / to) : 1)) < 0.11); return; }     // 네모는 너비를 지킨다
        if (items[i].w < 2 || items[i].h < 1 || Math.min(now.w, now.h) < 1) return;     // 가는 선은 굵기를 0.1 단위로 적어 조금 달라진다
        seen++;
        assert.ok(Math.abs(is / was - 1) < 0.08, `${layout.id} ${i} ${from.toFixed(2)}→${to.toFixed(2)} ${fit}: ${was.toFixed(2)} → ${is.toFixed(2)}`);
      });
    }
  }
  assert.ok(seen > 5000);
  // 장을 덮던 바탕 네모는 더 납작한 장에서도 양옆이 비지 않는다
  const back = { t: 'shape', shape: 'rect', x: 50, y: 50, w: 100, h: 100, color: '#123456' };
  for (const [from, to] of [[1, 16 / 9], [9 / 16, 16 / 9], [16 / 9, 500 / 90], [210 / 297, 297 / 210]]) {
    configure({ aspect: to });
    const [now] = reshapeItems([back], from, to);
    assert.ok(now.w === 100 && now.h >= 100);
  }
  configure({ aspect: 1 });
});

test('영상과 GIF 는 길쭉한 장에서도 그림 한 장의 한도를 넘지 않는다', () => {
  for (const short of [720, 1080, 2160]) for (const a of [500 / 90, 300 / 90, 16 / 9, 1, 60 / 180, 1 / 8]) {
    const { width, height } = videoSize(a, short);
    assert.ok(Math.max(width, height) <= SHEET_MAX, `${a} ${short}: ${width}×${height}`);
    assert.ok(width % 2 === 0 && height % 2 === 0);
    assert.ok(Math.abs(width / height / a - 1) < 0.01);
  }
  assert.deepEqual(videoSize(16 / 9, 1080), { width: 1920, height: 1080 });
  assert.ok(GIF_LIMITS.pixels >= 1);
});
