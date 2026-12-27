// HTML 고치기의 예시 발표: 파일 하나로 끝나고, 가볍고, 온바탕 글꼴을 받을 자리와 발표 연결을 갖추었는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const dir = new URL('../app/html-edit/samples/', import.meta.url);
const list = await readFile(new URL('../app/html-edit/samples.js', import.meta.url), 'utf8');
const {HTML_TEXT_FONTS} = await import('../app/html-text-fonts.js');
const ids = [...list.matchAll(/\{ id: '([\w-]+)'/g)].map(m => m[1]);

test('예시 셋의 파일과 작은 그림이 있고 가볍다', async () => {
  assert.deepEqual(ids, ['spring-walk', 'class-numbers', 'class-page']);
  for (const id of ids) {
    const html = await readFile(new URL(`${id}.html`, dir)), thumb = await readFile(new URL(`${id}.webp`, dir));
    assert.ok(html.length < 700 * 1024, `${id}.html ${html.length}`); assert.ok(thumb.length <= 40 * 1024, `${id}.webp ${thumb.length}`);
    assert.equal(thumb.toString('latin1', 0, 4) + thumb.toString('latin1', 8, 12), 'RIFFWEBP');
  }
});
test('예시는 바깥 주소를 부르지 않고, 글꼴 자리와 발표 연결이 있으며, 쓰지 않기로 한 말투가 없다', async () => {
  for (const id of ids) {
    const html = await readFile(new URL(`${id}.html`, dir), 'utf8'), bare = html.replace(/data:image\/[^"')]+/g, '');
    assert.deepEqual([...bare.matchAll(/(?:https?:)?\/\/[\w.-]+\.\w+[^\s"'<]*/g)].map(m => m[0]).filter(v => v !== 'http://www.w3.org/2000/svg'), [], id);
    assert.equal(html.split('<style data-onba-fonts></style>').length, 2, id);
    const used = /<html[^>]* data-onba-font-ids="([\w,-]+)"/.exec(html)[1].split(','); for (const font of used) { assert.ok(HTML_TEXT_FONTS.some(f => f.id === font && f.family === `Onbatang HTML ${font}`), `${id} ${font}`); assert.ok(bare.includes(`"Onbatang HTML ${font}"`), `${id} ${font}`); }
    if (id !== 'class-page') { assert.match(bare, /window\.onbatangPresentation = \{ getState:/); assert.match(bare, /onbatang:change/); assert.match(bare, /data-onbatang-presentation="connected"\] nav\{display:none\}/); }
    assert.match(bare, /prefers-reduced-motion/); assert.doesNotMatch(bare + list, / · |—|가 아니라|이 아니라/, id);
    for (const image of html.matchAll(/<img\b[^>]*>/g)) assert.match(image[0].replace(/src="[^"]*"/, ''), /alt="[^"]+"/);
  }
});
