// 두 잉크: 입체 그림을 다홍과 청록 두 색으로 찍은 인쇄물. 동아리 한마당을 알리고 순서를 안내하는 여덟 쪽.
// 그림(app/plates/duo-*.webp)의 바탕색이 아래 색과 같아서, 그림 칸과 색 바탕이 이어져 보인다.
import { sheet, family, HEAVY } from './kit.js';

const PAPER = '#F2E4C4', RED = '#F1371A', TEAL = '#0B525A', INK = '#0A1415';
const big = (color, lh = 0.98, more = {}) => ({ font: HEAVY, color, lh, ...more });
const ALT = {
  horn: '종이 바탕에 다홍과 청록으로 찍은 확성기', point: '왼쪽을 가리키는 장갑 낀 손', drum: '북채 두 개가 내려오는 행진 북',
  chair: '둥근 조명 안에 놓인 빨간 의자', ball: '골대 그물 위로 떨어지는 농구공', pot: '줄무늬 화분에 심은 잎이 넓은 식물',
  clock: '9시 30분을 가리키는 자명종', pencils: '길이가 저마다 다른 다홍과 청록 연필 여섯 자루', hands: '줄무늬 소매 옷을 입고 높이 든 세 사람의 손',
};
const put = (s, id, x, y, w, more) => s.cutout(`duo-${id}`, x, y, w, { alt: ALT[id], ...more });
const fill = (s, id, x, y, w, h, more) => s.photo(`duo-${id}`, x, y, w, h, { alt: ALT[id], ...more });

function cover(a) {
  const s = sheet(a), { H } = s, m = 5, wide = s.mode === 'wide', even = !wide && H < 115, extra = H - 56.25;
  const end = s.text('동아리\n한마당', m, wide ? 2.6 + extra * 0.35 : s.pick(0, even ? 4 : 7, 14), 96, s.pick(23, even ? 27 : 30, 30), big(RED, 0.95));
  const sm = s.pick(3.2, even ? 3.2 : 3.8, 4.8), when = wide ? '2027년 10월 22일 금요일 오전 9시 30분, 새솔중학교' : even ? '2027년\n10월 22일 금요일\n오전 9시 30분\n새솔중학교' : '2027년 10월 22일 금요일\n오전 9시 30분, 새솔중학교';
  const low = H - s.pick(4, 6, 12) - sm * 1.4 * when.split('\n').length;
  // 확성기는 제목 끝을 살짝 가리고 장 밖으로 나간다. 긴 장에서는 제목과 날짜 사이에 들어가는 만큼 키운다.
  // 4:5 는 그 사이가 낮아서 제목 아래 끝에 조금 걸치게 키우고 왼쪽으로 당긴다.
  const near = !wide && !even && H < 130, w = wide ? 64 : even ? 84 : Math.min(108, (low - end + (near ? 16 : 6)) / 0.79);
  put(s, 'horn', wide ? 53.2 : even ? 30 : 100 - w * (near ? 0.985 : 0.92), wide ? -5.4 + extra * 0.7 : even ? 41 : end - (near ? 18.6 : 10), w);
  s.text(when, m + 0.4, low, 90, sm, { color: INK, bold: true, lh: 1.4 });
  return s.items;
}

const DAY = [['10:00', '체험 부스 스무 곳', '운동장 열두 곳, 교실 여덟 곳'], ['1:30', '무대 공연 여섯 팀', '강당에서 두 시간 동안'], ['3:30', '새 동아리원 모집', '급식실, 동아리마다 한 자리씩']];
function today(a) {
  const s = sheet(a), { H } = s, m = 5, wide = s.mode === 'wide', roomy = H >= 115;
  const gw = s.pick(74, 80, 100), gy = s.pick(-4, roomy ? 33 : 11, 46);
  put(s, 'point', s.pick(34, roomy ? 24 : 37, 8), gy, gw);
  s.text('꼭 볼 것\n세 가지', m, s.pick(5, 6, 13), s.pick(44, 90), s.pick(11, roomy ? 17 : 14, 21), big(PAPER, 1.04));
  const top = s.pick(32.5, roomy ? 76 : 55, 104), low = H - s.pick(3.4, 5, 12), row = (low - top) / 3;
  DAY.forEach(([time, what, where], i) => {
    const y = top + row * i, t = s.pick(6.2, roomy ? 11 : 8.6, 13), n = s.pick(4.6, roomy ? 6 : 5.2, 6.6), c = s.pick(3, 3.6, 4.2);
    s.rule(m, y, 100 - m * 2, PAPER, 0.2);
    s.text(time, m, y + (row - t * 1.1) / 2 + t * 0.05, s.pick(24, 34), t, big(PAPER, 1.1));
    if (wide) { s.text(what, 29, y + (row - n * 1.2) / 2 + n * 0.06, 40, n, big(PAPER, 1.2)); s.text(where, 62, y + (row - c * 1.3) / 2, 34, c, { color: PAPER }); }
    else { const y0 = y + (row - n * 1.2 - c * 1.4) / 2, e = s.text(what, 40, y0, 56, n, big(PAPER, 1.2)); s.text(where, 40, e, 56, c, { color: PAPER, lh: 1.4 }); }
  });
  return s.items;
}

function drum(a) {
  const s = sheet(a), { H } = s, m = 5;
  if (s.mode === 'wide') {
    fill(s, 'drum', 0, 0, 100, H, { at: [0.7, 0.5] });
    const flat = H < 62, y = s.text('북이\n울리면', m, 5, 52, flat ? 17.5 : 14, big(PAPER, 0.98));
    s.text('무대가 열려요', m + 0.3, y + 1.5, 46, flat ? 7 : 5.4, big(INK, 1.1));
    s.text('오후 1시 30분, 강당', m + 0.4, H - 8.4, 40, 3.2, { color: INK, bold: true });
    return s.items;
  }
  // 세로로 긴 장: 위는 종이, 아래는 북이 가득
  const cut = s.pick(0, H < 115 ? 42 : 67, 101);
  s.rect(-1, -1, 102, cut + 1, PAPER);
  fill(s, 'drum', 0, cut, 100, H - cut, { at: [0.74, 0.6], zoom: s.pick(1, H < 115 ? 1.3 : H < 130 ? 1.25 : 1.06, 1.06) });
  const size = s.pick(0, H < 115 ? 17 : 21, 30), y = s.text(H < 115 ? '북이 울리면' : '북이\n울리면', m, s.pick(0, 5, 11), 90, size, big(RED, 0.98));
  const e = s.text('무대가 열려요', m + 0.3, y + 1, 90, size * 0.5, big(TEAL, 1.1));
  s.text('오후 1시 30분, 강당', m + 0.4, e + s.pick(0, 0.6, 2), 60, s.pick(0, 3.6, 4.8), { color: INK, bold: true });
  return s.items;
}

const ACTS = [['1:30', '풍물반', '길놀이와 사물놀이'], ['1:50', '합창반', '가을 노래 두 곡'], ['2:05', '댄스반', '세 모둠이 이어서'], ['2:20', '연극반', '짧은 연극 <빈 의자>'], ['2:45', '마술반', '카드와 밧줄'], ['3:00', '밴드부', '함께 부르는 세 곡']];
function acts(a) {
  const s = sheet(a), { H } = s, m = 5, wide = s.mode === 'wide', roomy = H >= 115;
  const head = s.pick(H, roomy ? 58 : 42, 74), pw = s.pick(36, roomy ? 52 : 48, 58), x = wide ? 41 : m;
  // 조명 원이 잘리지 않게, 높은 장에서는 의자 그림을 아래에 붙이고 위는 같은 색으로 잇는다
  const ph = Math.min(head, pw / 0.64);
  if (!wide) s.rect(-1, -1, 102, head + 1, TEAL);
  else if (head - ph > 0.1) s.rect(-1, -1, pw + 1, head - ph + 1.2, TEAL);
  fill(s, 'chair', wide ? 0 : 100 - pw, head - ph, pw, ph, { at: [0.5, 0.62] });
  const size = s.pick(9.4, roomy ? 11 : 9.6, 12.4);
  if (wide) {
    s.text('무대에 서는 여섯 팀', x, 5, 53, 6.6, big(TEAL, 1.1));
    s.text('네 번째 무대는\n의자 하나로 충분해요', m, 4.6, 30, 3, { color: PAPER, bold: true, lh: 1.4 });
  } else s.text('무대에\n서는\n여섯 팀', m, s.pick(0, 6, 13), 46, size, big(PAPER, 1.06));
  const top = s.pick(14.6, head + 3, head + 6), low = H - s.pick(4, 5, 12), looks = {};
  ACTS.forEach((_, r) => [0, 1, 2].forEach((c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r === 0 ? { bt: 0 } : {}), ...(r === 5 ? { bb: 0 } : {}), ...(c < 2 ? { bold: true } : {}), ...(r === 3 ? { bgc: RED, bold: true } : {}) }; }));
  s.table(ACTS, x - 1, top, wide ? 56 : 92, low - top, { cols: [21, 25, 52], size: s.pick(3, roomy ? 4 : 3.6, 4), color: INK, lc: TEAL, line: 0.2, align: 'l', looks });
  return s.items;
}

function booths(a) {
  const s = sheet(a), { H } = s, m = 5;
  const left = ['운동장 열두 곳', '자유투 다섯 개 가운데 세 개를 넣으면\n농구반이 물병을 드려요'], right = ['교실 여덟 곳', '텃밭반에서 상추 모종을 심어\n화분째 가져가세요'];
  if (s.mode === 'wide') {
    const cut = 38.5;
    s.rect(-1, -1, 51, H + 2, TEAL); s.rect(50, -1, 51, H + 2, RED);
    fill(s, 'ball', 0, 0, 50, cut, { at: [0.5, 0.6] }); fill(s, 'pot', 50, H - cut, 50, cut, { at: [0.5, 0.37] });
    let y = s.text(left[0], m, cut + 1, 43, 6.8, big(PAPER, 1.1)); s.text(left[1], m, y + 0.2, 43, 2.8, { color: PAPER, lh: 1.4 });
    y = s.text(right[0], 50 + m, 4, 43, 6.8, big(PAPER, 1.1)); s.text(right[1], 50 + m, y + 0.2, 43, 2.8, { color: INK, bold: true, lh: 1.4 });
    return s.items;
  }
  const half = H / 2, roomy = H >= 115, pw = s.pick(0, roomy ? 56 : 50, 60), t = s.pick(0, roomy ? 10 : 8.6, 10.6), b = s.pick(0, roomy ? 3.6 : 3.2, 3.8);
  s.rect(-1, -1, 102, half + 1, TEAL); s.rect(-1, half, 102, half + 1, RED);
  fill(s, 'ball', 100 - pw, 0, pw, half); fill(s, 'pot', 0, half, pw, half);
  const lines = [['운동장\n열두 곳', '자유투 다섯 개\n가운데 세 개를 넣으면\n농구반이 물병을 드려요'], ['교실\n여덟 곳', '텃밭반에서\n상추 모종을 심어\n화분째 가져가세요']];
  lines.forEach(([head, body], i) => { const x = i ? pw + s.pick(0, 1, 3) : m, w = 100 - pw - m - s.pick(0, 1, i ? 2 : -1), y = s.text(head, x, half * i + s.pick(0, 6, 13), w, t, big(PAPER, 1.06)); s.text(body, x, y + s.pick(0, 1.4, 2.4), w, b, { color: i ? INK : PAPER, bold: !!i, lh: 1.45 }); });
  return s.items;
}

function hours(a) {
  const s = sheet(a), { H } = s, m = 5, wide = s.mode === 'wide', roomy = H >= 115;
  const at = (h) => m + ((h - 9.5) / 7) * (100 - m * 2), line = s.pick(33, roomy ? 74 : 52, 100), low = H - s.pick(7.4, 11, 22), row = (low - line) / 3, n = s.pick(3.2, roomy ? 3.6 : 3.1, 3.7);
  [10, 12, 14, 16].forEach((h) => { s.shape('rect', at(h) - (low - line + 1) / 2, line + (low - line + 1) / 2 - 0.1, low - line + 1, 0.2, PAPER, { rot: 90, op: 60 }); s.text(`${h > 12 ? h - 12 : h}시`, at(h) - 6, low + 1.4, 12, s.pick(3, 3.6, 4.4), { color: PAPER, align: 'c' }); });
  const bar = (r, from, to, text, color, ink, lines = 1) => {
    const x = at(from), w = at(to) - x, y = line + row * r + row * 0.09, h = row * 0.82;
    s.rect(x, y, w, h, color);
    const rows = wide ? text.replace('\n', ' ') : text, tall = s.tall(rows, w - 2, n, { bold: true, lh: 1.25 });
    s.text(rows, x + 1.2, y + (h - tall) / 2, w - 1.4, n, { color: ink, bold: true, lh: 1.25 });
  };
  bar(0, 9.5, 10, ' ', RED, INK); s.items.pop();
  s.text(wide ? '여는 마당, 강당' : '여는 마당,\n강당', at(10) + 1.2, line + row * 0.5 - n * (wide ? 0.62 : 1.25), 26, n, { color: PAPER, bold: true, lh: 1.25 });
  bar(1, 10, 12, '운동장 부스', PAPER, INK); bar(2, 10, 12, '교실 부스', PAPER, INK);
  bar(1, 12, 13.5, '점심시간', TEAL, PAPER); bar(0, 13.5, 15.5, '강당 무대\n여섯 팀', RED, INK); bar(2, 15.5, 16.5, '모집', RED, INK);
  s.rule(m, line - 0.2, 100 - m * 2, PAPER, 0.4);
  const cw = s.pick(31, roomy ? 50 : 40, 57);
  put(s, 'clock', s.pick(64, 100 - cw - 2, 39), line - (cw * 1200 / 1100) * 0.965, cw);
  s.text(s.pick('아침 9시 30분에\n강당에서 만나요', '9시 30분\n강당에서\n만나요'), m, s.pick(5, 6, 13), s.pick(58, 56, 90), s.pick(8.6, roomy ? 14 : 12, 15), big(PAPER, 1.1));
  return s.items;
}

/** 큰 숫자는 차트의 합(20 + 18 + 16 + 16 + 14 + 12)이다. 차트를 고치면 함께 고친다. */
function seats(a) {
  const s = sheet(a), { H } = s, m = 5, wide = s.mode === 'wide', square = !wide && H < 115, a4 = H >= 130;
  const seat = { kind: 'hbar', labels: ['풍물반', '농구반', '연극반', '합창반', '텃밭반', '밴드부'], series: [{ name: '뽑는 자리', values: [20, 18, 16, 16, 14, 12] }], colors: [RED], unit: '명', color: wide ? INK : PAPER };
  // 연필 여섯 자루가 솟는다. 발표 화면에서는 장 아래에서, 긴 장에서는 차트를 담은 청록 바탕 뒤에서 올라온다
  const band = wide ? H : s.pick(0, square ? 48 : a4 ? 68 : 61, 93), w = s.pick(H > 62 ? 54 : 50, square ? 44 : a4 ? 56 : 54, 66), h = w * 12 / 11;
  put(s, 'pencils', s.pick(H > 62 ? 48 : 51, square ? 54 : a4 ? 45.4 : 47, 35), band - h + 0.6, w);
  const y = s.text('96명', m, s.pick(2.5, 4, 10), 60, s.pick(21, square ? 26 : 30, 30), big(TEAL, 1));
  if (wide) s.text('여섯 동아리가\n새 친구를\n기다려요', 46, 5, 22, 3.2, { color: INK, bold: true, lh: 1.42 });
  else { s.rect(-1, band, 102, H - band + 1, TEAL); s.text('여섯 동아리가\n새 친구를 기다려요', m + 0.4, y + s.pick(0, 1.6, 3), 44, s.pick(0, 3.8, 5), { color: INK, bold: true, lh: 1.42 }); }
  const top = wide ? y + 0.8 : band + s.pick(0, square ? 3 : 5, 7);
  s.chart(m - 1, top, s.pick(H > 62 ? 47 : 50, 92), H - top - s.pick(2.4, square ? 3 : 5, 13), seat);
  return s.items;
}

function join(a) {
  const s = sheet(a), { H } = s, m = 5, wide = s.mode === 'wide', roomy = H >= 115;
  s.text(s.pick('손 들고 들어와요', '손 들고\n들어와요'), m, s.pick(3.4, 5, 13), 92, s.pick(15, roomy ? 26 : 23, 27), big(PAPER, 1, wide ? { fit: false } : {}));
  const w = s.pick(72, roomy ? 104 : 74, 108);
  put(s, 'hands', s.pick(31, roomy ? -2 : 32, -4), H - w / 2 + 0.3, w);
  const b = s.pick(3.2, roomy ? 3.8 : 3.3, 4.6);
  const tight = wide || !roomy, text = tight ? '신청서는 10월 29일\n금요일까지 학생회실\n앞 상자에 넣어요\n\n첫 모임은 11월 5일\n금요일 6교시' : '신청서는 10월 29일 금요일까지\n학생회실 앞 상자에 넣어요\n첫 모임은 11월 5일 금요일 6교시';
  s.text(text, m + 0.3, tight ? H - 5 - b * 1.45 * 6 : s.pick(0, H < 130 ? 55 : 60, 72), tight ? 34 : 90, b, { color: INK, bold: true, lh: 1.45 });
  return s.items;
}

export const DUO = family('duo', '두 잉크', '동아리 발표나 학교 축제를 신나게 알릴 때', [
  ['cover', '표지', PAPER, cover],
  ['today', '꼭 볼 것', TEAL, today],
  ['drum', '큰 한마디', RED, drum],
  ['acts', '무대 순서', PAPER, acts],
  ['booths', '두 곳 소개', TEAL, booths],
  ['hours', '시간표', TEAL, hours],
  ['seats', '숫자와 차트', PAPER, seats],
  ['join', '신청 안내', RED, join],
]);
