// 그림이 있는 주제 테마와 행사·연수 벌(app/decks): 스무 벌, 벌마다 여덟 쪽. 모든 모양에서 장 안에 들어오고, 그림은 직접 그린 것(app/plates)만 쓴다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { THEME_DECKS, OCCASION_DECKS } from '../app/decks/index.js';
import { SHARED_LAYOUTS, deckOf } from '../app/layouts.js';
import { isPlateFile } from '../app/plates/index.js';
import { ONBATANG_FONTS } from '../app/fonts.js';
import { RATIOS } from '../app/designs.js';

const ALL = [...THEME_DECKS, ...OCCASION_DECKS], shapes = RATIOS.filter((r) => !r.banner);

test('스무 벌이 여덟 쪽씩 있고, 표지를 고르면 한 벌이 모두 들어간다', () => {
  assert.deepEqual([THEME_DECKS.length, OCCASION_DECKS.length, new Set(ALL.map((l) => l.id)).size, new Set(ALL.map((l) => l.group)).size], [80, 80, 160, 20]);
  for (const cover of ALL.filter((l) => l.cover)) {
    const pages = deckOf(SHARED_LAYOUTS.find((l) => l.id === cover.id));
    assert.deepEqual(pages.map((l) => l.deck), Array(8).fill(cover.deck));
    assert.equal(pages[0].id, cover.id);
    assert.equal(new Set(pages.map((l) => l.name)).size, 8, `${cover.group}: 쪽 이름이 겹친다`);
    assert.ok(pages.every((l) => l.kind === cover.kind && l.hint && l.hint !== '준비하고 있는 틀'), cover.group);
  }
  assert.equal(ALL.filter((l) => l.cover).length, 20);
});

test('모든 모양에서 요소가 40개를 넘지 않고, 글은 읽을 수 있는 크기이며, 그림에는 설명이 있다', () => {
  const fonts = new Set(['', ...ONBATANG_FONTS.map((f) => f.id)]);
  for (const l of ALL) for (const { id, aspect } of shapes) {
    const items = l.items(aspect), at = `${l.id} ${id}`;
    assert.ok(items.length >= 2 && items.length <= 40, `${at}: ${items.length}`);
    for (const it of items) {
      for (const key of ['x', 'y', 'w']) assert.ok(Number.isFinite(it[key]), `${at} ${it.t} ${key}`);
      if (it.t === 'image') assert.ok(it.alt?.length >= 4 && isPlateFile(it.url) && it.deco, `${at}: ${it.alt}`);
      if (it.t !== 'text') continue;
      assert.ok(it.size >= 2.5, `${at}: ${it.text} ${it.size}`);
      assert.ok(fonts.has(it.font || ''), `${at}: ${it.font}`);
      assert.ok(it.x >= 0 && it.x <= 100 && it.y >= 0 && it.y <= 100, `${at}: ${it.text}`);
    }
  }
});

test('벌마다 고칠 수 있는 차트나 표가 있고, 그림이 다섯 장 이상 들어 있다', () => {
  for (const id of new Set(ALL.map((l) => l.deck))) {
    const items = ALL.filter((l) => l.deck === id).flatMap((l) => l.items(16 / 9));
    assert.ok(items.some((it) => it.t === 'chart' || it.t === 'table'), `${id}: 차트나 표가 없다`);
    assert.ok(new Set(items.filter((it) => it.t === 'image').map((it) => it.url)).size >= 5, `${id}: 그림이 모자라다`);
  }
});

test('쓰임을 적으면 틀 찾기에 걸리고, 그 종류의 맨 앞에 놓인다', () => {
  // 틀 줄과 크게 보기 창이 견주는 글(src/editor.js, src/template-picker.js)
  const words = (l) => [l.name, l.group, l.kind, ...(l.tags || [])].join(' ').toLocaleLowerCase();
  const found = (query) => new Set(ALL.filter((l) => l.cover && query.split(' ').every((w) => words(l).includes(w))).map((l) => l.deck));
  for (const [query, id] of [['역사', 'history'], ['유적', 'history'], ['바다', 'sea'], ['환경', 'sea'], ['도형', 'solid'], ['수학', 'solid'], ['급식', 'meal'], ['영양', 'meal'],
    ['졸업', 'farewell'], ['졸업식', 'farewell'], ['공개수업', 'share'], ['공개 수업', 'share'], ['협의회', 'share'], ['운동회', 'field'], ['체육대회', 'field'], ['학부모', 'parents'], ['총회', 'parents'],
    ['식물', 'chart'], ['관찰', 'chart'], ['알뜰시장', 'receipt'], ['용돈', 'receipt'], ['자전거', 'wheels'], ['안전', 'wheels'], ['미술', 'sunprint'], ['도감', 'sunprint'], ['만화', 'comic'], ['국어', 'comic'], ['만들기', 'manual'], ['설명서', 'manual'],
    ['영화', 'cinema'], ['학예회', 'cinema'], ['교육과정', 'subway'], ['학사일정', 'subway'], ['전시회', 'gallery'], ['작품', 'gallery'], ['진로', 'signs'], ['동네', 'signs'], ['체험학습', 'board'], ['수학여행', 'board'], ['겨울방학', 'knit'], ['방학', 'knit']]) assert.ok(found(query).has(id), `${query}: ${[...found(query)]}`);
  assert.ok(ALL.every((l) => l.tags.length >= 5 && l.tags.every(Boolean)));
  for (const [kind, decks] of [['주제 테마', THEME_DECKS], ['행사·연수', OCCASION_DECKS]]) assert.deepEqual(SHARED_LAYOUTS.filter((l) => l.kind === kind).slice(0, 80).map((l) => l.id), decks.map((l) => l.id));
});

test('틀의 글은 평소 쓰는 말로 적는다: 띄어 쓴 가운뎃점, 긴 줄표, 화면에 없는 글자가 없다', () => {
  for (const l of ALL) for (const { aspect, id } of shapes) for (const it of l.items(aspect)) {
    const words = [it.text, ...(it.cells || []).map((c) => c?.text), ...(it.labels || []), it.title].filter(Boolean).join('\n');
    assert.doesNotMatch(words, / · |—|–|·\s|undefined|NaN/, `${l.id} ${id}: ${words.slice(0, 60)}`);
  }
  for (const f of readdirSync(new URL('../app/decks/', import.meta.url))) assert.doesNotMatch(readFileSync(new URL(`../app/decks/${f}`, import.meta.url), 'utf8'), /https?:\/\//, f);
});
