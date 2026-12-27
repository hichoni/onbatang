// 주제 테마의 내용 장: 인터넷 예절, 디지털 디톡스, AI와 정보
import { TITLE_FONT } from '../templates.js';
import { INK, WHITE, SUN, put, tallOf, mid, label, left, head, loud, clear, same, card, dim } from './safe-kit.js';

// ================================================================ 인터넷 예절
// 단체방에 올라온 사진 한 장에서 시작해, 우리 반 조사 → 살필 것 → 말 바꾸기 → 개인 정보 → 도움 청하기 → 약속으로 이어진다.
const LEAF = '#2f9e6e';

/** 단체방 대화 장면 */
function netScene(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  const end = head(s, t, wide ? '이럴 때\n나라면\n어떻게 할까요?' : '이럴 때 나라면\n어떻게 할까요?', wide ? { w: 40, size: 7.6 } : {});
  const body = s.pick(3.2, 3.9, 4.6);
  const next = s.text('점심시간에 넘어진 친구 사진이\n우리 반 단체방에 올라왔어요.', x, end + s.pick(2.4, 2.6, 4), s.pick(39, 82), body, { color: INK, lh: 1.45 });
  if (wide) s.text('친구는 어떤 마음일까요?', x, next + 1.6, 39.5, 3.4, { bold: true, color: t.accent });
  // 대화창은 아래 끝까지 이어진다
  const px = s.pick(47.5, 8), py = s.pick(5, next + 3.5, next + 6), pw = s.pick(42.5, 84), bar = s.pick(6.6, 8.4, 10);
  card(s, px, py, pw, H - py + 5, bar, t.accent, { edge: '#bfdcff' });
  mid(s, '우리 반 단체방', px + 3, py + bar / 2, pw * 0.6, s.pick(3, 3.8, 4.4), { bold: true, color: WHITE });
  label(s, '24명', px + pw - 7, py + bar / 2, 10, s.pick(3, 3.6, 4.2), { color: WHITE });
  const top = py + bar, room = H - top, say = s.pick(3, 3.8, 4.6), face = s.pick(5.4, 7.6, 10), bx = px + face + 4.5, bh = say * 2.1, small = s.mode === 'even' && H < 115, rows = small ? 2 : 3;
  const pic = Math.min(s.pick(15, 27, 38), (room - bh * rows - (small ? 6 : 9)) / 1.1), ph = pic * 1.1, gap = (room - ph - bh * rows) / (rows + 2);
  let y = top + gap;
  put(s, 'person', px + 2.5 + face / 2, y + face / 2, face, '#ff8a3d');
  put(s, 'frame', bx + pic / 2, y + ph / 2, pic, '#60a5fa');
  put(s, 'person2', bx + pic / 2, y + ph * 0.41, pic * 0.5, '#e8508a', { rot: 74 });
  put(s, 'rays', bx + pic * 0.8, y + ph * 0.22, pic * 0.2, '#ffb300');
  y += ph + gap;
  const line = (text, w) => { s.tile(bx, y, w, bh, '#e6f0fd', bh * 0.42); mid(s, text, bx + 1.8, y + bh / 2, w - 3, say); y += bh + gap; };
  line('이 사진 진짜 웃기지?', s.pick(29.5, 40, 49));
  if (!small) {
    put(s, 'person', px + 2.5 + face / 2, y + bh / 2, face, LEAF);
    line('다른 반에도 보내자', s.pick(27.5, 37, 45));
  }
  const mine = s.pick(29, 40, 49);
  s.tile(px + pw - mine - 2.5, y, mine, bh, SUN, bh * 0.42);
  label(s, '나는 뭐라고 쓸까요?', px + pw - mine / 2 - 2.5, y + bh / 2, mine - 2, say);
}

/** 우리 반 조사: 가로 막대. 막대가 짧아지는 오른쪽 아래에 풀이를 놓는다 */
function netSurvey(s, t) {
  const { H } = s, x = left(s), w = 100 - x * 2;
  const end = head(s, t, s.pick('놀리는 댓글에 가장 속상했어요', '놀리는 댓글에\n가장 속상했어요'));
  const y = s.text('우리 반 24명에게 물었어요. 여러 개도 골랐어요.', x, end + s.pick(1.4, 2.4, 3), w, s.pick(3, 3.6, 3.7), { color: INK });
  const top = y + s.pick(1.6, 2.6, 4), tall = Math.min(H - top - s.pick(4, 7, 12), s.pick(60, 76, 100));
  s.tile(x, top, w, tall, WHITE, 2.4);
  s.chart(x + 1, top + 1, w - 2, tall - 2, { kind: 'hbar', labels: ['놀리는 댓글', '허락 없는 사진', '단체방에서 빠짐', '모르는 쪽지'], series: [{ name: '학생 수', values: [11, 9, 6, 5] }], palette: 'basic', unit: '명', color: INK });
  // 제목 오른쪽 빈자리에서 가장 긴 막대를 가리킨다
  const cw = s.pick(20, 25, 23), cx = s.pick(80.6, 80, 82), cy = s.pick(11.4, end - 5, end - 6);
  put(s, 'bubble', cx, cy, cw, SUN, { h: cw * s.pick(0.62, 0.6) });
  label(s, '24명 가운데\n11명이에요', cx, cy - cw * s.pick(0.08, 0.078), cw - 2, s.pick(3, 3.4, 3.4), { lh: 1.3 });
}

const NET_CHECK = [['사실', '직접 확인한 내용인가요?'], ['허락', '친구가 괜찮다고 했나요?'], ['마음', '내가 들어도 괜찮나요?'], ['기록', '나중에 봐도 떳떳한가요?']];
/** 살펴볼 네 가지: 큰 낱말과 질문을 줄로 나눈다 */
function netCheck(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, wide ? '올리기 전에\n네 가지를\n살펴요' : '올리기 전에\n네 가지를 살펴요', wide ? { w: 36, size: 7.8 } : { w: 66 });
  const word = s.pick(6, 7.6, 9.4), ask = same(s, NET_CHECK.map(([, b]) => b), s.pick(34, 64), s.pick(3.4, 4.2, 4.8));
  if (wide) {
    const d = Math.min(19.5, H - end - 3), cy = H - d / 2 - 2.4;
    put(s, 'circle', 32.4, cy, d, t.soft);
    put(s, 'shield', 32.4, cy, d * 0.6, t.accent);
    const y0 = 6.5, step = (H - 11) / 4;
    NET_CHECK.forEach(([a, b], i) => {
      const cy = y0 + step * (i + 0.5);
      if (i) s.rule(48.5, y0 + step * i, 44.5, '#a9cbf7', 0.3);
      mid(s, a, 48.5, cy, 13, word, { font: TITLE_FONT, color: t.accent, lh: 1.16 });
      mid(s, b, 62, cy, 34, ask, { bold: true });
    });
    return;
  }
  put(s, 'shield', 82, end - s.pick(0, 9, 9), s.pick(0, 17, 19), t.accent);
  const y0 = end + s.pick(0, 3, 7), y1 = H - s.pick(0, 15, 24), step = (y1 - y0) / 4;
  NET_CHECK.forEach(([a, b], i) => {
    const cy = y0 + step * (i + 0.5);
    if (i) s.rule(8, y0 + step * i, 84, '#a9cbf7', 0.4);
    mid(s, a, 8, cy, 20, word, { font: TITLE_FONT, color: t.accent, lh: 1.16 });
    mid(s, b, 29, cy, 64, ask, { bold: true });
  });
}

const NET_WORDS = [['그것도 몰라?', '나도 헷갈렸어. 같이 찾아볼까?'], ['왜 답 안 해?', '시간 날 때 알려 줘. 기다릴게.'], ['너 때문에 졌잖아', '']];
/** 말 바꾸기: 앞의 두 줄은 보기, 마지막 줄은 직접 채운다 */
function netWords(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  const end = head(s, t, s.pick('댓글을 이렇게 바꿔 봐요', '댓글을 이렇게\n바꿔 봐요'));
  const size = s.pick(3.5, 4, 4.6), y0 = end + s.pick(3, 3, 7), y1 = H - s.pick(8.6, 7, 14), step = (y1 - y0) / 3;
  const said = same(s, NET_WORDS.map(([a]) => a), wide ? 23 : 46, size, { bold: false }), kind = same(s, NET_WORDS.map(([, b]) => b || '나'), wide ? 43 : 61, size);
  NET_WORDS.forEach(([from, to], i) => {
    const y = y0 + step * i, todo = !to;
    const h = wide ? step - 2.8 : (step - s.pick(0, 3, 6)) / 2 - 0.6;
    const [lx, lw, rx, rw, ry] = wide ? [x + 7, 27, 47, 46.2, y] : [x, 50, 26, 66, y + h + 1.2];
    if (wide) put(s, 'person', x + 2.8, y + h / 2, 6, ['#ff8a3d', '#8ea2c8', '#e8508a'][i]);
    s.tile(lx, y, lw, h, '#dfe5ee', h * 0.36);
    mid(s, from, lx + 2.6, y + h / 2, lw - 4, said);
    if (wide) put(s, 'arrow2', 43.6, y + h / 2, 5, t.accent);
    s.tile(rx, ry, rw, h, todo ? WHITE : t.accent, h * 0.36, todo ? { line: 0.5, lc: t.accent } : {});
    mid(s, to || '여러분이 바꿔 써 보세요', rx + 2.8, ry + h / 2, rw - (todo ? 10 : 3.2), kind, { bold: true, color: todo ? t.accent : WHITE });
    if (todo) put(s, 'pencil', rx + rw - s.pick(5, 7), ry + h / 2, Math.min(h * 0.62, 9), '#ffb300');
  });
}

/** 개인 정보 표 */
function netInfo(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  const end = head(s, t, s.pick('조심해서 다룰 정보 네 가지', '조심해서 다룰\n정보 네 가지'));
  const lines = wide
    ? [['정보', '조심할 까닭', '이렇게 해요'], ['이름과 학교', '누구인지 알 수 있어요', '별명을 써요'], ['주소와 전화번호', '낯선 연락이 와요', '올리지 않아요'], ['비밀번호', '남이 내 계정을 써요', '나만 알아요'], ['친구 사진', '사진의 주인은 친구예요', '먼저 물어봐요']]
    : [['정보', '조심할 까닭', '이렇게 해요'], ['이름과\n학교', '누구인지\n알 수 있어요', '별명을 써요'], ['주소와\n전화번호', '낯선 연락이\n와요', '올리지\n않아요'], ['비밀번호', '남이 내 계정을\n써요', '나만\n알아요'], ['친구 사진', '사진의 주인은\n친구예요', '먼저\n물어봐요']];
  const looks = {};
  lines.forEach((row, r) => row.forEach((_, c) => { looks[`${r}:${c}`] = r ? { bgc: r % 2 ? WHITE : '#e8f2fe', ...(c === 1 ? {} : { bold: true }), ...(c === 2 ? { color: '#1450c4' } : {}) } : { bgc: t.accent, color: WHITE, bold: true }; }));
  const top = end + s.pick(3, 3.4, 7), tall = Math.min(H - top - s.pick(5, 7, 16), s.pick(46, 86, 104));
  s.table(lines, x, top, 100 - x * 2, tall, { size: s.pick(3.1, 3.4, 3.9), cols: s.pick([28, 35, 25], [24, 34, 24]), color: INK, lc: '#a9cbf7', line: 0.15, align: 'l', looks });
  if (wide) put(s, 'idcard', 83.5, 10.6, 15, LEAF, { rot: 6 });
  else put(s, 'idcard', 78, s.pick(0, 15.5, 11), 20, LEAF, { rot: 8 });
}

const NET_HELP = [['멈춰요', '바로 답장하지 않아요'], ['남겨요', '화면을 사진으로 남겨요'], ['알려요', '어른에게 보여 줘요']];
/** 도움 청하기: 전화번호 117 이 주인공인 장 */
function netHelp(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  const end = head(s, t, '속상한 글을 받으면', { size: s.pick(6.4, 9, 10) });
  const d = s.pick(48, Math.min(H * 0.5, 66), 84), cx = s.pick(80, 77, 58), cy = s.pick(H * 0.6, H - d * 0.4, H - 40);
  put(s, 'circle', cx, cy, d, t.accent);
  const small = s.pick(3.3, 3.8, 4.8), big = s.pick(17, d * 0.33, 28), tx = cx - s.pick(1.5, d * 0.05, 0);
  label(s, '학교폭력 신고와 상담', tx, cy - big * 0.72, d * 0.72, small, { color: WHITE });
  label(s, '117', tx, cy, d * 0.8, big, { color: SUN, bold: false, font: TITLE_FONT, lh: 1.1 });
  label(s, '24시간 전화를 받아요', tx, cy + big * 0.72, d * 0.72, small, { color: WHITE });
  const y0 = end + s.pick(1.6, 3.4, 9), y1 = s.pick(H - 9, Math.min(H - 33, y0 + 50), cy - d / 2 - 6), step = (y1 - y0) / 3, dot = s.pick(5.6, 7.4, 10);
  s.post(x + dot / 2 - 0.3, y0 + step / 2, step * 2, '#a9cbf7', 0.6);
  NET_HELP.forEach(([a, b], i) => {
    const c = y0 + step * (i + 0.5), n = s.pick(4, 5, 6.2), m = s.pick(3, 3.6, 4.4), gap = n * 1.2 + m * s.pick(1.25, 1.35);
    s.dot(x + dot / 2, c, dot, t.accent);
    label(s, String(i + 1), x + dot / 2, c, 10, dot * 0.52, { color: WHITE });
    const next = s.text(a, x + dot + 2.6, c - gap / 2, 40, n, { bold: true, color: INK, lh: 1.2 });
    s.text(b, x + dot + 2.6, next, wide ? 44 : 70, m, { color: INK, lh: s.pick(1.25, 1.35) });
  });
}

const NET_PROMISE = ['친구 사진은 물어보고 올려요', '화가 나면 10분 뒤에 답해요', '속상한 일은 어른에게 알려요'];
/** 약속 카드 */
function netPromise(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  const end = head(s, t, '우리 반\n인터넷 약속', { size: s.pick(8.4, 11.4, 13), color: WHITE, w: s.pick(40, 60) });
  const [px, py, pw, ph] = wide ? [47.6, 6, 42.6, H - 12] : [8, end + s.pick(0, 4, 9), 84, H - end - s.pick(0, 10, 32)];
  if (wide) put(s, 'shield', 31.6, H - 12.6, 15.4, '#7fb0ff');
  const list = wide ? NET_PROMISE.map((text) => text.replace(/^(\S+ \S+) /, '$1\n')) : NET_PROMISE, foot = ph * s.pick(0.2, 0.24), step = (ph - foot) / 3, mark = s.pick(4.4, 6.4, 8), size = same(s, list, pw - mark - 7, s.pick(3.4, 4.6, 5));
  card(s, px, py, pw, ph, foot, t.bar, { low: true });
  list.forEach((text, i) => {
    const cy = py + s.pick(0.6, 0) + (step - s.pick(0.5, 0)) * (i + s.pick(0.5, 0.53));
    put(s, 'check', px + 3 + mark / 2, cy, mark, LEAF);
    mid(s, text, px + mark + 5.4, cy, pw - mark - 7, size, { bold: true, lh: 1.2 });
  });
  mid(s, '약속한 사람', px + 4, py + ph - foot / 2, pw * 0.42, s.pick(3, 3.6, 4.2), { bold: true });
  s.rule(px + pw * 0.48, py + ph - foot * 0.3, pw * 0.44, INK, 0.3);
  if (!wide) put(s, 'shield', 80, end - s.pick(0, 10, 10), s.pick(0, 20, 22), '#7fb0ff');
}

// ================================================================ 디지털 디톡스
// 하루 200분(3시간 20분)에서 시작해, 네 가지를 바꾸어 60분을 줄이는 한 주를 그린다.
const DAYS = ['월', '화', '수', '목', '금', '토', '일'], PHONE = '#1f2a44', CORAL = '#f0624d', WOOD = '#b9895a';

/** 큰 숫자: 하루 3시간 20분이 이레 모이면 거의 하루 */
function detoxTime(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s), small = s.pick(3.4, 4, 4.8);
  const pw = s.pick(18, 25, 38), px = s.pick(83, 78, 77), py = s.pick(H * 0.42, 32, 62);
  put(s, 'circle', px, py, pw * 1.75, '#d5ebf7');
  put(s, 'phone', px, py, pw * 0.86, PHONE, { rot: 8 });
  put(s, 'pause', px + 0.4, py - pw * 0.1, pw * 0.46, CORAL, { rot: 8 });
  const y = s.text(wide ? '우리 반 24명의 하루 평균 휴대폰 시간' : '우리 반 24명의\n하루 평균 휴대폰 시간', x, s.pick(H * 0.12, 10, 17), s.pick(63, 50, 80), small, { bold: true, color: INK, lh: 1.4 });
  const big = s.pick(13.4, 17, 23);
  const end = wide ? loud(s, '3시간 20분', x, y + 1.4, 66, big, { color: '#24803a' }) : loud(s, '3시간\n20분', x, y + 2, 60, big, { color: '#24803a', lh: 1.1 });
  // 24시간 띠에 이레 치를 이어 붙인다(하루 200분, 이레 1,400분 = 23시간 20분)
  const bw = s.pick(66, 84), bh = s.pick(6.8, 9, 11), unit = (bw * 200) / 1440;
  const next = s.text(wide ? '일주일을 모으면 23시간 20분, 거의 하루예요' : '일주일을 모으면 23시간 20분,\n거의 하루예요', x, wide ? end + H * 0.045 : Math.max(end + 5, H * s.pick(0, 0.6, 0.61)), bw, s.pick(3.6, 5, 5.6), { bold: true, color: INK, lh: 1.3 }), by = next + s.pick(1.6, 2.4, 4);
  s.rect(x, by, bw, bh, WHITE, { line: 0.3, lc: '#9bcf9f' });
  DAYS.forEach((day, i) => {
    s.rect(x + unit * i, by, unit - 0.4, bh, i % 2 ? '#8fd19a' : '#bfe6bd');
    label(s, day, x + unit * (i + 0.5) - 0.2, by + bh / 2, 10, s.pick(3, 3.8, 4.2));
  });
}

const BODY = [['눈', '가까운 화면을 오래 보면\n눈이 뻑뻑해져요'], ['목', '고개를 숙이고 있으면\n목이 뻐근해져요'], ['잠', '늦게까지 보면\n잠드는 시간이 늦어져요']];
/** 몸의 신호: 사람 그림에서 세 갈래로 풀이가 나온다 */
function detoxBody(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, s.pick('몸이 쉬고 싶다고 말해요', '몸이 쉬고 싶다고\n말해요'));
  const d = s.pick(Math.min(H * 0.6, 40), Math.min(H * 0.3, 44), 66), px = s.pick(29, 80, 66), py = H - d * 0.48;
  put(s, 'circle', px, H - d * 0.42, d * 1.22, '#d5ebf7');
  put(s, 'person', px, py, d, '#ff8a3d');
  put(s, 'phone', px + d * s.pick(0.37, -0.42), H - d * 0.2, d * 0.24, PHONE, { rot: s.pick(-10, 10) });
  const y0 = end + s.pick(2, 2.6, 7), y1 = s.pick(H - 4, H - d * 0.68, H - d * 1.04), step = (y1 - y0) / 3, dot = s.pick(9, 10.6, 15), cx = s.pick(57, 8 + 5.3, 8 + 7.5), size = same(s, BODY.map(([, b]) => b), s.pick(33, 70, 66), s.pick(3.3, 4, 4.6));
  BODY.forEach(([a, b], i) => {
    const cy = y0 + step * (i + 0.5);
    if (wide) put(s, 'dash', cx - 8, cy, 7, t.accent, { h: 0.8 });
    s.dot(cx, cy, dot, t.accent);
    label(s, a, cx, cy, 10, dot * 0.54, { color: WHITE, bold: false, font: TITLE_FONT, lh: 1.16 });
    mid(s, b, cx + dot / 2 + s.pick(2.6, 3.4, 4), cy, s.pick(33, 70, 66), size, { bold: true, lh: 1.35 });
  });
}

/** 언제 많이 볼까: 세로 막대. 네 때를 더하면 200분 */
function detoxWhen(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  const end = head(s, t, wide ? '저녁에\n가장 오래\n봐요' : '저녁에 가장\n오래 봐요', wide ? { size: 7.8, w: 30 } : {});
  const next = s.text(wide ? '하루 200분 가운데\n75분이에요' : '하루 200분 가운데 75분이에요', x, end + s.pick(2.4, 2, 4), s.pick(28, 80), s.pick(3.3, 4, 4.7), { bold: true, color: INK, lh: 1.4 });
  const [cx, cy, cw, ch] = wide ? [35, 11, 58.5, H - 15.5] : [8, next + s.pick(0, 3, 7), 84, Math.min(H - next - s.pick(0, 9, 34), s.pick(0, 80, 86))];
  s.tile(cx, cy, cw, ch, WHITE, 2.4);
  s.chart(cx + 0.8, cy + 1, cw - 1.6, ch - 2, { kind: 'bar', labels: ['아침', '하교 뒤', '저녁', '자기 전'], series: [{ name: '본 시간', values: [15, 55, 75, 55] }], palette: 'cool', unit: '분', color: INK });
}

const SWAP = ['동네\n한 바퀴', '책\n스무 쪽', '줄넘기\n두 판', '가족과\n이야기'];
/** 30분으로 할 수 있는 일: 언덕에 선 팻말들 */
function detoxSwap(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const end = head(s, t, s.pick('화면을 끄고 30분, 무엇을 할까요?', '화면을 끄고 30분,\n무엇을 할까요?'));
  const board = (text, cx, foot, w, size) => { const h = tallOf('sign', w); put(s, 'sign', cx, foot - h / 2, w, WOOD); label(s, text, cx, foot - h * 0.673, w * 0.84, size, { lh: 1.2 }); };
  if (wide) {
    put(s, 'cloud', 71, 17.5, 11, '#d5ebf7');
    s.shape('hill', -14, H - 18, 84, 22, '#bfe3a6');
    s.shape('hill', 36, H - 21, 82, 27, '#a5d98a');
    put(s, 'tree', 27.4, H - 19.5, 9, '#3aa655');
    put(s, 'tree', 73.4, H - 21, 11, '#2f8f4a');
    const w = 23, size = 4.3;
    [[16, H - 3], [39, H - 8], [61.5, H - 2.5], [85.5, H - 7]].forEach(([cx, foot], i) => board(SWAP[i], cx, foot, w, size));
    return;
  }
  const base = H - s.pick(0, 6, 12), w = Math.min((base - end - 6) / 1.95 / 1.1, 38), h = tallOf('sign', w), rise = Math.min(base - end - 7 - h, 60), hill = rise + 34;
  put(s, 'cloud', 84, base - rise - h + s.pick(0, 4, -4), 15, '#d5ebf7');
  s.shape('hill', -20, base - rise - hill * 0.3, 150, hill * 1.04 + 8, '#cdeab6');
  s.shape('hill', -30, base - 12, 150, 34, '#a5d98a');
  put(s, 'tree', 92, base - rise + 1, 14, '#3aa655');
  put(s, 'tree', 50, base - 9, 12, '#2f8f4a');
  [[25, base - rise + 2], [64, base - rise - 2], [27, base], [75, base + 2]].forEach(([cx, foot], i) => board(SWAP[i], cx, foot, w, w * 0.166));
}

/** 한 주 계획표 */
function detoxPlan(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  const end = head(s, t, s.pick('월요일부터 하나씩 바꿔요', '월요일부터\n하나씩 바꿔요'));
  const lines = [['요일', '바꿀 일', '줄일 시간'], ['월', '알림을 꺼 둬요', '10분'], ['화', '밥 먹을 때 치워요', '10분'], ['수', '하교 뒤 밖에서 놀아요', '20분'], ['목', '자기 전 거실에 둬요', '20분'], ['금', '네 가지를 모두 해요', '60분']];
  const looks = {};
  lines.forEach((row, r) => row.forEach((_, c) => { looks[`${r}:${c}`] = r === 0 ? { bgc: '#24803a', color: WHITE, bold: true } : r === 5 ? { bgc: SUN, bold: true } : { bgc: r % 2 ? WHITE : '#e9f6e2', ...(c === 1 ? {} : { bold: true }) }; }));
  for (let r = 0; r < 6; r++) looks[`${r}:1`].align = 'l';
  const top = end + s.pick(1.8, 3, 6), w = s.pick(61, 84), gone = s.pick(0, 21, 32);
  const tall = wide ? H - top - 4.5 : Math.min(H - top - gone, s.pick(0, 84, 88));
  s.table(lines, x, top, w, tall, { size: Math.min(s.pick(3.2, 3.7, 4.2), Math.floor((tall / 6 / 1.97) * 10) / 10), cols: [11, 33, 17], color: INK, lc: '#bfe0b6', line: 0.15, looks });
  // 옆이나 아래에 바뀐 결과
  if (wide) {
    const cx = 82.5;
    label(s, '하루에', cx, top + 2, 22, 3.3);
    label(s, '3시간 20분', cx, top + 8, 24, 4.2, { color: '#5c6784' });
    put(s, 'arrow2', cx, top + 14.4, 7, t.accent, { rot: 90 });
    label(s, '2시간 20분', cx, top + 21.4, 26, 5.4, { color: '#24803a' });
    put(s, 'sprout', cx, H - 6.4, 10, '#3aa655');
  } else {
    const cy = top + tall + (H - top - tall) * s.pick(0, 0.42, 0.36), size = s.pick(0, 4.2, 4.7);
    mid(s, '3시간 20분', 27, cy, 27, size, { bold: true, color: '#5c6784' });
    put(s, 'arrow2', 58, cy, 8, t.accent);
    mid(s, '2시간 20분', 65, cy, 30, size + 0.6, { bold: true, color: '#24803a' });
  }
}

/** 기록장(해 보는 활동): 메모장에 직접 적는다 */
function detoxLog(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  const end = head(s, t, '나의 디톡스\n기록장', wide ? { size: 7, w: 36 } : {});
  const tip = s.pick(3.2, 3.8, 4.6);
  const next = s.text(s.mode === 'even' && H < 115 ? '자기 전에 3분만 적고, 금요일에 돌려 봐요.' : '자기 전에 3분만 적어요.\n금요일에 함께 돌려 봐요.', x, end + s.pick(2.4, 2.2, 4), s.pick(34.4, 80), tip, { color: INK, lh: 1.45 });
  const [px, py, pw, ph] = wide ? [42, 3.5, 45, H - 7] : [14, next + s.pick(0, 1, 4), 78, H - next - s.pick(0, 6, 18)];
  // 메모장: 고리와 색 띠
  const band = s.pick(7, 8, 12);
  card(s, px, py + 1.6, pw, ph - 1.6, band, '#24803a', { r: 2.4, edge: '#a9d8a6' });
  label(s, '9월         일         요일', px + pw / 2, py + 1.6 + band * 0.56, pw * 0.8, s.pick(3.3, 4, 4.8), { color: WHITE });
  [0.14, 0.38, 0.62, 0.86].forEach((k) => s.tile(px + pw * k - 0.7, py, 1.4, s.pick(3.6, 4.4, 5.4), '#8ea2c8', 0.7));
  const y0 = py + band + 1.6, step = (py + ph - y0) / 3, size = s.pick(3.3, 4, 4.8);
  ['휴대폰을 본 시간', '휴대폰 대신 한 일', '하고 나서 든 기분'].forEach((text, i) => {
    const y = y0 + step * i, cy = y + Math.min(step * 0.26, size * 1.5);
    mid(s, text, px + 4, cy, pw - 8, size, { bold: true });
    if (i < 2) s.rule(px + 4, y + step * 0.93, pw - 8, '#8fcf9a', 0.3);
  });
  mid(s, '시간              분', px + pw * 0.44, y0 + step * 0.7, pw * 0.5, size, { align: 'r' });
  const face = Math.min(step * 0.44, s.pick(7, 11, 14));
  ['tb:mood-happy', 'tb:mood-smile', 'tb:mood-sad'].forEach((id, i) => s.art(id, px + pw * [0.16, 0.42, 0.68][i], y0 + step * 2.71 - face / 2, face, [t.accent, '#c27a00', '#3f6fb5'][i]));
  if (wide) put(s, 'pencil', 91.5, H - 11, 13, '#ffb300');
}

/** 마무리: 밤 풍경 */
function detoxNight(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  // 위쪽의 노란 동그라미를 달로 쓰고, 언덕과 나무로 밤 풍경을 만든다
  s.shape('hill', s.pick(28, -6, -20), H - s.pick(17, 24, 34), s.pick(88, 130, 170), s.pick(22, 32, 46), '#24604c');
  const ph = s.pick(17, Math.min(H * 0.2, 29), 36), px = s.pick(76, 75, 62), py = H - s.pick(23, Math.min(H * 0.24, 36), 52);
  put(s, 'circle', px, py, ph * 1.9, '#2d705a');
  put(s, 'tree', px - ph * 0.98, H - s.pick(12, 17, 26), s.pick(9, 12, 18), '#3aa655');
  put(s, 'tree', px + ph * 1, H - s.pick(12, 17, 28), s.pick(11, 15, 20), '#2f8f4a');
  put(s, 'phone', px, py, ph * 0.86, '#0f1c2e', { rot: -6 });
  put(s, 'pause', px - 0.3, py - ph * 0.06, ph * 0.48, CORAL, { rot: -6 });
  [[58, 8, 3], [70, 13, 2.4], [s.pick(55, 82, 80), s.pick(21, 24, 34), 2.6]].forEach(([cx, cy, d]) => put(s, 'spark', cx, cy, d * s.pick(1, 1.3, 1.6), '#ffe9a6'));
  const end = head(s, t, s.pick('오늘 밤,\n휴대폰을 거실에\n재워 볼까요?', '오늘 밤,\n휴대폰을 거실에\n재워 볼까요?'), { color: WHITE, size: s.pick(8, 10, 11.4), w: s.pick(52, 78), y: s.pick(6.5, 8, 18) });
  const text = '밤 9시, 충전기는 거실에', size = s.pick(3.6, 4.2, 5), pw = s.pick(43, 53, 62), bh = size * 2.1, y = end + s.pick(3, 3.4, 7);
  s.tile(x, y, pw, bh, t.pill, bh / 2);
  label(s, text, x + pw / 2, y + bh / 2, pw - 4, size);
}

// ================================================================ AI와 정보
// 하루에 만나는 AI → 배우는 방법 → 우리 반 실험(사진 100장) → 사람과의 차이 → 틀린 답 → 질문 만들기 → 약속
const ROBOT = '#3b82f6', TEAL = '#2ec4b6', AMBER = '#ffb300', VIOLET = '#6a48f0';

const AI_DAY = [['아침 8시', '스피커에게\n날씨를 물어봐요', 'cloud', '#60a5fa'], ['오후 1시', '외국어 안내문을\n번역해요', 'chat', TEAL], ['오후 4시', '가장 빠른 길을\n찾아 줘요', 'pin', '#e8443a'], ['저녁 7시', '좋아할 영상을\n골라 줘요', 'laptop', '#1e3a8a']];
/** 하루 시간표: 가로는 물결처럼 위아래로, 세로는 줄기를 따라 내려간다 */
function aiDay(s, t) {
  const { H } = s;
  dim(s);
  const end = head(s, t, s.pick('오늘 AI를 몇 번 만났나요?', '오늘 AI를\n몇 번 만났나요?'));
  if (s.mode === 'wide') {
    const y = (end + H) / 2 + 0.5, reach = (H - end) / 2 - 3;
    s.rect(6.8, y - 0.35, 93.2, 0.7, '#9cc1fb');
    AI_DAY.forEach(([time, text, icon, color], i) => {
      const cx = 17 + i * 22, up = i % 2 ? -1 : 1, w = icon === 'pin' ? 7.4 : icon === 'laptop' ? 14 : 11;
      put(s, 'circle', cx, y + up * (reach * 0.56 + 0.6), Math.min(15.4, reach), t.soft);
      put(s, icon, cx, y + up * (reach * 0.56 + 0.6), w * Math.min(1, reach / 15.4), color);
      s.dot(cx, y, 2.6, WHITE, { line: 0.7, lc: t.accent });
      const h = 3.6 * 1.3 + 3.1 * 1.35 * 2, ty = up > 0 ? y - 2.6 - h : y + 2.6;
      const next = s.text(time, cx - 15, ty, 30, 3.6, { bold: true, color: t.accent, align: 'c' });
      s.text(text, cx - 15, next, 30, 3.1, { color: INK, align: 'c', lh: 1.35 });
    });
    return;
  }
  const y0 = end + s.pick(0, 3, 8), y1 = H - s.pick(0, 6, 14), step = (y1 - y0) / 4, d = Math.min(step * 0.86, s.pick(0, 19, 24)), cx = 8 + d / 2, short = step < 18, a = s.pick(0, 4.2, 5), b = s.pick(0, 3.7, 4.5);
  s.rect(cx - 0.4, y0 + step / 2, 0.8, step * 3, '#9cc1fb');
  AI_DAY.forEach(([time, text, icon, color], i) => {
    const cy = y0 + step * (i + 0.5), h = a * 1.3 + b * 1.35 * (short ? 1 : 2);
    s.dot(cx, cy, d, t.soft);
    put(s, icon, cx, cy, d * (icon === 'pin' ? 0.46 : icon === 'laptop' ? 0.84 : 0.66), color);
    const next = s.text(time, cx + d / 2 + 5, cy - h / 2, 50, a, { bold: true, color: t.accent });
    s.text(short ? text.replace('\n', ' ') : text, cx + d / 2 + 5, next, 62, b, { color: INK, lh: 1.35 });
  });
}

const AI_LEARN = [['보여 줘요', '고양이 사진을\n100장 준비해요'], ['찾아요', '귀와 수염, 꼬리에서\n닮은 점을 찾아요'], ['맞혀요', '처음 보는 사진도\n고양이인지 답해요']];
/** 배우는 차례: 사진 더미 → 로봇 → 대답 */
function aiLearn(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  dim(s);
  const end = head(s, t, s.pick('많이 보고 닮은 점을 찾아요', '많이 보고\n닮은 점을 찾아요'));
  const photos = (cx, cy, w) => {
    put(s, 'frame', cx - w * 0.2, cy - w * 0.02, w * 0.62, TEAL, { rot: -12 });
    put(s, 'frame', cx + w * 0.18, cy + w * 0.02, w * 0.62, ROBOT, { rot: 7 });
    s.art('tb:cat', cx + w * 0.03, cy - w * 0.2, w * 0.32, INK, { rot: 7 });
  };
  const robot = (cx, cy, w) => { s.dot(cx, cy, w * 1.55, t.soft); put(s, 'robot', cx, cy, w, ROBOT); put(s, 'rays', cx + w * 0.64, cy - w * 0.5, w * 0.24, SUN); };
  const answer = (cx, cy, w, size) => { put(s, 'bubble2', cx, cy, w, AMBER); label(s, '고양이\n같아요!', cx, cy - w * 0.055, w * 0.8, size, { lh: 1.2 }); };
  if (wide) {
    const by = end + 2.2, low = by + 4.4 * 1.25 + 3.1 * 1.35 * 2 + 1.4, cy = (low + H - 2) / 2;
    robot(50, cy, Math.min(15.5, (H - low - 2) * 0.645));
    photos(19, cy, 23);
    answer(81, cy + 0.6, 24, 4.1);
    put(s, 'arrow2', 34.4, cy, 6, t.accent); put(s, 'arrow2', 66, cy, 6, t.accent);
    AI_LEARN.forEach(([a, b], i) => {
      const cx = [19, 50, 81][i], next = s.text(a, cx - 16, by, 32, 4.4, { bold: true, color: t.accent, align: 'c', lh: 1.25 });
      s.text(b, cx - 16, next, 32, 3.1, { color: INK, align: 'c', lh: 1.35 });
    });
    return;
  }
  const y0 = end + s.pick(0, 2, 7), y1 = H - s.pick(0, 5, 14), step = (y1 - y0) / 3, a = s.pick(0, 5, 6), b = s.pick(0, 3.7, 4.4);
  const art = Math.min(step * 0.92, s.pick(0, 32, 38));
  AI_LEARN.forEach(([name, text], i) => {
    const cy = y0 + step * (i + 0.5), right = i === 1, cx = right ? 73 : 28, h = a * 1.25 + b * 1.35 * 2;
    [() => photos(cx, cy, art), () => robot(cx, cy, art * 0.62), () => answer(cx, cy, art, art * 0.17)][i]();
    if (i < 2) put(s, 'arrow2', 50, y0 + step * (i + 1), 7, t.accent, { rot: right ? 145 : 35 });
    const tx = right ? 10 : 53, next = s.text(name, tx, cy - h / 2, 42, a, { bold: true, color: t.accent, lh: 1.25 });
    s.text(text, tx, next, 42, b, { color: INK, lh: 1.35 });
  });
}

/** 우리 반 실험: 꺾은선 */
function aiTest(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  const end = head(s, t, s.pick('사진이 많을수록 잘 맞혔어요', '사진이 많을수록\n잘 맞혔어요'));
  const y = s.text(wide ? '가위바위보 손 모양을 가르치고 20번씩 물어봤어요.' : H < 115 ? '가위바위보 손 모양을 20번씩 물어봤어요.' : '가위바위보 손 모양을 가르치고\n20번씩 물어봤어요.', x, end + s.pick(1.2, 2, 4), s.pick(80, 84), s.pick(3, 3.7, 4.5), { color: INK, lh: 1.4 });
  const top = y + s.pick(1.4, 2.4, 5), cw = s.pick(61, 84), foot = s.pick(4.5, Math.min(34, H * 0.235), 56), ch = Math.min(H - top - foot, s.pick(60, 72, 74));
  s.tile(x, top, cw, ch, WHITE, 2.4);
  s.chart(x + 0.8, top + 1, cw - 1.6, ch - 2, { kind: 'line', labels: ['10장', '30장', '50장', '100장'], series: [{ name: '맞힌 횟수', values: [9, 13, 16, 18] }], palette: 'basic', unit: '번', color: INK });
  const rw = s.pick(17, Math.min(24, foot * 0.72), 29), rx = s.pick(83, 80, 77), ry = H - s.pick(12.5, rw * 0.62, rw * 0.75);
  const bw = s.pick(24, 40, 47), size = s.pick(3.2, 3.8, 4.6), bh = size * 1.35 * 2 + s.pick(3, 4, 6), bx = s.pick(rx - bw / 2, 24, 9), by = s.pick(ry - rw * 0.55 - bh - 2.4, ry - bh / 2 - 1, ry - bh * 0.9);
  if (wide) put(s, 'tri', rx, by + bh + 0.8, 4, SUN, { h: 3, rot: 180 });
  else put(s, 'tri', bx + bw + 0.8, by + bh / 2, 4.4, SUN, { rot: 90 });
  s.tile(bx, by, bw, bh, SUN, 2);
  label(s, '100장을 보고\n18번 맞혔어요', bx + bw / 2, by + bh / 2, bw - 3, size, { lh: 1.35 });
  put(s, 'robot', rx, ry, rw, ROBOT);
}

const AI_SIDE = ['글을 빨리 읽고 찾아요', '쉬지 않고 일해요', '여러 말로 바꿔요'], MAN_SIDE = ['친구 마음을 알아채요', '옳은 일을 골라요', '새 질문을 떠올려요'];
/** 반으로 나눈 장: 로봇과 사람이 마주 선다 */
function aiSplit(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  clear(s);
  const lines = (list, x, y0, y1, w, size, color, dot) => list.forEach((text, i) => {
    const cy = y0 + ((y1 - y0) / 3) * (i + 0.5);
    s.dot(x + 1.1, cy, 2.2, dot); mid(s, text, x + 4, cy, w - 4, size, { bold: true, color });
  });
  if (wide) {
    const y = 17;
    s.rect(0, y, 50, H - y, t.accent); s.rect(50, y, 50, H - y, SUN);
    s.text('서로 잘하는 일이 달라요', 10, 4.6, 80, 6.8, { font: TITLE_FONT, color: INK, align: 'c', lh: 1.16 });
    const d = Math.min(H * 0.34, 17.4), foot = H - 0.4;
    put(s, 'robot', 40.8, foot - tallOf('robot', d) / 2 + 0.6, d, '#a9c9ff');
    put(s, 'person2', 58.8, foot - (d * 1.12) / 2 + 0.6, d * 1.12, '#e8443a');
    s.text('AI는', 6.8, y + 3, 26, 5.6, { font: TITLE_FONT, color: WHITE, lh: 1.16 });
    s.text('사람은', 67, y + 3, 26, 5.6, { font: TITLE_FONT, color: INK, align: 'r', lh: 1.16 });
    const y0 = y + 10.5, y1 = H - 6, step = (y1 - y0) / 3;
    AI_SIDE.forEach((text, i) => mid(s, text, 6.8, y0 + step * (i + 0.5), 33, 3.1, { bold: true, color: WHITE, lh: 1.25 }));
    MAN_SIDE.forEach((text, i) => mid(s, text, 62, y0 + step * (i + 0.5), 31.2, 3.1, { bold: true, align: 'r', lh: 1.25 }));
    return;
  }
  const top = head(s, t, '서로 잘하는\n일이 달라요') + s.pick(0, 2.4, 6), half = (H - top) / 2, size = s.pick(0, 3.9, 4.7), big = s.pick(0, 7, 9), d = Math.min(half * 0.8, s.pick(0, 30, 36));
  s.rect(0, top, 100, half, t.accent); s.rect(0, top + half, 100, half, SUN);
  put(s, 'robot', 80, top + half - tallOf('robot', d) / 2 + 1, d, '#a9c9ff');
  put(s, 'person2', 21, H - (d * 1.08) / 2 + 0.8, d * 1.08, '#e8443a');
  const pad = half * 0.1;
  s.text('AI는', 8, top + pad, 40, big, { font: TITLE_FONT, color: WHITE, lh: 1.16 });
  lines(AI_SIDE, 8, top + pad + big * 1.3, top + half - pad * 0.6, 56, size, WHITE, SUN);
  s.text('사람은', 40, top + half + pad, 52, big, { font: TITLE_FONT, color: INK, lh: 1.16 });
  lines(MAN_SIDE, 40, top + half + pad + big * 1.3, H - pad * 0.6, 54, size, INK, '#e8443a');
}

const AI_CHECK = ['책이나 사전을 봐요', '다른 누리집도 봐요', '선생님께 여쭤봐요'];
/** 틀린 답 사례: 노트북 화면 속 대화 */
function aiWrong(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s), small = s.mode === 'even' && H < 115;
  dim(s);
  const end = head(s, t, s.pick('AI의 답도 틀릴 수 있어요', 'AI의 답도\n틀릴 수 있어요'));
  const lw = s.pick(Math.min(53, (H - end - 4.5) / 0.7), small ? 52 : 66, 82), lh = tallOf('laptop', lw), lx = s.pick(x - 1, 50 - lw / 2, 4), ly = s.pick(H - 3 - lh, end + 2, end + 7);
  put(s, 'laptop', lx + lw / 2, ly + lh / 2, lw, '#1e3a8a');
  // 화면 안쪽: 노트북 그림의 (21, 11)부터 78 × 48
  const u = lw / 120, sx = lx + 21 * u, sy = ly + 11 * u, sw = 78 * u, sh = 48 * u, size = s.pick(3, Math.min(3.8, lw * 0.055), 5), bh = sh * 0.32;
  s.tile(sx + sw * 0.07, sy + sh * 0.12, sw * 0.89, bh, t.accent, bh * 0.3);
  mid(s, '세종대왕이 태어난 해', sx + sw * 0.1, sy + sh * 0.12 + bh / 2, sw * 0.84, size, { color: WHITE });
  put(s, 'robot', sx + sw * 0.13, sy + sh * 0.72, sw * 0.17, ROBOT);
  s.tile(sx + sw * 0.24, sy + sh * 0.56, sw * 0.55, bh, '#fde1de', bh * 0.3);
  mid(s, '1443년입니다', sx + sw * 0.27, sy + sh * 0.56 + bh / 2, sw * 0.52, size, { bold: true });
  put(s, 'badge', sx + sw * 0.88, sy + sh * 0.72, sw * 0.17, '#d92d20');
  s.art('tb:x', sx + sw * 0.88 - sw * 0.055, sy + sh * 0.72 - sw * 0.055, sw * 0.11, WHITE);
  const rx = s.pick(61.5, 27, 9), rw = s.pick(36, 66, 84), y0 = s.pick(end + 3, ly + lh + 2, ly + lh + 7), m = s.pick(3.2, 3.8, 4.8);
  const y1 = s.text(wide ? '태어난 해는 1397년이에요.\n1443년은 훈민정음을\n만든 해예요.' : '태어난 해는 1397년이에요.\n1443년은 훈민정음을 만든 해예요.', rx, y0, rw, m, { bold: true, color: INK, lh: 1.4 });
  const top = y1 + s.pick(2, 1.6, 6), checks = small ? AI_CHECK.slice(0, 1) : AI_CHECK, bottom = s.pick(H - 5.5, H - 4, H - 21), step = Math.min(12, (bottom - top) / checks.length), mark = Math.min(step * 0.74, s.pick(4.6, 6, 8));
  const list = same(s, AI_CHECK, rw - mark - 2.4, m, { bold: false });
  checks.forEach((text, i) => {
    const cy = top + step * (i + 0.5);
    put(s, 'check', rx + mark / 2, cy, mark, '#0f9488');
    mid(s, text, rx + mark + 2.4, cy, rw - mark - 2.4, list);
  });
}

const BLOCKS = [['누구에게', '5학년 동생에게', AMBER, INK, '누가 읽을까요?'], ['무엇을', '화산이 터지는 까닭을', VIOLET, WHITE, '무엇이 궁금한가요?'], ['어떻게', '세 문장으로 알려 줘', TEAL, INK, '어떻게 받을까요?']];
/** 질문 만들기(해 보는 활동): 코딩 블록을 이어 붙인다. 왼쪽은 보기, 오른쪽은 빈 블록 */
function aiBlocks(s, t) {
  const { H } = s, wide = s.mode === 'wide', x = left(s);
  const end = head(s, t, s.pick('블록을 이어 질문을 만들어요', '블록을 이어\n질문을 만들어요'));
  // 아래 블록부터 놓아, 위 블록의 이가 아래 블록에 물린다. 빈 블록은 속이 하얗다
  const stack = (bx, y, w, h, size, mine) => {
    const real = same(s, BLOCKS.map((b) => b[mine ? 4 : 1]), w - (mine ? 9 : 6), size), tooth = h * 0.2;
    [2, 1, 0].forEach((i) => {
      const [, text, color, ink, ask] = BLOCKS[i], top = y + i * h, tall = h - 0.35;
      s.tile(bx, top, w, tall, color, h * 0.16);
      s.tile(bx + w * 0.12, top + tall - tooth * 0.6, w * 0.16, tooth * 1.6, color, 0.7);
      if (mine) s.tile(bx + 3, top + 0.7, w - 3.7, tall - 1.4, WHITE, h * 0.12);
      mid(s, mine ? ask : text, bx + (mine ? 6 : 4), top + h * 0.52, w - (mine ? 9 : 6), real, { bold: true, color: mine ? '#4a5578' : ink });
    });
  };
  const tag = (text, bx, y, size, color, ink) => { const w = text.length * size * 0.92 + 3; s.tile(bx, y, w, size * 1.75, color, size * 0.87); label(s, text, bx + w / 2, y + size * 0.875, w - 1, size, { color: ink }); return y + size * 1.75; };
  if (wide || H < 115) {
    // 두 묶음을 나란히
    const top = end + s.pick(3, 4), h = Math.min((H - top - 7 - 6.5) / 3, 14), m = s.pick(3, 3.4), r = 52, w = 100 - x - r;
    let y = tag('보기', x, top, m, t.pill, INK) + 1.6;
    stack(x, y, w, h, 3.6, false);
    y = tag('우리 모둠 질문', r, top, m, t.accent, WHITE) + 1.6;
    stack(r, y, w, h, 3.4, true);
    put(s, 'cursor', r + w - 2, y + h * 2.85, 5.6, INK);
    return;
  }
  const top = end + s.pick(0, 2.6, 7), size = s.pick(0, 3.7, 4.5), low = H - s.pick(0, 5, 26), gap = s.pick(0, 2, 6), h = ((low - top - gap) / 2 - size * 1.75 - 2.6) / 3.05;
  let y = tag('보기', 8, top, size, t.pill, INK) + 1.4;
  stack(8, y, 70, h, s.pick(0, 4.1, 5), false);
  y = tag('우리 모둠 질문', 20, (top + low + gap) / 2, size, t.accent, WHITE) + 1.4;
  stack(20, y, 72, h, s.pick(0, 3.9, 4.8), true);
  put(s, 'cursor', 88, y + h * 2.75, s.pick(0, 7, 9), INK);
}

const AI_PROMISE = ['내 이름과 전화번호는 넣지 않아요', '내 생각을 먼저 적고 물어봐요', '답이 맞는지 한 번 더 확인해요', 'AI 도움을 받은 곳을 적어 둬요'];
/** 약속: 로봇과 학생이 함께 말하는 큰 말풍선 */
function aiPromise(s, t) {
  const { H } = s, wide = s.mode === 'wide';
  const [px, py, pw, ph] = s.pick([21, 5, 58, H - 17.6], [8, 9, 84, H - 9 - 32], [8, 22, 84, H - 22 - 66]);
  const d = s.pick(15.4, 25, 42), foot = H - s.pick(4, 5, 14), rx = s.pick(10.4, 27, 27), mx = s.pick(89.6, 73, 74);
  put(s, 'tri', s.pick(px - 1.4, 34, 34), py + ph - s.pick(8, 1, 1), s.pick(7, 8, 10), WHITE, { rot: s.pick(-96, 194), h: s.pick(8, 9, 12) });
  put(s, 'tri', s.pick(px + pw + 1.4, 66, 66), py + ph - s.pick(8, 1, 1), s.pick(7, 8, 10), WHITE, { rot: s.pick(96, 166), h: s.pick(8, 9, 12) });
  s.tile(px, py, pw, ph, WHITE, 3.4);
  s.shape('round', s.pick(2, 6, 4), foot - 0.6, s.pick(96, 88, 92), s.pick(2.4, 3, 4), '#2f55d4', { r: 100 });
  put(s, 'robot', rx, foot - tallOf('robot', d) / 2, d, ROBOT);
  put(s, 'person2', mx, foot - d / 2, d * 1.06, '#e8508a');
  const size = s.pick(6.4, 8.4, 9.6), pad = s.pick(4.5, 6, 6);
  const end = head(s, t, s.pick('우리 반 AI 약속', 'AI를 쓰는\n우리 반 약속'), { x: px + pad, y: py + s.pick(3, 5, 8), w: pw - pad * 2, size });
  const y0 = end + s.pick(1, 1.6, 4), step = (py + ph - s.pick(2, 3, 6) - y0) / 4, mark = Math.min(step * 0.62, s.pick(4, 5.4, 7)), body = same(s, AI_PROMISE, pw - pad - mark - 3, s.pick(3.3, 4.2, 4.6));
  AI_PROMISE.forEach((text, i) => {
    const cy = y0 + step * (i + 0.5);
    put(s, 'check', px + pad + mark / 2, cy, mark, '#0f9488');
    mid(s, text, px + pad + mark + 2.4, cy, pw - pad - mark - 3, body, { bold: true });
  });
}

export const SAFE_PAGES = {
  tnet: [
    ['scene', '이럴 때 나라면', netScene],
    ['survey', '우리 반 조사', netSurvey],
    ['check', '살필 네 가지', netCheck],
    ['words', '댓글 바꾸기', netWords],
    ['info', '개인 정보 표', netInfo],
    ['help', '도움 청하기', netHelp],
    ['promise', '인터넷 약속', netPromise, '#1c64f2'],
  ],
  tdetox: [
    ['time', '하루 사용 시간', detoxTime],
    ['body', '몸의 신호', detoxBody],
    ['when', '언제 볼까', detoxWhen],
    ['swap', '30분으로 할 일', detoxSwap],
    ['plan', '한 주 계획표', detoxPlan],
    ['log', '기록장', detoxLog],
    ['night', '오늘 밤 약속', detoxNight, '#173f35'],
  ],
  tai: [
    ['day', '하루 속 AI', aiDay],
    ['learn', '배우는 방법', aiLearn],
    ['test', '우리 반 실험', aiTest],
    ['split', 'AI와 사람', aiSplit],
    ['wrong', '틀린 답 찾기', aiWrong],
    ['blocks', '질문 만들기', aiBlocks],
    ['promise', '함께 쓰는 약속', aiPromise, '#dfeaff'],
  ],
};
