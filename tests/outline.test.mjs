import test from 'node:test';
import assert from 'node:assert/strict';
import {configure, cleanDesign} from '../src/model.js';
import {parseOutline, outlineSlides, OUTLINE_LINES} from '../app/outline.js';

test('an outline reads titles, body lines at two levels, bullets, numbers and speaker notes', () => {
  const read = parseOutline('# 식물의 한살이\r\n- 씨앗이 싹 터요\n  - 떡잎이 나와요\n\n• 잎과 줄기가 자라요\n> 씨앗을 보여 주며\n> 시작해요\n물의 순환\n\t증발\n\t1. 구름\n마무리');
  assert.deepEqual(read, [
    {title: '식물의 한살이', lines: [{text: '씨앗이 싹 터요', level: 1}, {text: '떡잎이 나와요', level: 2}, {text: '잎과 줄기가 자라요', level: 1}], notes: '씨앗을 보여 주며\n시작해요'},
    {title: '물의 순환', lines: [{text: '증발', level: 1}, {text: '1. 구름', level: 1}], notes: ''},
    {title: '마무리', lines: [], notes: ''},
  ]);
  assert.deepEqual(parseOutline('  먼저 내용부터'), [{title: '', lines: [{text: '먼저 내용부터', level: 1}], notes: ''}]);
  assert.deepEqual(parseOutline('  \n\n'), []);
});

test('outline slides lay a title, a short bar and stacked body lines in the slide colours; long ones go on to more slides', () => {
  configure({aspect: 16 / 9});
  const like = {pa: 'up', tr: 'fade'};
  const {slides, cut} = outlineSlides(parseOutline('물의 순환\n  증발\n    햇볕\n  1. 구름\n마무리'), {bg: 'navy', like});
  assert.equal(cut, 0);
  assert.equal(slides.length, 2);
  const [one, end] = slides;
  assert.equal(one.bg, 'navy');
  assert.equal(one.tr, 'fade');
  const texts = one.items.filter(it => it.t === 'text');
  assert.deepEqual(texts.map(it => it.text), ['물의 순환', '• 증발', '◦ 햇볕', '1. 구름']);
  assert.ok(texts.every(it => it.color === '#ffffff' && it.align === 'l' && it.id));
  assert.ok(texts[0].bold && texts[0].size > texts[1].size && texts[2].size < texts[1].size, 'title big, sub-line smaller');
  assert.ok(texts.every((it, k) => !k || it.y > texts[k - 1].y), 'stacked top to bottom');
  assert.ok(texts.at(-1).y < 95);
  assert.equal(one.items.find(it => it.t === 'shape').color, '#ffd43b', 'accent bar');
  // A title on its own: big, in the middle.
  const cover = end.items.find(it => it.t === 'text');
  assert.deepEqual([cover.text, cover.align, cover.y], ['마무리', 'c', 46]);
  // The slides are valid designs as they are.
  for (const s of slides) assert.equal(cleanDesign(s).items.length, s.items.length);
  // More than OUTLINE_LINES lines: split, the rest under "(이어서)"; only as many slides as there is room for.
  const many = Array.from({length: OUTLINE_LINES + 2}, (_, k) => `  ${k + 1}번째 이야기`).join('\n');
  const split = outlineSlides(parseOutline(`긴 장\n${many}\n> 노트`), {bg: '#fffdf5', room: 5});
  assert.deepEqual(split.slides.map(s => s.items.find(it => it.t === 'text').text), ['긴 장', '긴 장 (이어서)']);
  assert.equal(split.slides[0].notes, '노트');
  assert.equal(split.slides[0].items.filter(it => it.t === 'text').length, 1 + OUTLINE_LINES);
  assert.equal(split.slides[0].items[0].color, '#1d2433', 'dark ink on a light colour');
  const tight = outlineSlides(parseOutline('하나\n둘\n셋'), {bg: 'paper', room: 2});
  assert.deepEqual([tight.slides.length, tight.cut], [2, 1]);
  // Long lines: the letters shrink first, then what still does not fit goes on to a "(이어서)" slide; every line is kept.
  const long = '아주 길게 쓴 내용 줄이에요 아주 길게 쓴 내용 줄이에요 아주 길게';
  const full = outlineSlides(parseOutline(`길게\n${Array.from({length: 6}, () => `  ${long}`).join('\n')}\n다음`), {bg: 'paper'});
  const titles = full.slides.map(s => s.items.find(it => it.t === 'text').text);
  assert.deepEqual([titles[0], titles[1], titles.at(-1)], ['길게', '길게 (이어서)', '다음']);
  const bodies = full.slides.slice(0, -1).flatMap(s => s.items.filter(it => it.t === 'text').slice(1));
  assert.equal(bodies.length, 6);
  assert.ok(bodies[0].size < 5);
  for (const s of full.slides) for (const it of s.items) assert.ok(it.y < 95, `${it.text} at ${it.y}`);
});

test('an outline written by AI-G is taken from its code block, without numbering or bold marks', async () => {
  const {outlineFromAnswer} = await import('../app/outline.js');
  const answer = '좋아요! 개요를 써 볼게요.\n\n```outline\n1. **식물의 한살이**\n  - 씨앗이 **싹** 터요\n> 씨앗을 보여 주기\n2장: 잎과 줄기\n  - 햇빛\n슬라이드 3) 정리\n```\n더 필요하면 말해 주세요.';
  const text = outlineFromAnswer(answer);
  assert.equal(text, '식물의 한살이\n  - 씨앗이 싹 터요\n> 씨앗을 보여 주기\n잎과 줄기\n  - 햇빛\n정리');
  assert.deepEqual(parseOutline(text).map(s => s.title), ['식물의 한살이', '잎과 줄기', '정리']);
  assert.equal(outlineFromAnswer('### 제목\n  내용'), '제목\n  내용', 'no code block: the whole answer');
  assert.equal(outlineFromAnswer(null), '');
});

test('themed outline slides pick a layout per slide and stay inside the card for every look and shape', async () => {
  const {deckKind, pictureFor} = await import('../app/outline-deck.js');
  const {OUTLINE_STYLES} = await import('../app/outline.js');
  const line = (text, level = 1) => ({text, level});
  assert.equal(deckKind({title: '식물의 한살이', lines: [line('소개')]}, 0, 5), 'cover');
  assert.equal(deckKind({title: '2부', lines: []}, 2, 5), 'section');
  assert.equal(deckKind({title: '왜 꽃이 필까요?', lines: [line('벌')]}, 2, 5), 'question');
  assert.equal(deckKind({title: '필요한 것', lines: [line('물'), line('햇빛'), line('흙')]}, 2, 5), 'cards');
  assert.equal(deckKind({title: '차례', lines: [line('씨앗에서 싹이 터요, 그리고 오래 기다려요'), line('잎과 줄기가 자라요')]}, 2, 5), 'steps');
  assert.equal(deckKind({title: '기록', lines: [line('날짜'), line('같은 시각', 2)]}, 2, 5), 'bullets');
  assert.equal(deckKind({title: '정리', lines: [line('한살이가 있어요')]}, 4, 5), 'closing');
  // Pictures follow words; a one-letter word only as a word ("실험해" is not the sun).
  assert.deepEqual(['씨앗을 심어요', '실험해 보기', '해가 떠요', '물을 줘요', '물건 정리', '인터넷 예절'].map(pictureFor), ['sprout', 'magnifier', 'sun', 'drop', 'checkcard', 'laptop']);
  assert.equal(OUTLINE_STYLES.length, 9);
  const outline = '식물의 한살이\n  씨앗에서 열매까지\n필요한 것\n  물\n  햇빛\n  흙\n자라는 차례\n  씨앗에서 싹이 터요\n  잎과 줄기가 자라요\n  꽃이 피어요 열매를 맺어요 아주 길게 써 볼게요 넘치는지\n기록\n  - 날짜와 날씨\n    - 같은 시각\n  - 키와 잎 수\n  - 그림\n  - 달라진 점\n  - 느낀 점\n  - 더 알고 싶은 것\n2부\n왜 꽃이 필까요?\n  벌과 나비\n정리\n  한살이가 있어요';
  for (const aspect of [16 / 9, 4 / 3, 1, 9 / 16]) {
    configure({aspect, maxItems: 40});
    for (const {id, bg} of OUTLINE_STYLES) {
      const {slides, titles} = outlineSlides(parseOutline(outline), {style: id});
      assert.equal(slides.length, titles.length);
      assert.ok(titles.includes('기록 (이어서)'), `${id} ${aspect}: long list goes on`);
      for (const s of slides) {
        assert.equal(s.bg, bg);
        assert.equal(cleanDesign(s).items.length, s.items.length, `${id} ${aspect}: nothing dropped`);
        for (const it of s.items) {
          assert.ok(it.id && it.x >= 0 && it.x <= 100 && it.y >= 0 && it.y <= 100, `${id} ${aspect} ${it.t} ${it.text || it.shape} at ${it.x},${it.y}`);
          if (it.t === 'text') assert.ok(it.y + 0 < 97 && it.size >= 2.5, `${id} ${aspect} text "${it.text}" ${it.y} ${it.size}`);
        }
      }
    }
  }
  configure({aspect: 16 / 9});
});

test('with a heavy title typeface, outline titles use it without extra bold and body lines never do', async () => {
  const {setTitleFont} = await import('../app/templates.js');
  configure({aspect: 16 / 9, maxItems: 40, fonts: [{id: 'gai-black', name: '굵은 제목', url: 'fonts/black.woff2'}, {id: 'round', name: '동글', url: 'fonts/round.woff2'}]});
  setTitleFont('gai-black');
  try {
    const sections = parseOutline('식물의 한살이\n  씨앗이 싹 터요\n  잎과 줄기가 자라요\n    햇빛을 받아 양분을 만들어요\n  꽃이 피고 열매를 맺어요');
    for (const font of ['gai-black', 'round', undefined]) {
      const {slides} = outlineSlides(sections, {style: 'tnet', font});
      const texts = slides[0].items.filter(it => it.t === 'text');
      const title = texts.find(it => it.text === '식물의 한살이');
      assert.deepEqual([title.font, title.bold], ['gai-black', false], 'the black typeface is bold enough');
      for (const it of texts.filter(it => it !== title)) assert.notEqual(it.font, 'gai-black', it.text);
      if (font === 'round') assert.ok(texts.filter(it => it !== title).every(it => it.font === 'round'));
    }
  } finally { setTitleFont(''); configure({fonts: []}); }
});

test('the drawing words for AI-G: slides in order, words top to bottom, line labels and notes, the current slide marked, trimmed far slides first', async () => {
  const {drawingText} = await import('../app/outline.js');
  assert.equal(drawingText([{items: []}, {items: [{t: 'shape'}]}]), '', 'no words, nothing to send');
  const slides = [
    {items: [{t: 'text', text: '아래 글', y: 80, x: 10}, {t: 'text', text: '  제목   한 줄 ', y: 10, x: 50}, {t: 'link', label: '그래서', y: 0}], notes: '처음에 묻기'},
    {hidden: true, items: [{t: 'text', text: '숨긴 장의 글', y: 50}]},
    {items: []},
  ];
  assert.equal(drawingText(slides, {title: '시장 탐험', at: 0}),
    '그림 이름: 시장 탐험\n모두 3장\n1장 (지금 장)\n  - 그래서\n  - 제목 한 줄\n  - 아래 글\n  > 처음에 묻기\n2장 (숨긴 장)\n  - 숨긴 장의 글\n3장');
  const long = Array.from({length: 20}, (_, i) => ({items: [{t: 'text', text: '가'.repeat(900) + i, y: 0}]}));
  const text = drawingText(long, {at: 10, max: 6000});
  assert.ok(text.length <= 6000);
  assert.ok(text.includes('가'.repeat(900) + '10'), 'the current slide keeps its words');
  assert.ok(text.includes('20장'), 'every slide is still listed');
});

test('table words reach AI-G row by row', async () => {
  const {drawingText} = await import('../app/outline.js');
  const table = {t: 'table', y: 50, x: 50, cols: [1, 1], rows: [1, 1], cells: [{text: '요일'}, {text: '과목'}, {text: '월'}, {text: '국어\n이야기'}]};
  const text = drawingText([{items: [table]}]);
  assert.match(text, /요일 \| 과목/);
  assert.match(text, /월 \| 국어 이야기/);
});
