// 새 기본 틀: 칸과 모눈으로 짠 두 벌.
//   벤토        크기가 다른 둥근 칸이 빈틈없이 맞물린다(한 학기 학급 살림 보고)
//   모눈 설계도  모눈 위에 치수선과 번호 표시로 그린 설계도(발명 프로젝트 계획)
import { sheet, family, HEAVY } from './kit.js';

// ---------- 벤토 ----------
const G = '#10352C', L = '#CDBBFF', O = '#FF8A3D', P = '#E7ECEF', W = '#FFFFFF';

/** 편집기가 받는 값(가운데는 높이의 0.1%, 크기는 0.1)에 맞춘 세로 자리. 맞닿는 조각 사이에 실금이 생기지 않는다. */
const settle = (H, from, to) => {
  let best = null;
  for (let i = -2; i <= 2; i++) {
    const h = Math.round((to - from + i / 10) * 10) / 10, y = (Math.round(((from + to) / 2 / H) * 1000) / 1000) * H - h / 2;
    const off = Math.max(Math.abs(y - from), Math.abs(y + h - to));
    if (!best || off < best.off) best = { y, h, off };
  }
  return best;
};
/** 장을 가로 12 · 세로 12 로 나눈 벤토 칸. at(칸, 줄, 가로 칸 수, 세로 줄 수) → 자리(오른쪽 r · 아래 b 까지) */
function bento(s) {
  const M = s.pick(4, 4, 4.5), gap = s.pick(1.4, 1.8, 2.2), uw = (100 - M * 2 + gap) / 12, uh = (s.H - M * 2 + gap) / 12;
  const at = (c, r, cs, rs) => { const x = Math.round((M + c * uw) * 5) / 5, w = Math.round((M + (c + cs) * uw - gap - x) * 5) / 5, { y, h } = settle(s.H, M + r * uh, M + (r + rs) * uh - gap); return { x, y, w, h, r: x + w, b: y + h }; };
  const round = s.pick(2.6, 3.4, 4.4);
  return { M, gap, round, pad: s.pick(2.6, 3.6, 4.6), at, cell: (spot, color, more) => { const q = at(...spot); s.tile(q.x, q.y, q.w, q.h, color, round, more); return q; } };
}
/** 아래 끝을 맞춰 놓는 글. max: 높이 한도(넘으면 글자를 줄인다). 돌려주는 값은 글의 위 끝 y */
function rise(s, text, x, bottom, w, wish, { max = Infinity, ...o } = {}) {
  const size = Math.min(wish, max / (text.split('\n').length * (o.lh || 1.3)));
  const h = s.tall(text, w, size, o);
  s.text(text, x, bottom - h, w, size, o);
  return bottom - h;
}

function bentoCover(a) {
  const s = sheet(a), k = bento(s), p = k.pad;
  const [A, B, C, D, E] = s.pick(
    [[0, 0, 6.6, 12], [6.6, 0, 3.3, 5.6], [9.9, 0, 2.1, 7.6], [6.6, 5.6, 3.3, 6.4], [9.9, 7.6, 2.1, 4.4]],
    [[0, 0, 8.2, 6.7], [0, 6.7, 5.2, 5.3], [8.2, 0, 3.8, 6.7], [5.2, 6.7, 6.8, 3.9], [5.2, 10.6, 6.8, 1.4]],
    [[0, 0, 12, 5.6], [0, 5.6, 12, 2.5], [0, 8.1, 4.9, 3.9], [4.9, 8.1, 7.1, 2.7], [4.9, 10.8, 7.1, 1.2]]);
  const small = s.pick(2.8, 3.4, 4.4);
  // 제목 칸
  let q = k.cell(A, G);
  const tag = s.pick(3, 3.6, 4.8), inside = q.h - p * 2;
  s.text('5학년 3반, 2027년 1학기', q.x + p, q.y + p, q.w - p * 2, tag, { color: L });
  const big = Math.min(s.pick(11, 17, 20), (inside - s.pick(6, 7, 8)) / 3.18);
  rise(s, '한 학기\n학급 살림\n보고', q.x + p - 0.4, q.b - p + big * 0.08, q.w - p * 2 + 0.8, big, { bold: true, color: W, lh: 1.06 });
  // 함께 지낸 사람
  q = k.cell(B, O);
  let top = rise(s, s.pick('함께 지냈어요', '3월부터\n함께 지냈어요', '3월부터 함께 지냈어요'), q.x + p, q.b - p, q.w - p * 2, small, { color: G });
  rise(s, '24명', q.x + p - 0.4, top - 0.2, q.w - p * 2, s.pick(10, 13, 17), { bold: true, color: G, lh: 1.05 });
  // 화분
  q = k.cell(C, L);
  const icon = s.pick(10.4, 20, 24);
  s.art('tb:plant-2', q.x + p - icon * 0.08, q.y + p, icon, G);
  rise(s, '화분\n6개', q.x + p, q.b - p + 0.4, q.w - p * 2, s.pick(4.6, 6.6, 8), { bold: true, color: G, lh: 1.15 });
  // 달마다 읽은 책
  q = k.cell(D, W);
  s.text('달마다 읽은 책', q.x + p, q.y + p - 0.3, q.w - p * 2, small, { bold: true, color: G });
  const books = [48, 61, 74, 82, 47], step = (q.w - p * 2) / 5, bar = step * 0.78, name = s.pick(2.6, 3, 3.8);
  const base = q.b - p - name * 1.3 - 0.4, room = base - (q.y + p + small * 1.3 + s.pick(1, 1, 2));
  books.forEach((v, i) => {
    const h = (room * v) / 82, x = q.x + p + i * step + (step - bar) / 2;
    s.tile(x, base - h, bar, h, i === 3 ? O : L, s.pick(0.7, 0.9, 1.2));
    if (step > name * 1.9 || i === 0 || i === 3) s.text(`${i + 3}월`, x + bar / 2 - 5, base + 0.4, 10, name, { color: G, align: 'c' });
  });
  // 회의
  q = k.cell(E, G);
  const meet = Math.min(s.pick(4.6, 6.6, 8), q.h * 0.62);
  if (s.mode === 'wide') rise(s, '회의\n14번', q.x + p, q.b - p + 0.4, q.w - p * 2, meet, { bold: true, color: L, lh: 1.15 });
  else s.text('회의 14번', q.x + p, q.y + (q.h - meet * 1.15) / 2, q.w - p * 2, meet, { bold: true, color: L, lh: 1.15 });
  return s.items;
}

function bentoNumbers(a) {
  const s = sheet(a), k = bento(s), p = k.pad, small = s.pick(3, 3.5, 4.6);
  const [A, B, C, D, E] = s.pick(
    [[0, 0, 5.6, 6.7], [5.6, 0, 6.4, 6.7], [0, 6.7, 3.1, 5.3], [3.1, 6.7, 5.5, 5.3], [8.6, 6.7, 3.4, 5.3]],
    [[0, 0, 7.4, 4], [0, 4, 12, 4.5], [7.4, 0, 4.6, 4], [0, 8.5, 7.4, 3.5], [7.4, 8.5, 4.6, 3.5]],
    [[0, 0, 12, 3.7], [0, 6.1, 12, 3.7], [0, 3.7, 5.2, 2.4], [0, 9.8, 12, 2.2], [5.2, 3.7, 6.8, 2.4]]);
  // 읽은 책: 가장 큰 숫자
  let q = k.cell(A, L);
  s.text('1학기에 함께 읽은 책', q.x + p, q.y + p, q.w - p * 2, small, { bold: true, color: G });
  const huge = Math.min(s.pick(18, 24, 30), q.h - p * 2 - small * 1.25), wide = huge * 1.86;
  rise(s, '312', q.x + p - huge * 0.05, q.b - p + huge * 0.08, Math.min(wide, q.w - p), huge, { bold: true, color: G, lh: 1 });
  rise(s, '권', q.x + p + wide * 0.96, q.b - p - huge * 0.02, 12, huge * 0.32, { bold: true, color: G, lh: 1 });
  // 달마다 읽은 책: 숫자까지 멀리서 읽히게 막대와 글을 따로 둔다
  q = k.cell(B, W);
  s.text('6월에 가장 많이 읽었어요', q.x + p, q.y + p, q.w - p * 2, small, { bold: true, color: G });
  const under = q.y + p + small * 1.3 + s.pick(1, 0.8, 1.6), mark = s.pick(3, 3.6, 4.6), base = q.b - p - mark * 1.3 + 0.6, step = (q.w - p * 2 + 1.2) / 5;
  [48, 61, 74, 82, 47].forEach((v, i) => {
    const bar = step - 1.2, left = q.x + p + i * step, h = ((base - under - mark * 1.25) * v) / 82;
    s.tile(left, base - h, bar, h, i === 3 ? O : L, s.pick(0.9, 1.2, 1.4));
    s.text(`${v}권`, left - 1, base - h - mark * 1.25, bar + 2, mark, { bold: true, color: G, align: 'c', lh: 1.2 });
    s.text(`${i + 3}월`, left - 1, base + 0.3, bar + 2, mark, { color: G, align: 'c' });
  });
  // 회의 · 급식
  const count = (spot, color, number, text) => {
    const t = k.cell(spot, color), y = rise(s, text, t.x + p, t.b - p, t.w - p * 2, small, { color: G, lh: 1.25 });
    rise(s, number, t.x + p - 0.3, y - 0.2, t.w - p * 2, s.pick(7.4, 9.4, 11), { bold: true, color: G, lh: 1.05 });
  };
  count(C, O, '14번', '학급 회의를\n열었어요');
  count(E, P, '38일', '급식을 남기지\n않았어요');
  // 학급비
  q = k.cell(D, W);
  s.text('학급비 18,400원이 남았어요', q.x + p, q.y + p, q.w - p * 2, small, { bold: true, color: G });
  const parts = [['책 52,000', 52, G], ['놀이 49,600', 49.6, L], ['남음', 18.4, O]], full = q.w - p * 2, name = s.pick(2.6, 2.8, 3.6);
  const barTop = q.y + p + small * 1.3 + s.pick(1.2, 1.4, 1.8), barH = q.b - p - name * 1.3 - 0.5 - barTop;
  let x = q.x + p;
  for (const [label, won, color] of parts) {
    const w = (full * won) / 120;
    s.tile(x, barTop, w - 0.5, barH, color, 0.9);
    if (won < 30) s.text(label, q.r - p - 10.5, q.b - p - name * 1.3, 10, name, { color: G, align: 'r' });
    else s.text(label, x, q.b - p - name * 1.3, w - 0.3, name, { color: G });
    x += w;
  }
  return s.items;
}

/** 학급비 장부: 달마다 산 것과 남은 돈이 앞 장의 18,400원으로 이어진다 */
function bentoBudget(a) {
  const s = sheet(a), k = bento(s), p = k.pad, small = s.pick(3, 3.6, 4.6);
  const [T, B, C] = s.pick(
    [[4.5, 0, 7.5, 12], [0, 0, 4.5, 4.4], [0, 4.4, 4.5, 7.6]],
    [[0, 0, 12, 7.7], [0, 7.7, 4.7, 4.3], [4.7, 7.7, 7.3, 4.3]],
    [[0, 1.7, 12, 7.5], [0, 0, 12, 1.7], [0, 9.2, 12, 2.8]]);
  // 장부
  let q = k.cell(T, P);
  const title = s.pick(5.4, 7.4, 8.6), top = s.text('학급비를 이렇게 썼어요', q.x + p, q.y + p - 0.6, q.w - p * 2, title, { bold: true, color: G, lh: 1.15 }) + s.pick(1.4, 2, 3);
  const lines = [['달', '산 것', '쓴 돈', '남은 돈'], ['3월', '동화책 3권', '33,000', '87,000'], ['4월', '공기와 딱지', '12,600', '74,400'], ['5월', '보드게임 2개', '37,000', '37,400'], ['6월', '만화책 2권', '19,000', '18,400']];
  const looks = {};
  lines.forEach((row, r) => row.forEach((_, c) => { looks[`${r}:${c}`] = { bt: 0, bl: 0, br: 0, bb: r === 4 ? 0 : r ? 1 : 2.5, ...(c > 1 ? { align: 'r' } : {}), ...(r && c === 3 ? { bold: true } : {}), ...(r === 4 && c === 3 ? { bgc: O } : {}) }; }));
  const side = s.pick(1.3, p * 0.6, p * 0.6);
  s.table(lines, q.x + side, top, q.w - side * 2, q.b - p * 0.7 - top, { cols: s.pick([1.2, 3.2, 1.95, 2.1], [1.1, 2.9, 1.8, 1.9], [1.2, 2.9, 1.9, 1.9]), size: s.pick(2.9, 4, 4.4), color: G, lc: G, line: 0.16, align: 'l', hr: true, hbg: P, looks });
  // 처음과 끝
  q = k.cell(B, L);
  if (s.mode === 'tall') s.text('12만 원으로 시작해서', q.x + p, q.y + (q.h - 7.4 * 1.2) / 2, q.w - p * 2, 7.4, { bold: true, color: G, lh: 1.2 });
  else {
    const y = rise(s, '3월에 받은 학급비', q.x + p, q.b - p, q.w - p * 2, small, { color: G });
    rise(s, '12만 원', q.x + p - 0.3, y - 0.2, q.w - p * 2, s.pick(8, 8.4), { bold: true, color: G, lh: 1.1 });
  }
  q = k.cell(C, O);
  const y = rise(s, s.pick('쓸 곳은 2학기 첫\n회의에서 정해요', '남은 돈은 2학기 첫 회의에서\n쓸 곳을 정해요'), q.x + p, q.b - p, q.w - p * 2, small, { color: G });
  rise(s, s.pick('18,400원\n남음', '18,400원'), q.x + p - 0.4, y - s.pick(1, 2, 2.4), q.w - p * 2 + 0.6, s.pick(8, 11.4, 15), { bold: true, color: G, lh: 1.06 });
  return s.items;
}

/** 회의에서 정한 약속 하나를 크게. 스물네 칸이 찬성과 반대를 보여 준다(칸의 색만 바꾸면 된다). */
function bentoPromise(a) {
  const s = sheet(a), k = bento(s), p = k.pad, small = s.pick(3, 3.7, 4.7);
  const [A, B, C] = s.pick(
    [[0, 0, 7.5, 12], [7.5, 0, 4.5, 7], [7.5, 7, 4.5, 5]],
    [[0, 0, 12, 7], [0, 7, 7, 5], [7, 7, 5, 5]],
    [[0, 0, 12, 6.2], [0, 6.2, 12, 3.6], [0, 9.8, 12, 2.2]]);
  let q = k.cell(A, G);
  s.text('5월 12일, 여덟째 학급 회의', q.x + p, q.y + p, q.w - p * 2, small, { color: L });
  const y = rise(s, '한 달에 9번이던 지각이\n6월에는 4번으로 줄었어요', q.x + p, q.b - p, q.w - p * 2, small, { color: W, lh: 1.35 });
  // 약속은 두 색: 상황은 흰색, 건네는 말은 주황
  const from = q.y + p + small * 1.3, room = y - from, w = q.w - p * 2, one = Math.min(s.pick(8, 11, 12), room * 0.19), two = Math.min(s.pick(12, 18.6, 18.6), room * 0.44);
  const at = from + (room - one * 1.2 - two * 1.15) / 2;
  s.text('늦게 온 친구에게는', q.x + p - 0.3, at, w, one, { bold: true, color: W, lh: 1.2 });
  s.text('“잘 왔어”', q.x + p - two * 0.12, at + one * 1.2, w + two * 0.12, two, { bold: true, color: O, lh: 1.15, fit: false });
  // 표결 칸
  q = k.cell(B, W);
  const cols = s.pick(6, 6, 8), rows = 24 / cols, gx = s.pick(1, 1.4, 1.6), bw = (q.w - p * 2 + gx) / cols, bh = (q.h - p * 2 + gx) / rows;
  for (let i = 0; i < 24; i++) s.tile(q.x + p + (i % cols) * bw, q.y + p + Math.floor(i / cols) * bh, bw - gx, bh - gx, i < 21 ? G : L, s.pick(1, 1.4, 1.7));
  q = k.cell(C, L);
  const vote = s.pick(8, 11, 11);
  if (s.mode === 'tall') {
    s.text('찬성\n21명', q.x + p, q.y + (q.h - vote * 2.2) / 2, 30, vote, { bold: true, color: G, lh: 1.1 });
    s.text('반대한 3명의 걱정도\n회의록에 적었어요', q.x + p + 32, q.y + (q.h - small * 2.7) / 2, q.w - p * 2 - 32, small, { color: G, lh: 1.35 });
  } else {
    const low = rise(s, '반대한 3명의 걱정도\n회의록에 적었어요', q.x + p, q.b - p, q.w - p * 2, small, { color: G });
    rise(s, s.pick('찬성 21명', '찬성\n21명'), q.x + p - 0.3, low - 0.3, q.w - p * 2, s.pick(6.2, 10), { bold: true, color: G, lh: 1.1 });
  }
  return s.items;
}

/** 서로 맞물린 ㄱ 자 칸 둘. 안쪽 모서리를 먼저 둥글게 깎아 두고 칸을 덮는다. 칸마다 한 묶음이라 함께 옮겨진다. */
function hooks(s, k, back, pairs) {
  const R = k.round;
  for (const { color, corner: [x, y, d], g } of pairs) {
    s.rect(d > 0 ? x - 0.3 : x - R, d > 0 ? y - 0.3 : y - R, R + 0.3, R + 0.3, color, { g });
    s.dot(x + d * R, y + d * R, R * 2, back, { g });
  }
  // 세로로 긴 칸은 끝을 가로로 긴 칸 속에 한 줄 숨겨, 두 칸의 바깥 선이 어긋나 보이지 않게 한다.
  const [{ color: c1, g: n1, spots: [bar, post] }, { color: c2, g: n2, spots: [pole, base] }] = pairs;
  k.cell(bar, c1, { g: n1 }); k.cell([post[0], post[1] + 1, post[2], post[3] - 1], c1, { g: n1 });
  k.cell([pole[0], pole[1], pole[2], pole[3] - 1], c2, { g: n2 }); k.cell(base, c2, { g: n2 });
}

function bentoReview(a) {
  const s = sheet(a), k = bento(s), p = k.pad, body = s.pick(3.2, 3.8, 4.8), size = s.pick(9.5, 12, 18);
  const wide = s.mode === 'wide', short = !wide && s.H < 112;
  // 초록 칸과 흰 칸이 갈고리처럼 물린다
  const [g1, g2, w1, w2] = wide
    ? [[0, 0, 7, 4.6], [0, 0, 5.4, 12], [7, 0, 5, 12], [5.4, 4.6, 6.6, 7.4]]
    : short ? [[0, 0, 12, 3], [0, 0, 7.6, 5.6], [7.6, 3, 4.4, 9], [0, 5.6, 12, 6.4]]
      : [[0, 0, 12, 3.6], [0, 0, 7.6, 6.2], [7.6, 3.6, 4.4, 8.4], [0, 6.2, 12, 5.8]];
  const a1 = k.at(...g1), a2 = k.at(...g2), b1 = k.at(...w1), b2 = k.at(...w2);
  hooks(s, k, L, [{ color: G, spots: [g1, g2], corner: [a2.r, a1.b, 1], g: 'gleft' }, { color: W, spots: [w1, w2], corner: [b1.x, b2.y, -1], g: 'gright' }]);
  s.text('잘된 일', a1.x + p - 0.4, a1.y + p - size * 0.1, a1.w - p * 2, size, { bold: true, color: W, lh: 1.1 });
  const good = short ? [['tb:book', '아침 책 읽기 92일'], ['tb:plant-2', '화분 6개 모두 살리기'], ['tb:heart-handshake', '급식 당번 서로 돕기']]
    : [['tb:book', '아침 책 읽기를\n92일 이어 갔어요'], ['tb:plant-2', '화분 6개를\n모두 살렸어요'], ['tb:heart-handshake', '급식 당번을 서로\n도와주었어요']];
  const change = [['회의가 길어졌어요', '20분 안에 마쳐요'], ['학급 문고가 어질러졌어요', '금요일마다 정리해요']];
  const first = a1.y + p + size * (wide ? 1.42 : 1.25), tall = body * 1.35 * (short ? 1 : 2), step = (a2.b - p - first - tall) / 2, m = body * (short ? 1.35 : 1.7);
  good.forEach(([icon, text], i) => {
    const y = first + step * i, x = a2.x + p + m + body * 0.6;
    s.art(icon, a2.x + p, y + (tall - m) / 2, m, O);
    s.text(text, x, y, a2.r - p * 0.5 - x, body, { color: W, lh: 1.35 });
  });
  if (!wide) { const n = Math.min(b1.w - p * 2, b2.y - b1.y - p); s.art('tb:refresh', b1.r - p - n, b1.y + p, n, O); }
  const tx = wide ? b1.x : b2.x;
  s.text('바꿀 일', tx + p - 0.4, (wide ? b1.y : b2.y) + p - size * 0.1, (wide ? b1.w : b2.w) - p * 2, size, { bold: true, color: G, lh: 1.1 });
  const from = wide ? b2.y + p : b2.y + p + size * (short ? 1.15 : 1.3), each = (b2.b - p - from) / 2, now = s.pick(5, short ? 5.6 : 6.4, 8.6);
  change.forEach(([was, will], i) => {
    const y = from + each * i + (i ? s.pick(1, 1.4, 2) : 0);
    s.text(was, b2.x + p, y, b2.w - p * 2, body, { color: G });
    s.text(will, b2.x + p - 0.2, y + body * 1.35, b2.w - p * 2, now, { bold: true, color: G, lh: 1.2 });
  });
  return s.items;
}

/** 24명이 고른 2학기 일: 차트가 가장 큰 칸을 차지한다 */
function bentoVote(a) {
  const s = sheet(a), k = bento(s), p = k.pad;
  const [A, B, C] = s.pick(
    [[0, 0, 8.2, 2.7], [8.2, 0, 3.8, 2.7], [0, 2.7, 12, 9.3]],
    [[0, 0, 7.8, 3.8], [7.8, 0, 4.2, 3.8], [0, 3.8, 12, 8.2]],
    [[0, 0, 12, 3], [0, 9.7, 12, 2.3], [0, 3, 12, 6.7]]);
  let q = k.cell(A, G);
  const text = s.pick('2학기에 하고 싶은 일', '2학기에\n하고 싶은 일'), size = s.pick(6.8, 9, 13), rows = text.split('\n').length;
  s.text(text, q.x + p, q.y + (q.h - size * rows * 1.15) / 2, q.w - p * 2, size, { bold: true, color: W, lh: 1.15 });
  q = k.cell(B, O);
  const big = s.pick(4.4, 5.2, 8.6), note = s.pick(2.8, 3.7, 4.6), high = big * 1.1 + note * 1.3, y = q.y + (q.h - high) / 2;
  s.text('운동회 1등', q.x + p, y, q.w - p * 2, big, { bold: true, color: G, lh: 1.1 });
  s.text('24명 가운데 9명', q.x + p, y + big * 1.1, q.w - p * 2, note, { color: G });
  q = k.cell(C, W);
  s.chart(q.x + 0.8, q.y + 0.6, q.w - 1.6, q.h - 1.2, { kind: 'hbar', labels: ['운동회 준비', '문고 채우기', '화분 늘리기', '장기 자랑'], series: [{ name: '고른 사람', values: [9, 7, 5, 3] }], palette: 'mono', unit: '명', color: G });
  return s.items;
}

/** 해 보기: 값이 비쌀수록 큰 칸. 남은 학급비로 살 것을 고른다(딱 맞는 답이 두 가지). */
function bentoShop(a) {
  const s = sheet(a), k = bento(s), p = k.pad, small = s.pick(3.1, 3.8, 4.8);
  const [T, ...spots] = s.pick(
    [[0, 0, 5.1, 12], [5.1, 0, 6.9, 4.7], [5.1, 4.7, 3.5, 7.3], [8.6, 4.7, 3.4, 3.2], [8.6, 7.9, 3.4, 2.2], [8.6, 10.1, 3.4, 1.9]],
    [[0, 0, 12, 4.2], [0, 4.2, 6.7, 4.7], [6.7, 4.2, 5.3, 4.7], [0, 8.9, 5, 3.1], [5, 8.9, 3.8, 3.1], [8.8, 8.9, 3.2, 3.1]],
    [[0, 0, 12, 3.9], [0, 3.9, 12, 2.9], [0, 6.8, 6.6, 3], [6.6, 6.8, 5.4, 3], [0, 9.8, 6.6, 2.2], [6.6, 9.8, 5.4, 2.2]]);
  const t = k.at(...T), size = s.pick(6.6, s.H < 112 ? 8.2 : 11.6, 13.6);
  const head = s.text('18,400원으로\n무엇을 살까요?', t.x, t.y + s.pick(1, 0, 1), t.w - s.pick(1.4, 0, 0), size, { bold: true, color: W, lh: 1.14 });
  if (s.mode === 'wide') {
    s.text('옆 사람과 2분 동안\n골라 보세요', t.x, head + 2.4, t.w - p, 3.8, { color: L, lh: 1.35 });
    rise(s, '같은 것은 하나만 사요.\n남는 돈 없이 고르는\n방법이 두 가지 있어요.', t.x, t.b - 0.6, t.w - 1.4, 3.4, { color: W, lh: 1.4 });
  } else s.text('옆 사람과 2분 동안, 같은 것은 하나만!\n남는 돈 없이 고르는 방법이 두 가지 있어요.', t.x, head + s.pick(0, s.H < 112 ? 0.6 : 1.2, 2.4), t.w, small, { color: L, lh: 1.4 });
  const goods = [['보드게임', '14,000원', O, 'tb:dice'], ['동화책', '11,000원', L, 'tb:book'], ['배드민턴공', '6,000원', W, ''], ['화분 흙', '4,400원', P, ''], ['색종이', '3,000원', O, '']];
  goods.forEach(([name, won, color, icon], i) => {
    const q = k.cell(spots[i], color), in1 = i < 2 ? p : p * 0.75, w = q.w - in1 * 2;
    if (s.mode === 'wide' && i > 2) {     // 납작한 칸은 한 줄로
      s.text(`${name} ${won}`, q.x + in1, q.y + (q.h - 3.1 * 1.3) / 2, w, 3.1, { bold: true, color: G });
      return;
    }
    const price = i === 0 ? s.pick(8, 9.2, 13) : i === 1 ? s.pick(4.4, 7.4, 8.8) : s.pick(4.6, 5.6, 7);
    const top = rise(s, won, q.x + in1 - 0.2, q.b - in1 + 0.4, w, price, { bold: true, color: G, lh: 1.1 });
    rise(s, name, q.x + in1, top, w, small, { color: G });
    if (icon) { const m = Math.min(i ? s.pick(10, 13, 11) : s.pick(11, 13, 14), (i || s.mode === 'even' ? top - small * 1.3 - q.y - in1 - 0.4 : 99)); if (m > 5) s.art(icon, q.r - in1 - m, q.y + in1, m, G); }
  });
  return s.items;
}

function bentoPlan(a) {
  const s = sheet(a), k = bento(s), p = k.pad, body = s.pick(3.2, 3.8, 5);
  const [T, ...spots] = s.pick(
    [[0, 0, 5.5, 4.6], [0, 4.6, 5.5, 7.4], [5.5, 0, 3.2, 12], [8.7, 0, 3.3, 6.3], [8.7, 6.3, 3.3, 5.7]],
    [[0, 0, 7.4, 3.6], [0, 3.6, 7.4, 4.6], [7.4, 0, 4.6, 8.2], [0, 8.2, 5.2, 3.8], [5.2, 8.2, 6.8, 3.8]],
    [[0, 0, 12, 2.4], [0, 2.4, 12, 3.4], [0, 5.8, 5.4, 6.2], [5.4, 5.8, 6.6, 3.4], [5.4, 9.2, 6.6, 2.8]]);
  const t = k.at(...T);
  s.text('2학기에는\n이렇게 해요', t.x, t.y + s.pick(1, 1, 0.5), t.w - p, s.pick(7.6, 9.4, 13), { bold: true, color: G, lh: 1.12 });
  const months = [['9월', '자리와 당번을\n새로 정해요', G, W, L, 'tb:users-group'], ['10월', '운동회를\n준비해요', W, G, G, 'tb:speakerphone'], ['11월', '학급 문고를\n새로 채워요', L, G, G, 'tb:books'], ['12월', '한 해 살림을\n돌아봐요', P, G, G, 'tb:clipboard-check']];
  months.forEach(([month, text, color, ink, strong, icon], i) => {
    const q = k.cell(spots[i], color), w = q.w - p * 2;
    const top = rise(s, text, q.x + p, q.b - p, w, body, { color: ink, lh: 1.3 });
    rise(s, month, q.x + p - 0.3, top, w, i === 0 ? s.pick(15, 17, 24) : s.pick(7.4, 10.5, 14), { bold: true, color: strong, lh: 1.08 });
    const room = top - q.y, m = i === 1 ? s.pick(16, 24, 28) : i === 0 ? s.pick(9, 12, 18) : 0;
    if (i === 1 && room > m) s.art(icon, q.x + p - m * 0.08, q.y + p, m, O);
    if (i === 0) s.art(icon, q.r - p - m, q.y + p, m, O);
  });
  return s.items;
}

// ---------- 모눈 설계도 ----------
const C = '#0B3BD1', S = '#EAF1FF', Y = '#FFE14D', M0 = 6.25;

/** 모눈 바탕: 빈 표 하나라 한 번에 지우거나 색을 바꿀 수 있다. 실수로 끌리지 않게 잠가 둔다. */
function paper(s, lc, op, { cols, rows } = {}) {
  const c = cols || Array(s.pick(16, 16, 8)).fill(1), r = rows || Array(Math.round(s.H / (100 / c.length))).fill(1);
  s.table(r.map(() => c.map(() => '')), 0, 0, 100, s.H, { cols: c, rows: r, size: 2.6, line: 0.1, lc, op, lock: true });
}
/** 가는 선: 칸 하나짜리 표에서 필요한 변만 그린다. 치수 글은 그 칸에 적는다. sides: 't' 'r' 'b' 'l' */
function hair(s, x, y, w, h, color, sides, text = '', more = {}) {
  const side = (k) => (sides.includes(k) ? 1 : 0);
  s.table([[text]], x, y, w, h, { size: 2.6, line: 0.16, lc: color, color, looks: { '0:0': { bt: side('t'), br: side('r'), bb: side('b'), bl: side('l') } }, ...more });
}
/** 번호 표시와 부품으로 내려가는 선 */
function mark(s, n, x, y, down, d, fill, ink, line) {
  hair(s, x, y + d / 2, 4, down - d / 2, line, 'l');
  s.dot(x, y, d, fill);
  s.text(String(n), x - 5, y - d * 0.62 * 0.68, 10, d * 0.62, { bold: true, color: ink, align: 'c', lh: 1.36 });
}
const CAR = { long: 18, high: 7 };       // 청소차의 크기(cm). k 는 1cm 의 길이
/** 옆에서 본 지우개 가루 청소차. (x, y) 는 몸통의 왼쪽 위 */
function car(s, x, y, k, ink, back) {
  const line = Math.max(0.5, k * 0.13);
  s.tile(x, y, 18 * k, 5 * k, back, k * 1.1, { line, lc: ink });
  s.rect(x + 4.2 * k, y + 0.9 * k, 5 * k, 1.8 * k, Y);
  s.tile(x + 10.4 * k, y + 0.9 * k, 3 * k, 1.8 * k, back, k * 0.3, { line, lc: ink });
  s.shape('badge', x + 0.5 * k, y + 3.4 * k, 3.6 * k, 3.6 * k, back, { line, lc: ink });
  s.dot(x + 2.3 * k, y + 5.2 * k, Math.max(2, 0.8 * k), ink);
  for (const at of [7.6, 14.9]) {
    s.dot(x + at * k, y + 5 * k, 4 * k, back, { line, lc: ink });
    s.dot(x + at * k, y + 5 * k, 1.3 * k, ink);
  }
}
const PARTS = [['솔', 2.3, 5.2], ['가루 통', 6.7, 0.9], ['모터', 11.9, 0.9], ['바퀴', 14.9, 5]];

function planCover(a) {
  const s = sheet(a), wide = s.mode === 'wide', top = s.pick(5, 6, 9);
  paper(s, W, 20);
  const short = !wide && s.H < 115, k = s.pick(2.25, short ? 3.9 : 4.1, 3.9), x = wide ? 43.75 : M0 + 0.4, ground = s.H - s.pick(9, 12, 18), y = ground - CAR.high * k;
  const d = s.pick(4.2, 5.6, 6.6), name = s.pick(2.8, 3.6, 4.6), from = y - s.pick(6.4, 7.4, 11);
  // 큰 제목
  const side = s.mode === 'even' && !short;   // 이름과 날짜를 제목 옆에 두는 모양
  const room = wide ? ground - 2.4 : from - d / 2 - name * 1.4 - top - s.pick(0, short ? 6.4 : 3, 14), w = wide ? 42 : side ? 64 : 87.5;
  const three = Math.min(w / 2.9, room / 3.09), two = Math.min(w / 5, room / 2.06), stack = wide || three > two;
  const size = Math.min(29, stack ? three : two);
  s.text(stack ? '지우개\n가루\n청소차' : '지우개 가루\n청소차', M0, wide ? ground - size * 2.86 : top + s.pick(0, short ? 5.6 : 0, 9), w + 1, size, { font: HEAVY, color: W, lh: 1.03, fit: false });
  if (side) s.text('3모둠 발명 계획\n2027년 4월 5일부터\n5월 21일까지', M0 * 10, top + size * 0.08, 90 - M0 * 9, 3.4, { color: W, lh: 1.4 });
  else s.text(wide ? '3모둠 발명 계획\n2027년 4월 5일부터 5월 21일까지' : '3모둠 발명 계획, 2027년 4월', wide ? x : M0, top + s.pick(0.6, 0, 0), 87.5 - (wide ? x - M0 : 0), s.pick(3, 3.6, 4.8), { color: W, lh: 1.45 });
  // 설계도
  hair(s, 0, ground, 100, 2, W, 't');
  car(s, x, y, k, W, C);
  PARTS.forEach(([text, at, deep], i) => {
    mark(s, i + 1, x + at * k, from, y + deep * k - from, d, i === 1 ? Y : W, C, W);
    s.text(text, x + at * k - 8, from - d / 2 - name * 1.4, 16, name, { color: W, align: 'c' });
  });
  const label = s.pick(2.8, 3.4, 4.4);
  hair(s, x, ground, 18 * k, s.pick(5.8, 7.4, 9.6), W, 'lbr', '18cm', { size: label });
  hair(s, x + 18 * k, y, 100 - M0 - x - 18 * k, 7 * k, W, 'trb', '7cm', { size: label });
  return s.items;
}

/** 왜 만드나: 하루 동안 모은 가루를 차트로 */
function planWhy(a) {
  const s = sheet(a), top = s.pick(4, 5, 8), size = s.pick(3, 3.7, 4.8);
  paper(s, '#8BABF6', 55);
  const head = s.text(s.pick('가루가 하루에 21g', '가루가\n하루에 21g'), M0 - 0.2, top, s.pick(53, 87.5), s.pick(8.2, 14, 19), { font: HEAVY, color: C, lh: 1.08, fit: false });
  const under = s.mode === 'wide' ? s.text('24명 책상에서 모은\n지우개 가루예요', 64, top + 0.7, 29.75, size, { color: C, lh: 1.4 })
    : s.text('미술 시간에 가장 많이 나왔어요.\n3월 30일, 24명 책상에서 모아 쟀어요.', M0, head + s.pick(0, 1.4, 2.6), 87.5, size, { color: C, lh: 1.4 });
  const y = Math.max(head, under) + s.pick(1.8, 3, 5), h = s.H - y - s.pick(3.6, M0, 10);
  s.rect(M0, y, 87.5, h, W, { line: 0.4, lc: C });
  s.chart(M0 + 0.8, y + 0.8, 85.9, h - 1.6, { kind: 'bar', labels: ['국어', '수학', '체육', '사회', '미술'], series: [{ name: '지우개 가루', values: [3, 7, 0, 2, 9] }], palette: 'basic', unit: 'g', color: C });
  return s.items;
}

/** 옆을 잘라 크게 본 그림: 차의 앞쪽은 장 밖으로 나간다 */
function planInside(a) {
  const s = sheet(a), wide = s.mode === 'wide', short = !wide && s.H < 115, top = s.pick(4, 5, 8), line = s.pick(0.5, 0.6, 0.7);
  paper(s, W, 20);
  const head = s.text(s.pick('가루가 모이는 길', short ? '가루가 모이는 길' : '가루가\n모이는 길'), M0 - 0.2, top, 87.5, s.pick(9.4, short ? 12 : 15, 20), { font: HEAVY, color: W, lh: 1.06 });
  const size = s.pick(3, 3.9, 4.9), foot = wide ? 11.6 : size * s.pick(0, short ? 6.9 : 8.4, 10.4) + 5;
  const ground = s.H - foot, y = head + s.pick(2.4, 4, 8), D = ground - y, d = Math.min(D * 0.56, s.pick(17, 26, 29)), bx = s.pick(17, 20, 21);
  hair(s, 0, ground, 100, 2, W, 't', '', { line: 0.3 });
  // 몸통과 부품
  const body = D - d * 0.42;
  s.tile(bx - d * 0.36, y, 110 - bx + d * 0.36, body, C, 4, { line, lc: W });
  const pot = { x: bx + d / 2 + s.pick(6, 4, 4), y: y + body * 0.32, w: s.pick(24, 24, 23), h: body * 0.5 }, box = { x: s.pick(68, 73, 73), w: s.pick(18, 20, 20) };
  s.rect(pot.x, pot.y, pot.w, pot.h, Y);
  s.tile(box.x, y + body * 0.18, box.w, body * 0.42, C, 1.4, { line, lc: W });
  const wheel = Math.min(d * 0.86, body * 0.62);
  s.dot(box.x + box.w / 2, ground - wheel / 2, wheel, C, { line, lc: W });
  s.dot(box.x + box.w / 2, ground - wheel / 2, wheel * 0.32, W);
  s.shape('badge', bx - d / 2, ground - d, d, d, C, { line, lc: W });
  s.shape('cycle', bx - d * 0.24, ground - d * 0.74, d * 0.48, d * 0.48, W);
  // 가루: 바닥에서 솔을 타고 넘어 통으로
  const cy = ground - d / 2, R = d / 2 + s.pick(1.6, 2.2, 2.4), dust = s.pick(2, 2.2, 2.4);
  [[1.6, ground - dust * 0.6], [4.8, ground - dust * 0.6], [pot.x + 3, pot.y - dust * 1.2], [pot.x + 7, pot.y - dust * 0.8]].forEach(([x, v]) => s.dot(x, v, dust, Y));
  [198, 228, 256, 284, 312].forEach((deg) => s.dot(bx + R * Math.cos((deg * Math.PI) / 180), cy + R * Math.sin((deg * Math.PI) / 180), dust, Y));
  s.dot((bx + R * 0.67 + pot.x + 3) / 2, (cy - R * 0.74 + pot.y - dust * 1.2) / 2 - dust, dust, Y);
  // 이름은 부품 안에
  s.text('가루 통', pot.x, pot.y + pot.h / 2 - size * 0.65, pot.w, size, { bold: true, color: C, align: 'c' });
  s.text('모터', box.x, y + body * 0.39 - size * 0.65, box.w, size, { bold: true, color: W, align: 'c' });
  const notes = ['솔이 돌며 가루를\n쓸어 올려요', '솔을 넘은 가루가\n통에 떨어져요', '모터 하나로 솔과\n바퀴를 돌려요'], m = s.pick(4.4, 6, 7.4);
  notes.forEach((text, i) => {
    if (wide) {
      const x = [M0, 37, 68][i];
      s.dot(x + m / 2, ground + 2.2 + m / 2, m, i === 1 ? Y : W);
      s.text(String(i + 1), x, ground + 2.2 + m / 2 - 1.95, m, 3, { bold: true, color: C, align: 'c' });
      s.text(text, x + m + 1.2, ground + 1.9, 27 - m, size, { color: W, lh: 1.3 });
    } else {
      const step = (foot - 5) / 3, v = ground + 2.4 + step * i + step / 2;
      s.dot(M0 + m / 2, v, m, i === 1 ? Y : W);
      s.text(String(i + 1), M0, v - m * 0.4, m, m * 0.62, { bold: true, color: C, align: 'c' });
      s.text(text.replace('\n', ' '), M0 + m + 2.4, v - size * 0.65, 85 - m, size, { color: W });
    }
  });
  return s.items;
}

function planSteps(a) {
  const s = sheet(a), wide = s.mode === 'wide', top = s.pick(4, 5, 8), title = s.pick(10, 13, 17);
  paper(s, '#9CB7F6', 55);
  const head = s.text('만드는 순서', M0 - 0.2, top, 87.5, title, { font: HEAVY, color: C, lh: 1.1 });
  const steps = [['책상을\n살펴봐요', W, C], ['그림을\n그려요', W, C], ['상자로\n만들어요', W, C], ['가루가\n모이나요?', Y, C], ['친구에게\n보여 줘요', C, W]];
  if (wide) {
    // 상자와 마름모를 모눈에 맞춘다: 상자는 두 칸, 마름모는 세 칸 반, 사이는 반 칸(마지막만 한 칸)
    const v = s.H / Math.round(s.H / M0), r = s.H > 60 ? 4 : 3, y = v * r, tall = v * 4, mid = y + tall / 2, box = M0 * 2, dia = M0 * 3.5, xs = [1, 3.5, 6, 8.5, 13].map((c) => c * M0);
    const back = xs[1] + box / 2, turn = xs[3] + dia / 2, foot = v * (r + 5);
    hair(s, back, y + tall, turn - back, foot - y - tall, C, 'lbr', '아니요, 그림부터 고쳐요', { size: 2.9, line: 0.4 });
    s.shape('tri', back - 1.3, y + tall + 0.3, 2.6, 2.4, C);
    let n = 0;
    steps.forEach(([text, fill, ink], i) => {
      const left = xs[i], w = i === 3 ? dia : box, next = xs[i + 1];
      if (i === 3) {
        s.shape('diamond', left, y - v / 2, dia, tall + v, fill, { line: 0.4, lc: C });
        s.text(text, left + 2, mid - 4.2, dia - 4, 3.2, { bold: true, color: ink, align: 'c' });
      } else {
        s.rect(left, y, box, tall, fill, { line: 0.4, lc: C });
        s.text(String(++n), left + 1.1, y + 1, 10, 11, { font: HEAVY, color: ink, lh: 1.05 });
        s.text(text, left + 1.2, y + tall - 8.6, box - 1.3, 2.8, { color: ink });
      }
      if (i < 4) s.shape('arrow2', left + w + 0.4, mid - 1.1, next - left - w - 0.8, 2.2, C);
      if (i === 3) s.text('네', left + w, mid - 5.8, next - left - w, 3.2, { bold: true, color: C, align: 'c' });
    });
    return s.items;
  }
  const area = s.H - head - s.pick(0, 4, 7) - top - 1, gap = area * 0.065, dia = area * 0.26, box = (area - gap * 4 - dia) / 4, w = s.pick(0, 60, 62), size = s.pick(0, 4, 5);
  let y = head + s.pick(0, 4, 7), n = 0;
  const ys = steps.map((_, i) => { const at = y; y += (i === 3 ? dia : box) + gap; return at; });
  const back = ys[1] + box / 2;
  hair(s, M0 + w - 1.4, back, 88.9 - w, ys[3] + dia / 2 - back, C, 'trb', '아니요,\n그림부터\n고쳐요', { size: s.pick(0, 3.6, 4.4), line: 0.5 });
  s.shape('tri', M0 + w + 0.2, back - 1.5, 3, 3, C, { rot: -90 });
  steps.forEach(([text, fill, ink], i) => {
    if (i === 3) {
      s.shape('diamond', M0, ys[i], w, dia, fill, { line: 0.5, lc: C });
      s.text(text, M0 + 12, ys[i] + dia / 2 - size * 1.3, w - 24, size, { bold: true, color: ink, align: 'c' });
      const yes = Math.min(size, gap * 0.7); s.text('네', M0 + w / 2 + 2, ys[i] + dia + gap / 2 - yes * 0.65, 10, yes, { bold: true, color: C });
    } else {
      const num = Math.min(box * 0.8, s.pick(0, 11, 15));
      s.rect(M0, ys[i], w, box, fill, { line: 0.5, lc: C });
      s.text(String(++n), M0 + 3, ys[i] + (box - num * 1.05) / 2 + num * 0.05, 10, num, { font: HEAVY, color: ink, lh: 1.05 });
      const words = box > size * 3.2 ? text : text.replace('\n', ' '), rows = words.split('\n').length;
      s.text(words, M0 + 17, ys[i] + (box - rows * size * 1.3) / 2, w - 19, size, { color: ink });
    }
    if (i < 4) { const l = gap - 0.8, h = s.pick(0, 3, 4); s.shape('arrow2', M0 + w / 2 - l / 2, ys[i] + (i === 3 ? dia : box) + gap / 2 - h / 2, l, h, C, { rot: 90 }); }
  });
  return s.items;
}

function planWeeks(a) {
  const s = sheet(a), wide = s.mode === 'wide', titleH = s.pick(14, 22, 33), dayH = s.pick(9.6, 12, 17), foot = s.pick(2.4, 5, 9), week = 12.5;
  const rowH = (s.H - titleH - dayH - foot) / 6, first = titleH + dayH;
  paper(s, '#8BABF6', 55, { cols: [1, 2, 2, 2, 2, 2, 2, 2, 1], rows: [titleH, dayH, ...Array(6).fill(rowH), foot] });
  s.text('일곱 주 일정', M0 - 0.2, s.pick(3, 5, 8), 87.5, s.pick(9, 13, 17), { font: HEAVY, color: C, lh: 1.1 });
  const day = s.pick(3, 3.6, 4.8), month = s.pick(3.6, 4.6, 6), dayY = titleH + dayH - day * 1.3 - 0.6;
  s.text('4월', M0 + 0.6, dayY - month * 1.2, 12, month, { bold: true, color: C, lh: 1.2 });
  s.text('5월', M0 + week * 4 + 0.6, dayY - month * 1.2, 12, month, { bold: true, color: C, lh: 1.2 });
  ['5일', '12일', '19일', '26일', '3일', '10일', '17일'].forEach((text, i) => s.text(text, M0 + week * i + 0.6, dayY, week - 0.8, day, { color: C }));
  const tasks = [['책상 살펴보기', 0, 2, '모두'], ['설계도 그리기', 1, 3, '하린'], ['몸통 만들기', 2, 5, '도윤, 지호'], ['모터 달기', 3, 5, '서아'], ['시험하기', 4, 6, '모두'], ['발표', 6, 7, '모두', Y, C]];
  tasks.forEach(([name, from, to, who, fill = C, ink = W], i) => {
    const x = M0 + week * from, y = first + rowH * i, inset = rowH * 0.09, w = week * (to - from);
    s.rect(x, y + inset, w, rowH - inset * 2, fill);
    const size = s.pick(3.3, s.H < 115 ? 3.4 : 4.2, 5), text = rowH < size * 3.05 ? name : name.replace(' ', '\n'), rows = text.split('\n').length;
    s.text(text, x + 1.6, y + (rowH - rows * size * 1.25) / 2 - size * 0.06, w - 2.4, size, { bold: true, color: ink, lh: 1.25 });
    const note = s.pick(2.8, 3.4, 4.4), late = to > 6;
    s.text(who, late ? x - 26.2 : x + w + 1.2, y + (rowH - note * 1.3) / 2, late ? 25 : Math.min(22, 99.8 - x - w - 1.2), note, { color: C, align: late ? 'r' : 'l' });
  });
  return s.items;
}

/** 시험: 위에서 본 책상과 기록표(시험하는 날 숫자를 적는다) */
function planTest(a) {
  const s = sheet(a), wide = s.mode === 'wide', short = !wide && s.H < 115, top = s.pick(4.6, 5, 8), size = s.pick(3, 3.7, 4.7);
  paper(s, W, 20);
  let head = s.text(s.pick('8g 모으면 합격', '8g 모으면 합격', '8g 모으면\n합격'), M0 - 0.2, top, s.pick(56, 87.5), s.pick(9.4, 13, 19), { font: HEAVY, color: W, lh: 1.08 });
  if (wide) s.text('가루 10g을 뿌리고\n세 번 오가며 모아요', 64, top + 0.9, 29.75, size, { color: W, lh: 1.4 });
  else if (!short) head = s.text('가루 10g을 뿌리고 세 번 오가며 모아요', M0, head + s.pick(0, 0.6, 2.4), 87.5, size, { color: W });
  // 책상 60 × 40cm
  const dim = s.pick(5.2, 6.4, 9), side = s.pick(12.4, 14.2, 18), x = wide ? 46.75 : M0, k = wide ? (93.75 - x - side) / 60 : Math.min((87.5 - side) / 60, short ? 0.78 : 9), w = 60 * k, h = 40 * k, first = head + s.pick(6, 0), y = wide ? (first + s.H - M0 - h - dim) / 2 : head + s.pick(0, short ? 3.4 : 4, 7);
  s.rect(x, y, w, h, C, { line: 0.5, lc: W });
  if (short) s.text('가루 10g을\n뿌리고 세 번\n오가며 모아요', x + w + side + 2.8, y - 0.6, 93.75 - x - w - side - 2.8, size, { color: W, lh: 1.4 });   // 정사각형은 책상 옆 빈 자리에
  hair(s, x, y + h, w, dim, W, 'lbr', '60cm', { size });
  hair(s, x + w, y, side, h, W, 'trb', '40cm', { size });
  // 세 번 오가는 길
  const lane = h / 3, l = x + 9 * k, r = x + 54 * k, thin = Math.max(0.5, k * 0.7);
  [0, 1, 2].forEach((i) => s.shape('dash', i ? l : l + 6 * k, y + lane * (i + 0.5) - thin / 2, i ? r - l : r - l - 6 * k, thin, W));
  hair(s, r - 4, y + lane * 0.5, 4, lane, W, 'r', '', { line: thin }); hair(s, l, y + lane * 1.5, 4, lane, W, 'l', '', { line: thin });
  s.shape('tri', r - k, y + lane * 2.5 - 2 * k, 4 * k, 4 * k, W, { rot: 90 });
  // 가루와 위에서 본 차
  [[26, 11], [38, 4], [47, 13], [15, 17], [30, 23], [43, 27], [20, 30], [34, 37]].forEach(([u, v], i) => s.dot(x + u * k, y + v * k, Math.max(2, (i % 3 ? 2 : 3) * k), Y));
  s.tile(x + 2.5 * k, y + lane * 0.5 - 4 * k, 15 * k, 8 * k, W, 1.6 * k);
  s.rect(x + 6.5 * k, y + lane * 0.5 - 2.4 * k, 5 * k, 4.8 * k, Y);
  // 기록표
  const looks = {}, lines = [['날짜', '모은 양', '합격'], ['5월 4일', '       g', ''], ['5월 7일', '       g', ''], ['5월 11일', '       g', '']];
  lines.forEach((row, i) => row.forEach((_, c) => { looks[`${i}:${c}`] = i ? { bgc: C, ...(c === 1 ? { align: 'r' } : {}) } : { color: C }; }));
  const ty = wide ? y : y + h + dim + s.pick(0, 2.6, 6), room = wide ? h + dim : s.H - ty - s.pick(0, 5, 10);
  s.table(lines, M0, ty, wide ? 38 : 87.5, room, { cols: [1.5, 1.35, 0.95], size, color: W, lc: W, line: 0.2, align: 'l', hr: true, hbg: W, looks });
  return s.items;
}

/** 해 보기: 모눈종이에 바퀴만 그려 두고, 나머지는 듣는 사람이 그린다 */
function planDraw(a) {
  const s = sheet(a), wide = s.mode === 'wide', short = !wide && s.H < 115, top = s.pick(4.4, 5, 8), size = s.pick(3.2, 3.9, 5);
  const head = s.text(s.pick('내 청소차를 그려 보세요', '내 청소차를\n그려 보세요'), M0 - 0.2, top, s.pick(73, 87.5), s.pick(8.2, short ? 11.4 : 14.6, 17), { font: HEAVY, color: C, lh: 1.08, fit: false });
  const asks = ['무엇을 치울까요?', '솔은 어디에 달까요?', '크기는 몇 cm일까요?'], dim = s.pick(5.4, 7, 9), side = dim * 1.8;
  const x = M0, y = head + s.pick(2.4, 3, 6), list = wide ? 0 : size * s.pick(0, 5.2, 6.4), w = wide ? 56 : 87.5 - side, h = s.H - y - dim - s.pick(4, 4, 9) - list;
  const cols = 14, rows = Math.max(4, Math.round(h / (w / cols))), looks = {};
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) looks[`${r}:${c}`] = { bgc: W };
  s.table(Array.from({ length: rows }, () => Array(cols).fill('')), x, y, w, h, { size: 2.6, line: 0.12, lc: '#8BABF6', looks });
  hair(s, x, y, w, h, C, 'trbl', '', { line: 0.5 });
  const d = Math.min(w * 0.17, h * 0.34);
  for (const at of [0.27, 0.73]) { s.dot(x + w * at, y + h - d / 2, d, W, { line: 0.6, lc: C }); s.dot(x + w * at, y + h - d / 2, d * 0.3, C); }
  hair(s, x, y + h, w, dim, C, 'lbr', '가로          cm', { size });
  hair(s, x + w, y, side, h, C, 'trb', '높이\n\ncm', { size });
  const from = wide ? y : y + h + dim + s.pick(0, 3, 4), step = size * s.pick(0, 1.55, 1.85), tx = wide ? 75.6 : M0;
  if (wide) {
    s.text('5분', 79.75, top, 14, 8.2, { font: HEAVY, color: C, align: 'r', lh: 1.08 });
    ['무엇을\n치울까요?', '솔은 어디에\n달까요?', '크기는\n몇 cm일까요?'].forEach((text, i) => s.text(text, tx, from + i * ((h + dim - size * 2.6) / 2), 20, size, { bold: true, color: C }));
  } else {
    asks.forEach((text, i) => s.text(text, tx, from + step * i, 58, size, { bold: true, color: C }));
    s.text('5분', 64, from - size * 0.2, 29.9, size * 3.4, { font: HEAVY, color: C, align: 'r', lh: 1.1 });
  }
  return s.items;
}

function planRoles(a) {
  const s = sheet(a), wide = s.mode === 'wide', top = s.pick(5, 5, 8), size = s.pick(3, 3.8, 4.8);
  paper(s, '#9CB7F6', 55);
  const head = s.text(wide ? '역할과\n준비물' : '역할과 준비물', M0 - 0.2, top, s.pick(38, 87.5), s.pick(11.4, 13, 15), { font: HEAVY, color: C, lh: 1.06 });
  const tall = s.pick(s.H - M0 * 2, s.H * 0.45, s.H * 0.47), x = s.pick(M0 * 7, M0), y = s.H - M0 - tall;
  const k = wide ? 1.86 : Math.min(4.7, (y - head - s.pick(0, 13, 24)) / 7), cx = M0 + 0.4, d = s.pick(3.8, 5, 6.4);
  const cy = wide ? s.H - M0 - 7 * k : y - s.pick(0, 4, 8) - 7 * k;
  car(s, cx, cy, k, C, W);
  PARTS.forEach(([, at, deep], i) => mark(s, i + 1, cx + at * k, cy - s.pick(5, 5, 7), deep * k + s.pick(5, 5, 7), d, C, W, C));
  if (!wide && k < 3.2) s.text('번호를 보고\n맡은 부품을\n찾아요', cx + 18 * k + 4, cy, 90 - cx - 18 * k, size, { color: C });
  const lines = [['부품', '누가', '준비물'], ['1 솔', '하린', '칫솔 2개'], ['2 가루 통', '도윤', '우유갑, 테이프'], ['3 모터', '서아', '모터, 건전지'], ['4 바퀴', '지호', '병뚜껑 4개']];
  const looks = {};
  lines.forEach((row, r) => row.forEach((_, c) => { looks[`${r}:${c}`] = r ? { bgc: r === 2 && c === 0 ? Y : W, ...(c ? {} : { bold: true }) } : { color: W }; }));
  s.table(lines, x, y, 100 - M0 - x, tall, { cols: [1.7, 1.15, 2.5], size, color: C, lc: C, line: 0.2, align: 'l', hr: true, hbg: C, looks });
  return s.items;
}

export const GRID = [
  ...family('bento', '벤토', '한 학기 결과나 여러 소식을 한눈에 보여 줄 때', [
    ['cover', '표지', P, bentoCover],
    ['numbers', '숫자로 보기', G, bentoNumbers],
    ['budget', '학급비 쓴 곳', W, bentoBudget],
    ['promise', '회의에서 정한 약속', O, bentoPromise],
    ['review', '잘된 일과 바꿀 일', L, bentoReview],
    ['vote', '하고 싶은 일 차트', P, bentoVote],
    ['shop', '해 보기: 학급비로 고르기', G, bentoShop],
    ['plan', '다음 학기 계획', O, bentoPlan],
  ]),
  ...family('blueprint', '모눈 설계도', '만들기나 발명, 탐구 계획을 차근차근 보여 줄 때', [
    ['cover', '표지', C, planCover],
    ['why', '왜 만드나 차트', W, planWhy],
    ['inside', '속 들여다보기', C, planInside],
    ['steps', '만드는 순서', S, planSteps],
    ['test', '시험 방법과 기록표', C, planTest],
    ['weeks', '일정', W, planWeeks],
    ['draw', '해 보기: 직접 그리기', Y, planDraw],
    ['roles', '역할과 준비물', S, planRoles],
  ]),
];
