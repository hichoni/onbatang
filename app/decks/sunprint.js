// '햇빛이 그린 잎': 학교 둘레에서 고른 잎을 햇빛에 찍어 식물 도감을 만드는 과학·미술 수업(5학년 1반, 2027년 9월 10일 금요일).
// 약물을 바른 종이에 잎을 얹고 햇빛에 그을리면 가린 자리만 희게 남는다. 짙은 파랑 바탕에는 식물 하나와 글 한 덩이만 두고, 차트와 표와 활동지는 맨 종이에 파란 글씨로 놓는다.
// 왼쪽 여백 6 과 오른쪽 끝 94 를 여덟 쪽 내내 쓴다. 제목은 산하엽, 본문은 획이 조금 굵은 바탕 글꼴 Hahmlet이다(가는 글꼴로 적은 작은 글은 교실 뒤에서 흐리다). 식물 그림은 모두 비치는 흰빛이라 어떤 파랑 위에 놓아도 찍힌 것처럼 보인다.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const BLUE = '#113A5E', WASH = '#3F7CA6', DEEP = '#2F6A92', WHITE = '#F1F5F2', PAPER = '#F3EEE1', MIST = '#C3D8E4';
const L = 6, R = 94;
const head = (color, more) => ({ font: 'diphylleia', color, lh: 1.14, ...more });
const body = (color, more) => ({ font: 'hahmlet', color, lh: 1.5, ...more });
const SHEET = '붓 자국이 둘레에 남은 짙은 파랑 종이';

/** 그림의 한 부분(왼쪽 끝 u, 위 끝 v, 너비 uw. 그림의 너비와 높이를 1 로 본 값)을 칸에 가득 채운다 */
const win = (s, id, [x, y, w, h], [u, v, uw], more) => {
  const own = plateRatio(id), frame = w / h, vh = (uw * own) / frame;
  s.photo(id, x, y, w, h, { at: [u + uw / 2, v + vh / 2], zoom: Math.min(1, frame / own) / uw, ...more });
};
/** 그림 전체를 칸의 모양에 맞춰 늘이거나 줄여 넣는다. 파란 종이는 네 둘레의 붓 자국이 모두 보여야 하고 무늬가 없어 티가 나지 않는다. turn 이면 세워 놓는다 */
const spread = (s, id, x, y, w, h, { turn, ...more } = {}) => {
  if (turn) s.photo(id, x + w / 2 - h / 2, y + h / 2 - w / 2, h, w, { rot: 90, ...more }); else s.photo(id, x, y, w, h, more);
  s.items[s.items.length - 1].crop = { x: 0, y: 0, w: 0.999, h: 1 };
};
/** 가득 깐 파란 종이. rim 이면 둘레의 붓 자국까지 보이고, 아니면 안쪽 파랑만 보인다 */
const ground = (s, rim) => {
  if (rim) spread(s, 'sunprint-sheet', 0, 0, 100, s.H, { alt: SHEET, turn: s.H > 90 });
  else win(s, 'sunprint-sheet', [0, 0, 100, s.H], [0.07, 0.07, Math.min(0.8, 86 / plateRatio('sunprint-sheet') / s.H)], { alt: SHEET });
};
/** 그림을 칸 안에 들어가는 가장 큰 크기로, 가로는 가운데 세로는 아래에 맞춰 놓는다 */
const stand = (s, id, x, y, w, h, alt) => { const own = plateRatio(id), fw = Math.min(w, h * own); s.cutout(id, x + (w - fw) / 2, y + h - fw / own, fw, { alt }); };

// 1. 표지: 고사리 한 줄기가 제목 위로 휘어진다
function cover(a) {
  const s = sheet(a), H = s.H, alt = '왼쪽 아래에서 오른쪽 위로 크게 휘어진 고사리 한 줄기가 희게 찍힌 그림', who = '5학년 1반 식물 도감\n2027년 9월 10일', title = '햇빛이\n그린 잎';
  // 맨 종이 둘레는 고사리 위에 한 번 더 덮는다. 약물을 바르지 않은 곳에는 잎이 찍히지 않는다
  const rim = () => spread(s, 'sunprint-rim', 0, 0, 100, H, { turn: H > 90, deco: 'cut', alt: '약물을 바르지 않은 맨 종이 둘레' });
  ground(s, true);
  if (s.mode === 'wide') {
    const high = H > 60, size = high ? 15.2 : 14.2, low = high ? 7.6 : 6.4;
    if (high) spread(s, 'sunprint-fern', -3, 0, 112, H + 0.8, { deco: 'cut', alt }); else s.cutout('sunprint-fern', 0, 0, 100, { alt });
    rim();
    s.text(title, high ? 41.4 : 44, H - low - size * 2.16, 52, size, head(WHITE, { lh: 1.08 }));
    s.text(who, 13.4, H - low - 8, 32, 3, body(WHITE, { lh: 1.5 }));
    return s.items;
  }
  const one = a > 0.9, small = s.pick(0, 3.2, 4.2), size = s.pick(0, one ? 20.6 : 23.6), low = s.pick(0, one ? 9.6 : 13, 20), w = s.pick(0, one ? 126 : a > 0.75 ? 142 : 154, 191);
  s.cutout('sunprint-fern', s.pick(0, one ? -19 : a > 0.75 ? -27 : -31, -63), s.pick(0, one ? 2 : a > 0.75 ? 1.6 : 8, 20), w, { alt, rot: s.pick(0, one ? -10 : -13, -34) });
  rim();
  s.text(title, s.pick(0, one ? 27 : 17.6, 19), H - low - small * 3.6 - size * 2.16, 80, size, head(WHITE, { lh: 1.08 }));
  s.text(who, s.pick(0, one ? 28.4 : 19.2, 20.6), H - low - small * 3, 76, small, body(WHITE, { lh: 1.5 }));
  return s.items;
}

// 2. 차례: 모둠마다 잎 한 장과 알아볼 것 하나. 풀은 키대로 서고, 이름은 붓 자국 아래 맨 종이에 적는다
const PICK = [['강아지풀', '가는 털도\n찍힐까요?', 'sunprint-grass', '이삭에 긴 털이 난 강아지풀'], ['은행잎', '잎맥까지\n보일까요?', 'sunprint-ginkgo', '부채처럼 펼쳐진 은행잎'], ['단풍잎', '햇빛을 몇 분\n쬐어야 할까요?', 'sunprint-maple', '일곱 갈래로 갈라진 단풍잎'], ['토끼풀', '얇은 잎은\n비쳐 보일까요?', 'sunprint-clover', '작은잎이 석 장씩 모인 토끼풀']];
function pick(a) {
  const s = sheet(a), H = s.H, title = '모둠마다 잎 한 장';
  if (a > 0.9) {
    // [파란 종이의 끝, 강아지풀의 너비, 은행잎 · 단풍잎의 위 끝과 너비, 토끼풀의 높이, 제목의 왼쪽 · 위 · 크기, 이름의 위 끝(아래에서)]
    const [end, gw, ly, lw, ch, tx, ty, size, low] = H > 90 ? [H - 20, 27, 38, 21.6, 47, L - 0.6, 6, 9.6, 17] : H > 60 ? [H - 19.4, 23, 20.4, 22, 37, 28, 6, 6.2, 16.8] : [H - 17, 20.4, 13.8, 22, 31.4, 28, 3.2, 6.2, 15.4];
    const own = plateRatio('sunprint-sheet'), uw = Math.min(0.84, 0.95 / (((end + 2) / 100) * own)), vh = ((end + 2) / 100) * uw * own;
    win(s, 'sunprint-sheet', [0, 0, 100, end + 2], [0.05, 1 - vh, uw], { alt: SHEET });
    // 강아지풀의 줄기는 파란 종이가 끝나는 곳까지만 찍힌다
    const gh = end - 0.6, tall = gw / plateRatio('sunprint-grass'), top = Math.max(0.2, gh - tall + 0.4), seen = Math.min(1, (gh - top) / tall);
    s.photo('sunprint-grass', L - 2, top, gw, gh - top, { at: [0.5, seen / 2], deco: 'cut', alt: PICK[0][3] });
    s.cutout('sunprint-ginkgo', H > 90 ? 30 : 27, ly, lw, { alt: PICK[1][3] });
    s.cutout('sunprint-maple', H > 90 ? 50.6 : 50.4, ly - 1.2, lw - 1, { alt: PICK[2][3] });
    s.cutout('sunprint-clover', 97 - ch * plateRatio('sunprint-clover') - (H > 90 ? 0.4 : 3), end - 1 - ch, ch * plateRatio('sunprint-clover'), { alt: PICK[3][3] });
    s.text(title, tx, ty, H > 90 ? 84 : 56, size, head(WHITE));
    PICK.forEach(([name, ask], i) => { const x = L + i * 22.6; s.text(name, x - 0.2, H - low, 21, 4.6, head(BLUE)); s.text(ask, x, H - low + 5.6, 22.4, 3, body(BLUE, { lh: 1.36, fit: false })); });
    return s.items;
  }
  const tall = s.mode === 'tall', small = tall ? 4.2 : 3, name = tall ? 8 : 5.6, size = 10, top = tall ? 14 : 8.4, words = name * 1.14 + small * 2.8 + 0.4;
  const note = (i, x, y) => s.text(PICK[i][1], x, s.text(PICK[i][0], x - 0.2, y, tall ? 44 : 22, name, head(WHITE)) + 0.4, tall ? 44 : 23, small, body(WHITE, { lh: 1.4 }));
  ground(s, true);
  s.text(title, 9, top, 84, size, head(WHITE));
  if (tall) {
    const from = top + 16, cell = (H - from - 15) / 4;
    PICK.forEach(([, , id, alt], i) => { const y = from + i * cell; stand(s, id, 9, y, 36, cell - 3, alt); note(i, 50, y + (cell - 3 - words) / 2); });
    return s.items;
  }
  // 두 줄로 엇갈려 놓는다. 키가 큰 풀은 글을 옆에, 넓은 잎은 글을 아래에 둔다
  const from = 22, all = H - from - 15, one = all * 0.47, two = from + one + 3, rest = all - one - 3;
  const gw = one * plateRatio('sunprint-grass'), leaf = Math.min(40, (one - words) * plateRatio('sunprint-ginkgo')), palm = Math.min(33, rest - words), cw = rest * plateRatio('sunprint-clover');
  stand(s, 'sunprint-grass', 7, from, gw, one, PICK[0][3]); note(0, 7.6 + gw, from + one - words);
  s.cutout('sunprint-ginkgo', 72 - leaf / 2, from, leaf, { alt: PICK[1][3] }); note(1, 76.6 - leaf / 2, from + one - words);
  s.cutout('sunprint-maple', 7, two, palm, { alt: PICK[2][3] }); note(2, 9, two + rest - words);
  s.cutout('sunprint-clover', 71.4 - cw, two, cw, { alt: PICK[3][3] }); note(3, 71, two + rest - words);
  return s.items;
}

// 3. 만드는 차례: 잎 하나가 네 칸을 가로지르며 드러난다
const STEPS = [['바르기', '장갑을 끼고\n약물을 얇게\n바릅니다.', BLUE], ['올리기', '그늘에서 말린 뒤\n잎을 얹고\n유리로 누릅니다.', BLUE], ['쬐기', '햇빛 아래 두면\n바탕이 푸른\n잿빛이 됩니다.', WHITE], ['씻기', '물에 5분 담그면\n약물이 빠지고\n파랑이 남습니다.', WHITE]];
function steps(a) {
  const s = sheet(a), H = s.H, alt = '노란 약물을 바른 종이, 초록 잎을 얹은 종이, 햇빛에 짙어진 종이, 물에 씻어 파랗게 된 종이가 차례로 이어지고 잎 하나가 네 칸을 가로지르는 그림';
  if (s.mode === 'wide') {
    const high = H > 60, top = high ? 7 : 4.4;
    spread(s, 'sunprint-steps', 0, 0, 100, H, { alt });
    STEPS.forEach(([name, what, color], i) => { const x = i * 25 + (i ? 2.4 : 5.4); s.text(name, x - 0.3, top, 22, 6.6, head(color)); s.text(what, x, top + 8.8, i ? 22.4 : 19.6, 3, body(color, { fit: false, lh: 1.42 })); });
    return s.items;
  }
  const one = a > 0.9, name = s.pick(0, one ? 6.8 : 8.6, 12), small = s.pick(0, one ? 2.8 : 3.3, 4.2), h = H / 4, tall = name * 1.14 + small * 4.5 + 0.8;
  spread(s, 'sunprint-steps', 0, 0, 100, H, { alt, turn: true, fy: true });
  STEPS.forEach(([label, what, color], i) => { const y = i * h + (h - tall) / 2 + (i ? 0 : s.pick(0, 1, 2)); s.text(what, 8, s.text(label, 7.6, y, 40, name, head(color)) + 0.8, 40, small, body(color)); });
  return s.items;
}

// 4. 큰 한마디: 은행잎이 가린 자리에 글을 쓴다
function covered(a) {
  const s = sheet(a), H = s.H, alt = '화면을 가득 채운 흰 은행잎. 잎맥이 부채처럼 퍼져 있다', why = '빛이 닿은 종이만 파랗게 변합니다. 잎 밑은 빛이 들지 않아\n약물이 그대로 있다가 물에 씻겨 나갑니다.';
  ground(s);
  if (s.mode === 'wide') {
    const high = H > 60;
    s.cutout('sunprint-ginkgo', high ? -13 : -8, high ? -4 : -7.4, high ? 126 : 116, { alt });
    s.text('가린 곳은\n희게 남습니다', 12.6, high ? 26.4 : 15.6, 78, 11.6, head(BLUE));
    s.text(why, 13.2, high ? 56 : 44.4, 80, 3, body(BLUE, { lh: 1.4, fit: false }));
    return s.items;
  }
  const one = a > 0.9, tall = s.mode === 'tall', size = s.pick(0, one ? 13 : a > 0.75 ? 18 : 19.6, 20.6), small = s.pick(0, 3.2, 4.2), w = s.pick(0, one ? 150 : a > 0.75 ? 222 : 242, 300), y = s.pick(0, one ? 36 : a > 0.75 ? 32.4 : 37, 52), words = one ? '가린 곳은\n희게 남습니다' : '가린 곳은\n희게\n남습니다';
  s.cutout('sunprint-ginkgo', 50 - w / 2, s.pick(0, one ? -8 : -14, -14), w, { alt });
  const next = s.text(words, s.pick(0, one ? 8 : 9, 9), y, 88, size, head(BLUE));
  s.text(tall || !one ? '빛이 닿은 종이만 파랗게 변합니다.\n잎 밑은 빛이 들지 않아 약물이\n그대로 있다가 물에 씻겨 나갑니다.' : why, s.pick(0, one ? 9 : 10.4, 10.4), next + s.pick(0, 2.4, 4), 86, small, body(BLUE));
  return s.items;
}

// 5. 비교: 얇은 꽃잎과 두꺼운 잎. 두 칸은 저마다 내 사진으로 바꿔 끼울 수 있다
const PAIR = [['얇으면 비치고', '코스모스 꽃잎은 빛이 조금\n지나가서 연한 파랑이 됩니다.', '꽃잎 여덟 장이 겹쳐 비치는 코스모스'], ['두꺼우면 막습니다', '사철나무 잎은 빛을 막아서\n종이 색이 그대로 남습니다.', '두꺼운 잎이 온통 희게 찍힌 사철나무 가지']];
/** 그림의 왼쪽 반(0)이나 오른쪽 반(1)만 칸에 채운다 */
const half = (s, side, x, y, w, h, v = 0.5) => { const own = plateRatio('sunprint-pair') / 2, uw = 0.5 * Math.min(1, w / h / own), vh = Math.min(1, own / (w / h)); win(s, 'sunprint-pair', [x, y, w, h], [side * 0.5 + (0.5 - uw) * (side ? 0.4 : 1), (1 - vh) * v, uw], { alt: PAIR[side][2] }); };
function pair(a) {
  const s = sheet(a), H = s.H;
  if (s.mode === 'wide') {
    const high = H > 60;
    half(s, 0, 0, 0, 50, H); half(s, 1, 50, 0, 50, H);
    s.text(PAIR[0][0], L - 0.3, H - (high ? 19.4 : 18), 40, high ? 5.2 : 5.5, head(WHITE)); s.text(PAIR[0][1], L, H - (high ? 12.4 : 10.6), 44, 3, body(WHITE, { lh: 1.45 }));
    s.text(PAIR[1][0], 52.7, high ? 7 : 4.6, 45, high ? 5.2 : 5.5, head(WHITE)); s.text(PAIR[1][1], 53, high ? 14.6 : 12, 44, 3, body(WHITE, { lh: 1.45 }));
    return s.items;
  }
  if (s.mode === 'even') {
    const one = a > 0.9, name = one ? 6.6 : 7.4, small = one ? 2.9 : 3, h = H / 2, words = [['얇으면\n비치고', '코스모스 꽃잎은\n빛이 조금 지나가서\n연한 파랑이 됩니다.'], ['두꺼우면\n막습니다', '사철나무 잎은\n빛을 막아서 종이 색이\n그대로 남습니다.']], tall = name * 2.28 + 1.4 + small * 4.5;
    s.rect(56, -1, 45, h + 1, PAPER); s.rect(-1, h, 45, h + 1, PAPER);
    half(s, 0, 0, 0, 56, h, 0.1); half(s, 1, 44, h, 56, h, 0.6);
    words.forEach(([label, what], i) => { const x = i ? L : 61, y = i ? h + (h - tall) / 2 : (h - tall) / 2; s.text(what, x, s.text(label, x - 0.3, y, 37, name, head(BLUE)) + 1.4, 36, small, body(BLUE)); });
    return s.items;
  }
  const h = 58, name = 9.6, small = 4;
  s.rect(-1, h, 102, H - h * 2, PAPER);
  half(s, 0, 0, 0, 100, h, 0.08); half(s, 1, 0, H - h, 100, h, 0.75);
  s.text(PAIR[0][1], L, s.text(PAIR[0][0], L - 0.4, h + 4.4, 90, name, head(BLUE)) + 1, 90, small, body(BLUE));
  s.text(PAIR[1][1], L, s.text(PAIR[1][0], L - 0.4, H - h - 4.4 - small * 3 - 1 - name * 1.14, 90, name, head(BLUE)) + 1, 90, small, body(BLUE));
  return s.items;
}

// 6. 차트: 아래 띠는 같은 단풍잎을 2분씩 더 쬔 종이 여섯 장이다. 꺾은선의 점과 띠가 위아래로 맞는다
const TIME = { kind: 'line', labels: ['2분', '4분', '6분', '8분', '10분', '12분'], series: [{ name: '짙기', values: [1, 3, 6, 8, 9, 9] }], colors: [BLUE], color: BLUE };
const TONES = ['#D3DDD8', '#A9C6D2', '#6C9DBE', '#316A91', '#133D63', '#113A5E'];
function time(a) {
  const s = sheet(a), H = s.H, w = 100 / 6, wide = s.mode === 'wide', one = !wide && a > 0.9, alt = (i) => `${TIME.labels[i]} 쬔 종이에 찍힌 단풍잎`;
  const band = s.pick(H > 60 ? 20 : 16.4, one ? 22 : 27, 38), top = H - band, leaf = s.pick(14.6, 15.4, 15.8);
  TONES.forEach((color, i) => { s.rect(i * w - (i ? 0 : 1), top, w + (i ? (i === 5 ? 1 : 0.3) : 1.3), band + 1, color); });
  TONES.forEach((_, i) => s.cutout('sunprint-maple', i * w + (w - leaf) / 2, top + (band - leaf) / 2, leaf, { alt: alt(i) }));
  if (wide) {
    const high = H > 60;
    s.chart(0, high ? 13.4 : 9.6, 100, top - (high ? 13.4 : 9.6), TIME);
    s.text('10분', L - 0.6, high ? 5.4 : 2.2, 42, high ? 16.6 : 15, head(BLUE, { lh: 1.1 }));
    s.text('이 지나면 더 짙어지지 않습니다', high ? 42 : 39.4, high ? 8 : 4, 57, high ? 3.8 : 4, head(BLUE, { fit: false }));
    s.text('같은 단풍잎을 2분씩 더 쬐고, 색 견본과\n맞춰 짙기를 1에서 10까지 적었습니다.', 46.4, top - (high ? 16.4 : 14.2), 49, 3, body(BLUE, { lh: 1.42, fit: false }));
    return s.items;
  }
  const up = s.pick(0, one ? 3.4 : 4, 12), big = s.pick(0, one ? 20 : 27, 29), name = s.pick(0, 5.2, 7), small = s.pick(0, one ? 2.9 : 3.3, 4);
  s.text('10분', L - 0.9, up, 86, big, head(BLUE, { lh: 1.1 }));
  let y = up + big * 1.1 + (one ? 1.6 : 1);
  if (one) s.text('이 지나면\n더 짙어지지\n않습니다', 57, up + 4.4, 40, 5.4, head(BLUE, { lh: 1.22 })); else y = s.text('이 지나면 더 짙어지지 않습니다', L, y, 90, name, head(BLUE)) + 1.4;
  y = s.text('같은 단풍잎을 2분씩 더 쬐고, 색 견본과\n맞춰 짙기를 1에서 10까지 적었습니다.', L, y, 90, small, body(BLUE, { lh: 1.45 })) + s.pick(0, 1.4, 6);
  s.chart(0, y, 100, top - y - 0.4, TIME);
  return s.items;
}

// 7. 표: 찾은 식물 여섯
const FOUND = [['식물', '있던 곳', '생김새'], ['강아지풀', '운동장 끝 풀밭', '긴 털이 난 이삭'], ['은행나무', '정문 옆', '부채처럼 퍼진 잎'], ['단풍나무', '급식실 앞 화단', '손바닥을 닮은 잎'], ['토끼풀', '철봉 둘레', '석 장씩 모인 작은잎'], ['고사리', '뒤뜰 담장 밑', '깃털처럼 난 작은 잎'], ['코스모스', '텃밭 울타리', '얇은 꽃잎 여덟 장']];
const LOOKS = Object.fromEntries(FOUND.flatMap((line, r) => line.map((_, c) => [`${r}:${c}`, { bl: 0, br: 0, ...(r ? {} : { bt: 0, color: DEEP }), ...(r === FOUND.length - 1 ? { bb: 0 } : {}) }])));
function found(a) {
  const s = sheet(a), H = s.H, alt = '아주 가까이에서 본 고사리 잎. 겹친 자리가 더 희다', title = '학교 둘레 여섯 식물', look = { align: 'l', color: BLUE, font: 'hahmlet', lc: '#8FAEBF', line: 0.16, looks: LOOKS };
  if (s.mode === 'wide') {
    const high = H > 60, x = 72.6;
    s.rect(x + 0.2, -1, 101 - x, H + 2, BLUE); // 그림 둘레에 바탕색이 실처럼 새지 않게
    s.photo('sunprint-close', x, 0, 100 - x, H, { at: [0.36, 0.5], alt });
    s.text(title, L - 0.3, high ? 6 : 4, 64, 6.8, head(BLUE));
    s.table(FOUND, L - 1, high ? 16 : 13, x - L - 1, H - (high ? 20 : 16.4), { cols: [1.26, 1.74, 2.3], size: 3, ...look });
    return s.items;
  }
  const one = a > 0.9, top = s.pick(0, one ? 27 : a > 0.75 ? 38 : 48, 56), size = s.pick(0, 9, 9.8), y = top + s.pick(0, one ? 2.6 : 4, 6);
  s.rect(-1, -1, 102, top + 0.8, BLUE);
  s.photo('sunprint-close', 0, 0, 100, top, { at: [0.5, 0.4], alt });
  s.text(title, L - 0.4, y, 90, size, head(BLUE));
  const from = y + size * 1.14 + s.pick(0, 0.8, 3);
  s.table(FOUND, L - 1.4, from, 91, H - from - s.pick(0, 4, 12), { cols: [1.3, 1.8, 2.3], size: s.pick(0, one ? 3.1 : 3.5, 3.9), ...look });
  return s.items;
}

// 8. 활동지: 파란 자리에 내 그림을 넣고 이름을 적는다
const FIELDS = [['식물 이름', ''], ['찾은 곳', ''], ['쬔 시간', ''], ['새로 안 것', '']];
const LINES = Object.fromEntries(FIELDS.flatMap((line, r) => line.map((_, c) => [`${r}:${c}`, { bl: 0, br: 0, ...(r ? {} : { bt: 0 }) }])));
/** 학생이 적는 칸. 오른쪽 칸을 눌러 바로 적을 수 있다 */
const fields = (s, x, y, w, h, size, cols) => s.table(FIELDS, x - 1, y, w + 1, h, { cols, size, align: 'l', valign: 'bottom', color: BLUE, font: 'hahmlet', lc: WASH, line: 0.26, looks: LINES });
function mine(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', high = H > 60, title = '내 잎 한 장', guide = '햇빛 그림을 여기에 붙이거나\n사진으로 바꾸세요.', due = '9월 24일 금요일까지\n교실 뒤 게시판에 붙입니다.', alt = '내 그림을 넣을 빈 파란 종이';
  if (wide) {
    const x = 60, bw = 53, by = high ? 5 : 3.4, bh = H - by * 2;
    spread(s, 'sunprint-sheet', 2.6, by, bw, bh, { alt });
    s.text(guide, 2.6, H / 2 - 4.4, bw, 3, body(MIST, { align: 'c' }));
    s.text(title, x - 0.3, by + 1.2, 36, 7, head(BLUE));
    fields(s, x, by + 9.8, R - x, H - by * 2 - 21.4, 3, [1.2, 1.3]);
    s.text(due, x, H - by - 8.9, 38, 3, body(BLUE, { lh: 1.42, fit: false }));
    return s.items;
  }
  const one = a > 0.9, small = s.pick(0, one ? 3 : 3.6, 4.2), size = s.pick(0, one ? 9 : 10.6, 12), by = s.pick(0, 3, 9), bh = s.pick(0, one ? 46 : a > 0.75 ? 51 : 60, 72), y = by + bh + s.pick(0, 2.4, 6);
  spread(s, 'sunprint-sheet', 3, by, 94, bh, { alt });
  s.text(guide, 3, by + bh / 2 - small * 1.5, 94, small, body(MIST, { align: 'c' }));
  s.text(title, L - 0.4, y, one ? 44 : 88, size, head(BLUE));
  const low = s.pick(0, 4, 12), from = y + size * 1.14 + s.pick(0, one ? 0.6 : 1.4, 4), end = H - low - small * (one ? 0 : 3.2);
  fields(s, L, from, R - L, end - from, small, [1, s.pick(0, 3.2, 2.3)]);
  if (one) s.text(due, 53, y + 1.4, 42, small, body(BLUE, { lh: 1.45 })); else s.text(due.replace('\n', ' '), L, H - low - small * 1.7, 88, small, body(BLUE));
  return s.items;
}

export const SUNPRINT = deck('sunprint', '햇빛이 그린 잎', '주제 테마', '햇빛 그림을 찍으며 학교 둘레 식물을 알아볼 때', '식물 잎 도감 햇빛그림 청사진 시아노타입 과학 미술 관찰', [
  ['cover', '표지', BLUE, cover],
  ['pick', '모둠이 고른 잎', PAPER, pick],
  ['steps', '만드는 차례', BLUE, steps],
  ['white', '은행잎에 쓴 한마디', BLUE, covered],
  ['pair', '비치는 잎과 막는 잎', BLUE, pair],
  ['time', '쬔 시간 차트', PAPER, time],
  ['found', '찾은 식물 표', PAPER, found],
  ['mine', '내 잎 활동지', PAPER, mine],
]);
