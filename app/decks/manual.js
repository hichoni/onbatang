// 말 없는 설명서: 달걀을 지키는 상자를 만드는 순서(5학년 과학, 2027년 11월 9일 화요일에 만들고 16일 화요일에 떨어뜨린다).
// 옅은 종이에 비스듬히 내려다본 선 그림. 주황은 한 쪽에 하나, 지금 볼 것(끼울 조각, 가장 높은 기둥)에만 쓴다. 마지막 쪽은 다 되어서 장 전체가 주황이다.
// 순서가 있는 세 쪽은 왼쪽 위의 아주 큰 숫자, 한 문장, 그림 하나로 짠다. 왼쪽 기준선 5, 둘째 기준선 36, 오른쪽 끝 95. 글꼴은 프리텐다드 하나.
import { sheet, deck } from './kit.js';

const PAPER = '#F1EEE6', GREY = '#D8D4C9', WHITE = '#FFFFFF', INK = '#161616', NOW = '#FF6A13';
const L = 5, M = 36, R = 95;
const big = (s, text, x, y, w, size, more) => s.text(text, x, y, w, size, { font: 'pretendard', bold: true, color: INK, lh: 1.1, fit: false, ...more });
const say = (s, text, x, y, w, size, more) => s.text(text, x, y, w, size, { font: 'pretendard', color: INK, lh: 1.42, fit: false, ...more });
/** 두 점을 잇는 선 */
const link = (s, x1, y1, x2, y2, thick = 0.3, color = INK) => { const long = Math.hypot(x2 - x1, y2 - y1); s.rect((x1 + x2) / 2 - long / 2, (y1 + y2) / 2 - thick / 2, long, thick, color, { rot: Math.round(Math.atan2(y2 - y1, x2 - x1) * 1800 / Math.PI) / 10 }); };
/** 차례 숫자. 글자의 왼쪽 끝을 기준선에 맞춘다 */
const step = (s, n, y = 0) => big(s, String(n), L - [0, 1.4, 1.2, 1.2][n], y, 30, 30, { lh: 1 });

// 1. 표지: 부품이 왼쪽 아래에서 오른쪽 위로 떠 있다
const COVER = '왼쪽 아래부터 뚜껑, 스펀지, 주황색 달걀, 스펀지, 상자가 점선을 따라 한 줄로 떠 있는 조립 그림';
function cover(a) {
  const s = sheet(a), H = s.H;
  if (s.mode === 'tall') {
    s.cutout('manual-tower', 0, H - 119, 100, { alt: '상자 위에 스펀지, 주황색 달걀, 스펀지, 뚜껑이 차례로 떠 있는 조립 그림' });
    big(s, '달걀을\n지키는\n상자', L - 0.8, 7, 60, 19);
    say(s, '5학년 4반\n과학 시간\n11월 9일\n화요일', L, H - 34, 30, 4, { bold: true });
    return s.items;
  }
  const w = s.pick(100, H < 112 ? 100 : H < 130 ? 122 : 134);
  s.cutout('manual-cover', (100 - w) * 0.24, H - w * 0.5625, w, { alt: COVER });
  big(s, '달걀을 지키는\n상자', L - 0.5, s.pick(H < 60 ? 3 : 5, 5), 92, s.pick(H < 60 ? 10.4 : 12, 16));
  const when = '5학년 4반 과학 시간\n2027년 11월 9일 화요일';
  if (w > 100) say(s, when, L, 43, 60, 4.2, { bold: true }); else say(s, when, R - 40, H - 11.2, 40, 3.1, { bold: true, align: 'r' });
  return s.items;
}

// 2. 지난해 기록: 상자 하나가 1미터. 표의 칸과 상자 기둥의 가운데가 맞는다
const LAST = [['1모둠', '신문지', 2], ['2모둠', '휴지', 1], ['3모둠', '솜', 2], ['4모둠', '빨대', 3], ['5모둠', '스펀지', 5], ['6모둠', '뽁뽁이', 4]];
/** 상자 기둥: 그림의 위에서부터 m 층만 자른다. 맨 아래 상자는 바닥 선에서 끝난다 */
const PILE_TOP = 0.945, PILE_STEP = 0.591;            // 맨 위 층과 그 아래 한 층의 높이(기둥 너비의 배수)
function pile(s, m, cx, ground, w, what) {
  const id = m === 5 ? 'manual-pile-now' : 'manual-pile', whole = m === 5 ? 3.55 : 2.96, h = PILE_TOP + PILE_STEP * (m - 1);
  s.photo(id, cx - w / 2, ground - h * w, w, h * w, { at: [0.5, h / 2 / whole], deco: 'cut', alt: `${what}를 넣은 상자를 ${m}층으로 쌓은 기둥` });
}
function lastYear(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', head = wide ? 15 : 0, each = (90 - head) / 6, w = wide ? (H < 60 ? 9.7 : 11) : 13;
  const size = wide ? 3.1 : 3.4, high = size * 1.95 * 3, tableY = H - (H < 60 ? 3 : 6) - high;
  const words = '지난해 스펀지\n상자가 버틴\n높이입니다.', hero = wide ? (H < 60 ? 17 : 22) : H < 112 ? 26 : 30, t = wide ? (H < 60 ? 3.6 : 4) : H < 112 ? 5 : H < 160 ? 7 : 8;
  big(s, '5 m', L - hero * 0.05, wide ? (H < 60 ? 0.6 : 3) : 2, 70, hero, { lh: 1 });
  say(s, words, wide ? L + hero * 1.8 : L, wide ? (H < 60 ? 3.4 : 7) : hero + 5, 60, t, { bold: true, lh: 1.38 });
  LAST.forEach(([, what, m], i) => pile(s, m, L + head + each * (i + 0.5), tableY, w, what));
  if (wide) say(s, '상자 하나가\n1 m', L, tableY - 8.8, 16, size, { bold: true, lh: 1.3 });
  else say(s, '상자 하나가 1 m', R - 30, 6, 30, 3.5, { bold: true, align: 'r' });
  const lines = [LAST.map((r) => r[0]), LAST.map((r) => r[1]), LAST.map((r) => `${r[2]} m`)];
  if (wide) lines.forEach((l, i) => l.unshift(['지난해', '넣은 것', '버틴 높이'][i]));
  const hot = wide ? 5 : 4, looks = Object.fromEntries(lines[2].map((_, c) => [`2:${c}`, { bold: true }]));
  for (const r of [0, 1, 2]) looks[`${r}:${hot}`] = { bgc: NOW, bold: true };
  s.table(lines, L, tableY, 90, high, { cols: wide ? [head, ...LAST.map(() => each)] : LAST.map(() => 1), size, looks, color: INK, lc: INK, line: 0.25, font: 'pretendard', align: 'c' });
  return s.items;
}

// 3. 준비물: 펼친 비닐 위에 모두 올려 둔 모습. 이름은 가로로 긴 장에서 양옆 두 줄로, 다른 장에서 아래 한 줄로 서고 잇는 선은 모두 곧다
const PARTS = '펼친 네모 비닐 위에 상자, 뚜껑, 스펀지 두 개, 달걀, 테이프, 실 네 줄을 올려 둔 그림';
function parts(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', tall = s.mode === 'tall', one = !wide && H < 112;
  const w = wide ? 72 : tall ? 124 : 100, h = w * 0.65625, x0 = wide ? 14 : (100 - w) / 2, y0 = wide ? (H < 60 ? 3.8 : 14) : one ? 17 : tall ? 58 : H < 130 ? 36 : 44;
  const X = (u) => x0 + u * w, Y = (v) => y0 + v * h;
  s.cutout('manual-parts', x0, y0, w, { alt: PARTS });
  big(s, '모둠마다\n이만큼', L - 0.4, wide ? 3.6 : 5, 60, wide ? 6.6 : one ? 9.4 : 14);
  const t = wide ? 5.7 : one ? 6.4 : tall ? 7.4 : 6.8, small = wide ? 3 : t * 0.52;
  const name = (count, what, x, y, width, more) => { big(s, count, x, y, width, t, { lh: 1, ...more }); say(s, what, x, y + t * 0.97, width, small, { bold: true, lh: 1.25, ...more }); };
  if (wide) {
    const side = (count, what, y, u, right) => { const cy = Y(y), x = right ? 86.4 : L; name(count, what, x, cy - t * 0.52, 14); if (right) link(s, X(u), cy, x - 1.4, cy); else link(s, x + t * 1.55, cy, X(u), cy); };
    side('1개', '뚜껑', 0.41, 0.205); side('1개', '달걀', 0.645, 0.33); side('1개', '테이프', 0.885, 0.455);
    side('1개', '상자', 0.135, 0.61, true); side('2개', '스펀지', 0.39, 0.818, true); side('4줄', '실', 0.6645, 0.766, true); side('1장', '비닐', 0.885, 0.585, true);
    return s.items;
  }
  const low = Y(0.98) + 3.4, mid = { align: 'c' }, foot = (count, what, u, v) => { name(count, what, X(u) - 9, low, 18, mid); link(s, X(u), Y(v), X(u), low - 0.8); };
  foot('1개', '뚜껑', tall ? 0.2 : 0.18, 0.535); foot('1개', '달걀', 0.35, 0.705); foot('1개', '테이프', 0.475, 0.885); foot('4줄', '실', 0.64, 0.762); foot('1장', '비닐', tall ? 0.81 : 0.85, 0.64);
  const up = Y(0.13) - t * 0.52, bx = X(0.625) + 2.4; name('1개', '상자', bx, up, 14); link(s, X(0.61), Y(0.13), bx - 0.8, Y(0.13));
  name('2개', '스펀지', X(tall ? 0.805 : 0.82) - 9, up, 18, mid); link(s, X(tall ? 0.805 : 0.82), up + t * 1.75, X(tall ? 0.805 : 0.82), Y(0.39));
  return s.items;
}

// 4. 첫째 순서
function first(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', y = s.pick(H < 60 ? 0 : H - 64, H < 112 ? 38 : 42, 62);
  s.photo('manual-step1', wide ? M : 0, y, wide ? 100 - M : 100, H - y, { at: [wide ? 0.52 : 0.47, s.pick(0.42, 0.3)], alt: '구멍 뚫린 주황색 스펀지가 열린 상자 위에 떠 있고 점선이 상자 바닥으로 이어지는 그림' });
  step(s, 1, s.pick(H < 60 ? 2 : 5, 4));
  if (wide) say(s, '스펀지 하나를\n상자 바닥에\n깝니다.', L, H < 60 ? 36 : 42, 30, 4.4, { bold: true, lh: 1.32 });
  else if (s.mode === 'even') say(s, '스펀지 하나를\n상자 바닥에 깝니다.', 31, 10, 64, 6, { bold: true, lh: 1.35 });
  else say(s, '스펀지 하나를\n상자 바닥에 깝니다.', L, 38, 90, 7, { bold: true, lh: 1.35 });
  const w = wide ? (H < 60 ? 13 : 11.5) : 18, nx = R - w, ny = wide ? 4 : s.mode === 'even' ? y + 3 : 7;              // 필요한 부품과 개수
  s.rect(nx, ny, w, w * 1.16, WHITE, { line: 0.45, lc: INK }); s.cutout('manual-pad', nx + w * 0.1, ny + w * 0.08, w * 0.8, { alt: '필요한 부품 스펀지' });
  big(s, '1개', nx, ny + w * 0.79, w, w * 0.28, { align: 'c' });
  return s.items;
}

// 5. 둘째 순서: 동그라미 안에서 자른 모습을 크게 본다
function second(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide';
  const d = s.pick(H < 60 ? 50 : 58, H < 112 ? 56 : H < 130 ? 72 : 84, 92), cx = wide ? R - d / 2 : 97 - d / 2, cy = wide ? H / 2 : H - 3 - d / 2;
  const pw = wide ? 13 : s.mode === 'even' ? 20 : 24, px = wide ? 26 : s.mode === 'even' ? L : 68, py = wide ? 4 : s.mode === 'even' ? (H < 112 ? 62 : 44) : 38, ox = px + pw * 0.47, oy = py + pw * 1.32 * 0.7, r = pw * 0.24;
  step(s, 2, s.pick(H < 60 ? 2 : 5, 4));
  s.photo('manual-sit', cx - d / 2, cy - d / 2, d, d, { mask: 'circle', alt: '반으로 자른 상자 속에서 달걀이 스펀지의 구멍 위에 서 있는 그림' });
  s.ring(cx, cy, d, INK, 0.6);
  s.cutout('manual-peek', px, py, pw, { alt: '스펀지를 깐 상자 위에 달걀이 떠 있는 작은 전체 그림' });
  s.ring(ox, oy, r * 2, INK, 0.45);
  const far = Math.hypot(cx - ox, cy - oy), base = Math.atan2(cy - oy, cx - ox), open = Math.acos((r - d / 2) / far);
  for (const k of [-1, 1]) { const t = base + k * open; link(s, ox + r * Math.cos(t), oy + r * Math.sin(t), cx + (d / 2) * Math.cos(t), cy + (d / 2) * Math.sin(t)); }
  if (wide) say(s, '달걀을 구멍 위에\n세웁니다. 상자 벽에\n닿지 않아야 합니다.', L, H < 60 ? 36 : 42, 36, 4, { bold: true, lh: 1.36 });
  else if (s.mode === 'even') say(s, '달걀을 구멍 위에\n세웁니다. 상자 벽에\n닿지 않아야 합니다.', 31, 8, 64, 5.6, { bold: true, lh: 1.35 });
  else say(s, '달걀을 구멍 위에\n세웁니다. 상자 벽에\n닿지 않아야 합니다.', L, 38, 90, 6.6, { bold: true, lh: 1.35 });
  return s.items;
}

// 6. 셋째 순서: 맞는 방법과 틀린 방법
function third(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', x = wide ? 31 : 0, w = (100 - x) / 2;
  const top = wide ? 0 : s.mode === 'even' ? (H < 112 ? 38 : 42) : 72, h = Math.min(H - top, w * 1.63), y = top + (H - top - h) / 2 - (!wide && H < 112 ? 3.4 : 0), cross = Math.max(y + 4, top + 2.6);   // 칸의 위 끝, 그림의 높이와 위 끝, 가위표의 위 끝
  s.rect(x + w, top, w, H - top, GREY);
  s.photo('manual-level', x, y, w, h, { alt: '길이가 같은 주황색 실 네 줄에 상자가 똑바로 매달린 낙하산 그림' });
  s.photo('manual-tilt', x + w, y, w, h, { alt: '실 길이가 서로 달라 상자가 기울어진 낙하산 그림' });
  step(s, 3, s.pick(H < 60 ? 2 : 5, 4));
  const c = wide ? 3.2 : 4, foot = H - c * 2.9 - (H < 112 ? 1.2 : 3), m = 3.5;
  link(s, x + w + m, cross, 100 - m, Math.min(foot - 2, y + h - 8), 1); link(s, 100 - m, cross, x + w + m, Math.min(foot - 2, y + h - 8), 1);
  say(s, '네 줄의\n길이를 똑같이', x, foot, w, c, { bold: true, align: 'c', lh: 1.25 });
  say(s, '한 줄이 짧으면\n기울어집니다', x + w, foot, w, c, { bold: true, align: 'c', lh: 1.25 });
  if (wide) say(s, '스펀지와 뚜껑을\n덮고, 실 네 줄로\n비닐을 묶습니다.', L, H < 60 ? 36 : 42, 26, 3.7, { bold: true, lh: 1.36 });
  else if (s.mode === 'even') say(s, '스펀지와 뚜껑을\n덮고, 실 네 줄로\n비닐을 묶습니다.', 31, 8, 64, 5.6, { bold: true, lh: 1.35 });
  else say(s, '스펀지와 뚜껑을\n덮고, 실 네 줄로\n비닐을 묶습니다.', L, 38, 90, 6.6, { bold: true, lh: 1.35 });
  return s.items;
}

// 7. 활동지: 세모 점 종이 네 칸
function draw(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', x = wide ? M : 0, y = wide ? 0 : s.mode === 'even' ? (H < 112 ? 34 : 40) : 56, w = (100 - x) / 2, h = (H - y) / 2;
  for (let i = 0; i < 4; i++) { const cx = x + (i % 2) * w, cy = y + (i >> 1) * h; s.photo('manual-dots', cx, cy, w, h, { at: [0.5, 0.5], alt: `${['첫째', '둘째', '셋째', '넷째'][i]} 순서를 그리는 점 종이` }); }
  link(s, x + w, y, x + w, H, 0.55); link(s, x, y + h, 100, y + h, 0.55); if (wide) link(s, x, 0, x, H, 0.55); else link(s, 0, y, 100, y, 0.55);
  for (let i = 0; i < 4; i++) big(s, String(i + 1), x + (i % 2) * w + 2.4, y + (i >> 1) * h + 1.6, 9, wide ? 9 : 10, { lh: 1 });
  big(s, '우리 모둠\n설명서', L - 0.4, wide ? 4 : 5, 60, wide ? 6.4 : s.mode === 'even' ? 9 : 12);
  say(s, wide ? '다른 모둠이 보고\n그대로 만들 수 있게\n글자 없이 그립니다.' : '다른 모둠이 보고\n그대로 만들 수 있게\n글자 없이 그립니다.', s.mode === 'even' ? 52 : L, wide ? 22 : s.mode === 'even' ? 6.5 : 33, 44, wide ? 3.2 : 4);
  if (wide) { say(s, '모둠 이름', L, H - 9, 20, 3.2, { bold: true }); s.rect(L, H - 3.6, 26, 0.3, INK); }
  return s.items;
}

// 8. 마무리: 다 된 상자가 내려온다
function drop(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', alt = '하얀 비닐 낙하산에 매달려 똑바로 내려오는 상자';
  const w = wide ? 62 : s.mode === 'even' ? (H < 112 ? 74 : 90) : 112;
  s.cutout('manual-drop', wide ? 98 - w : s.mode === 'even' ? 97 - w : -6, wide ? (H < 60 ? -4.5 : 4) : s.mode === 'even' ? (H < 112 ? 10.2 : 10) : 30, w, { alt });
  big(s, '이제\n떨어뜨립니다', L - 0.5, H - (wide ? 26 : 36), 92, wide ? 9.4 : 14.6);
  say(s, wide ? '11월 16일 화요일\n3교시 운동장\n1 m부터 시작합니다.' : '11월 16일 화요일 3교시 운동장\n1 m부터 시작합니다.', L, 4, 70, wide ? 3.4 : s.mode === 'even' ? 3.6 : 4.6, { bold: true });
  return s.items;
}

export const MANUAL = deck('manual', '말 없는 설명서', '주제 테마', '그림과 숫자로 순서를 보여 주는 만들기 수업', '만들기 과학 실과 발명 순서 방법 조립 설명서 달걀 낙하산 실험 활동지', [
  ['cover', '표지', PAPER, cover], ['record', '지난해 기록', PAPER, lastYear], ['parts', '준비물', PAPER, parts], ['first', '첫째 순서', PAPER, first],
  ['second', '둘째 순서', PAPER, second], ['third', '셋째 순서', PAPER, third], ['draw', '순서 그리기', PAPER, draw], ['drop', '떨어뜨리는 날', NOW, drop],
]);
