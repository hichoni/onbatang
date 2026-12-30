// '전시실 한 벽': 빈 교실 네 칸을 전시실로 꾸민 학생 작품 전시회 안내(달무리초등학교, 2027년 11월 8일 월요일부터 12일 금요일까지).
// 쪽의 바탕색이 곧 전시실의 벽이다. gallery-room 은 벽이 비치는 그림이라 바탕색을 바꾸면 조명과 마루는 그대로 두고 벽만 다시 칠해진다.
// 벽에는 아주 큰 글자(오르빗)와 작품 하나만 두고, 작은 글은 모두 흰 이름표 안에 적는다. 작품은 스물네 점(종이 8, 흙 7, 나무 5, 천 4)이다.
import { sheet as page, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const BRICK = '#B9472F', TEAL = '#1E4A47', MUSTARD = '#D2A03C', PINK = '#E6BDB0', PLUM = '#5A3140', LABEL = '#F8F4EB', INK = '#2A1D16', SHADE = '#1B0E08';
const DEEP = '#6B2217';                                          // 벽돌 벽에 진 그늘의 색
const L = 5.5, R = 94.5;                                        // 왼쪽과 오른쪽 기준선
/** 오르빗은 띄어쓰기가 글자 크기의 0.6배로 아주 넓다. 벽의 큰 글자는 그 절반쯤인 빈칸(글자 크기의 3분의 1)으로 띄운다 */
const THIRD = '\u2004', sheet = (a) => { const s = page(a), put = s.text; s.text = (text, x, y, w, size, o = {}) => put(o.font === 'orbit' ? text.replaceAll(' ', THIRD) : text, x, y, w, size, o); return s; };
const wall = (color, more = {}) => ({ font: 'orbit', color, lh: 1.16, fit: false, ...more });   // 벽에 붙인 글자
const ALT = {
  whale: '천장에 실로 매단 큰 종이 고래. 신문지와 색종이 조각을 겹겹이 붙였다',
  near: '종이 고래의 눈 둘레. 찢어 붙인 신문지와 초록, 노랑, 분홍 종이가 보인다',
  hog: '흰 좌대 위의 흙 고슴도치 연필꽂이. 등에 색연필이 가시처럼 꽂혀 있다',
  elephant: '바퀴 넷이 달린 나무 코끼리. 귀는 빨갛고 앞에 끄는 줄이 달렸다',
  sketch: '도화지에 연필로 그린 코끼리 밑그림. 다리가 넷이고 귀만 빨갛게 칠했다',
  cloth: '대나무 막대에 건 모시 조각보. 크기가 다른 네모 조각을 이어 붙였다',
  bench: '전시실에 놓인 낮고 긴 나무 의자',
  room: '조명이 비치는 빈 전시실의 벽과 마룻바닥',
};
/** 벽과 바닥이 만나는 높이 */
const base = (s) => s.H - Math.max(6.75, s.H * 0.072);
const room = (s) => s.photo('gallery-room', 0, 0, 100, s.H, { at: [0.5, 1], alt: ALT.room });
const bench = (s, x, w) => s.cutout('gallery-bench', x, base(s) + s.pick(4.7, 4, 7) - (w / plateRatio('gallery-bench')) * 0.866, w, { alt: ALT.bench });
/** 벽에서 조금 뜬 판(이름표, 액자)의 그늘 */
const lift = (s, x, y, w, h, d = 0.7) => s.rect(x + d * 0.3, y + d, w, h, SHADE, { op: 26 });
/** 이름표: 굵은 첫 줄 아래에 만든 사람과 재료. bottom 은 아래 끝. 돌려주는 값은 위 끝 y */
function label(s, x, bottom, w, name, rest, { size = s.pick(3, 3.5, 4.4), pad = size * 0.72 } = {}) {
  const head = size * 1.12, h = pad * 2 + head * 1.4 + rest.split('\n').length * size * 1.42 - size * 0.55, y = bottom - h;
  lift(s, x, y, w, h); s.rect(x, y, w, h, LABEL);
  const e = s.text(name, x + pad, y + pad - size * 0.18, w - pad * 1.4, head, { bold: true, color: INK, lh: 1.4, fit: false });
  s.text(rest, x + pad, e, w - pad * 1.4, size, { color: INK, lh: 1.42, fit: false });
  return y;
}
/** 액자: 짙은 나무 테, 흰 대지, 그 안의 그림. 그림을 바꾸면 우리 반 작품이 걸린다 */
function frame(s, id, x, y, w, h, alt, more = {}) {
  const t = Math.min(w, h) * 0.03, m = Math.min(w, h) * 0.085;
  lift(s, x, y, w, h, 1.3); s.rect(x, y, w, h, INK); s.rect(x + t, y + t, w - t * 2, h - t * 2, LABEL); s.photo(id, x + m, y + m, w - m * 2, h - m * 2, { alt, ...more });
}
/** 고래: 왼쪽 위와 너비. 실이 장 위까지 이어지도록 그림의 위쪽은 장 밖에 둔다 */
const whale = (s, x, y, w) => s.cutout('gallery-whale', x, y, w, { alt: ALT.whale });

// 1. 표지: 고래는 벽 앞에 떠 있고, 제목은 벽에 붙어 있다. 지느러미 끝이 글자 위로 내려온다
function cover(a) {
  const s = sheet(a), { H } = s, b = base(s), when = '2027년 학생 작품 전시회\n11월 8일부터 12일까지';
  room(s);
  if (s.mode === 'wide') {
    const high = H > 60;
    s.text('우리가 만든 것들', L - 0.7, b - (high ? 17.6 : 16.2), 95, 12.8, wall(LABEL));
    label(s, L, b - (high ? 23 : 17.4), 35, '달무리초등학교', when);
    bench(s, 81.5, 13); whale(s, 14, high ? -17 : -24, 86);
    return s.items;
  }
  const one = H < 112, tall = s.mode === 'tall', size = one ? 21 : 22.2, y = b - s.pick(0, one ? 51 : H < 130 ? 75 : 78, 88);
  s.text('우리가\n만든 것들', L - 1.2, y, 95, size, wall(LABEL, { lh: 1.12 }));
  if (one) label(s, L, y + 1.5, 41, '달무리초등학교', when); else label(s, L, b - s.pick(0, 5, 9), s.pick(0, 41, 52), '달무리초등학교', when);
  bench(s, tall ? 66 : 71, tall ? 30 : 24);
  // 몸통의 가운데가 제목 위의 빈 벽에 오게 매단다
  const w = 104, h = w / plateRatio('gallery-whale'); whale(s, -1, (one ? 28 : y * 0.56) - h * 0.64, w);
  return s.items;
}

// 2. 평면도: 방의 색이 뒤에 나올 벽의 색이다. 문 앞의 화살표는 실제로 도는 차례
const ROOMS = [['종이 방', '8점', BRICK, LABEL], ['흙 방', '7점', TEAL, LABEL], ['나무 방', '5점', MUSTARD, INK], ['천 방', '4점', PINK, INK]];
function plan(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', tall = s.mode === 'tall', t = s.pick(1, 1.3, 1.6), size = s.pick(3, 3.5, 4.4), big = s.pick(5, 6.8, 8.6);
  const top = s.pick(2.6, 3.4, 10), e = s.text('네 방을 차례로 돌아요', L - 0.5, top, 92, s.pick(7.2, 9.9, 9.9), wall(INK));
  if (wide) s.text('본관 1층\n빈 교실 네 칸', 70, 3.1, R - 70, 3, { color: INK, align: 'r', lh: 1.4 });
  else s.text('본관 1층 빈 교실 네 칸', 48, e + s.pick(2.4, size * 1.5 + 1.5, size * 1.5 + 4) - size * 1.45, R - 48, size, { color: INK, align: 'r' });
  const x = L, y = e + s.pick(2.4, size * 1.5 + 1.5, size * 1.5 + 4), w = R - L, h = H - y - s.pick(6, size * 1.4 + 4.5, size * 1.4 + 13);
  // 방 네 칸 [x, y, 너비, 높이]
  const lw = w * s.pick(0.385, 0.43), up = h * s.pick(0.45, 0.42), rx = x + lw + t * 2, rw = w - lw - t * 3, my = y + up + t * 2, mh = h - up - t * 3, half = (mh - t) / 2, cw = rw * 0.485;
  const at = wide ? [[x + t, y + t, lw, h - t * 2], [rx, y + t, rw, up], [rx + cw + t, my, rw - cw - t, mh], [rx, my, cw, mh]] : [[x + t, y + t, w - t * 2, up], [rx, my, rw, half], [rx, my + half + t, rw, half], [x + t, my, lw, mh]];
  s.rect(x, y, w, h, INK);
  ROOMS.forEach(([, , color], i) => s.rect(...at[i], color));
  // 문: 벽을 다음 방의 색으로 트고 화살표를 놓는다. [x, y, 너비, 높이, 색, 화살표 각도, 화살표 색]
  const [A, B, C, D] = at, g = s.pick(5.4, 7.5, 10), mark = s.pick(4.6, 6, 8), high = H > 60, low = !wide && H < 112;
  const doors = wide
    ? [[A[0] + A[2] - g - 2.5, y + h - t, g, t, BRICK, -90, LABEL], [A[0] + A[2], B[1] + B[3] - g - 1.4, t, g, TEAL, 0, LABEL], [C[0] + C[2] - g - 2, C[1] - t, g, t, MUSTARD, 90, LABEL], [D[0] + D[2], D[1] + D[3] - g - (high ? 8 : 0.3), t, g, PINK, 180, INK], [D[0] + 2.5, y + h - t, g, t, PINK, 90, INK]]
    : [[A[0] + 4, y, g, t, BRICK, 90, LABEL], [B[0] + B[2] - g - 3, B[1] - t, g, t, TEAL, 90, LABEL], [C[0] + 3, C[1] - t, g, t, MUSTARD, 90, LABEL], [D[0] + D[2], D[1] + D[3] - g - (low ? 0.4 : 3), t, g, PINK, 180, INK], [D[0] + 4, y + h - t, g, t, PINK, 90, INK]];
  for (const [dx, dy, dw, dh, color] of doors) s.rect(dx, dy, dw, dh, color);
  // 방마다 작품 하나
  const put = (id, X, Y, W, high, at0, alt) => s.photo(id, X, Y, W, high, { at: at0, deco: 'cut', alt });
  const wr = plateRatio('gallery-whale'), ww = wide ? A[2] - 1 : A[2] * (tall ? 0.76 : 0.70), wx = wide ? A[0] + 0.5 : A[0] + (A[2] - ww) * (tall ? 0.97 : 0.92), wh = Math.min(ww / wr, A[3] - 0.2); put('gallery-whale', wx, A[1], ww, wh, [0.5, wide ? 0 : 1], ALT.whale);
  const hr = plateRatio('gallery-hog'), hw = Math.min(B[2] * s.pick(0.62, 0.62, 0.54), (B[3] - s.pick(0.6, 1)) * s.pick(1.3, 1.12)), hh = Math.min(hw / hr, B[3] - 0.6); put('gallery-hog', B[0] + s.pick(19, B[2] - hw - (H < 112 ? 7.5 : 4), B[2] - hw - 5), B[1] + B[3] - hh, hw, hh, [0.5, 0], ALT.hog);
  const ew = low ? C[2] * 0.52 : Math.min(C[2] * s.pick(0.88, 0.98), (C[3] - big * s.pick(1.3, 1.05, 1.25)) * 1.44); s.cutout('gallery-elephant', C[0] + (C[2] - ew) * s.pick(0.92, low ? 0.98 : 0.5, 0.5), C[1] + C[3] - (ew / 1.444) * 0.94, ew, { alt: ALT.elephant });
  const cr = plateRatio('gallery-cloth'), cw2 = wide ? D[2] * 0.42 : low ? D[2] * 0.54 : Math.min(D[2] * 0.88, (D[3] - big * 1.3 - mark * 1.1) * cr); s.cutout('gallery-cloth', D[0] + (D[2] - cw2) * s.pick(0.97, low ? 0.96 : 0.5, 0.5), D[1], cw2, { alt: ALT.cloth });
  // 이름과 점수. 자리가 좁은 방은 점수를 이름 아래에 적고, 천 방은 키가 크면 조각보 아래에 이름을 둔다
  ROOMS.forEach(([name, many, , ink], i) => {
    const [X, Y, W, HH] = at[i], under = i < 2 ? !wide || i === 1 : wide || low, hang = i === 3 && !wide && !low, ds = size * 1.1;
    const ty = wide && !i ? Y + HH - big * 1.36 : hang ? Y + (cw2 / cr) * 0.95 : Y + s.pick(0.4, low ? 1.6 : 1.4, 2.4);
    s.text(name, X + 1.6, ty, W * 0.8, big, wall(ink));
    if (under) s.text(many, X + 1.9, ty + big * 1.2, 20, ds, { color: ink, bold: true });
    else s.text(many, i ? X + W - 12 : X + 1.6 + big * 3.35, ty + (big * 1.16 - ds * 1.3) / 2, 10.4, ds, { color: ink, bold: true, align: i ? 'r' : 'l' });
  });
  for (const [dx, dy, dw, dh, , rot, color] of doors) s.shape('arrow2', dx + dw / 2 - mark / 2 - (low && rot === 180 ? 1.4 : 0), dy + dh / 2 - mark * 0.2, mark, mark * 0.4, color, { rot });
  // 문 이름은 화살표 옆에 적는다
  const [In, , , , Out] = doors, ty = y + h + s.pick(0.9, 1.1, 1.6), ix = In[0] + g / 2, ox = Out[0] + g / 2, near = mark * 0.36;
  s.text('나가는 문', ox + near, ty, 30, size, { color: INK, bold: true });
  if (wide) s.text('들어오는 문', ix - near - 30, ty, 30, size, { color: INK, bold: true, align: 'r' }); else s.text('들어오는 문', ix + near, y - size * 1.45, 30, size, { color: INK, bold: true });
  return s.items;
}

// 3. 가까이: 한 걸음 다가서면 보이는 것. 큰 사진은 우리 반 작품을 가까이 찍은 것으로 바꾼다. 바탕은 벽돌 벽에 진 그늘의 색이라 사진과 또렷이 갈린다
function near(a) {
  const s = sheet(a), { H } = s, b = base(s), wide = s.mode === 'wide', words = '6학년 2반 22명\n신문지, 대나무, 풀\n길이 5미터';
  if (wide) {
    s.photo('gallery-near', 0, 0, 61, H, { at: [0.56, 0.42], alt: ALT.near });
    s.text('신문지\n삼백 장', 65.8, H > 60 ? 7 : 3.4, 34, 9.4, wall(LABEL));
    label(s, 66.5, H - L, R - 66.5, '고래가 온 날', words);
    return s.items;
  }
  const one = H < 112, tall = s.mode === 'tall', ph = s.pick(0, one ? 53 : H * 0.57, 87), size = s.pick(0, 14, 19.6);
  s.photo('gallery-near', 0, 0, 100, ph, { at: [0.5, one ? 0.36 : 0.45], alt: ALT.near });
  s.text('신문지\n삼백 장', L - 0.8, ph + s.pick(0, 3.4, 5), 80, size, wall(LABEL, { lh: 1.12 }));
  if (tall) label(s, L, H - 13, R - L, '고래가 온 날', '6학년 2반 22명, 길이 5미터\n신문지, 대나무, 풀'); else label(s, 53, H - 6, R - 53, '고래가 온 날', words);
  return s.items;
}

// 4. 흙 방: 만든 학생의 말을 벽 글자로. 이름표는 좌대 앞면에 붙인다
function clay(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', one = !wide && H < 112, size = s.pick(3, 3.5, 4.6);
  room(s);
  const w = s.pick(H > 60 ? 52 : 47, one ? 65 : H < 130 ? 64 : 70, 78), h = w / plateRatio('gallery-hog'), x = s.pick(51, 98 - w, 99 - w), y = wide ? H - h + (H > 60 ? 3 : 2) : H - h + s.pick(0, one ? 9 : 5, 6);
  s.text(one ? '연필을 꽂으니까\n고슴도치가 됐어요' : '연필을\n꽂으니까\n고슴도치가\n됐어요', L - 0.6, s.pick(H > 60 ? 6 : 3, one ? 4 : 4.6, 11), wide ? (H > 60 ? 57 : 50) : 95, s.pick(H > 60 ? 11 : 9.4, one ? 11.8 : H < 130 ? 12.6 : 14.4, 18.4), wall(LABEL, { lh: 1.13 }));
  s.cutout('gallery-hog', x, y, w, { alt: ALT.hog });
  const tx = x + w * 0.10, ty = y + h * 0.625, e = s.text('고슴도치 연필꽂이', tx, ty, w * 0.75, size * 1.1, { bold: true, color: INK, lh: 1.4 });
  s.text('5학년 1반 서지안\n도자기 흙, 유약', tx, e, w * 0.75, size, { color: INK, lh: 1.42 });
  return s.items;
}

// 5. 나무 방: 벽에는 처음 그린 그림, 바닥에는 완성한 것. 액자 안의 그림을 바꿀 수 있다
function wood(a) {
  const s = sheet(a), { H } = s, b = base(s), wide = s.mode === 'wide', words = '4학년 3반 윤도현\n합판, 나무 바퀴, 끈', title = '다리 넷을\n바퀴 넷으로';
  room(s);
  if (wide) {
    const high = H > 60;
    frame(s, 'gallery-sketch', L, high ? 7 : 4.4, 30, high ? 25 : 22.4, ALT.sketch);
    s.text(title, 46.5, high ? 6 : 3, 53, high ? 9.8 : 7.9, wall(INK, { lh: 1.14 }));
    label(s, L, b - 4, 27, '바퀴 달린 코끼리', words);
    s.cutout('gallery-elephant', high ? 35 : 36.5, H - (high ? 45 : 41.4), high ? 64 : 61, { alt: ALT.elephant });
    return s.items;
  }
  const one = H < 112, tall = s.mode === 'tall';
  if (tall) {
    s.text(title, L - 1, 10, 95, 18.4, wall(INK, { lh: 1.12 }));
    frame(s, 'gallery-sketch', L, 57, 41, 32, ALT.sketch); label(s, 48.7, 89, R - 48.7, '바퀴 달린 코끼리', words);
    s.cutout('gallery-elephant', 0.5, H - 73, 99, { alt: ALT.elephant }); return s.items;
  }
  const four = H < 130, size = one ? 8.8 : four ? 12.6 : 14.6, ty = one ? 4 : 4.6, top = one ? 5.5 : ty + size * 2.3 + 3, fw = one ? 42 : 44, fh = fw * 0.76;
  s.text(title, one ? 52 : L - 0.8, ty, 90, size, wall(INK, { lh: 1.12 }));
  frame(s, 'gallery-sketch', L, top, fw, fh, ALT.sketch); label(s, 52.8, top + fh + (one ? 7.4 : 0), R - 52.8, '바퀴 달린 코끼리', words);
  const w = one ? 88 : 94; s.cutout('gallery-elephant', one ? 8 : 4, H - w / 1.444 + (one ? 4 : 1.6), w, { alt: ALT.elephant });
  return s.items;
}

// 6. 천 방: 작품 목록. 목록도 커다란 이름표 한 장이다
const WORKS = [['작품', '만든 사람', '재료'], ['모시 조각보', '6학년 박다은', '모시'], ['헌 바지 가방', '5학년 정우진', '청바지'], ['짝짝이 인형', '3학년 최지우', '양말'], ['가을 산 이불', '4학년 이서윤', '이불보']];
function cloth(a) {
  const s = sheet(a), { H } = s, b = base(s), wide = s.mode === 'wide', looks = {};
  WORKS.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r ? {} : { bt: 0 }), ...(r === WORKS.length - 1 ? { bb: 0 } : {}), ...(r && !c ? { bold: true } : {}) }; }));
  const list = (x, y, w, h, size) => { lift(s, x, y, w, h); s.rect(x, y, w, h, LABEL); s.table(WORKS, x + 1.4, y + 1, w - 2.8, h - 2, { cols: [1.2, 1.42, 0.84], size, color: INK, lc: '#BFB29D', line: 0.16, align: 'l', looks }); };
  room(s);
  if (wide) {
    const high = H > 60, w = high ? 34 : 31.5; s.cutout('gallery-cloth', 4.4, high ? 0 : -1, w, { alt: ALT.cloth });
    s.text('바늘로 이은 네 점', 37.9, high ? 5.8 : 2.5, 60, 7.7, wall(INK)); const y = high ? 18.4 : 14.4; list(38.4, y, R - 38.4, b - 4 - y, 3); return s.items;
  }
  const one = H < 112, tall = s.mode === 'tall', w = s.pick(0, one ? 42 : H < 130 ? 50 : 56, 70), h = w / plateRatio('gallery-cloth'), x = tall ? 15 : 3.4; s.cutout('gallery-cloth', x, s.pick(0, -3, -1), w, { alt: ALT.cloth });
  if (tall) s.text('바늘로 이은 네 점', L - 0.6, h + 0.6, 94, 12.1, wall(INK)); else s.text('바늘로\n이은\n네 점', x + w + 2.6, s.pick(0, one ? 4 : 6), 50, s.pick(0, one ? 12.6 : H < 130 ? 13 : 12), wall(INK));
  const y = tall ? h + 18.6 : h - (one ? 3.5 : 1); list(L, y, R - L, b - s.pick(0, 4, 8) - y, s.pick(0, 3.7, 4.2)); return s.items;
}

// 7. 재료별 작품 수: 막대가 흰 좌대처럼 마루에 계단으로 선다. 가로 쪽에서는 낮은 좌대 위의 빈 벽에 모두 더한 수를 적는다
function count(a) {
  const s = sheet(a), { H } = s, b = base(s), wide = s.mode === 'wide', data = { kind: 'bar', labels: ['종이', '흙', '나무', '천'], series: [{ name: '작품 수', values: [8, 7, 5, 4] }], unit: '점', colors: [LABEL], color: LABEL }, words = '세 점에 한 점은\n종이 작품입니다.';
  room(s); s.rect(0, b, 100, H - b, INK, { op: 72 });      // 이 복도의 마루는 짙다. 막대 아래의 이름이 그 위에 놓인다
  if (wide) {
    const high = H > 60; s.chart(L - 1.6, high ? 6 : 3, 64.6, H - (high ? 7 : 3.6), data);
    s.text('24점', 41, high ? 5 : 2.2, R + 2.5 - 41, 20.4, wall(LABEL, { align: 'r' }));
    label(s, 67.5, b - 4, R - 67.5, '네 방을 합치면', words); return s.items;
  }
  const one = H < 112, tall = s.mode === 'tall'; s.text('24점', L - 2, s.pick(0, one ? 2.4 : 4.4, 8), 70, s.pick(0, one ? 21.6 : 27, 30), wall(LABEL));
  // 이름표는 낮은 막대 위의 빈 벽에 붙인다. 막대는 왼쪽에서 오른쪽으로 내려간다
  label(s, tall ? 50.5 : 53, tall ? 74 : one ? 27 : 62, s.pick(0, 41.5, 44), '네 방을 합치면', words);
  const y = tall ? 56 : one ? 32 : 44; s.chart(8, y, 84, H - y - (tall ? 8 : one ? 1 : 2), data); return s.items;
}

// 8. 관람 기록지: 전시실에서 가장 작던 이름표가 벽만큼 커지고, 이번에는 관람한 사람이 쓴다
const FIELDS = ['작품 이름', '만든 사람', '재료', '오래 본 곳', '하고 싶은 말'];
function blank(a) {
  const s = sheet(a), { H } = s, b = base(s), wide = s.mode === 'wide', size = s.pick(3, 3.6, 4.6), note = '12일까지 나가는 문 옆 상자에 넣어요.';
  room(s);
  const one = !wide && H < 112, x = s.pick(37, L), y = s.pick(H > 60 ? 7 : 4, one ? 30.6 : 37.6, 52), h = b - s.pick(4, one ? 4.6 : 8, 12) - y, w = R - x, pad = s.pick(3, 4, 5);
  s.text(wide ? '이번에는\n내가 쓰는\n이름표' : '이번에는\n내가 쓰는 이름표', L - 0.6, s.pick(H > 60 ? 6 : 3, one ? 2 : 5, 11), 95, s.pick(7.5, one ? 11.6 : 12.7, 12.7), wall(LABEL, { lh: 1.14 }));
  // 가로 쪽에서는 나무 방의 코끼리가 이름표 쪽으로 돌아서 있다
  if (wide) { const w = H > 60 ? 29 : 27, eh = w / plateRatio('gallery-elephant'); s.cutout('gallery-elephant', L - 1, b + 2.8 - eh * 0.94, w, { fx: true, alt: ALT.elephant }); } else bench(s, s.pick(0, 70, 62), s.pick(0, 24, 32));
  lift(s, x, y, w, h, 1.3); s.rect(x, y, w, h, LABEL);
  const low = y + h - pad * 0.7 - size * 1.4, step = (low - y - pad * 0.4) / 5.45;
  FIELDS.forEach((name, i) => { const ly = y + pad * 0.4 + step * (i + 1); s.text(name, x + pad, ly - size * 1.42, 26, size, { bold: true, color: INK, lh: 1.3 }); s.rule(x + pad + size * 6.2, ly, w - pad * 2 - size * 6.2, '#8C7C68', 0.2); });
  s.text(note, x + pad, low, w - pad * 1.4, size, { color: INK, lh: 1.4, fit: false });
  return s.items;
}

export const GALLERY = deck('gallery', '전시실 한 벽', '행사·연수', '학생 작품 전시회를 알리고 함께 관람할 때', '전시회 작품전 작품 미술 관람 감상 학예회 전시실 만들기 교실전시 이름표', [
  ['cover', '표지', BRICK, cover],
  ['plan', '전시실 평면도', LABEL, plan],
  ['near', '가까이 본 한 점', DEEP, near],
  ['clay', '만든 사람의 말', TEAL, clay],
  ['wood', '밑그림과 완성', MUSTARD, wood],
  ['cloth', '작품 목록', PINK, cloth],
  ['count', '재료별 작품 수', PLUM, count],
  ['label', '내가 쓰는 이름표', BRICK, blank],
]);
