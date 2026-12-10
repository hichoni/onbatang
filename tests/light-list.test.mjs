// 첫 화면의 가벼운 목록(app/designs.js cardOf · app/store.js listCards · app/sync.js):
// 첫 화면과 계정 맞추기는 그림 전체가 아니라 카드(이름 · 고친 때 · 첫 장)만 들고, 그림은 쓸 때 하나씩 읽는다.
// 그림이 많은 기기에서 모든 그림을 한꺼번에 메모리에 올려 아이폰의 탭이 죽던 것을 막는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mergeAccount } from '../app/sync.js';
import { newDesignId, migrateRecord, cleanRecord, cardOf, isCard, pagesOf, videosOf, voicesOf, homeEntries, DocumentError } from '../app/designs.js';

const PHOTO = 'data:image/png;base64,' + 'A'.repeat(4000);
const slide = (text, more = {}) => ({ bg: 'paper', items: [{ t: 'text', x: 50, y: 50, w: 80, text }], ...more });
const ids = (n, at = 1800000000000) => Array.from({ length: n }, (_, i) => newDesignId(at + i, (i + 1) / 20));
const rec = (id, updatedAt, name = '그림', slides = [slide(name)]) => migrateRecord({ id, name, ratio: '16:9', slides, uploads: [], updatedAt });

test('카드는 첫 장만 들고 장 수 · 영상 · 녹음 열쇠를 적어 둔다. 올린 HTML 원본과 올린 파일은 뺀다', () => {
  const [a] = ids(1);
  const html = '<!doctype html><title>발표</title>' + '가'.repeat(200000);
  const whole = migrateRecord({ id: a, name: '큰 그림', ratio: '16:9', updatedAt: 500, uploads: [PHOTO],
    slides: [slide('표지', { web: { html, filename: '발표.html' } }), slide('둘째', { items: [{ t: 'image', x: 50, y: 50, w: 40, h: 40, url: PHOTO }] }), slide('셋째')] });
  const card = cardOf(whole);
  assert.equal(isCard(card), true);
  assert.deepEqual([card.id, card.name, card.updatedAt, card.ratio, card.revision], [whole.id, '큰 그림', 500, whole.ratio, whole.revision]);
  assert.equal(card.slides.length, 1, '첫 장만');
  assert.equal(pagesOf(card), 3);
  assert.equal(pagesOf(whole), 3);
  assert.equal(card.slides[0].web.filename, '발표.html', '작은 그림은 파일 이름(또는 표지 사진)으로 그린다');
  assert.ok(card.slides[0].web.html.length < 100, '올린 HTML 원본은 들지 않는다');
  assert.equal(card.uploads, undefined);
  assert.ok(JSON.stringify(card).length < 3000, `카드는 작다 (${JSON.stringify(card).length}자)`);
  assert.ok(JSON.stringify(whole).length > 200000);
  assert.equal(whole.slides[0].web.html, html, '원래 기록은 그대로다');
  assert.equal(cardOf(card), card, '카드는 다시 줄이지 않는다');
  assert.deepEqual([videosOf(card), voicesOf(card)], [videosOf(whole), voicesOf(whole)]);
});

test('카드는 그림으로 받지 않는다: 저장하거나 열면 나머지 장이 사라지므로 정리할 때 막는다', () => {
  const [a] = ids(1);
  const card = cardOf(rec(a, 100, '세 장', [slide('1'), slide('2'), slide('3')]));
  assert.throws(() => cleanRecord(card), (error) => error instanceof DocumentError && error.code === 'CARD_RECORD');
  assert.throws(() => migrateRecord({ ...card, name: '이름만 바꾼 것' }), (error) => error.code === 'CARD_RECORD');
});

test('첫 화면의 칸은 카드로도 같은 장 수 · 묶음을 보여 준다', () => {
  const [a, b, c] = ids(3);
  const ppt = (id, name, n) => ({ ...rec(id, 100, name, Array.from({ length: n }, (_, i) => slide(String(i)))), source: { kind: 'pptx', sourceDocumentId: 's0a4a3ee288c2' } });
  const whole = [ppt(a, '발명 수업 · 1', 4), ppt(b, '발명 수업 · 2', 3), rec(c, 300, '내 그림', [slide('1'), slide('2')])];
  const pick = (entries) => entries.map((e) => [e.key, e.name, e.pages, e.deck, e.records.map((r) => r.id)]);
  assert.deepEqual(pick(homeEntries(whole.map(cardOf))), pick(homeEntries(whole)));
  assert.deepEqual(homeEntries(whole.map(cardOf)).map((e) => e.pages).sort(), [2, 7]);
});

// 이 기기의 저장소: list 는 카드만 주고, get 은 그림 하나를 읽는다(읽은 이름표를 적어 둔다).
function cardStore(list) {
  const m = new Map(list.map((r) => [r.id, r])), read = [];
  return { m, read, list: async () => [...m.values()].map(cardOf), get: async (id) => { read.push(id); return m.get(id) || null; },
    put: async (r) => { const saved = migrateRecord(r); m.set(r.id, saved); return saved; }, remove: async (id) => { m.delete(id); } };
}

test('계정 맞추기는 카드로 견주고, 올릴 그림만 그때 통째로 읽어 올린다', async () => {
  const [a, b, c, d] = ids(4);
  const store = cardStore([rec(a, 100, '같은 것'), rec(b, 300, '이 기기가 새것', [slide('1'), slide('2')]), rec(c, 100, '이 기기에만', [slide('1'), slide('2'), slide('3')]), rec(d, 100, '계정이 새것')]);
  const sent = [], asked = [];
  const sync = {
    pull: async (options) => { asked.push(options); return { records: [options.local.find((r) => r.id === a), rec(b, 200), rec(d, 900, '계정 판')], deleted: [] }; },
    push: async (r) => { sent.push(r); }, drop: async () => {},
  };
  const out = await mergeAccount(sync, store);
  assert.deepEqual([out.got, out.sent, out.removed], [1, 2, 0]);
  assert.ok(asked[0].local.every(isCard), '계정 쪽에도 카드를 넘긴다');
  assert.deepEqual(sent.map((r) => r.id).sort(), [b, c].sort());
  assert.ok(sent.every((r) => !isCard(r)), '카드를 계정에 올리지 않는다');
  assert.deepEqual(sent.map((r) => r.slides.length).sort(), [2, 3], '모든 장이 올라간다');
  assert.equal(store.m.get(d).name, '계정 판');
  assert.ok(!store.read.includes(a), '바뀌지 않은 그림은 읽지 않는다');
});

test('목록을 읽은 뒤에 이 기기에서 고친 그림은 계정의 것으로 덮거나 지우지 않고 다시 올린다', async () => {
  const [a, b] = ids(2);
  const store = cardStore([rec(a, 100, '덮일 뻔'), rec(b, 100, '지워질 뻔')]);
  const sent = [];
  const sync = {
    // 목록을 넘겨받은 뒤(계정에 묻는 사이)에 이 기기에서 두 그림을 고쳤다.
    pull: async () => { store.m.set(a, rec(a, 700, '방금 고친 것')); store.m.set(b, rec(b, 800, '방금 고친 것 2')); return { records: [rec(a, 500, '계정 판')], deleted: [{ id: b, at: 600 }] }; },
    push: async (r) => { sent.push([r.id, r.name]); }, drop: async () => {},
  };
  const out = await mergeAccount(sync, store);
  assert.equal(store.m.get(a).name, '방금 고친 것');
  assert.equal(store.m.get(b).name, '방금 고친 것 2');
  assert.deepEqual([out.got, out.removed], [0, 0]);
  assert.deepEqual(sent.sort(), [[a, '방금 고친 것'], [b, '방금 고친 것 2']].sort());
});

test('앱의 첫 화면은 그림 전체를 한꺼번에 읽지 않는다', () => {
  const app = readFileSync(new URL('../app/app.js', import.meta.url), 'utf8');
  // 계정 이어 쓰기(공용 온바탕, 사용자가 연 창)만 그림 전체 목록을 쓴다.
  const whole = app.split('\n').filter((line) => /listDesigns\(|list: listDesigns/.test(line));
  assert.equal(whole.length, 1);
  assert.match(whole[0], /openAccountBridge\(\{ bridge, store: \{ list: listDesigns,/);
  assert.match(app, /S\.list = await listCards\(\);\n    S\.error = '';/);
  assert.match(app, /mergeAccount\(sync, \{ list: async \(\) => fresh \|\| listCards\(\), get: getDesign,/);
  const store = readFileSync(new URL('../app/store.js', import.meta.url), 'utf8');
  const cards = store.slice(store.indexOf('export async function listCards'), store.indexOf('/** 그림 하나(없으면 null). */'));
  assert.ok(cards.includes('s.getAllKeys()') && cards.includes('s.get(key)') && !cards.includes('getAll()'), '하나씩 읽는다');
});
