// 종이 산책: 색종이를 겹겹이 쌓은 숲과 산. 5학년 3반이 학교 둘레를 네 번 걸으며 적은 생태 관찰 발표.
// 그림은 tools/plates/paper.mjs 가 그린다. 표지는 큰 제목이 산과 앞숲 사이에 서도록 앞숲만 따로 오려 글 위에 겹친다.
import { sheet, family, HEAVY } from './kit.js';

const INK = '#12342A', CREAM = '#FBF1DD', SAND = '#F0E4CB', LEAF = '#CFD6A6', RUST = '#C4532A';
const M = 7;                                          // 바깥 여백. 가로에서는 50 이 둘째 기준선이다
const title = (s, text, x, y, w, size, color, more = {}) => s.text(text, x, y, w, size, { font: HEAVY, color, lh: 1.1, ...more });
/** 장을 가득 채우는 그림 */
const full = (s, id, o) => s.photo(id, 0, 0, 100, s.H, o);

function cover(a) {
  const s = sheet(a), { H } = s, near = H < 110;
  const what = '색종이를 겹쳐 만든 숲과 산, 그 위로 뜬 주황색 해';
  if (near) full(s, 'paper-cover', { at: [s.pick(0.5, 0.72), 0.5], alt: what });
  else full(s, 'paper-valley', { at: [0.5, 0.5], alt: '색종이로 만든 골짜기와 냇물, 물가에 선 왜가리' });
  const small = s.pick(3, 3.6, 4.4), top = s.pick(3.4, near ? 4.6 : 6, 8);
  s.text('5학년 3반 생태 관찰 발표', M, top, s.pick(50, 60, 86), small, { color: INK, bold: true });
  if (s.mode === 'wide') s.text('2027년 12월 17일 금요일', 58, top, 35, small, { color: INK, bold: true, align: 'r' });
  else s.text('2027년 12월 17일 금요일', M, top + small * 1.4, 86, small, { color: INK, bold: true });
  title(s, '학교 둘레\n한 바퀴', M - 0.6, s.pick(8.6, near ? 15.6 : 18, 24), 88, s.pick(Math.min(16, H * 0.285), 21), INK, { lh: 1.06 });
  if (near) s.photo('paper-front', 0, 0, 100, H, { at: [s.pick(0.5, 0.72), 0.5], alt: '제목 앞에 선 전나무와 고사리', deco: 'cut' });
  return s.items;
}

function fridays(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', cut = s.pick(H, H * 0.4, H * 0.42);
  // 짧게 자를 때는 왜가리가 반만 나오지 않게 해와 냇물이 있는 위쪽만 쓴다
  if (wide) s.photo('paper-valley', 62, 0, 38, H, { at: [0.5, 0.66], alt: '색종이로 만든 골짜기와 냇물, 물가에 선 왜가리' });
  else s.photo('paper-valley', 0, H - cut, 100, cut, { at: [0.5, s.pick(0, 0.47, 0.45)], alt: '색종이로 만든 산과 해, 골짜기를 흐르는 냇물' });
  const y = title(s, s.pick('네 번의\n금요일', '네 번의 금요일'), M - 0.4, s.pick(4.6, 6.4, 11), s.pick(48, 88), s.pick(11, 13, 14), INK, { lh: 1.06, fit: false });
  const size = s.pick(3, H < 110 ? 3.4 : 3.9, 4.4), low = H - s.pick(4, cut + 2.4, cut + 6), top = y + s.pick(0.6, 1.4, 4);
  const lines = [['봄', '4월 9일', '13도'], ['여름', '7월 9일', '27도'], ['가을', '10월 15일', '16도'], ['겨울', '12월 10일', '2도']];
  const looks = {};
  lines.forEach((l, r) => l.forEach((_, c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r === 0 ? { bt: 0 } : {}), ...(r === 3 ? { bb: 0 } : {}), ...(c === 0 ? { bold: true } : {}), ...(c === 2 ? { align: 'r' } : {}) }; }));
  s.table(lines, M - size * 0.5, top, s.pick(48, 86) + size * 0.5, low - top, { cols: [1.1, 2, 1.1], size, color: INK, lc: INK, line: 0.16, align: 'l', looks });
  return s.items;
}

function birds(a) {
  const s = sheet(a), { H } = s, alt = '겹겹이 뚫린 종이 숲 안쪽으로 해와 흰 새가 보이는 그림', wide = s.mode === 'wide';
  if (wide) full(s, 'paper-tunnel', { at: [0.44, 0.5], alt });
  const y = title(s, s.pick('새가\n열한 종\n살고 있다', '새가 열한 종\n살고 있다'), M - 0.4, s.pick(5, 5.4, 12), s.pick(40, 90), s.pick(10.8, H < 110 ? 14.4 : 17.4, 18), CREAM, { lh: 1.1, fit: false });
  const end = s.text(s.pick('늘 다니던 길에서\n이름을 찾아낸 새의 수', '늘 다니던 길에서 이름을 찾아낸 새의 수'), M, y + s.pick(1.8, 0.6, 2), s.pick(36, 86), s.pick(3, 3.4, 4.2), { color: CREAM, lh: 1.4 });
  if (!wide) { const top = end + s.pick(0, 2.6, 7), h = H - top; s.photo('paper-tunnel', 0, top, 100, h, { at: [0.715, 0.5], zoom: Math.max(1, Math.min(1, (100 / h) / (16 / 9)) / 0.57), alt }); }
  return s.items;
}

const STOPS = [['정문 느티나무', '둘레 2.4m, 까치 둥지'], ['뒷산 입구', '참나무와 곤줄박이'], ['냇가', '왜가리와 버드나무'], ['텃밭 울타리', '참새 떼와 흰나비']];
function road(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', tall = s.pick(H, H * (H < 110 ? 0.56 : 0.58), H * 0.48);
  const at = [0.5, 0.5], alt = '위에서 내려다본 학교 둘레 그림. 주황색 길이 학교를 한 바퀴 돌고 아래로 냇물이 흐른다';
  // 그림에서 멈춘 곳의 자리(0~1)를 장의 자리로 옮긴다
  const spots = [[0.39, 0.44], [0.87, 0.205], [0.72, 0.815], [0.408, 0.71]];
  let map;
  // A4 가로처럼 덜 넓은 장은 그림을 자르지 않고 아래에 붙이고, 남는 위쪽에 제목을 한 줄로 쓴다
  const drop = wide && H > 60 ? H - 56.25 : 0;
  if (wide) { s.photo('paper-map', 0, drop, 100, H - drop, { at, alt }); map = (p) => [p[0] * 100, drop + p[1] * (H - drop)]; }
  else {
    const seen = Math.min(1, (100 / tall) / (16 / 9)), left = Math.min(1 - seen, Math.max(0, 0.66 - seen / 2));
    s.photo('paper-map', 0, 0, 100, tall, { at: [0.66, 0.5], alt }); map = (p) => [((p[0] - left) / seen) * 100, p[1] * tall];
  }
  const d = s.pick(4.6, 6.4, 8), n = s.pick(3, 4, 5);
  const mark = (k, x, y) => { s.dot(x, y, d, INK); s.text(String(k + 1), x - d / 2, y - n * 0.65, d, n, { bold: true, color: CREAM, align: 'c' }); };
  spots.forEach((p, k) => { const [x, y] = map(p); mark(k, x, y); });
  const y = title(s, wide && !drop ? '네 곳에서\n멈췄다' : '네 곳에서 멈췄다', M - 0.3, s.pick(drop ? 3 : 4.6, tall + 3.4, tall + 7), s.pick(drop ? 88 : 28, 88), s.pick(drop ? 9 : 7.4, 11, 13), INK, { lh: 1.08, fit: false });
  const name = s.pick(3, H < 115 ? 3.4 : 4, 4.6), sub = s.pick(2.6, H < 115 ? 2.8 : 3.2, 3.8), top = y + s.pick(drop ? 8 : 0.9, 2, 4), step = s.pick(drop ? 9 : 8, Math.min(18, (H - 3 - top) / 2), (H - 10 - top) / 4);
  STOPS.forEach(([where, what], k) => {
    const two = s.mode === 'even', x = M + (two ? (k % 2) * 45 : 0), yy = top + step * (two ? Math.floor(k / 2) : k);
    s.text(`${k + 1}  ${where}`, x, yy, s.pick(27, 41, 86), name, { bold: true, color: INK, lh: 1.25 });
    s.text(what, x, yy + name * s.pick(1.22, 1.3), s.pick(27, 41, 86), sub, { color: INK, lh: 1.25 });
  });
  return s.items;
}

const TREE = [['봄', '4월 9일', '느티나무 새잎과\n작은 꽃이 나왔다', INK], ['여름', '7월 9일', '그늘 너비가\n12m나 됐다', CREAM], ['가을', '10월 15일', '바깥 잎부터\n붉게 물들었다', INK], ['겨울', '12월 10일', '잎이 다 지고\n새가 잘 보였다', INK]];
function tree(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', tall = s.mode === 'tall', alt = ['새잎이 돋은 봄 느티나무', '잎이 우거진 여름 느티나무', '붉게 물든 가을 느티나무', '잎이 지고 새가 앉은 겨울 느티나무'];
  // 가로와 정사각형은 네 장을 나란히, 휴대폰처럼 긴 장은 두 장씩 두 줄. 계절 이름은 하늘에(긴 장은 땅에), 설명은 땅에 둔다
  const h = wide ? H : tall ? (H - 40) / 2 : Math.min(H < 130 ? 70 : 74, H - 40), w = tall ? 50 : 25, start = tall ? 40 : H - h, pad = tall ? 4 : 2.6;
  if (tall) title(s, '느티나무의\n네 계절', M - 0.4, 6, 90, 15, INK, { lh: 1.06, fit: false });
  if (s.mode === 'even') title(s, '느티나무의\n네 계절', M - 0.4, 4.4, 90, Math.min(H < 130 ? 19 : 22, (H - h - 6.6) / 2.12), INK, { lh: 1.06, fit: false });
  if (s.mode === 'even' && H >= 115) s.text('정문 앞 느티나무를 같은 자리에서 네 번 보았다', M, start - 8, 86, 3.4, { color: INK });
  TREE.forEach(([when, date, text, color], k) => {
    const x = tall ? (k % 2) * 50 : k * 25, y = start + (tall ? Math.floor(k / 2) * h : 0), base = y + h - (wide ? 1.4 : 2);
    s.photo('paper-seasons', x, y, w, h, { at: [[0.133, 0.378, 0.627, 0.868][k], tall ? (k === 3 ? 0.56 : 0.6) : 0.5], zoom: Math.max(1, Math.min(1, (w / h) / (16 / 9)) / (wide ? 0.241 : 0.236)), alt: alt[k] });
    if (tall) {
      title(s, when, x + pad - 0.2, base - 15.1, 20, 6.8, color, { fit: false });
      s.text(date, x + 22, base - 13.6, 24, 3.4, { bold: true, color, align: 'r' });
      s.text(text, x + pad, base - 8.8, w - pad, 3.2, { color });
    } else {
      title(s, when, x + pad - 0.3, y + 2.4, w - pad, 9.4, INK, { fit: false });
      s.text(date, x + pad, base - 11.1, w - pad, 3, { bold: true, color });
      s.text(text, x + pad, base - 7, w - pad, 2.7, { color });
    }
  });
  return s.items;
}

function bird(a) {
  const s = sheet(a), { H } = s, big = 28.4, base = H - s.pick(0.6, 3, 12) - big * 1.02;
  title(s, '곤줄박이', M - 1.2, base, 92, big, RUST, { lh: 1.02, fit: false });
  const bw = s.pick(H < 60 ? 39.5 : 52, Math.min(84, (base - 25) * 1.45), 90), bh = bw / (1300 / 900);
  s.cutout('paper-bird', s.pick(92.5, 95) - bw, base + big * 0.115 - bh * 0.955, bw, { alt: '색종이로 만든 곤줄박이. 머리는 검고 뺨은 크림색, 배는 주황색이다' });
  const y = s.text('뒷산 입구에서 만난 새', M, s.pick(5.4, 6, 12), s.pick(42, 86), s.pick(4, 5, 6.4), { bold: true, color: INK });
  s.text('몸길이 14cm쯤, 참새만 하다.\n가을에 열매를 나무 틈에 숨겼다가\n겨울에 하나씩 꺼내 먹는다.', M, y + 1, s.pick(46, 86), s.pick(3, 3.4, 4.6), { color: INK, lh: 1.42 });
  return s.items;
}

function count(a) {
  const s = sheet(a), { H } = s, cut = s.pick(H, 27, 40);
  if (s.mode === 'wide') s.photo('paper-seasons', 74, 0, 26, H, { at: [0.868, 0.44], zoom: 1.15, alt: '잎이 다 진 겨울 느티나무 가지에 앉은 새 세 마리' });
  else s.photo('paper-front', 0, H - cut, 100, cut, { at: [s.pick(0, 0.5, 0.3), 1], alt: '색종이로 만든 전나무 숲과 고사리', deco: 'cut' });
  const y = title(s, '겨울에 31마리', M - 0.3, s.pick(4, 5.4, 11), s.pick(64, 88), s.pick(11, 14.4, 15), INK, { lh: 1.1, fit: false });
  const foot = H - s.pick(4, cut - 1, cut), top = s.text('잎이 지자 새가 더 잘 보였다. 모두 더하면 83마리다.', M, y, s.pick(62, 86), s.pick(3, 3.4, 3.7), { color: INK }) + s.pick(2.4, 2.4, 6);
  s.chart(M, top, s.pick(60, 86), foot - top, { kind: 'bar', labels: ['봄', '여름', '가을', '겨울'], series: [{ name: '만난 새', values: [17, 12, 23, 31] }], palette: 'mono', colors: [RUST], unit: '마리', color: INK });
  return s.items;
}

function last(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', x = s.pick(58, M), alt = '저녁 해가 언덕 너머로 지고 숲길이 이어지는 종이 풍경';
  if (wide) full(s, 'paper-dusk', { alt });
  const two = wide || H >= 115;
  const y = title(s, two ? '봄에\n또 걷자' : '봄에 또 걷자', x, s.pick(4, 5.4, 12), s.pick(40, 90), s.pick(11.8, two ? 20 : 17.4, 25), CREAM, { lh: 1.02, fit: false });
  const end = s.text(s.pick('2028년 3월 3일 금요일 방과 후', '2028년 3월 3일 금요일 방과 후\n정문 느티나무 앞에서 다시 모이기'), x, y + s.pick(0.6, 1, 2), s.pick(38, 86), s.pick(3, 3.4, 4.2), { color: CREAM, lh: 1.4 });
  if (!wide) { const top = end + s.pick(0, 3, 8); s.photo('paper-dusk', 0, top, 100, H - top + 0.6, { at: [0.3, 0.6], alt }); }
  return s.items;
}

export const PAPER = family('paper', '종이 산책', '자연 관찰이나 숲 체험을 이야기처럼 들려줄 때', [
  ['cover', '표지', '#E6D8BC', cover],
  ['fridays', '네 번의 금요일', SAND, fridays],
  ['birds', '큰 한마디', INK, birds],
  ['road', '걸은 길', '#DDDCB4', road],
  ['tree', '네 계절', SAND, tree],
  ['bird', '새 한 마리', CREAM, bird],
  ['count', '숫자로 보기', LEAF, count],
  ['last', '마무리', INK, last],
]);
