// 주제 테마의 내용 장: 따뜻한 교실, 지구 지키기, 우리 고장
import { TITLE_FONT } from '../templates.js';
import { INK, SUN, WHITE, bare, cell, drop, head, mid, num, put, stage } from './world-kit.js';

// ================================================================ 따뜻한 교실 (5학년 도덕)
const ROSE = '#c9302a', CORAL = '#f25c54', BLUSH = '#ffb9ad', PEACH = '#ffd9d2', WOOD = '#c98a5a', LEAF = '#2f9e44';

// 생각을 여는 장면: 무리에서 떨어져 혼자 앉은 친구
function classAsk(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, wide ? '점심시간,\n혼자 앉은 친구가\n보여요' : '점심시간, 혼자\n앉은 친구가 보여요', { size: s.pick(7.4, 9.6, 10.8), hit: '혼자' });
  const low = s.text('전학 온 지 이틀째예요.\n나라면 어떻게 할까요?', s.pick(6.8, 8), end + s.pick(1.8, 2.4, 3.4), s.pick(42, 84), s.pick(3.3, 4.2, 5), { color: INK, lh: 1.4 });
  if (!wide) drop(s, 'rays');
  const g = stage(s, wide ? [47, 1, 52, H - 1] : [3, low + 1, 94, H - low - 1], 58, 55, wide ? 1 : 0.5);
  g.put('circle', 32, 30, 48, PEACH);
  g.put('person2', 8.5, 35, 13, '#f2b33a');
  g.put('person', 20, 35, 13, '#e86a5a');
  g.put('round', 14, 43, 28, '#dba878', { h: 5 });
  g.put('bubble2', 12, 23, 10.5, WHITE);
  g.put('heart', 12, 22, 4.6, CORAL);
  g.put('thought', 31, 11.5, 30, WHITE, { h: 21 });
  g.say('말을 걸어\n주면 좋겠다', 31, 9.4, 25, 3.3);
  g.put('person', 44, 36, 27, '#5b8def');
  g.put('round', 43, 52, 36, WOOD, { h: 7 });
}

// 자료: 우리 반 24명에게 물은 결과
function classSurvey(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const data = { kind: 'hbar', palette: 'warm', unit: '명', color: INK, labels: ['도와줄 때', '함께 놀 때', '인사할 때', '사과할 때'], series: [{ name: '학생 수', values: [9, 7, 5, 3] }] };
  drop(s, 'rays');
  if (wide) {
    const end = head(s, t, '우리는 언제 따뜻하다고 느꼈을까요?', { size: 6.2 });
    s.text('우리 반 24명이\n하나씩 골랐어요.', 6.8, end + 2.4, 26, 3, { color: INK, lh: 1.4 });
    put(s, 'heart', 17, H - 15, 23.5, ROSE);
    mid(s, '9명', 17, H - 18.4, 16, 5.2, { bold: true, color: WHITE });
    mid(s, '도와줄 때', 17, H - 13.8, 16, 2.8, { bold: true, color: WHITE });
    s.tile(31, end + 2, 64, H - end - 6.5, WHITE, 3);
    s.chart(31.5, end + 2.8, 62, H - end - 8, data);
    return;
  }
  const end = head(s, t, '우리는 언제\n따뜻하다고 느꼈을까요?', { size: s.pick(0, 8.8, 9.6) });
  const foot = s.pick(0, 24, 34), top = end + s.pick(0, 3, 6), tall = Math.min(H - top - foot - 2, 86);
  s.tile(6, top, 88, tall, WHITE, 4);
  s.chart(7.5, top + 1.5, 84, tall - 3, data);
  const cy = (top + tall + H) / 2, d = s.pick(0, 21, 28);
  put(s, 'heart', 22, cy, d, ROSE);
  mid(s, '9명', 22, cy - d * 0.06, d * 0.8, d * 0.23, { bold: true, color: WHITE });
  const size = s.pick(0, 4.2, 4.9);
  s.text('우리 반 24명 가운데 9명이\n도와줄 때를 골랐어요.', 39, cy - size * 1.4, 56, size, { color: INK, bold: true, lh: 1.4 });
}

// 핵심: 서로 겹치는 세 마음
const HEARTS3 = [['존중', '서로 다른 생각을\n귀하게 여겨요', SUN], ['배려', '친구의 처지를\n먼저 헤아려요', '#f8aaa0'], ['협동', '힘을 나누어\n함께 해내요', '#9fd8ae']];
function classCore(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, wide ? '따뜻한 교실을\n만드는 세 마음' : '따뜻한 교실을 만드는\n세 마음', { size: s.pick(6.8, 9.2, 10.4), hit: '세 마음' });
  const note = wide ? '세 마음은 겹쳐 있어서\n하나가 자라면\n나머지도 자라요.' : '하나가 자라면 나머지도 자라요.';
  const low = s.text(note, s.pick(6.8, 8), end + s.pick(1.8, 2, 3), s.pick(32, 86), s.pick(3, 4, 4.8), { color: INK, lh: 1.4 });
  if (!wide) drop(s, 'rays');
  // 지름 d, 가운데끼리의 거리 1/1.28
  const room = wide ? H - 3 : H - low - s.pick(0, 4, 14), d = Math.min(room / 1.66, wide ? 36 : 53), gap = d * 0.78;
  const cx = wide ? 98 - (gap + d) / 2 : 50, top = wide ? (H - d * 1.66) / 2 : low + (H - low - d * 1.66) / 2;
  [[cx, top + d / 2], [cx - gap / 2, top + d * 1.16], [cx + gap / 2, top + d * 1.16]].forEach(([x, y], i) => {
    const [name, body, color] = HEARTS3[i], ty = y + (i ? d * 0.09 : -d * 0.09), tx = x + [0, -d * 0.05, d * 0.05][i];
    s.dot(x, y, d, color, { op: 82 });
    const next = s.text(name, tx - d * 0.35, ty - d * 0.2, d * 0.7, d * 0.155, { bold: true, color: INK, align: 'c', lh: 1.2 });
    s.text(body, tx - d * 0.39, next + d * 0.02, d * 0.78, d * 0.092, { color: INK, align: 'c', lh: 1.35 });
  });
  put(s, 'heart', cx, top + d * 0.94, d * 0.19, t.accent);
}

// 비교: 상처가 되는 말과 힘이 되는 말
const SAYS = [['너 때문에 졌잖아.', '괜찮아, 같이 연습하자.', '괜찮아,\n같이 연습하자.'], ['그것도 몰라?', '어디가 어려워? 같이 보자.', '어디가 어려워?\n같이 보자.'], ['너는 빠져.', '너도 같이 할래?', '너도\n같이 할래?']];
function classWords(s, t) {
  const { H } = s, wide = s.mode === 'wide', cut = 46;
  bare(s);
  s.rect(cut, -1, 101 - cut, H + 2, '#d5372e');
  put(s, 'circle', 1, H - s.pick(1, 1.5), s.pick(21, 31.5), BLUSH);
  const x = s.pick(6.8, 6), y = s.pick(5.6, 8, 14), size = s.pick(6.4, 7.2, 7.6);
  const end = head(s, t, '같은 상황,\n이렇게 말하면', { x, y, w: cut - x, size });
  put(s, 'heart', s.pick(88, 88.5), y + s.pick(6.5, 8.4, 9), s.pick(12, 13), CORAL);
  s.text('마음이\n가까워져요', cut + s.pick(6, 5), y + s.pick(1.4, 1.6), 34, s.pick(4.6, 5.2, 5.6), { bold: true, color: WHITE, lh: 1.3 });
  const top = end + s.pick(3.4, 5, 9), step = (H - top - s.pick(3, 7, 16)) / 3, h = Math.min(step * 0.8, s.pick(9.4, 19, 24)), font = s.pick(3.2, 3.9, 4.6);
  SAYS.forEach(([hurt, kind, kind2], i) => {
    const cy = top + step * (i + 0.5);
    s.tile(x, cy - h / 2, cut - x - s.pick(6, 4.5), h, '#eadfdd', s.pick(2.4, 3));
    mid(s, hurt, x + (cut - x - s.pick(6, 4.5)) / 2, cy, cut - x - 7, font, { color: '#4a4358' });
    const bx = cut + s.pick(6, 5), bw = 95 - bx;
    s.tile(bx, cy - h / 2, bw, h, WHITE, s.pick(2.4, 3));
    mid(s, wide ? kind : kind2, bx + bw / 2, cy, bw - 3, font, { bold: true, color: INK });
    s.dot(cut, cy, s.pick(5.6, 7, 8), SUN);
    put(s, 'arrow', cut, cy, s.pick(3.4, 4.2, 4.8), INK);
  });
}

// 순서: 한 칸씩 올라가는 사과의 계단
const SORRY = [['있었던 일을 말해요', '“내가 네 그림에\n물을 쏟았어.”', '#ffd9d2'], ['마음을 헤아려요', '“아끼던 그림인데\n많이 속상했지?”', BLUSH], ['어떻게 할지 말해요', '“종이를 가져올게.\n같이 다시 그리자.”', '#f79a90']];
function classSorry(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  if (wide) {
    head(s, t, '사과에도\n순서가 있어요', { size: 7 });
    const x0 = 8, w = 30, lift = H > 60 ? 8 : 6.4, base = H > 60 ? 27 : 22;
    SORRY.forEach(([name, say, color], i) => {
      const x = x0 + w * i, y = H - base - lift * i;
      s.rect(x, y, i === 2 ? 101 - x : w + 0.3, H - y + 1, color);
      const next = s.text(name, x + 3, y + 5.4, w - 2.4, 3.1, { bold: true, color: INK });
      s.text(say, x + 3, next + 0.7, w - 4, 2.9, { color: INK, lh: 1.4 });
      put(s, 'heart', x + 6, y, 8.6, t.accent);
      mid(s, String(i + 1), x + 6, y - 0.5, 10, 3.4, { bold: true, color: WHITE });
    });
    const y = H - base - lift * 2;
    put(s, 'person', 84, y - 5.8, 12, '#5b8def'); put(s, 'person2', 94, y - 5.8, 12, '#f2b33a');
    return;
  }
  const end = head(s, t, '사과에도\n순서가 있어요', { size: s.pick(0, H < 115 ? 9.4 : 10.4, 11.6) });
  const low = H < 115, top = end + s.pick(0, low ? 4 : 5, 10), h = (H - top) / 3, name = s.pick(0, low ? 4.3 : 4.6, 5.4), body = s.pick(0, low ? 3.6 : 4, 4.8), kid = s.pick(0, 18, 16);
  put(s, 'person', s.pick(0, 74, 77), end - 6, kid, '#5b8def'); put(s, 'person2', s.pick(0, 88, 90), end - 6, kid, '#f2b33a');
  SORRY.forEach(([title, say, color], i) => {
    const x = 6 + i * 7, y = top + h * i, d = s.pick(0, 13, 16), tall = name * 1.3 + 0.8 + body * 2.8;
    s.rect(x, y, 101 - x, h + (i === 2 ? 1 : 0.2), color);
    put(s, 'heart', x + 12, y + h / 2, d, t.accent);
    mid(s, String(i + 1), x + 12, y + h / 2 - d * 0.06, 10, d * 0.4, { bold: true, color: WHITE });
    const next = s.text(title, x + 24, y + (h - tall) / 2, 73 - x, name, { bold: true, color: INK });
    s.text(say, x + 24, next + 0.8, 73 - x, body, { color: INK, lh: 1.4 });
  });
}

// 활동: 마음 온도계와 일주일 실천표
const WEEK = [['요일', '오늘 할 일', '했어요'], ['월', '먼저 웃으며 인사하기', ''], ['화', '친구 이름 불러 주기', ''], ['수', '고마운 마음 쪽지 쓰기', ''], ['목', '혼자 있는 친구 부르기', ''], ['금', '짝의 좋은 점 말하기', '']];
function classWeek(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, wide ? '마음 온도를 올리는 일주일' : '마음 온도를\n올리는 일주일', { size: s.pick(6.4, 10, 11.4) });
  drop(s, 'rays');
  const top = end + s.pick(2, 5, 8), low = H - s.pick(3.4, 7, 18), x = s.pick(27, 28), w = s.pick(66, 67), h = low - top;
  // 온도계: 채워 가는 막대
  const cx = s.pick(14, 14.5), bulb = s.pick(13, 17, 19), tube = s.pick(6.4, 8.4, 9.4), base = low - bulb / 2;
  s.shape('pill', cx - tube / 2, top, tube, base - top, WHITE, { line: 0.5, lc: BLUSH });
  s.shape('pill', cx - tube / 4, top + (base - top) * 0.42, tube / 2, (base - top) * 0.6, t.accent);
  s.dot(cx, base, bulb, t.accent);
  put(s, 'heart', cx, base + 0.3, bulb * 0.5, WHITE);
  [0.2, 0.4, 0.6].forEach((v) => s.rect(cx + tube / 2 + 1, top + (base - top) * v, s.pick(2, 2.6), s.pick(0.5, 0.7), CORAL));
  const looks = {};
  WEEK.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = r ? { bgc: r % 2 ? WHITE : '#ffeae6', ...(c === 1 ? { align: 'l' } : { bold: true }) } : { color: WHITE, bold: true, ...(c === 1 ? { align: 'l' } : {}) }; }));
  s.table(WEEK, x, top, w, h, { cols: s.pick([1.1, 4.6, 1.5], [1.35, 4.15, 1.9]), size: cell(h, 6, s.pick(3.3, 3.4)), color: INK, lc: PEACH, line: 0.2, hr: true, hbg: ROSE, looks });
  const row = h / 6;
  for (let r = 1; r < 6; r++) put(s, 'heart', x + w * s.pick(0.896, 0.872), top + row * (r + 0.5), Math.min(row * 0.6, 6), r < 3 ? CORAL : '#ffc9c0');
}

// 마무리: 큰 하트에 적은 우리 반 약속
function classPromise(s, t) {
  const { H } = s, wide = s.mode === 'wide', vow = '먼저 인사해요\n끝까지 들어요\n함께 놀아요', red = '#d5372e';
  const end = head(s, t, wide ? '우리 반이\n정한 약속' : '우리 반이 정한 약속', { size: s.pick(8.4, 10.4, 11.6), hit: '약속' });
  const low = s.text(wide ? '24명이 한 가지씩 내고\n세 가지를 골랐어요.' : '24명이 내고 세 가지를 골랐어요.', s.pick(6.8, 8), end + s.pick(2, 2.4, 3.4), s.pick(36, 86), s.pick(3.2, 4.1, 5), { color: INK, lh: 1.4 });
  drop(s, 'spark', 'rays');
  const crowd = s.pick(13.5, 20, 22), w = wide ? Math.min(60, H * 1.02) : Math.min(90, (H - low - crowd * 0.62) * 1.06), h = w * 0.94;
  const cx = wide ? 69 : 50, cy = wide ? Math.max(2 + h / 2, H - crowd * 0.55 - h / 2) : low + s.pick(0, 1, 6) + h / 2;
  put(s, 'heart', cx, cy, w, red, { h });
  mid(s, vow, cx, cy - h * 0.1, w * 0.72, Math.min(w * 0.098, s.pick(6, 8.4)), { bold: true, color: WHITE, lh: 1.42 });
  const kids = [['person', '#f08a3c'], ['person2', '#f2b33a'], ['person', '#5b8def'], ['person2', '#d9739a'], ['person', '#e86a5a']], y = H - crowd * 0.42, gap = crowd * 0.89;
  // 자리가 남는 긴 화면에서는 뒷줄에 네 명이 더 선다
  if (y - crowd * 0.5 - cy - h / 2 > 12) ['#8e6bd8', '#f08a3c', '#e8508a', '#e39a2e'].forEach((color, i) => put(s, i % 2 ? 'person' : 'person2', cx + (i - 1.5) * gap, y - crowd * 0.62, crowd, color));
  kids.forEach(([id, color], i) => put(s, id, cx + (i - 2) * gap, y, crowd, color));
}

// ================================================================ 지구 지키기 (5학년 과학)
const GREEN = '#0f8038', SKY = '#4dabf7', GRASS = '#93d37d', DEEP = '#0f6b35';

// 큰 숫자: 얼마나 더워졌을까 (밤하늘에 뜬 지구)
function earthHot(s) {
  const { H } = s, wide = s.mode === 'wide';
  bare(s);
  // 글의 아래 끝을 먼저 재고, 그 아래로 지구가 떠오르게 한다(가로 화면은 오른쪽에)
  const x = s.pick(6.8, 8), title = wide ? '지구의 온도가\n이만큼 올랐어요' : '지구의 온도가 올랐어요', size = s.pick(5.6, 8, 9), big = s.pick(17, 27, 30), body = s.pick(3, 4, 4.8);
  const ty = s.pick(5.6, 8, 14) + title.split('\n').length * size * 1.16 + s.pick(0.4, 1, 4), by = ty + big * 1.08 + s.pick(1, 1, 3), sy = by + body * 2.84 + 1.4, low = sy + s.pick(2.6, 3, 3.5) * 1.3 + s.pick(0, 2, 8);
  const d = wide ? Math.min(H * 1.02, 60) : Math.min(100, (H - low) / 0.66), cx = wide ? (H > 60 ? 87 : 83) : 50, cy = wide ? H * 0.56 : low + d * 0.66;
  s.dot(cx, cy, d * 1.32, '#f0624d', { op: 26 });
  s.dot(cx, cy, d * 1.15, '#ff9c5a', { op: 42 });
  put(s, 'earth', cx, cy, d, '#2f80ed');
  s.pick([[46, 0.1, 3], [92, 0.07, 4]], [[91, 0.09, 5], [80, 0.3, 4], ...(H < 115 ? [[12, 0.8, 3.4]] : [])]).forEach(([sx, y, w]) => put(s, 'spark', sx, H * y, w, SUN));
  head(s, {}, title, { size, color: WHITE, line: false });
  s.text('1.1도', x - 0.4, ty, s.pick(50, 88), big, { font: TITLE_FONT, color: SUN, lh: 1.08, fit: false });
  s.text('1850~1900년 평균보다\n2011~2020년 평균이 높아요.', x, by, s.pick(43, 84), body, { color: WHITE, lh: 1.42 });
  s.text('자료: IPCC 제6차 평가 보고서', x, sy, s.pick(40, 80), s.pick(2.6, 3, 3.5), { color: '#c9d6ff' });
}

// 핵심: 온실 효과를 한 장면으로
function earthWhy(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = s.pick(6.8, 8);
  const end = head(s, t, '왜 자꾸 더워질까요?', { size: s.pick(6.8, 9.6, 10.6) });
  const low = s.text(wide ? '온실가스가 늘면 열이 덜 빠져나가요.' : '온실가스가 늘면\n열이 덜 빠져나가요.', x, end + s.pick(1.4, 2.2, 3.4), s.pick(56, 60), s.pick(3.1, 4.2, 5), { color: INK, lh: 1.4 });
  const ground = H - s.pick(16, 25, 38), air = low + s.pick(2, 5, 10), bh = s.pick(6.4, 8.6, 11);
  put(s, 'sun', s.pick(84, 82), s.pick(10, low - 8, low - 9), s.pick(14, 22, 23), SUN);
  drop(s, 'plant', 'ring');
  const swell = (H - ground) * 1.3 + 4;
  put(s, 'hill', 50, ground - 3 + swell / 2, 190, GRASS, { h: swell });
  if (!wide) put(s, 'hill', 10, ground + 1 + swell / 2, 130, GRASS, { h: swell }); // 왼쪽 글이 언덕 가장자리에 걸리지 않게
  if (wide) put(s, 'plant', 5, H - 6, 21, '#3aa655', { rot: -14 });
  s.tile(s.pick(20, 5), air, s.pick(75, 90), bh, '#ffd98a', bh / 2, { op: 88 });
  mid(s, '공기 속 온실가스', s.pick(41, 35, 46), air + bh / 2, 40, s.pick(3, 3.7, 4.4), { bold: true });
  const cols = s.pick([27, 53, 79], [19, 50, 81]), mouth = air + bh, room = ground - mouth;
  // 햇빛은 층을 지나 내려오고, 열은 올라가다가 다시 돌아온다
  const aw = wide ? 6.4 : Math.min(Math.max(9, room * 0.3), 13), arrow = (cx, from, to, color, rot, high) => { const L = Math.min(Math.abs(to - from), aw * 2.9); s.shape('arrow', cx - L / 2, (high ? from + L / 2 : (from + to) / 2) - aw / 2, L, aw, color, { rot }); };
  arrow(cols[0], air - 1, ground + room * 0.04, '#f5a623', 90, true);
  arrow(cols[1], mouth + room * 0.08, ground + room * 0.04, CORAL, -90);
  arrow(cols[2] - aw * 0.56, mouth + room * 0.08, ground - room * 0.12, CORAL, -90);
  arrow(cols[2] + aw * 0.56, mouth + room * 0.16, ground + room * 0.04, '#e8443a', 90);
  const d = s.pick(5, 7, 8.4), ty = ground + s.pick(3.6, 7, 11), size = s.pick(3, 3.7, 4.3);
  ['햇빛이 땅을\n데워요', '땅이 열을\n내보내요', '온실가스가\n열을 붙잡아요'].forEach((text, i) => {
    num(s, i + 1, cols[i] - (wide ? 9.6 : 0), wide ? ty + 4.2 : ty, d, DEEP);
    if (wide) s.text(text, cols[i] - 6, ty, 22, size, { bold: true, color: INK, lh: 1.35 });
    else s.text(text, cols[i] - 15, ty + d * 0.75, 30, size, { bold: true, color: INK, align: 'c', lh: 1.35 });
  });
}

// 자료: 일주일 동안 센 쓰레기
function earthWaste(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const data = { kind: 'bar', palette: 'cool', unit: '개', color: INK, labels: ['종이', '비닐', '플라스틱', '캔'], series: [{ name: '버린 수', values: [46, 31, 24, 9] }] };
  const end = head(s, t, wide ? '우리 반이 일주일 동안 버린 것' : '우리 반이\n일주일 동안 버린 것', { size: s.pick(6.4, 9.2, 10) });
  if (wide) {
    s.chart(33, end + 1.5, 62, H - end - 5, data);
    const y = s.text('종이가\n가장 많아요', 6.8, end + 4, 27, 4, { bold: true, color: GREEN, lh: 1.3 });
    s.text('한쪽만 쓴 활동지가\n절반이 넘었어요.', 6.8, y + 1, 27, 2.9, { color: INK, lh: 1.4 });
    put(s, 'badge', 87, 10.4, 16, SUN);
    mid(s, '모두\n110개', 87, 10.4, 12, 3.1, { bold: true, lh: 1.2 });
    return;
  }
  drop(s, 'ring');
  const foot = s.pick(0, 25, 42), top = end + s.pick(0, 3, 7), tall = Math.min(H - top - foot, 96);
  s.chart(5, top, 90, tall, data);
  const y = top + tall + (H - top - tall) / 2, size = s.pick(0, 4.1, 4.8);
  s.text('종이가 가장 많아요', 27, y - size * 2.4, 46, size * 1.15, { bold: true, color: GREEN });
  s.text('한쪽만 쓴 활동지가\n절반이 넘었어요.', 27, y - size * 0.7, 46, size, { color: INK, lh: 1.4 });
  put(s, 'badge', 84, y, s.pick(0, 21, 24), SUN);
  mid(s, '모두\n110개', 84, y, 18, s.pick(0, 4, 4.6), { bold: true, lh: 1.2 });
}

// 표: 헷갈리는 것 가려 버리기
const SORTS = [['버릴 것', '버리는 곳', '기억할 점'], ['투명 페트병', '투명 페트병 칸', '비우고 라벨을 떼요'], ['우유갑', '종이팩 칸', '헹구고 펼쳐 말려요'], ['택배 상자', '종이 칸', '테이프를 떼고 접어요'], ['영수증', '종량제 봉투', '재활용이 안 돼요']];
function earthSort(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, wide ? '이건 어디에 버려야 할까요?' : '이건 어디에\n버려야 할까요?', { size: s.pick(6.6, 10, 11.4) });
  drop(s, 'ring');
  const top = end + s.pick(2.4, 5, 8), h = H - top - s.pick(8.6, 20, 40), x = s.pick(6.8, 5), looks = {};
  SORTS.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = r ? { bgc: r === 4 ? '#fff3d0' : WHITE, ...(c === 0 ? { bold: true } : c === 1 ? { bold: true, color: r === 4 ? '#8a5a00' : GREEN } : {}) } : { color: WHITE, bold: true }; }));
  s.table(SORTS, x, top, 100 - x * 2, h, { cols: s.pick([1, 1.15, 1.5], [1, 1.2, 1.5]), size: cell(h, 5, s.pick(3.3, 3.4)), color: INK, align: 'l', lc: '#cfe6c4', line: 0.2, hr: true, hbg: GREEN, looks });
  if (wide) put(s, 'recycle', 86, 11, 11, t.accent);
  else put(s, 'recycle', 84, end - 8, 17, t.accent);
  s.text(wide ? '동네마다 조금씩 달라요. 우리 동네 안내를 꼭 확인해요.' : '동네마다 조금씩 달라요.\n우리 동네 안내를 꼭 확인해요.', s.pick(19, 29), H - s.pick(6.4, 15, 26), s.pick(76, 66), s.pick(2.8, 3.8, 4.6), { color: INK, lh: 1.4 });
}

// 순서: 해가 뜨고 질 때까지 하나씩
const DAY = [['아침', '양치 컵에\n물 받아 쓰기', 'tb:droplet', SKY, INK], ['학교', '빈 교실\n불 끄고 나가기', 'tb:bulb-off', SUN, INK], ['점심', '먹을 만큼만\n받아서 다 먹기', 'tb:apple', GREEN, WHITE], ['저녁', '안 쓰는 플러그\n뽑아 두기', 'tb:plug', '#3b3f9e', WHITE]];
function earthDay(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, wide ? '하루에 네 번, 지구를 떠올려요' : '하루에 네 번,\n지구를 떠올려요', { size: s.pick(6.6, 10, 11.4) });
  if (wide) {
    drop(s, 'ring');
    const d = 13.5, base = end + (H - end - 36) / 2 + 7.4;
    s.shape('circle', 1.5, base - 0.6, 106, 62, WHITE, { hollow: true, line: 0.5, lc: '#a9d79a' });
    DAY.forEach(([when, what, art, color, ink], i) => {
      const cx = 23 + i * 21, cy = base + [5.4, 0, 0, 5.4][i];
      s.dot(cx, cy, d, color);
      s.art(art, cx - 3.7, cy - 3.7, 7.4, ink);
      const y = s.text(when, cx - 11, cy + d / 2 + 0.8, 22, 4, { bold: true, color: INK, align: 'c' });
      s.text(what, cx - 11.5, y + 0.2, 23, 3, { color: INK, align: 'c', lh: 1.36 });
    });
    return;
  }
  // 좁은 화면: 긴 알약 네 줄. 동그라미가 왼쪽, 오른쪽으로 번갈아 오간다
  drop(s, 'ring');
  const top = end + s.pick(0, 4, 8), step = (H - top - s.pick(0, 4, 14)) / 4, d = Math.min(step * 0.86, s.pick(0, 22, 26)), size = s.pick(0, 3.9, 4.6), big = s.pick(0, 4.8, 6);
  DAY.forEach(([when, what, art, color, ink], i) => {
    const right = i % 2, two = d > 17, words = two ? what : what.replace('\n', ' '), x = right ? 14 : 6, w = 80, cy = top + step * (i + 0.5), cx = right ? x + w - d / 2 : x + d / 2;
    s.shape('pill', x, cy - d / 2, w, d, ['#d8ecfd', '#ffefb5', '#d9f0d8', '#dfe0fa'][i]);
    s.dot(cx, cy, d, color);
    s.art(art, cx - d * 0.28, cy - d * 0.28, d * 0.56, ink);
    const tall = big * 1.3 + size * 1.35 * (two ? 2 : 1), tx = right ? x + 7 : x + d + 4, tw = w - d - 11, align = right ? 'r' : 'l';
    const y = s.text(when, tx, cy - tall / 2, tw, big, { bold: true, color: INK, align });
    s.text(words, tx, y, tw, size, { color: INK, align, lh: 1.35 });
  });
}

// 활동: 110개를 80개로 줄이는 모둠 계획
const TEAMS = [['1모둠', '이면지 모으기'], ['2모둠', '비닐 덜 쓰기'], ['3모둠', '물병 챙겨 오기'], ['4모둠', '분리배출 돕기']];
function earthPlan(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = s.pick(6.8, 8);
  const end = head(s, t, '다음 주에는\n80개로 줄여요', { size: s.pick(7.4, 10.4, 11.8), hit: '80개', tone: GREEN });
  const bh = s.pick(6, 7.4, 9), top = end + s.pick(4, 4, 8), full = s.pick(38, 84), size = s.pick(3, 3.9, 4.6);
  [['이번 주', '110개', 1, '#c3d6bb', INK], ['다음 주', '80개', 80 / 110, GREEN, WHITE]].forEach(([when, many, part, color, ink], i) => {
    const y = top + i * (bh + s.pick(1.6, 1.8, 2.4));
    s.shape('pill', x, y, full * part, bh, color);
    s.text(`${when} ${many}`, x + 2.6, y + bh / 2 - size * 0.65, full * part - 4, size, { bold: true, color: ink });
  });
  if (!wide) drop(s, 'ring');
  // 할 일 쪽지
  const low = top + bh * 2 + s.pick(0, 6, 12), [px, py, pw, ph] = wide ? [51, 6, 43, H - 11] : [14, low, 78, H - low - s.pick(0, 6, 16)], strip = Math.min(ph * 0.19, 11);
  s.tile(px, py, pw, ph, WHITE, 2.6, { line: 0.3, lc: '#cfe6c4' });
  s.tile(px, py, pw, strip, GREEN, 2.6);
  [0.16, 0.5, 0.84].forEach((v) => s.shape('pill', px + pw * v - 0.7, py - 1.6, 1.4, 4.4, DEEP));
  const name = s.pick(3.4, 4, 4.8);
  mid(s, '모둠마다 맡은 일', px + pw / 2, py + strip / 2 + 0.4, pw - 6, name, { bold: true, color: WHITE });
  const row = (ph - strip - 2) / 4, box = Math.min(row * 0.46, s.pick(4.2, 5.4, 6.6));
  TEAMS.forEach(([who, what], i) => {
    const cy = py + strip + 1 + row * (i + 0.5), tx = px + 3.4 + box + 2.4, sz = s.pick(3.1, 3.9, 4.6);
    s.tile(px + 3.4, cy - box / 2, box, box, '#e8f5e0', 0.8, { line: 0.3, lc: GREEN });
    if (!i) put(s, 'check', px + 3.6 + box / 2, cy - 0.2, box * 0.9, t.accent);
    s.text(who, tx, cy - sz * 0.65, 14, sz, { bold: true, color: GREEN });
    s.text(what, tx + sz * 3.2, cy - sz * 0.65, px + pw - tx - sz * 3.2 - 1, sz, { color: INK });
  });
  put(s, 'pencil', px + pw - 1, py + ph - 3, s.pick(9, 13, 15), '#ffb300');
}

// 마무리: 실천 나무에 잎 달기
const LEAVES = [['이면지 쓰기', 0, -9], ['손수건 쓰기', -12.6, 0], ['급식 다 먹기', 12.6, 0], ['가까운 곳은 걷기', 0, 9]];
function earthTree(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, wide ? '내가 지킬\n한 가지를\n골라요' : '내가 지킬\n한 가지를 골라요', { size: s.pick(8, 11, 12.2), hit: '한 가지', tone: GREEN });
  const low = s.text(wide ? '잎에 이름을 적고\n나무에 붙여요.' : '잎에 이름을 적고 나무에 붙여요.', s.pick(6.8, 8), end + s.pick(1.8, 2.2, 3.4), s.pick(34, 86), s.pick(3.2, 4.1, 5), { color: INK, lh: 1.4 });
  if (!wide) drop(s, 'ring');
  const g = stage(s, wide ? [40, 0, 60, H] : [2, low + 1, 96, H - low - 1], 62, 57, 0.5, 1);
  put(s, 'hill', s.pick(70, 55), H - s.pick(1, 0, 1), s.pick(96, 140), GRASS, { h: s.pick(17, 24, 32) });
  g.put('tree', 32, 27.5, 43, '#1d8a43', { h: 53 });
  LEAVES.forEach(([text, dx, dy], i) => {
    const w = text.length > 7 ? 25 : 21, cx = 32 + dx * 0.92, cy = 20 + dy;
    g.put('pill', cx, cy, w, i === 3 ? SUN : WHITE, { h: 7 });
    g.say(text, cx, cy, w - 1, 2.9, { bold: true });
  });
  g.put('person', 7, 50.4, 14, '#f2b33a');
  g.put('person2', 55, 50.4, 14, SKY);
}

// ================================================================ 우리 고장 (5학년 사회)
const BLUE = '#1c64f2', RED = '#e8443a', CREAM = '#fff8ea', MEADOW = '#63b85f';

// 생각 열기: 지도에 꽂은 네 곳
const SPOTS = [['향교', 17, 13, RED], ['은행나무길', 43, 11, '#f5a524'], ['솔내천', 20, 33, BLUE], ['솔내장', 47, 31, '#8e4ec6']];
function townMap(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, wide ? '우리 고장 하면\n어디가\n떠오르나요?' : '우리 고장 하면\n어디가 떠오르나요?', { size: s.pick(7, 10.2, 11.6), hit: '우리 고장' });
  drop(s, 'spark');
  const low = s.text(wide ? '솔내에 사는 우리가\n먼저 꼽은 네 곳이에요.' : '솔내에 사는 우리가 꼽은 네 곳이에요.', s.pick(6.8, 8), end + s.pick(1.8, 2.4, 3.4), s.pick(36, 86), s.pick(3.1, 4, 4.8), { color: INK, lh: 1.4 });
  if (wide) { put(s, 'person', 62, H - 5.4, 14, '#f08a3c'); put(s, 'person2', 77, H - 5.4, 14, '#d9739a'); } else drop(s, 'ring');
  const g = stage(s, wide ? [46, 2, 53, H - 13] : [2, low + 2, 96, H - low - s.pick(0, 6, 20)], 64, 48, 0.5, 0.5);
  g.put('map', 32, 24, 64, '#7fc77d', { h: 49 });
  [[32, 30, 5], [57, 21, 5.4], [8, 25, 5]].forEach(([x, y, w]) => g.put('tree', x, y, w, LEAF));
  SPOTS.forEach(([name, x, y, color]) => {
    const w = name.length > 3 ? 19.5 : 13;
    g.put('pin', x, y - 1.6, 7.4, color);
    g.put('pill', x, y + 6.6, w, WHITE, { h: 6 });
    g.say(name, x, y + 6.6, w - 0.6, 3.4, { bold: true });
  });
}

// 자료: 소개할 곳 고르기
function townVote(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const data = { kind: 'donut', palette: 'basic', unit: '명', color: INK, labels: ['솔내장', '은행나무길', '향교', '솔내천'], series: [{ name: '학생 수', values: [9, 7, 5, 3] }] };
  const end = head(s, t, wide ? '가장 소개하고 싶은 곳은 솔내장' : '가장 소개하고\n싶은 곳은 솔내장', { size: s.pick(6.4, 10, 11.2), hit: '솔내장' });
  const top = end + s.pick(2.4, 4, 8);
  if (wide) {
    s.tile(32, top, 63, H - top - 4.5, WHITE, 3);
    s.chart(32.5, top + 0.8, 62, H - top - 6, data);
    const y = s.text('24명 가운데\n9명이 골랐어요', 6.8, top + 2, 25, 3.5, { bold: true, color: INK, lh: 1.4 });
    s.text('“장날이면\n할머니와 떡을\n사 먹어서 좋아요.”', 6.8, y + 1.6, 25, 2.9, { color: INK, lh: 1.42 });
    return;
  }
  drop(s, 'ring');
  const foot = s.pick(0, 23, 36), tall = Math.min(H - top - foot, 82);
  s.tile(6, top, 88, tall, WHITE, 4);
  s.chart(8, top + 2, 84, tall - 4, data);
  const size = s.pick(0, 4, 4.8), y = top + tall + (H - top - tall - size * 4.4) / 2;
  const next = s.text('24명 가운데 9명이 골랐어요', 27, y, 68, size * 1.05, { bold: true, color: INK });
  s.text('“장날이면 할머니와\n떡을 사 먹어서 좋아요.”', 27, next + size * 0.2, 68, size, { color: INK, lh: 1.42 });
}

// 사례: 사진과 상인의 말
function townMarket(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const shot = (x, y, w, h, rot, color, text) => {
    s.tile(x, y, w, h, WHITE, 1.2, { rot, line: 0.2, lc: '#e6dcc4' });
    const m = w * 0.045;
    s.tile(x + m, y + m, w - m * 2, h - m * 2 - h * 0.1, color, 0.8, { rot });
    const cam = Math.min(w * 0.16, h * 0.24);
    s.art('tb:camera', x + w / 2 - cam / 2, y + h * 0.29, cam, '#5b78ad', { rot });
    mid(s, text, x + w / 2, y + h * 0.63, w * 0.86, s.pick(2.8, 3.6, 4.2), { color: '#33507f', rot });
  };
  drop(s, 'spark');
  if (wide) {
    shot(5, H * 0.1, 42, H * 0.7, -4, '#d3e3fb', '장날 사진을 넣어요');
    const x = 54, end = head(s, t, '닷새마다 열리는\n솔내장', { x, size: 7, hit: '솔내장' });
    const y = s.text('날짜 끝자리가 2와 7인 날에\n채소, 생선, 뻥튀기가 모여요.', x, end + 2, 42, 3.1, { color: INK, lh: 1.42 });
    const bh = Math.min(H - y - 6, 17);
    s.tile(33, H - bh - 4, 61, bh, SUN, 3);
    put(s, 'person2', 41.5, H - bh / 2 - 4, 13, '#e8508a');
    const ty = s.text('“할머니 때부터 이 자리에서\n떡을 팔았어요.”', 50, H - 4 - bh / 2 - 6.6, 43, 3.3, { bold: true, color: INK, lh: 1.38 });
    s.text('솔내장 떡집 사장님', 50, ty + 0.4, 40, 2.8, { color: INK });
    return;
  }
  drop(s, 'ring');
  const low = H < 115, end = head(s, t, low ? '닷새마다 열리는 솔내장' : '닷새마다 열리는\n솔내장', { size: s.pick(0, low ? 8.8 : 10.2, 11.8), hit: '솔내장' }), size = s.pick(0, 3.9, 4.7);
  const y = s.text('날짜 끝자리가 2와 7인 날에\n채소, 생선, 뻥튀기가 모여요.', 8, end + s.pick(0, 2, 3), 86, size, { color: INK, lh: 1.42 });
  const bh = s.pick(0, 19, 27), by = H - bh - s.pick(0, 5, 12), h = by - y + 1;
  shot(10, y + 3.4, 80, h + 1, -2, '#d3e3fb', '장날 사진을 넣어요');
  s.tile(6, by, 88, bh, SUN, 4);
  put(s, 'person2', 18, by + bh / 2, s.pick(0, 15, 19), '#e8508a');
  const tall = size * 1.38 * 2 + size * 1.2, ty = s.text('“할머니 때부터 이 자리에서\n떡을 팔았어요.”', 30, by + (bh - tall) / 2, 62, size * 1.05, { bold: true, color: INK, lh: 1.38 });
  s.text('솔내장 떡집 사장님', 30, ty, 60, size * 0.88, { color: INK });
}

// 비교: 솔내천의 옛날과 지금
function townRiver(s, t) {
  const { H } = s, wide = s.mode === 'wide', tall = s.mode === 'tall';
  bare(s);
  const [then, now] = ['#f3e2bd', '#d3e9fd'], top = s.pick(17.5, 34, 48);
  s.rect(-1, -1, 102, top + 2, CREAM);
  head(s, t, wide ? '솔내천의 어제와 오늘' : '솔내천의\n어제와 오늘', { y: s.pick(4.6, 6, 12), size: s.pick(6.8, 9.6, 11.6), hit: '어제와 오늘' });
  put(s, 'drop', s.pick(92, 86), s.pick(9, 16, 24), s.pick(6.4, 11, 14), SKY);
  const panes = tall ? [[0, top, 100, (H - top) / 2], [0, top + (H - top) / 2, 100, (H - top) / 2]] : [[0, top, 50, H - top], [50, top, 50, H - top]];
  const big = s.pick(4.6, 5.6, 6.6), size = s.pick(3, 3.7, 4.6), wh = s.pick(9, Math.max(15, (H - 34) * 0.26), 15);
  const words = wide ? ['징검다리를 건너 학교에 갔고\n냇가에서 빨래를 했어요.', '다리를 놓고 산책길을 냈어요.\n해마다 물고기 수를 세요.'] : ['징검다리를 건너\n학교에 갔고 냇가에서\n빨래를 했어요.', '다리와 산책길이\n생겼고 해마다\n물고기 수를 세요.'];
  panes.forEach(([x, y, w, h], i) => {
    s.rect(x - (x ? 0 : 1), y, w + 1.2, h + (y + h > H - 1 ? 1 : 0), i ? now : then);
    const next = s.text(i ? '지금' : '50년 전', x + s.pick(6.8, 6, 8), y + s.pick(2.6, 5, 5), 40, big, { bold: true, color: i ? '#174fc4' : '#7a4a12' });
    s.text(words[i], x + s.pick(6.8, 6, 8), next + 0.6, w - 8, size, { color: INK, lh: 1.42 });
    const wy = y + h - wh;
    s.rect(x - (x ? 0 : 1), wy, w + 1.2, wh + (y + h > H - 1 ? 1 : 0), i ? SKY : '#8fc3dc');
    const k = w / 50, p = k * s.pick(1, H > 115 ? 1.5 : 1.25, 1);
    if (!i) {
      [8, 17, 26, 35, 44].forEach((cx, j) => put(s, 'circle', x + cx * k, wy + wh * 0.42 + (j % 2) * 0.8, 6.4 * k, '#a08e74', { h: 3 * k }));
      put(s, 'person', x + 35 * k, wy + wh * 0.42 - 5.4 * p, 9.6 * p, '#b9895a');
    } else {
      s.rect(x + 9 * k, wy - 1, 1.6 * k, wh * 0.7, '#8a5a2c');
      s.rect(x + 37 * k, wy - 0.4 * k, w - 37 * k + 1.2, wh + 2, MEADOW);
      s.rect(x - 0.1, wy - 2.2 * k, w + 1.2, 2.4 * k, '#f08a3c');
      put(s, 'person2', x + s.pick(25, 25, 29) * k, wy - 2 * k - 4.2 * p, 9 * p, '#e8508a');
      put(s, 'tree', x + 43 * k, wy - 2 * k - 5.2 * p, 8.6 * p, LEAF);
      s.art('fe:fish', x + 21 * k, wy + wh * 0.32, Math.min(5.6 * k, wh * 0.56));
    }
  });
}

// 순서: 노선도처럼 따라가는 고장 조사
const STOPS = [['정하기', '알고 싶은 곳을\n하나 골라요', 'pin', RED], ['찾아보기', '도서관과 고장\n누리집을 살펴요', 'books', BLUE], ['만나기', '직접 가서 보고\n어른께 여쭤요', 'chat', '#17a673'], ['알리기', '안내장을 만들어\n친구에게 전해요', 'notepad', '#8e4ec6']];
function townStops(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, wide ? '고장 조사, 네 역만 지나면 끝!' : '고장 조사,\n네 역만 지나면 끝!', { size: s.pick(6.6, 10, 11.4) });
  if (wide) {
    drop(s, 'ring');
    const y = end + (H - end) * 0.4 + 0.6, th = 2.6;
    s.rect(-1, y - th / 2, 102, th, BLUE);
    STOPS.forEach(([name, body, art, color], i) => {
      const cx = 19.5 + i * 21.6;
      const w = { pin: 8, books: 14.5, chat: 11.5, notepad: 8.2 }[art], h = { pin: 10.4, books: 8.7, chat: 9.7, notepad: 10 }[art];
      put(s, art, cx, y - 4.6 - h / 2, w, color);
      num(s, i + 1, cx, y, 7, INK);
      const next = s.text(name, cx - 11, y + 5, 22, 4.2, { bold: true, color: INK, align: 'c' });
      s.text(body, cx - 10.8, next + 0.4, 21.6, 3, { color: INK, align: 'c', lh: 1.4 });
    });
    return;
  }
  drop(s, 'ring');
  const top = end + s.pick(0, 4, 8), step = (H - top - s.pick(0, 5, 14)) / 4, x = 18, d = s.pick(0, 10.4, 12.6), name = s.pick(0, 5, 6), size = s.pick(0, 3.9, 4.7);
  s.rect(x - 1.7, top + step * 0.3, 3.4, H - top, BLUE);
  STOPS.forEach(([title, body, art, color], i) => {
    const two = step > 18, cy = top + step * (i + 0.5), tall = name * 1.3 + size * (two ? 2.8 : 1.4);
    num(s, i + 1, x, cy, d, INK);
    const next = s.text(title, 30, cy - tall / 2, 40, name, { bold: true, color: INK });
    s.text(two ? body : body.replace('\n', ' '), 30, next, two ? 43 : 49, size, { color: INK, lh: 1.4 });
    put(s, art, two ? 83 : 87, cy, { pin: 11, books: 20, chat: 16, notepad: 12 }[art] * (two ? s.pick(0, 1, 1.2) : 0.8), color);
  });
}

// 활동: 답사 계획표와 챙길 것
const TRIP = [['시각', '가는 곳', '할 일'], ['9:30', '향교', '건물 그려 보기'], ['10:20', '은행나무길', '나무 둘레 재기'], ['11:00', '솔내장', '상인께 묻기'], ['12:00', '학교', '느낀 점 나누기']];
function townTrip(s, t) {
  const { H } = s, wide = s.mode === 'wide', looks = {};
  TRIP.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = r ? { ...(c < 2 ? { bold: true } : {}), ...(c === 0 ? { color: '#174fc4' } : {}) } : { bgc: INK, color: WHITE, bold: true }; }));
  const table = (x, y, w, h, size) => { s.tile(x, y, w, h, WHITE, 1); s.table(TRIP, x, y, w, h, { cols: [13, 19.4, 24.4], size, color: INK, align: 'l', lc: '#cddcf6', line: 0.25, looks }); };
  const bag = [['tb:notebook', '수첩과 연필'], ['tb:camera', '사진기'], ['tb:cup', '마실 물']];
  if (wide) {
    const end = head(s, t, '솔내\n반나절 답사', { size: 6.8, hit: '반나절' });
    table(39.5, 7, 55.5, H - 13, 3);
    const y = end + 3, row = Math.min((H - y - 10) / 3, 7);
    bag.forEach(([art, text], i) => { s.dot(9.6, y + row * (i + 0.5), 5, '#d3e3fb'); s.art(art, 7.9, y + row * (i + 0.5) - 1.7, 3.4, '#174fc4'); s.text(text, 14, y + row * (i + 0.5) - 2, 24, 3.1, { bold: true, color: INK }); });
    return;
  }
  const end = head(s, t, '솔내 반나절 답사', { size: s.pick(0, 11, 12), hit: '반나절' });
  drop(s, 'ring');
  const top = end + s.pick(0, 4.4, 8), foot = s.pick(0, 29, 52), h = H - top - foot;
  table(5, top, 90, h, s.pick(0, 4, 4.4));
  const cy = top + h + s.pick(0, 10, 16), d = s.pick(0, 11, 14);
  bag.forEach(([art, text], i) => { const cx = 28 + i * 27; s.dot(cx, cy, d, '#d3e3fb'); s.art(art, cx - d * 0.31, cy - d * 0.31, d * 0.62, '#174fc4'); s.text(text, cx - 13, cy + d / 2 + 0.8, 26, s.pick(0, 3.7, 4.4), { bold: true, color: INK, align: 'c' }); });
}

// 마무리: 다른 고장 친구에게 보내는 엽서
function townCard(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  drop(s, 'ring', 'spark');
  const [x, y, w, h] = wide ? [7, 5.4, 86, H - 10.8] : [6, s.pick(0, 7, 16), 88, H - s.pick(0, 14, 34)];
  s.tile(x, y, w, h, CREAM, s.pick(2, 3));
  const letter = wide ? '장날 떡부터 맛보고\n은행나무길을 천천히 걸어 봐.\n솔내천 다리에서 물고기도\n같이 찾아보자!' : '장날 떡부터 맛보고\n은행나무길을 천천히 걸어 봐.\n솔내천 다리에서\n물고기도 같이 찾아보자!';
  const end = head(s, t, wide ? '솔내로\n놀러 와!' : '솔내로 놀러 와!', { x: x + s.pick(4.6, 5), y: y + s.pick(3, 5, 9), w: s.pick(44, 60), size: s.pick(7.6, 9.4, 10), hit: '놀러 와!' });
  const size = s.pick(3.1, 4, 4.8), low = s.text(letter, x + s.pick(4.6, 5), end + s.pick(1.8, 3.4, 6), s.pick(42, 78), size, { color: INK, lh: 1.42 });
  // 우표
  const sw = s.pick(13, 15, 17), sx = x + w - sw - s.pick(4, 5), sy = y + s.pick(3.6, 5, 9);
  s.rect(sx, sy, sw, sw * 1.16, '#d3e3fb', { line: 0.5, lc: BLUE });
  put(s, 'pin', sx + sw / 2, sy + sw * 0.56, sw * 0.52, RED);
  // 받는 사람과 고장 풍경
  const gx = wide ? 55 : x, gw = wide ? x + w - gx : w, gh = wide ? H * 0.33 : Math.min(y + h - low - size * 5, 46), gy = y + h;
  if (wide) s.shape('dash', 52 - (h - 8) / 2, y + h / 2 - 0.4, h - 8, 0.8, '#d9c69a', { rot: 90 });
  const ay = wide ? sy + sw * 1.16 - 6 : low + size;
  s.text(wide ? '받는 사람\n바다 고장에\n사는 친구' : '받는 사람: 바다 고장에 사는 친구', wide ? 56 : x + 5, wide ? sy + 1 : ay, wide ? 18 : 76, s.pick(3, 3.8, 4.4), { bold: true, color: '#174fc4', lh: 1.45 });
  const g = stage(s, [gx, gy - gh, gw, gh], 40, 18, 0.5, 1);
  g.put('hill', 20, 15.6, 39, MEADOW, { h: 4.8 });
  g.put('tree', 6, 9.5, 7, LEAF); g.put('tree', 34, 9, 8, LEAF);
  g.put('school', 20, 8.2, 17, '#f08a3c');
}

export const WORLD_PAGES = {
  tclass: [
    ['ask', '생각 열기', classAsk], ['survey', '우리 반 조사', classSurvey], ['core', '세 가지 마음', classCore, '#fffaf6'], ['words', '바꿔 말하기', classWords],
    ['sorry', '사과하는 순서', classSorry], ['week', '일주일 실천표', classWeek], ['promise', '우리 반 약속', classPromise, '#ffe9e4'],
  ],
  tearth: [
    ['hot', '올라간 온도', earthHot, INK], ['why', '더워지는 까닭', earthWhy, '#eaf5fe'], ['waste', '쓰레기 조사', earthWaste], ['sort', '분리배출 표', earthSort],
    ['day', '하루 실천', earthDay, '#fffbe9'], ['plan', '모둠 계획', earthPlan], ['tree', '실천 나무', earthTree, '#dff0fb'],
  ],
  ttown: [
    ['map', '고장 지도', townMap], ['vote', '소개할 곳 조사', townVote], ['market', '솔내장 이야기', townMarket], ['river', '어제와 오늘', townRiver],
    ['stops', '조사하는 순서', townStops, '#f1f6ff'], ['trip', '답사 계획표', townTrip], ['card', '초대 엽서', townCard, BLUE],
  ],
};
