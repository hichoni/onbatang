// 그림이 있는 테마(큰 글이 틀의 자리를 기억하는 room, 장 밖으로 조금 나간 조각, 아래에 놓은 큰 제목)를 AI로 고칠 때를 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, layoutItems, cleanDesign } from '../src/model.js';
import { SHARED_LAYOUTS } from '../app/layouts.js';
import { CO_CAPS, createCoSession, createWire } from '../app/co-edit.js';
import { editContext, checkEdits, rolesOf } from '../app/ai-edits.js';

const png = 'data:image/png;base64,' + 'A'.repeat(80);
configure({ cleanImage: (img) => ({ url: img.url }), layouts: SHARED_LAYOUTS, maxItems: 100, maxPhotos: 40 });
const pageOf = (layout, n = 0) => ({ id: 'ptheme' + String(n).padStart(4, '0'), bg: layout.bg,
  items: layoutItems(layout.id).map((it, i) => ({ ...it, id: 'eth' + n + 'x' + String(i).padStart(4, '0'), ...(it.t === 'image' ? { url: png } : {}) })) });
const screens = SHARED_LAYOUTS.filter((l) => !l.paper);

test('색 바꾸기는 장 밖으로 조금 나간 조각까지 모두 닿고, 더 밖으로 내보내는 지시는 버린다', () => {
  let outside = 0;
  for (const aspect of [16 / 9, 1, 9 / 16]) {
    configure({ aspect });
    for (const layout of screens) {
      const slide = pageOf(layout), ctx = editContext([slide], 0, { aspect });
      const sent = ctx.request.slides[0].items.filter((it) => ['text', 'shape', 'image'].includes(it.t));
      for (const it of sent) {
        assert.ok(it.x - it.w / 2 >= -.01 && it.x + it.w / 2 <= 100.01 && (it.h === undefined || it.y - it.h / 2 >= -.01 && it.y + it.h / 2 <= 100.01), layout.id + ' ' + JSON.stringify(it));
        const own = slide.items[Number(it.key.split('.')[1]) - 1];
        if (own.x - own.w / 2 < -.01 || own.x + own.w / 2 > 100.01) outside++;
      }
      const ops = sent.map((it) => ({ op: 'style', item: it.key, style: it.t === 'image' ? { op: 90 } : { color: '#335577' } }));
      assert.deepEqual(checkEdits({ say: '', ops }, ctx, { slides: [slide] }).dropped, [], layout.id);
    }
  }
  assert.ok(outside > 50, '장 밖으로 나간 조각이 있는 틀을 실제로 지나갔다');
  configure({ aspect: 16 / 9 });
  const slide = pageOf(SHARED_LAYOUTS.find((l) => l.id === 'deck-sea-cover')), ctx = editContext([slide], 0, { aspect: 16 / 9 });
  const key = ctx.request.slides[0].items.find((it) => it.role === 'title').key;
  assert.equal(checkEdits({ say: '', ops: [{ op: 'style', item: key, style: { x: 70 } }] }, ctx, { slides: [slide] }).ops.length, 0);
});

test('아래쪽에 놓은 큰 제목을 제목으로 본다', () => {
  configure({ aspect: 16 / 9 });
  const title = (id) => { const items = layoutItems(id); return items[rolesOf({ items }).indexOf('title')]?.text.replace(/\n/g, ' '); };
  for (const [id, text] of [['deck-solid-cover', '입체도형'], ['deck-meal-cover', '한 끼의 여행'], ['deck-share-cover', '수업 나눔 날'], ['deck-meal-end', '잘 먹었습니다'], ['deck-farewell-end', '다녀오겠습니다']]) assert.equal(title(id), text);
  const text = (said, y, size) => ({ t: 'text', text: said, x: 50, y, w: 80, size });
  for (const low of [text('조금 더 큰 글', 70, 8), text('95%', 70, 30), text('?', 70, 30)]) assert.equal(rolesOf({ items: [text('오늘의 제목', 12, 6), low] })[0], 'title');
});

test('둘러보기만 한 장은 고친 장이 아니다', () => {
  configure({ aspect: 16 / 9 });
  let upper = 0;
  for (const layout of screens) {
    const slide = pageOf(layout), seen = cleanDesign(structuredClone(slide), { keepSpaces: true });
    if (slide.bg !== seen.bg) upper++;
    assert.deepEqual(editContext([slide], 0, { aspect: 16 / 9 }).stale([seen]), [], layout.id);
  }
  assert.ok(upper > 200);
  const slide = pageOf(screens[0]);
  assert.deepEqual(editContext([slide], 0, { aspect: 16 / 9 }).stale([{ ...slide, bg: '#112233' }]), [0]);
});

test('큰 글의 자리를 모르는 옛 판이 함께 고치기에 들어와도 자료를 거듭 보내지 않는다', async () => {
  configure({ aspect: 16 / 9 });
  const listeners = new Set();
  const join = () => { let me; return { send: (m) => { for (const f of listeners) if (f !== me) setTimeout(() => f(structuredClone(m)), 0); }, on: (f) => { me = f; listeners.add(f); return () => listeners.delete(f); }, close() {} }; };
  const state = { ratio: '16:9', slides: SHARED_LAYOUTS.filter((l) => l.group === '얕은 바다').map((l, i) => cleanDesign(pageOf(l, i), { keepSpaces: true })) };
  assert.ok(state.slides.some((s) => s.items.some((it) => it.room)));
  const heard = [], old = createWire(join(), { me: 'guest0000001' });
  old.on((m) => heard.push(m));
  const host = createCoSession({ role: 'host', wire: createWire(join(), { me: 'host00000001' }), me: { id: 'host00000001', name: '선생님' }, doc: { words: true, read: () => structuredClone(state), ready: () => true, apply() {}, info: () => ({}) }, beat: 20 });
  const beats = async (caps) => { old.send({ k: 'hello', name: '친구', caps }); await new Promise((r) => setTimeout(r, 250)); return heard.splice(0).filter((m) => m.k === 'peers').slice(-3); };
  try {
    const before = await beats(['table', 'size3', 'bigchart', 'chartcolors']);
    assert.ok(before.length);
    assert.ok(before.every((m) => m.hash === undefined));
    assert.ok((await beats([...CO_CAPS])).some((m) => typeof m.hash === 'string'));
  } finally { host.close(); old.close(); }
});
