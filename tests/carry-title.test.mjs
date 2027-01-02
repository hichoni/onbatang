// 틀을 바꿀 때 이미 쓴 제목을 새 틀의 제목 자리로 옮긴다(src/model.js 의 carryTitle).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carryTitle, layoutItems, layoutList, newPresetText, placeholderTexts } from '../src/model.js';

const text = (words, extra = {}) => ({ t: 'text', text: words, x: 50, y: 50, w: 80, size: 5, ...extra });
const titleSlot = (items) => items.filter((it) => it.t === 'text' && it.text.trim().length > 3).sort((a, b) => b.size - a.size || a.y - b.y)[0];

test('the written title moves into the biggest text of every built-in template, keeping the template look', () => {
  const mine = [text('가을 소풍 안내', { size: 11, bold: true, color: '#ff0000' }), text('10월 20일 금요일, 운동장에 모여요', { size: 5, y: 70 })];
  for (const layout of layoutList()) {
    const fresh = layoutItems(layout.id), slot = titleSlot(fresh);
    const { items, title } = carryTitle(mine, fresh);
    if (!slot) { assert.equal(title, '', layout.id); continue; }
    assert.equal(title, '가을 소풍 안내', layout.id);
    assert.equal(items.length, fresh.length, layout.id);
    const moved = items[fresh.indexOf(slot)];
    assert.deepEqual(moved, { ...slot, text: '가을 소풍 안내' }, `${layout.id}: only the words change`);
    assert.deepEqual(items.filter((_, i) => i !== fresh.indexOf(slot)), fresh.filter((it) => it !== slot), `${layout.id}: nothing else changes`);
  }
});

test('single marks such as “?” or a number are never taken for the title place', () => {
  const question = layoutItems('question');
  const { items } = carryTitle([text('왜 낙엽이 질까', { size: 9 })], question);
  assert.equal(items.find((it) => it.text === '?')?.size, question.find((it) => it.text === '?').size);
  assert.ok(items.some((it) => it.text === '왜 낙엽이 질까'));
  assert.ok(!items.some((it) => it.text === '궁금한 것을 물어봐요'));
});

test('큰 숫자와 날짜, 긴 설명은 제목 자리가 아니고, 짧은 낱말 하나뿐이면 그것이 제목이다', () => {
  const mine = [text('가을 소풍 안내', { size: 9 })], into = (...list) => carryTitle(mine, list).items.map((it) => it.text);
  for (const big of ['190일', '312명', '5.19', '18,400원', '12만 원', '2026', '8:40', '5월 7일 금요일', '2027년 5월 7일']) assert.deepEqual(into(text(big, { size: 28, y: 40 }), text('우리가 함께한 날', { size: 5, y: 70 })), [big, '가을 소풍 안내'], big);
  assert.deepEqual(into(text('9월에\n다시 줍겠습니다', { size: 9 })), ['가을 소풍 안내'], '달 이름으로 시작하는 문장은 제목이다');
  assert.deepEqual(into(text('운동회', { size: 30, y: 40 }), text('2027년 5월 7일 금요일\n운동장', { size: 4, y: 90 })), ['가을 소풍 안내', '2027년 5월 7일 금요일\n운동장']);
  for (const list of [[text('펼치기', { y: 20 }), text('세기', { y: 60 })], [text('31.5kg', { size: 20, y: 20 }), text('가'.repeat(41), { size: 6, y: 70 })], [text('2.5배', { size: 20, y: 20 }), text('하루 평균 이용 학생', { size: 3.4, y: 70 })],
    // "번개" 처럼 달리고 / "바위" 처럼 버텨요: 줄마다 옆에 다른 글이 나란하다
    [text('번개', { x: 20, y: 30, size: 8 }), text('처럼 달리고', { x: 60, y: 30, size: 10 }), text('바위', { x: 20, y: 42, size: 8 }), text('처럼 버텨요', { x: 60, y: 42, size: 10 })]]) {
    const { items, title } = carryTitle(mine, list);
    assert.deepEqual([items, title], [list, ''], list[0].text);
  }
});

test('guide words left as they were, long paragraphs and marks are not a title', () => {
  const band = layoutItems('band');
  // 안내 글 그대로(다른 틀에서 온 것 포함)
  for (const guide of [newPresetText('title'), ...layoutItems('end')]) assert.equal(carryTitle([guide], band).title, '', guide.text);
  assert.ok(placeholderTexts().includes('제목을 써요'));
  // 숫자 한 글자 · 긴 글 · 여러 줄
  assert.equal(carryTitle([text('1', { size: 20 })], band).title, '');
  assert.equal(carryTitle([text('가'.repeat(41), { size: 12 })], band).title, '');
  assert.equal(carryTitle([text('하나\n둘\n셋\n넷', { size: 12 })], band).title, '');
  // 아무것도 옮기지 않으면 틀 그대로
  assert.equal(carryTitle([], band).items, band);
  assert.equal(carryTitle([{ t: 'shape', shape: 'rect', x: 50, y: 50, w: 20, h: 20 }], band).items, band);
});

test('the biggest written text is the title; of two the same size, the upper one', () => {
  const band = layoutItems('band');
  assert.equal(carryTitle([text('작은 글이에요', { size: 4, y: 10 }), text('큰 제목', { size: 9, y: 60 }), text('제목을 써요', { size: 20 })], band).title, '큰 제목');
  assert.equal(carryTitle([text('아래 글', { size: 8, y: 70 }), text('위 글', { size: 8, y: 20 })], band).title, '위 글');
  assert.equal(carryTitle([text('  띄어 쓴 제목  ', { size: 8 })], band).title, '띄어 쓴 제목');
});

test('a template without words to replace is left alone', () => {
  const shapes = [{ t: 'shape', shape: 'rect', x: 50, y: 50, w: 20, h: 20 }, text('1', { size: 9 })];
  const { items, title } = carryTitle([text('가을 소풍', { size: 9 })], shapes);
  assert.equal(title, '');
  assert.equal(items, shapes);
});

test('the editor moves the title when a template replaces a decorated page, and says so', () => {
  const editor = readFileSync(new URL('../src/editor.js', import.meta.url), 'utf8');
  assert.match(editor, /const carried = carryTitle\(items\(\), layoutItems\(id\)\);[\s\S]{0,900}?fillPhotos\(photos, carried\.items\);[\s\S]{0,700}?card\.items = \[\.\.\.underLayout\(placed\.photos, placed\.items/);
  assert.match(editor, /carried\.title \? ' 쓴 제목은 옮겨 두었어요\.' : ''/);
  assert.match(editor, /carryTitle\(items\(\), layoutItems\(armed\)\)\.title \? '쓴 제목과 ' : ''/);
});

test('four big lines of the same size are a list, not a title split in pieces', () => {
  const rows = (n) => Array.from({ length: n }, (_, i) => text(`물음 하나 ${i + 1}`, { y: 14 + i * 14, size: 11 }));
  assert.equal(carryTitle([text('가을 소풍 안내', { size: 9 })], rows(4)).title, '');
  const joined = carryTitle([text('가을 소풍 안내', { size: 9 })], rows(3));
  assert.equal(joined.title, '가을 소풍 안내');
  assert.equal(joined.items.length, 1);
});

test('every template the app ships, in every page shape: the title lands in one place, a title split in two pieces becomes one, and a before/after page is left alone', async () => {
  const { configure } = await import('../src/model.js');
  const { SHARED_LAYOUTS } = await import('../app/layouts.js');
  const mine = [text('가을 소풍 안내', { size: 11 })];
  // 큰 숫자나 식, 한마디 물음이 주인공인 쪽, 제목이 없거나 둘인 쪽, 제목을 세로로 쓴 쪽에는 옮기지 않는다
  const studio = ['studio-bento-numbers', 'studio-bento-review', 'studio-ink-poem', 'studio-ink-words', 'studio-pixel-quiz', 'studio-glass-why', 'studio-glass-steps', 'studio-glass-index', 'studio-glow-monthly',
    'deck-solid-plan', 'deck-solid-draw', 'deck-meal-parts', 'deck-meal-left', 'deck-field-crowd', 'deck-field-cheer',
    // 큰 글이 여럿 나란한 쪽: 같은 크기의 물음 넷, 견주는 두 가지, 가게 이름 다섯, 손님 한마디 셋
    'deck-receipt-talk', 'deck-receipt-total', 'deck-wheels-plan', 'deck-sunprint-steps', 'deck-comic-two', 'deck-cinema-line', 'deck-cinema-desk', 'deck-subway-term', 'deck-subway-days',
    'deck-signs-five', 'deck-signs-tags', 'deck-board-gate', 'deck-board-legs', 'deck-knit-tangle', 'deck-knit-blanket'];
  const wide = ['studio-news-care', 'studio-paper-tree', 'studio-news-next', 'studio-glow-money', 'studio-soft-count', 'deck-history-pottery', 'deck-comic-minute', 'deck-subway-change', 'deck-board-seats'];
  for (const [aspect, unsure] of [[16 / 9, wide], [4 / 3, [...wide, 'deck-sunprint-pair']],
    [1, ['occasion-training-change', 'studio-dusk-minutes', 'studio-ink-write', 'studio-news-quiz', 'studio-duo-booths', 'studio-glow-money', 'deck-history-pottery', 'deck-share-record', 'deck-sunprint-pair', 'deck-cinema-crew', 'deck-board-plan']],
    [9 / 16, ['occasion-training-change', 'studio-stage-cover', 'studio-ink-write', 'studio-news-quiz', 'studio-bento-budget', 'deck-share-record', 'deck-sunprint-pair', 'deck-cinema-cover', 'deck-cinema-crew', 'deck-board-seats', 'deck-board-back']]]) {
    configure({ layouts: SHARED_LAYOUTS, aspect });
    const skipped = [], merged = [];
    // 종이 문서 틀은 같은 모양의 종이에서만 고를 수 있다(아래에서 따로 본다)
    for (const layout of layoutList().filter((l) => !l.paper)) {
      const fresh = layoutItems(layout.id), where = `${layout.id} at ${aspect.toFixed(2)}`;
      const { items, title } = carryTitle(mine, fresh);
      if (!title) { skipped.push(layout.id); assert.equal(items, fresh); continue; }
      assert.equal(items.filter((it) => it.text === '가을 소풍 안내').length, 1, where);
      // 옮긴 제목만큼 큰 안내 글이 남지 않는다(큰 숫자와 날짜는 제목이 아니라서 남는다)
      const moved = items.find((it) => it.text === '가을 소풍 안내');
      assert.ok(!items.some((it) => it !== moved && it.t === 'text' && it.text.trim().length > 3 && !/^\d/.test(it.text) && it.size >= moved.size), where);
      if (items.length < fresh.length) merged.push(layout.id);
      assert.ok(fresh.length - items.length <= 1, where);
    }
    assert.ok(layoutList().length > 100);
    assert.deepEqual([...skipped].sort(), [...unsure, ...studio].sort(), `aspect ${aspect}`);
    assert.deepEqual([...merged].sort(), [...(aspect > 1 ? ['studio-glow-cover', 'studio-poster-cover'] : ['deck-board-cover']), 'tai', 'tart', 'tbook', 'tclass', 'tdetox', 'tdream', 'tearth', 'tnet', 'ttown'], `aspect ${aspect}`);
    // 안내 글을 그대로 둔 표지에서 다른 틀로 갈 때는 옮기지 않는다
    assert.equal(carryTitle(layoutItems('tbook'), layoutItems('tai')).title, '');
  }
  // 이름표와 상장: 제목 자리가 없으면("상장", 이름) 옮기지 않고, 사람 이름은 이름 자리로 간다
  const nameFirst = [], papers = SHARED_LAYOUTS.filter((l) => l.paper);
  for (const layout of papers) {
    const [w, h] = layout.ratio.split(':');
    configure({ layouts: SHARED_LAYOUTS, aspect: w / h });
    const fresh = layoutItems(layout.id), { items, title } = carryTitle(mine, fresh), slots = fresh.filter((it) => it.t === 'text' && it.text.endsWith('김나래'));
    for (const other of papers) if (other.ratio === layout.ratio) assert.equal(carryTitle(layoutItems(other.id), fresh).title, '', `${other.id} → ${layout.id}: 손대지 않은 틀의 글은 옮기지 않는다`);
    if (slots.length) {
      const called = carryTitle([text('강하늘', { size: 11 })], fresh).items;
      assert.deepEqual(called.filter((it, i) => it !== fresh[i]).map((it) => it.text), [slots[0].text.replace('김나래', '강하늘')], layout.id);
    }
    if (!title) { nameFirst.push(layout.id); assert.ok(slots.length, layout.id); assert.equal(items, fresh); continue; }
    assert.equal(title, '가을 소풍 안내', layout.id);
    // 달력의 커다란 "3" 같은 숫자는 제목이 아니다
    const top = Math.max(...fresh.filter((it) => it.t === 'text' && !/^\d+$/.test(it.text)).map((it) => it.size));
    assert.equal(fresh[items.findIndex((it) => it.text === title)].size, top, `${layout.id}: the document title is replaced`);
  }
  assert.equal(nameFirst.length, 20, nameFirst.join());
});

test('제목을 짧은 낱말로 바꿔도 옮긴다: 다른 틀의 안내 글과 같은 낱말이어도 지금 장의 틀만 본다', () => {
  const items = layoutItems('collection-forum-1'), big = items.filter((it) => it.t === 'text').sort((a, b) => b.size - a.size)[0];
  const mine = items.map((it) => (it === big ? { ...it, text: '연구회' } : it));
  assert.equal(carryTitle(mine, layoutItems('band')).title, '연구회');
});

test('이름표와 상장: 상이나 장으로 끝나는 이름도, 학년 반과 한 글상자에 쓴 이름도 새 틀의 이름 자리로 간다', () => {
  const papers = layoutList().filter((l) => l.paper), holds = (items) => items.some((it) => it.t === 'text' && it.text.trim().endsWith('김나래') && it.text.trim().length < 16);
  let n = 0;
  for (const name of ['김은상', '이표', '강하늘', '남궁하늘', 'Anna Kim']) for (const a of papers) {
    const from = layoutItems(a.id); if (!holds(from)) continue;
    const mine = from.map((it) => (it.t === 'text' && it.text.trim().length < 16 ? { ...it, text: it.text.replace(/김나래\s*$/, name) } : it));
    for (const b of papers) { const to = layoutItems(b.id); if (b.ratio !== a.ratio || b === a || !holds(to)) continue; n++; assert.ok(carryTitle(mine, to).items.some((it) => it.t === 'text' && it.text.trim().endsWith(name)), `${name}: ${a.id} → ${b.id}`); }
  }
  assert.ok(n > 100, String(n));
});

test('발표에서 쓴 제목은 종이 틀의 보기 글과 같아도 옮긴다. 보기 이름이 그대로 남은 이름표에서는 반 이름을 이름 자리로 옮기지 않는다', async () => {
  const { configure } = await import('../src/model.js'), { SHARED_LAYOUTS } = await import('../app/layouts.js');
  configure({ layouts: SHARED_LAYOUTS, aspect: 16 / 9 });
  for (const title of ['우리 반 약속', '월중행사', '모둠 약속', '형성평가']) assert.equal(carryTitle([text(title)], layoutItems('band')).title, title);
  configure({ layouts: SHARED_LAYOUTS, aspect: 90 / 55 });
  const from = layoutItems('doc-card-name-class').map((it) => (it.text === '3학년 2반' ? { ...it, text: '햇살반' } : it));
  assert.ok(from.some((it) => it.text === '햇살반'));
  assert.ok(!carryTitle(from, layoutItems('doc-card-name-kids')).items.some((it) => it.text === '햇살반'));
});
