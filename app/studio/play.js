// 새 기본 틀 두 벌: 학예회 무대(막과 조명) · 픽셀 퀘스트(옛 게임 화면). 짜는 도구는 kit.js.
import { sheet, family, BRUSH, HEAVY } from './kit.js';

/* ── 학예회 무대 ─────────────────────────────── */
const CRIMSON = '#A5122A', WINE = '#4A0A1B', GOLD = '#F3BF4A', BLUSH = '#FFF1EC', TEAL = '#0F6E73';

/** 주름 잡힌 막: 진홍 바탕에 굵기가 다른 어두운 골을 되풀이한다. 넓은 막일수록 골이 많다. */
function curtain(s, x, y, w, h, folds, base = CRIMSON) {
  if (base) s.rect(x, y, w, h, base);
  const step = w / folds;
  for (let i = 0; i < folds; i++) {
    s.rect(x + step * i, y, step * 0.42, h, WINE, { op: 62 });
    s.rect(x + step * (i + 0.42), y, step * 0.2, h, WINE, { op: 28 });
  }
}

function stageCover(a) {
  const s = sheet(a), H = s.H, tall = s.mode === 'tall';
  const floor = H - s.pick(12, 17, 22), wide = s.pick(84, 96, 104), pool = s.pick(13, 17, 22);
  curtain(s, 0, 0, 100, floor, s.pick(11, 8, 6), null);
  s.rect(-0.5, floor, 101, H - floor, WINE);
  // 빛줄기 둘: 넓고 옅은 것 위에 좁고 밝은 것
  s.shape('tri', 50 - wide / 2, -8, wide, floor + 8 + pool * 0.3, GOLD, { op: 19 });
  s.shape('tri', 50 - wide * 0.3, -8, wide * 0.6, floor + 8 + pool * 0.3, GOLD, { op: 16 });
  const top = s.pick(6, 9, 12);
  s.text('5학년 3반 학급 연극 발표회', 10, top, 80, s.pick(3.4, 4.6, 5.4), { bold: true, color: BLUSH, align: 'c' });
  if (tall) s.text('별\n주\n부\n전', 25, 26, 50, 36, { font: BRUSH, color: BLUSH, align: 'c', lh: 0.96, max: Math.min(floor - 34, 115) });
  else {
    const size = Math.min(30, H * 0.47);   // 붓 글꼴은 글자 폭이 크기의 3분의 2쯤이라 30 이어도 장 안에 든다
    // 정사각형과 세로 장에서는 제목 아래 무대에 두 사람이 선다
    const y = s.mode === 'wide' ? (top + 5 + floor - pool * 0.3) / 2 - size * 0.55 : top + 6 + (H - 100) * 0.12, w = Math.min(38, (floor - y - size * 1.18) / 1.18);
    if (s.mode !== 'wide') { s.art('pp:amazed', 50 - w - 1, floor + 0.9 - w * 1.2024, w, null, { fx: true }); s.art('pp:hoodie', 51, floor + 0.9 - w * 1.2024, w); }
    s.text('별주부전', 1, y, 98, size, { font: BRUSH, color: BLUSH, align: 'c', lh: 1.1, fit: false });
  }
  s.shape('circle', 50 - wide / 2, floor + pool * 0.3 - pool / 2, wide, pool, GOLD);
  s.text('10월 22일 금요일 오후 2시, 학교 강당', 14, floor + pool * 0.3 - s.pick(2.3, 2.9, 3.1), 72, s.pick(3.4, 4.2, 4.4), { bold: true, color: WINE, align: 'c' });
  return s.items;
}

const CAST = [
  ['토끼', '이서윤', '말솜씨가 좋다', 'pp:amazed', GOLD, 17.6],
  ['자라', '박도현', '맡은 일은 해낸다', 'pp:hoodie', TEAL, 17.6],
  ['용왕', '김하준', '토끼 간을 찾는다', 'pp:arms-crossed', CRIMSON, 23],
  ['문어 장군', '정유나', '참견을 잘한다', 'pp:idea', GOLD, 20],
];
function stageCast(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', roomy = H > 115;
  const y = s.text('등장인물', 7, s.pick(4, roomy ? 7 : 4, 9), 86, s.pick(Math.min(16, H * 0.222), roomy ? 22 : 15, 28), { font: BRUSH, color: CRIMSON, lh: 1.1, fit: false });
  const cols = wide ? 4 : 2, rows = 4 / cols, head = wide ? 0 : y + 1, rowH = (H - head) / rows, shelf = s.pick(16.6, 15.4, 18.6), cell = 100 / cols;
  // 넓은 장에서는 이름표의 왼쪽 선(7 부터 22.5 간격) 위에 사람을 세운다
  const mid = (c) => (wide ? 16.4 + 22.5 * c : cell * (c + 0.5));
  for (let r = 0; r < rows; r++) {
    const edge = head + rowH * (r + 1) - shelf, line = CAST.slice(r * cols, r * cols + cols);
    // 넓은 장에서는 제목이 없는 오른쪽 두 사람이 더 크다
    const widths = line.map(([, , , , , w]) => (wide ? w * Math.min(1.1, H / 56.25) : Math.min(cell * 0.86, (rowH - shelf - 1) / 1.2)));
    line.forEach(([, , , , color], c) => s.dot(mid(c), edge - widths[c] * 0.45, widths[c] * s.pick(1.03, 1.14), color));
    line.forEach(([, , , art], c) => s.art(art, mid(c) - widths[c] / 2, edge + 0.6 - widths[c] * 1.2024, widths[c]));
    s.rect(-0.5, edge, 101, shelf + 0.4, WINE);
    line.forEach(([role, actor, what], c) => {
      const left = wide ? 7 + 22.5 * c : cell * c + (c ? 5 : 7), size = s.pick(4.8, 6, 7.4);
      const b = s.text(role, left, edge + s.pick(1.2, 1.4, 1.8), s.pick(21, 26), size, { font: BRUSH, color: GOLD, lh: 1.15, fit: false });
      if (wide) s.text(`${actor}\n${what}`, left, b, 21.6, 2.8, { color: BLUSH, lh: 1.35, fit: false });
      else {
        s.text(actor, left + 26, edge + s.pick(0, 3.4, 4.4), 14, s.pick(0, 3, 3.6), { bold: true, color: BLUSH });
        s.text(what, left, b, 40, s.pick(0, 3.2, 4), { color: BLUSH });
      }
    });
  }
  return s.items;
}

const ACTS = [
  ['1막', '바닷가', '자라가 토끼를 만나\n용궁으로 데려간다', '12분'],
  ['2막', '용궁', '간을 두고 왔다는\n말에 용왕이 속는다', '15분'],
  ['3막', '다시 뭍으로', '토끼는 숲으로 가고\n자라만 남는다', '8분'],
];
function stageActs(a) {
  const s = sheet(a), H = s.H;
  if (s.mode === 'wide') {
    const col = 100 / 3, drop = [0.47, 0.38, 0.29];
    ACTS.forEach(([no, place, story, min], i) => {
      const x = col * i, h = H * drop[i], left = x + (i ? 4 : 7);
      curtain(s, x, 0, col, h, 3);
      s.rect(x, h, col, 1.1, GOLD);
      const y = s.text(no, left, h + 2, col - 8, 9.5, { font: BRUSH, color: GOLD, lh: 1.1 });
      s.text(`${place}, ${min}`, left, y, col - 6, 3.8, { bold: true, color: BLUSH });
      s.text(story, left, y + 5.2, col - 6, 3.1, { color: BLUSH, lh: 1.4 });
    });
    s.text('쉬는 시간 없이\n35분 동안 이어져요', col * 2 + 4, H - 11.4, 28, 3.1, { bold: true, color: GOLD });
    s.text('막이 세 번 올라요', 7, 2.6, 92, 12, { font: BRUSH, color: BLUSH, lh: 1.1, fit: false });
    return s.items;
  }
  const tall = s.mode === 'tall', big = tall ? 24 : 14.4;
  const head = s.text(tall ? '막이 세 번\n올라요' : '막이 세 번 올라요', 7, s.pick(0, H > 115 ? 7 : 5, 9), 92, big, { font: BRUSH, color: BLUSH, lh: 1.08, fit: false }) + s.pick(0, 4, 8);
  const row = (H - head) / 3, open = [46, 32, 18], k = Math.min(1.2, row / 24.5);
  ACTS.forEach(([no, place, story, min], i) => {
    const y = head + row * i, w = open[i], left = w + 5, room = 95 - left;
    curtain(s, 0, y, w, row - 1.4, [5, 4, 2][i]);
    s.rect(w, y, 1.1, row - 1.4, GOLD);
    // 막 번호 옆에 곳과 시간을 나란히 놓고, 줄거리는 그 아래에 크게
    const t = y + (row - 1.4 - 21.8 * k) / 2, b = s.text(no, left, t, 15 * k, 9 * k, { font: BRUSH, color: GOLD, lh: 1.1 });
    s.text(`${place}, ${min}`, left + 14.6 * k, t + 3.3 * k, room - 14.6 * k + 3, 3.9 * k, { bold: true, color: BLUSH });
    s.text(story, left, b + 0.6 * k, room, 4.1 * k, { color: BLUSH, lh: 1.35 });
  });
  return s.items;
}

function stageGuide(a) {
  const s = sheet(a), H = s.H, roomy = H > 115;
  // 무대를 둘러싼 객석: 줄마다 두꺼운 고리 하나. 바깥 절반이 노란 줄(가족 자리)이다
  const cx = s.pick(100, 100, 50), cy = s.pick(H / 2, H, H), r0 = s.pick(13, 15, 17), R = s.pick(Math.min(44, H * 0.75), Math.min(60, H * 0.75 - 33), 68);
  const n = Math.round((R - r0) / 7.4), pitch = (R - r0) / n;
  for (let i = 1; i <= n; i++) s.ring(cx, cy, (r0 + pitch * i) * 2, i > n / 2 ? GOLD : BLUSH, 4);
  s.dot(cx, cy, r0 * 2, CRIMSON);
  s.text('무대', cx - s.pick(11, 12, 7), cy - s.pick(2.8, 7, 9), s.pick(10, 11, 14), s.pick(4.4, 5, 6.4), { font: BRUSH, color: BLUSH, align: 'c' });
  const y = s.text('오후 2시에\n막이 올라요', 7, s.pick(5, roomy ? 7 : 5, 10), 88, s.pick(12, roomy ? 21 : 17, 23), { font: BRUSH, color: BLUSH, lh: 1.08, fit: false });
  const z = s.text('10월 22일 금요일, 학교 강당', 7, y + 1.5, s.pick(48, 86), s.pick(3.6, 4.6, 5.8), { bold: true, color: BLUSH });
  s.text('1시 40분부터 들어올 수 있어요.\n노란 줄이 가족 자리예요.\n휴대폰 소리는 미리 꺼 주세요.', 7, z + s.pick(1.6, 2, 3), s.pick(46, 80), s.pick(3, 3.8, 5), { color: BLUSH, lh: 1.6 });
  return s.items;
}

/** 2막의 한 장면: 바닷속 용궁에서 용왕과 토끼가 마주 선다. 토끼의 말풍선이 더 크다. */
const SEA = '#0A4448';
function stageScene(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', roomy = H > 115;
  const floor = H - s.pick(10, 15, 24), kw = s.pick(22, roomy ? 38 : 30, 42), rw = s.pick(29, roomy ? 44 : 37, 50);
  const kx = s.pick(5, 4, 2), rx = 100 - rw - s.pick(4, 3, 1);
  // 두 사람을 따로 비추는 빛
  s.shape('tri', kx + kw / 2 - kw * 0.75, -10, kw * 1.5, floor + 10, BLUSH, { op: 12 });
  s.shape('tri', rx + rw / 2 - rw * 0.8, -10, rw * 1.6, floor + 10, GOLD, { op: 26 });
  s.art('pp:arms-crossed', kx, floor + 0.8 - kw * 1.2024, kw);
  s.art('pp:amazed', rx, floor + 0.8 - rw * 1.2024, rw, null, { fx: true });
  s.rect(-0.5, floor, 101, H - floor + 0.4, WINE);
  if (wide) {
    s.text('2막, 용궁', 7, 3, 30, 6, { font: BRUSH, color: GOLD, lh: 1.15 });
    s.text('토끼야,\n네 간을 내놓아라', 7, 10.4, 34, 3.3, { bold: true, color: BLUSH, lh: 1.35 });
    s.shape('bubble2', 32, H * 0.2, 41, H * 0.6, BLUSH, { fx: true });
    s.text('간은 숲속에\n두고 왔지요!', 33.5, H * 0.2 + H * 0.27 - 8.6, 38, 7.8, { font: BRUSH, color: CRIMSON, align: 'c', lh: 1.12 });
  } else {
    const y = s.text('2막, 용궁', 7, s.pick(0, roomy ? 7 : 5, 11), 60, s.pick(0, 8, 12), { font: BRUSH, color: GOLD, lh: 1.15 });
    const z = s.text('토끼야,\n네 간을 내놓아라', 7, y + 0.6, 50, s.pick(0, 4, 5.4), { bold: true, color: BLUSH, lh: 1.35 });
    const by = z + s.pick(0, roomy ? 3 : -8, 6), bh = floor - rw * 1.2 - by + s.pick(0, 4, 6), bx = s.pick(0, roomy ? 26 : 44, 10), bw = 97 - bx;
    s.shape('bubble2', bx, by, bw, bh, BLUSH, { fx: true });
    const size = Math.min(bw * 0.2, bh * 0.3);
    s.text('간은 숲속에\n두고 왔지요!', bx + 2, by + bh * 0.45 - size * 1.12, bw - 4, size, { font: BRUSH, color: CRIMSON, align: 'c', lh: 1.12 });
  }
  const ask = s.pick(3.8, 4.3, 5.6);
  s.text(s.pick('용왕은 이 말을 믿을까요? 여러분이라면 어떻게 할까요?', '용왕은 이 말을 믿을까요?\n여러분이라면 어떻게 할까요?'), 7, floor + (H - floor) / 2 - ask * s.pick(0.65, 1.3), 86, ask, { bold: true, color: GOLD, align: 'c' });
  return s.items;
}

/** 연습 기록: 위에는 물결 막, 아래에는 발밑 조명을 둔 작은 무대에 막대 차트를 세운다. */
function stagePractice(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', roomy = H > 115;
  const n = s.pick(6, 4, 3), sw = 100 / n, drop = s.pick(5.6, 7.4, 11), floor = H - s.pick(5, 6.4, 11);
  for (let i = 0; i < n; i++) s.shape('circle', sw * i - 0.4, -drop, sw + 0.8, drop * 2 + 1.1, GOLD);
  for (let i = 0; i < n; i++) s.shape('circle', sw * i, -drop, sw, drop * 2, CRIMSON);
  const lamp = s.pick(4, 5.6, 9), lamps = s.pick(8, 6, 4);
  for (let i = 0; i < lamps; i++) s.dot(100 / lamps * (i + 0.5), floor, lamp, GOLD);
  s.rect(-0.5, floor, 101, H - floor + 0.4, WINE);
  const data = { kind: 'bar', labels: ['1주', '2주', '3주', '4주', '5주'], series: [{ name: '틀린 대사', values: [42, 30, 19, 8, 3] }], unit: '번', palette: 'warm', color: WINE };
  const note = '금요일마다 처음부터\n끝까지 맞춰 보면서\n틀린 대사를 셌어요';
  if (wide) {
    s.text('틀린\n대사가\n줄었어요', 7, drop + 2 + (H - 56.25) * 0.4, 32, 7.9, { font: BRUSH, color: CRIMSON, lh: 1.08, fit: false });
    s.text(note, 7, floor - lamp / 2 - 13.4, 30, 2.8, { bold: true, color: WINE, lh: 1.4 });
    s.chart(35, drop + 3, 61, floor - lamp / 2 - drop - 4, data);
    return s.items;
  }
  const y = s.text('틀린 대사가\n줄었어요', 7, drop + s.pick(0, roomy ? 6 : 3, 8), 88, s.pick(0, roomy ? 17 : 12.4, 20), { font: BRUSH, color: CRIMSON, lh: 1.08, fit: false });
  const z = s.text('금요일마다 처음부터 끝까지\n맞춰 보면서 틀린 대사를 셌어요', 7, y + 1.4, 86, s.pick(0, roomy ? 4 : 3.6, 5), { bold: true, color: WINE, lh: 1.4 });
  s.chart(5, z + s.pick(0, 2, 4), 90, floor - lamp / 2 - z - s.pick(0, 3, 6), data);
  return s.items;
}

const CREW = [['모둠', '사람', '한 일'], ['대본', '4명', '옛이야기를 연극으로 고쳤다'], ['무대 그림', '6명', '바다와 용궁을 천에 그렸다'], ['소품과 의상', '6명', '토끼 귀와 등딱지를 만들었다'], ['소리와 조명', '4명', '파도 소리를 녹음했다']];
/** 무대 뒤 사람들: 막 뒤에서 두 사람이 고개를 내민다. */
function stageCrew(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', roomy = H > 115;
  const y = s.text('무대 뒤에\n스무 명이 더 있어요', 7, s.pick(2.6, roomy ? 7 : 4, 10), 90, s.pick(Math.min(10, H * 0.142), roomy ? 13.2 : 12, 13.2), { font: BRUSH, color: CRIMSON, lh: 1.08, fit: false });
  const looks = {};
  CREW[0].forEach((_, c) => { looks['0:' + c] = { bgc: WINE, color: GOLD, bold: true }; });
  for (let r = 1; r < 5; r++) { looks[r + ':0'] = { bold: true }; looks[r + ':1'] = { bold: true, color: CRIMSON }; }
  const size = s.pick(2.9, 3.6, 3.6), top = y + s.pick(1.4, 3, 5), tw = s.pick(66, 86), th = s.pick(H - top - 3.4, roomy ? 46 : 38, 56);
  s.table(CREW, 7, top, tw, th, { size, cols: [1.25, 0.7, 2.7], color: WINE, lc: WINE, line: 0.16, looks });
  // 막은 사람보다 나중에 그려 몸을 가린다
  const cx = s.pick(87, 48, 42), cy = s.pick(0, top + th + s.pick(0, 4, 7)), room = H - cy, pw = s.pick(20, Math.min(34, room / 1.12), 46);
  if (wide) { s.art('pp:cheeky', cx - 13, H - pw * 1.16, pw, null, { fx: true }); }
  else { s.art('pp:cheeky', cx - pw * 0.64, H - pw * 1.12, pw, null, { fx: true }); }
  curtain(s, cx, cy, 100 - cx + 0.4, room + 0.4, s.pick(3, 6, 6));
  s.rect(cx, cy, s.pick(0.9, 1.1), room + 0.4, BLUSH);
  return s.items;
}

const SHOUTS = [
  ['영차, 영차!', '1막, 자라가\n바다를 건널 때', GOLD, WINE, CRIMSON],
  ['안 돼요!', '2막, 용왕이\n간을 달라고 할 때', BLUSH, WINE, CRIMSON],
  ['깡충, 깡충!', '3막, 토끼가\n숲으로 달아날 때', TEAL, BLUSH, GOLD],
];
/** 객석에서 함께 외치기: 아래에 뒷모습 객석, 그 위로 말풍선 셋이 떠오른다. */
function stageTogether(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', roomy = H > 115, k = Math.min(1.2, H / 56.25);
  const heads = s.pick(9, 6, 5), step = 100 / (heads - 1), d = step * 0.8, base = H - d * s.pick(0.36, 0.3);
  for (let i = 0; i < heads; i++) s.dot(step * i, base + (i % 2) * d * 0.16, d, WINE);
  const y = s.text('객석에서 함께\n외쳐 주세요', 7, s.pick(2.8, roomy ? 6 : 3.4, 10), 90, s.pick(8 * k, roomy ? 14.4 : 11, 16.4), { font: BRUSH, color: BLUSH, lh: 1.08, fit: false });
  const low = base - d / 2 - s.pick(1, 1.5, 3);
  const spots = wide ? [[3.6, low - 25.4 * k, 31, 25.4 * k], [36, low - 30.6 * k, 31, 25.4 * k], [67, low - 40 * k, 31, 25.4 * k]] : (() => {
    const h = (low - y - s.pick(0, 1, 4)) / 2.64, gap = h * -0.18, w = s.pick(0, roomy ? 67 : 58, 78);   // 좌우로 엇갈리니 위아래는 조금 포개도 된다
    return [0, 1, 2].map((i) => [i === 1 ? 94 - w : 6, y + s.pick(0, 1, 4) + (h + gap) * i, w, h]);
  })();
  SHOUTS.forEach(([word, cue, bg, ink, loud], i) => {
    const [x, t, w, h] = spots[i], body = h * 0.88;
    s.shape('bubble2', x, t, w, h, bg, i === 1 ? { fx: true } : {});
    const cs = s.pick(Math.min(3, 2.8 * k), roomy ? 3.5 : 3, 4.4), line = wide ? cue : cue.replace('\n', ' '), size = Math.min(s.pick(6 * k, 11, 14), (h * 0.67 - cs * 1.35 * (wide ? 2 : 1)) * 0.8);
    const all = size * 1.12 + cs * 1.35 * (wide ? 2 : 1), z = s.text(word, x + 1, t + (body - all) / 2, w - 2, size, { font: BRUSH, color: loud, align: 'c', lh: 1.12 });
    s.text(line, x + 1, z, w - 2, cs, { bold: true, color: ink, align: 'c', lh: 1.35 });
  });
  return s.items;
}

/* ── 픽셀 퀘스트 ─────────────────────────────── */
const DEEP = '#0D2B2E', MINT = '#7CF5C4', LEMON = '#FFE45C', CORAL = '#FF6B5E', WHITE = '#FFFFFF';

/** 모서리가 한 칸씩 깎인 상자(옛 게임의 대화 상자). u: 한 칸 */
const chip = (s, x, y, w, h, color, u = 1.2) => { s.rect(x + u, y, w - u * 2, h, color); s.rect(x, y + u, w, h - u * 2, color); };

function pixelCover(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', roomy = H > 115;
  const ground = H - s.pick(9, 12, 20), hill = s.pick(6, 8, 13), u = s.pick(1.5, 2, 2.6);
  const heart = s.pick(4.6, roomy ? 8 : 6, 10);
  const square = s.mode === 'even' && !roomy;   // 정사각형은 체력을 제목 오른쪽에 둔다
  for (let i = 0; i < 3; i++) s.art('px:heart', (square ? 95 - heart * 3.24 : 7) + i * heart * 1.12, s.pick(3.4, 6, 9), heart, CORAL);
  const size = s.pick(14, roomy ? 22 : 17, 23);
  const y = s.text('분수 성을\n되찾아라', 7, s.pick(10, roomy ? 16 : 5, 22), 90, size, { font: HEAVY, color: LEMON, lh: 1.05, fit: false });
  const cw = wide ? 36 : Math.min(74, (ground - hill - y - (s.mode === 'tall' ? 12 : 2)) / 0.917), cx = 97 - cw;
  s.rect(-0.5, ground, 101, H - ground + 0.6, MINT);
  s.rect(cx - u * 4, ground - hill * 0.5, 104 - cx + u * 4, hill, MINT);
  s.rect(cx - u, ground - hill, 104 - cx + u, hill, MINT);
  s.art('px:castle', cx, ground - hill - cw * 22 / 24, cw, CORAL);
  const m = s.pick(9, roomy ? 20 : 15, 17);
  s.art('px:human-arms-up', s.pick(42, 7, 2), ground - m, m, WHITE);
  const label = '5학년 분수 단원 정리 게임', ls = s.pick(3.4, 4.6, 5.6);
  if (s.mode !== 'tall') s.text(label, 7, ground + s.pick(2.1, 2.9), s.pick(46, 52), ls, { bold: true, color: DEEP });
  else s.text(label, 7, y + 1.5, 80, ls, { bold: true, color: WHITE });
  const bw = s.pick(22, 31, 44), bh = s.pick(7, 8.4, 11.5), bx = 97 - bw, by = ground + (H - ground - bh) / 2 - (wide ? 1.4 : 0);
  chip(s, bx, by, bw, bh, DEEP, s.pick(0.9, 1.2, 1.5));
  s.text('시작하기', bx, by + bh / 2 - s.pick(2.4, 2.9, 4), bw, s.pick(4, 4.8, 6.6), { font: HEAVY, color: LEMON, align: 'c', lh: 1.2 });
  return s.items;
}

const STEPS = [
  ['1', '분모가 같은\n분수 계산', 'px:flag', CORAL, DEEP],
  ['2', '통분해서\n크기 비교하기', 'px:key', LEMON, DEEP],
  ['3', '분모가 다른\n분수 덧셈', 'px:sword', WHITE, DEEP],
  ['4', '세 분수를\n이어서 계산', 'px:castle', DEEP, MINT],
];
function pixelMap(a) {
  const s = sheet(a), H = s.H;
  if (s.mode === 'wide') {
    s.text('네 단계를\n올라가요', 7, 3.2, 50, 10.2, { font: HEAVY, color: DEEP, lh: 1.05, fit: false });
    STEPS.forEach(([no, name, art, bg, ink], i) => {
      const x = 25 * i, h = 21 + (H * 0.63 - 21) / 3 * i, y = H - h, left = x + (i ? 3 : 7);
      s.rect(x, y, 25.2, h, bg);
      s.text(no, left, y + 1.5, 12, 9, { font: HEAVY, color: ink, lh: 1 });
      s.text(name, left, y + 10.6, 25 - (i ? 5 : 8), 3, { bold: true, color: ink, lh: 1.3 });
      if (i) s.art(art, x + (i === 1 ? 13.5 : 5.5), y - (i === 1 ? 8.6 : 13), i === 1 ? 11 : 14, DEEP);
    });
    return s.items;
  }
  const head = s.text('네 단계를\n올라가요', 7, s.pick(0, 6, 10), 90, s.pick(0, H > 115 ? 19 : 15, 23), { font: HEAVY, color: DEEP, lh: 1.05, fit: false }) + s.pick(0, 4, 8);
  const foot = 3, h = (H - head - foot) / 4;   // 맨 아래 단은 바닥만큼 더 두껍다
  STEPS.forEach(([no, name, art, bg, ink], i) => {
    const y = H - foot - h * (i + 1), x = 17 * i, ns = s.pick(0, 13, 16), ts = s.pick(0, 4.2, 5);
    s.rect(x, y, 100 - x, i ? h + 0.2 : h + foot + 0.6, bg);
    s.text(no, x + (i ? 4 : 7), y + h / 2 - ns / 2, 12, ns, { font: HEAVY, color: ink, lh: 1 });
    s.text(name, x + (i ? 17 : 20), y + h / 2 - ts * 1.3, 78 - x, ts, { bold: true, color: ink });
    if (i) s.art(art, x - 15.5, y + h - 14, 14, DEEP);
  });
  return s.items;
}

/** 세로로 쓴 분수: 분자와 분모가 한 글상자이고 그 사이에 가로줄을 놓는다. 높이는 size 의 2.4배 */
function fraction(s, up, down, x, y, w, size, color) {
  s.text(`${up}\n${down}`, x, y, w, size, { font: HEAVY, color, align: 'c', lh: 1.2, fit: false });
  s.rect(x, y + size * 1.15, w, size * 0.1, color);
}
function pixelQuiz(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', tall = s.mode === 'tall', roomy = H > 115;
  const size = s.pick(11.6, roomy ? 17.6 : 15.5, 22), top = s.pick(10 + (H - 56.25) * 0.25, roomy ? 22 + (H - 125) * 0.4 : 17, 22), fw = size * 0.86, box = s.pick(17.6, roomy ? 46 : 40, 60), by = H - box;
  s.text('두 분수를 더하면 얼마일까요?', 7, s.pick(4.2, 6, 10), s.pick(52, 86), s.pick(4, 5.4, 6), { bold: true, color: DEEP });
  fraction(s, '2', '3', 7, top, fw, size, DEEP);
  s.text('+', 7 + fw, top + size * 0.7, size * 0.8, size, { font: HEAVY, color: DEEP, align: 'c', lh: 1 });
  fraction(s, '1', '4', 7 + fw + size * 0.8, top, fw, size, DEEP);
  if (wide || tall) s.text('= ?', 8.2 + fw * 2 + size * 0.8, top + size * 0.7, size * 1.5, size, { font: HEAVY, color: DEEP, align: 'c', lh: 1, fit: false });
  // 상대와 남은 체력
  const e = wide ? Math.min(33, by - 12) : tall ? 44 : Math.min(40, by - 27), hw = s.pick(33, 36, 38), hx = s.pick(60, 57, 7), hy = s.pick(5, 17, by - 32);
  s.art('px:alien', tall ? 46 : 93 - e + (hw - e) / -2 * (wide ? 1 : 0), by - e * 0.96, e, CORAL);
  s.text('외계인 체력', hx, hy, hw, s.pick(2.8, 3.2, 4), { bold: true, color: DEEP });
  const bar = hy + s.pick(4, 4.6, 5.8), thick = s.pick(2.6, 3, 4);
  s.rect(hx, bar, hw, thick, DEEP);
  for (let i = 0; i < 6; i++) s.rect(hx + 0.6 + i * (hw - 1.2) / 10, bar + 0.6, (hw - 1.2) / 10 - 0.5, thick - 1.2, CORAL);
  s.rect(-0.5, by, 101, box, DEEP);
  const cols = wide ? 4 : 2, rows = 4 / cols, cw = (86 - 2.4 * (cols - 1)) / cols, pad = s.pick(2.8, 4.4, 6.4), ch = (box - pad * 2 - 2.4 * (rows - 1)) / rows;
  [['3', '7'], ['11', '12'], ['5', '6'], ['3', '12']].forEach(([up, down], i) => {
    const x = 7 + (cw + 2.4) * (i % cols), y = by + pad + (ch + 2.4) * Math.floor(i / cols), ns = s.pick(3.4, 4.6, 5.6), ts = ch * s.pick(0.36, 0.39), bar = ts * 1.3;
    chip(s, x, y, cw, ch, WHITE);
    s.text(`${i + 1}`, x + 2.2, y + ch / 2 - ns * 0.6, 10, ns, { font: HEAVY, color: '#B3261B', lh: 1.2 });
    fraction(s, up, down, x + cw / 2 - bar / 2 + 1, y + ch / 2 - ts * 1.2, bar, ts, DEEP);
  });
  return s.items;
}

/** 속이 찬 픽셀 하트: 가로 13칸, 세로 11칸. q: 한 칸 */
const HEART = [[2, 0, 3, 1.1], [8, 0, 3, 1.1], [1, 1, 5, 1.1], [7, 1, 5, 1.1], [0, 2, 13, 3.1], [1, 5, 11, 1.1], [2, 6, 9, 1.1], [3, 7, 7, 1.1], [4, 8, 5, 1.1], [5, 9, 3, 1.1], [6, 10, 1, 1]];
const pixelHeart = (s, x, y, q, color) => HEART.forEach(([cx, cy, w, h]) => s.rect(x + cx * q, y + cy * q, w * q, h * q, color));

const RULES = [['px:clock', '한 문제를 3분 안에 풀어요'], ['px:alien', '맞히면 외계인 체력이 줄어요'], ['px:heart', '틀리면 하트 하나가 사라져요'], ['px:lightbulb', '다 잃으면 힌트 카드를 받아요']];
function pixelRules(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', roomy = H > 115;
  const size = s.pick(9.6, roomy ? 15 : 12.6, 19), text = s.pick(3.2, roomy ? 4.6 : 4, 5.2), icon = text * 1.75;
  const top = s.pick(5, roomy ? 8 : 6, 11), y = s.text('모둠마다\n하트 세 개', 7, top, 90, size, { font: HEAVY, color: DEEP, lh: 1.08, fit: false });
  const gap = wide ? (H - y - 7) / 4 : s.pick(0, roomy ? 9.4 : 7.6, 11), from = y + s.pick(2.4, 3.4, 6);
  const q = s.pick(Math.min(4.5, H * 0.074), Math.min(7.4, (H - from - gap * 4 - 1.6) / 9)), hx = s.pick(56, 100 - 13 * q + 5, 100 - 13 * q + 6), hy = s.pick((H - q * 11) / 2, H - q * 9);
  pixelHeart(s, hx, hy, q, CORAL);
  s.rect(hx + q * 2, hy + q * 2, q, q * 2, WHITE); s.rect(hx + q * 3, hy + q * 2, q, q, WHITE);
  const big = Math.min(30, q * 5.4);
  s.text('3', hx + q * 3, hy + q * 4.4 - big * 0.5, q * 7, big, { font: HEAVY, color: DEEP, align: 'c', lh: 1, fit: false });
  RULES.forEach(([art, line], i) => {
    const t = from + gap * i;
    s.art(art, 7, t, icon, DEEP);
    s.text(line, 7 + icon + 2, t + icon / 2 - text * 0.65, s.pick(50, 80), text, { bold: true, color: DEEP });
  });
  return s.items;
}

/** 통분 힌트: 두 분수를 열 칸짜리 막대로 바꿔 길이를 본다. */
function pixelHint(a) {
  const s = sheet(a), H = s.H, roomy = H > 115;
  const y = s.text(s.pick('어느 쪽이 더 클까요?', '어느 쪽이\n더 클까요?'), 7, s.pick(4.4, roomy ? 8 : 5, 11), 78, s.pick(9, roomy ? 16 : 13, 19), { font: HEAVY, color: DEEP, lh: 1.08, fit: false });
  const foot = s.pick(13, roomy ? 25 : 18, 34), top = y + s.pick(2.4, 4, 8), rowH = (H - foot - top) / 2, stack = rowH > 32, fs = stack ? s.pick(7, 8, 10) : Math.min(s.pick(6.6, 8.4), rowH * 0.36), fw = fs * 1.35;
  [['1', '2', '5', 5, LEMON], ['2', '5', '4', 4, WHITE]].forEach(([up, down, same, n, color], r) => {
    const t = top + rowH * r, bx = stack ? 7 : 7 + fw * 2 + fs * 1.5, bt = stack ? t + fs * 2.6 : t, bw = 93 - bx, bh = stack ? rowH - fs * 2.6 - s.pick(4, 4, 6) : fs * 2.4, cell = (bw - 1.2) / 10;
    fraction(s, up, down, 7, t, fw, fs, DEEP);
    s.text('=', 7 + fw, t + fs * 0.7, fs * 1.1, fs, { font: HEAVY, color: DEEP, align: 'c', lh: 1 });
    fraction(s, same, '10', 7 + fw + fs * 1.1, t, fw, fs, DEEP);
    s.rect(bx, bt, bw, bh, DEEP);
    for (let i = 0; i < 10; i++) s.rect(bx + 1 + cell * i, bt + 1, cell - 0.8, bh - 2, i < n ? color : '#23494C');
  });
  const k = s.pick(9, roomy ? 14 : 12, 20), say = s.pick(3.6, 4.4, 5.6), ky = H - foot + (foot - k) / 2 - s.pick(0.6, 1, 2);
  s.art('px:key', 7, ky, k, DEEP);
  s.text(s.pick('분모를 10으로 맞추고 색칠한 칸을 세어요.\n더 큰 분수를 찾으면 2단계 열쇠를 얻어요.', '분모를 10으로 맞추고\n색칠한 칸을 세어 봐요'), 7 + k + 3, ky + k / 2 - say * 1.35, 90 - k - 7, say, { bold: true, color: DEEP, lh: 1.35 });
  return s.items;
}

/** 세 장 고르기: 6, 4, 2, 3, 5, 1(12분의 몇)이라 1이 되는 세 장은 꼭 세 가지다. */
const CARDS = [['1', '2'], ['1', '3'], ['1', '6'], ['1', '4'], ['5', '12'], ['1', '12']];
function pixelBoss(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', tall = s.mode === 'tall', roomy = H > 115;
  const y = s.text('세 장을 골라\n1을 만들어요', 7, s.pick(4, roomy ? 8 : 5, 11), 90, s.pick(8.6, roomy ? 15 : 12, 17.6), { font: HEAVY, color: LEMON, lh: 1.08, fit: false });
  // 고른 카드를 놓는 자리 셋
  const slot = s.pick(8.4, roomy ? 14 : 11, 15), sx = s.pick(49.6, 7), sy = s.pick(4 + (y - 4 - slot * 1.2) / 2, y + s.pick(0, 3, 6)), sign = slot * 0.6, es = slot * 0.7;
  for (let i = 0; i < 3; i++) s.rect(sx + (slot + sign) * i, sy, slot, slot * 1.2, WHITE, { hollow: true, line: 0.6, lc: MINT });
  for (let i = 0; i < 2; i++) s.text('+', sx + slot + (slot + sign) * i, sy + slot * 0.6 - es / 2, sign, es, { font: HEAVY, color: MINT, align: 'c', lh: 1, fit: false });
  s.text('= 1', sx + slot * 3 + sign * 2 + 2.4, sy + slot * 0.6 - es * 0.65, slot * 1.7, es * 1.3, { font: HEAVY, color: MINT, lh: 1, fit: false });
  // 성벽
  const teeth = s.pick(6, 4, 3), tw = 100 / (teeth * 2 - 1), th = s.pick(4, 5, 7), wall = s.pick(y + 7, sy + slot * 1.2 + th + s.pick(0, roomy ? 6 : 3.4, 8));
  for (let i = 0; i < teeth; i++) s.rect(tw * 2 * i, wall - th, tw, th + 0.3, CORAL);
  s.rect(-0.5, wall, 101, H - wall + 0.6, CORAL);
  const cols = wide ? 6 : 3, rows = 6 / cols, g = s.pick(2, 2.6, 3), note = s.pick(3.4, roomy ? 4.4 : 3.8, 5.2), foot = note * 1.4 * (tall ? 2 : 1) + s.pick(4.4, 6, 12);
  const cw = (86 - g * (cols - 1)) / cols, area = H - wall - foot - s.pick(3, 4, 6), ch = (area - g * (rows - 1)) / rows;
  CARDS.forEach(([up, down], i) => {
    const x = 7 + (cw + g) * (i % cols), t = wall + s.pick(3, 4, 6) + (ch + g) * Math.floor(i / cols), fs = Math.min(ch * 0.35, cw * 0.44);
    chip(s, x, t, cw, ch, i % 2 ? LEMON : WHITE);
    fraction(s, up, down, x + cw / 2 - fs * 0.7, t + ch / 2 - fs * 1.2, fs * 1.4, fs, DEEP);
  });
  s.text(tall ? '답은 세 가지예요.\n모두 찾으면 성문이 열려요.' : '답은 세 가지예요. 모두 찾으면 성문이 열려요.', 7, H - foot + s.pick(1, 1.6, 2), 86, note, { bold: true, color: DEEP, lh: 1.4 });
  return s.items;
}

/** 단계별로 틀린 비율: 두 문제, 두 문제, 세 문제, 세 문제를 네 모둠이 풀어 40번 가운데 0 + 1 + 1 + 4번 틀렸다(결과 장의 정답 34개와 맞다). */
function pixelChart(a) {
  const s = sheet(a), H = s.H, roomy = H > 115;
  const ground = H - s.pick(9, roomy ? 24 : 20, 34);
  const y = s.text(s.pick('4단계에서 가장 많이 틀렸어요', '4단계에서 가장\n많이 틀렸어요'), 7, s.pick(3.4, roomy ? 8 : 5, 11), 90, s.pick(6.8, roomy ? 13 : 11.6, 13.6), { font: HEAVY, color: DEEP, lh: 1.08, fit: false });
  s.chart(4, y + s.pick(1, 2, 4), 92, ground - y - s.pick(2, 4, 8), { kind: 'hbar', labels: ['1단계', '2단계', '3단계', '4단계'], series: [{ name: '틀린 비율', values: [0, 13, 8, 33] }], unit: '%', palette: 'warm', color: DEEP });
  s.rect(-0.5, ground, 101, H - ground + 0.4, DEEP);
  const m = s.pick(7, roomy ? 14 : 12, 18), say = s.pick(3.1, roomy ? 4.4 : 3.6, 5.2);
  s.art('px:human-arms-up', s.pick(86, 94 - m), ground + (H - ground - m) / 2, m, LEMON);
  s.text(s.pick('40번 가운데 6번 틀렸어요. 통분한 분자를 다시 살펴봐요.', '40번 가운데 6번 틀렸어요.\n통분할 때 분자도 곱했는지\n다시 살펴봐요.'), 7, ground + (H - ground) / 2 - say * 1.4 * s.pick(0.5, 1.5), s.pick(78, 84 - m), say, { bold: true, color: WHITE, lh: 1.4 });
  return s.items;
}

function pixelResult(a) {
  const s = sheet(a), H = s.H, tall = s.mode === 'tall';
  const y = s.text('분수 성을\n되찾았어요', 7, s.pick(5, 6, 10), 88, s.pick(10, 14.5, 21), { font: HEAVY, color: DEEP, lh: 1.05, fit: false });
  const cup = s.pick(Math.min(28, H - y - 5), 27, 50);
  s.art('px:trophy', s.pick(6, 68, 25), s.pick(H - cup - 4, 6, y + 3), cup, LEMON);
  if (s.mode === 'wide') s.text('우승은\n3모둠', 6 + cup + 1, H - cup - 1, 14, 4.6, { font: HEAVY, color: DEEP, lh: 1.15 });
  const t = s.pick(6, y + 5, y + cup + 6), [x, w] = s.pick([51, 42], [7, 86]), h = H - t - s.pick(6, 6, 9);
  chip(s, x, t, w, h, DEEP, 1.6);
  const win = { bgc: LEMON, color: DEEP, bold: true };
  s.table([['모둠', '정답', '점수'], ['3모둠', '10개', '100'], ['1모둠', '9개', '90'], ['4모둠', '8개', '80'], ['2모둠', '7개', '70']], x + 3, t + 3, w - 6, h - 6,
    { size: s.pick(3.4, H > 115 ? 5 : 4.2, 5.4), cols: [1.25, 1, 1], color: WHITE, lc: '#2F5A5C', looks: { '0:0': { color: MINT }, '0:1': { color: MINT }, '0:2': { color: MINT }, '1:0': win, '1:1': win, '1:2': win } });
  return s.items;
}

export const PLAY = [
  ...family('stage', '학예회 무대', '학급 연극이나 학예회를 알리고 순서를 보여 줄 때', [
    ['cover', '표지', CRIMSON, stageCover],
    ['cast', '등장인물', BLUSH, stageCast],
    ['acts', '막 순서', WINE, stageActs],
    ['scene', '명장면', SEA, stageScene],
    ['practice', '연습 기록', BLUSH, stagePractice],
    ['crew', '무대 뒤 사람들', GOLD, stageCrew],
    ['together', '함께 외치기', CRIMSON, stageTogether],
    ['guide', '관람 안내', TEAL, stageGuide],
  ]),
  ...family('pixel', '픽셀 퀘스트', '단원 정리나 퀴즈를 게임처럼 풀 때', [
    ['cover', '표지', DEEP, pixelCover],
    ['map', '단계 지도', MINT, pixelMap],
    ['rules', '놀이 규칙', WHITE, pixelRules],
    ['hint', '통분 힌트', CORAL, pixelHint],
    ['quiz', '문제', LEMON, pixelQuiz],
    ['boss', '모둠 도전', DEEP, pixelBoss],
    ['chart', '단계별 오답', MINT, pixelChart],
    ['result', '결과', CORAL, pixelResult],
  ]),
];
