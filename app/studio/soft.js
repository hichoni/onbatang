// 새 기본 틀 '말랑한 오후': 부풀린 비닐 튜브 같은 입체 도형이 큰 글자 사이에 끼어드는 학급 발표.
// 그림은 tools/plates/soft.mjs 의 장면이다. 글은 코발트 · 짙은 남색 · 우유색, 바탕은 크림 · 산호 · 코발트 · 노랑이 번갈아 나온다.
// 긴 장에서는 그림을 아래에 두고 위에는 색을 가득 채워 글을 놓는다.
import { sheet, family } from './kit.js';

const CREAM = '#FFF1DC', COBALT = '#1C30C8', CORAL = '#FF6A48', INK = '#141A5E', YELLOW = '#FFC414', DEEP = '#1B2FE5';
const BIG = { bold: true, lh: 1.06 };
/** 바깥 여백: 여덟 쪽이 같은 왼쪽 선을 쓴다. */
const edge = (s) => s.pick(6, 7, 8);
/** 작은 글 크기 */
const note = (s) => s.pick(3, 3.4, 4.2);

function cover(a) {
  const s = sheet(a), { H } = s, m = edge(s), size = note(s);
  const high = H > 62, square = H < 112, big = s.pick(high ? 24 : 21.6, square ? 24.5 : 29.5, 28.5), top = s.pick(high ? 4 : 3, 4, 9), lh = 1;
  // 꽃은 첫 줄 옆(긴 장에서는 제목 바로 아래)에서 피고, 글자의 획은 가리지 않는다
  s.text('컸어요', m - big * 0.06, top + big * lh, 94, big, { ...BIG, lh, color: COBALT });
  const w = s.pick(high ? 50 : 49, square ? 50 : H < 130 ? 58 : 70, 98), h = w / (1100 / 1300);
  s.cutout('soft-cover', s.pick(high ? 57 : 55, square ? 58 : H < 130 ? 41 : 29, 17), H - h + s.pick(3.4, 3, 11), w, { alt: '계단 위로 구불구불 자란 풍선 꽃' });
  s.text('훌쩍', m - big * 0.06, top, 70, big, { ...BIG, lh, color: COBALT });
  const y = s.pick(H - 3.4 - size * 1.3, H - 5 - size * 1.45 * 3, top + big * 2 + 3);
  if (s.mode === 'wide') s.text('솔빛초등학교 3학년 2반, 2027년 7월 16일', m, y, 54, size, { bold: true, color: COBALT });
  else s.text('솔빛초등학교\n3학년 2반\n2027년 7월 16일', m, y, 40, size, { bold: true, color: COBALT, lh: 1.45 });
  return s.items;
}

function talk(a) {
  const s = sheet(a), { H } = s, m = edge(s), size = note(s);
  const px = 57, ph = s.pick(H, H * 0.46, H * 0.53);
  if (s.mode === 'wide') s.photo('soft-yard', px, 0, 100 - px, H, { at: [0.5, 0.56], alt: '계단과 손잡이가 있는 풍선 놀이터' });
  else s.photo('soft-yard', 0, H - ph, 100, ph, { at: [0.5, s.pick(0, H < 112 ? 0.6 : H < 130 ? 0.67 : 0.69, 0.57)], alt: '계단과 손잡이가 있는 풍선 놀이터' });
  const e = s.text('오늘 나눌\n이야기', m, s.pick(4.6, 6, 11), s.pick(48, 86), s.pick(9.4, H < 112 ? 9 : 13, 15), { ...BIG, color: COBALT });
  const rows = [['아홉 과목', '새 시간표에 적응하기'], ['긴 줄넘기', '점심시간에 생긴 일'], ['발표 목소리', '3월과 7월'], ['배추흰나비', '알에서 나비까지 35일']];
  const from = s.pick(e + 4.4, e + 3, e + 5), to = s.pick(H - 5, H - ph - 2, H - ph - 3), step = (to - from) / rows.length, name = Math.min(step * 0.62, s.pick(4.2, 5, 6.4));
  rows.forEach(([head, text], i) => {
    const y = from + step * i;
    s.text(head, m, y, s.pick(22, 34, 36), name, { bold: true, color: COBALT, lh: 1.2 });
    s.text(text, s.pick(29, 42, 46), y + (name * 1.2 - Math.min(size, name) * 1.2) * 0.72, s.pick(27, 50, 46), Math.min(size, name), { color: COBALT, lh: 1.2 });
  });
  return s.items;
}

function nine(a) {
  const s = sheet(a), { H } = s, m = edge(s), size = note(s), alt = '한꺼번에 쌓인 서로 다른 풍선 아홉 개', head = '아홉 과목이\n한꺼번에\n왔습니다';
  if (s.mode === 'wide') {
    s.photo('soft-nine', 0, 0, 100, H, { at: [0.6, 0.6], alt });
    const e = s.text(head, m, 4.6, 60, H > 62 ? 8.6 : 9.3, { ...BIG, color: CREAM });
    s.text(H > 62 ? '2학년 때\n다섯 과목이던 시간표가\n3학년이 되자\n이렇게 늘었습니다.' : '2학년 때 다섯 과목이던 시간표가\n3학년이 되자 이렇게 늘었습니다.', m, e + 1.6, 46, size, { color: CREAM, lh: 1.5 });
    return s.items;
  }
  const e = s.text(head, m, s.pick(0, 5, 11), 86, s.pick(0, H < 112 ? 9.6 : 13, 16), { ...BIG, color: CREAM });
  const low = s.text(H < 112 ? '2학년 때는 다섯 과목이었습니다.' : '2학년 때 다섯 과목이던 시간표가\n3학년이 되자 이렇게 늘었습니다.', m, e + s.pick(0, 2.6, 3), 86, size, { color: CREAM, lh: 1.5 }) + s.pick(0, 2.4, 5);
  s.photo('soft-nine', 0, low, 100, H - low, { at: [0.76, 0.6], alt });
  return s.items;
}

function rope(a) {
  const s = sheet(a), { H } = s, m = edge(s), size = note(s);
  const w = s.pick(Math.min(66, H * 1.16), H < 112 ? 60 : 86, 116);
  s.cutout('soft-rope', s.pick(-13, H < 112 ? 37 : -4, -20), s.pick((H - w) / 2, H - w * 0.93, H - w * 0.94), w, { alt: '크게 감아 놓은 꽈배기 줄과 손잡이' });
  const x = s.pick(52, m, m), y = s.text(s.pick('긴 줄\n하나로\n모였어요', '긴 줄 하나로\n모였어요'), x, s.pick(4.6, 6, 11), s.pick(43, 86), s.pick(10.2, 13, 16), { ...BIG, color: INK });
  const body = '화요일과 목요일 점심시간마다\n스물네 명이 함께 넘었습니다.\n걸리면 하나부터 다시 세었습니다.';
  if (s.mode === 'wide') { const t = s.tall(body, 43, 3.1, { lh: 1.5 }); s.text(body, x, H - 5 - t, 43, 3.1, { color: INK, lh: 1.5 }); }
  else s.text(body, x, y + s.pick(0, 2.6, 4), 86, size, { color: INK, lh: 1.5 });
  return s.items;
}

function voice(a) {
  const s = sheet(a), { H } = s, m = edge(s), size = note(s), alt = '바람 빠진 꽃과 빵빵하게 부푼 꽃', wide = s.mode === 'wide';
  const ph = wide ? Math.min(H, 57) : s.pick(0, H < 112 ? 54 : 58, 62);
  if (!wide) s.rect(-1, -1, 102, H - ph + 1, CORAL);
  s.photo('soft-puff', 0, H - ph, 100, ph, { at: [s.pick(0.5, 0.56, 0.535), 0.5], alt });
  const e = s.text(s.pick('목소리가\n이만큼 커졌어요', H < 130 ? '목소리가\n이만큼 커졌어요' : '목소리가\n이만큼\n커졌어요', '목소리가\n이만큼\n커졌어요'), m, s.pick(4.2, 5, 11), s.pick(56, 86), s.pick(7.4, H < 112 ? 9.6 : H < 130 ? 12.4 : 15.4, 17), { ...BIG, color: INK });
  const name = s.pick(4.4, H < 112 ? 5 : 7.4, 8), tall = name * 1.2 + size * 1.4, y = s.pick(e + (H - 56.25) * 0.3 + 3, e + (H - ph - e - tall) / 2 - 0.6);
  [['3월', '앞줄까지만 들렸어요', m], ['7월', '뒤까지 들려요', s.pick(37, 56, 54)]].forEach(([head, text, x]) => {
    const b = s.text(head, x, y, 24, name, { bold: true, color: INK, lh: 1.2 });
    s.text(text, x, b, s.pick(30, 44), size, { color: INK, lh: 1.4 });
  });
  return s.items;
}

const STAGES = [['알', '4월 26일', '배춧잎 뒤에서\n찾았어요', '흰 받침 위의 노란 알'], ['애벌레', '5월 3일', '하루가 다르게\n통통해졌어요', '등을 구부린 애벌레'], ['번데기', '5월 21일', '열흘을 조용히\n기다렸어요', '줄에 매달린 번데기'], ['나비', '5월 31일', '하늘로\n날려 보냈어요', '날개를 편 나비']];
function butterfly(a) {
  const s = sheet(a), { H } = s, m = edge(s), size = note(s);
  if (H < 130) {
    // 네 장을 이어 붙여 한 장처럼 보인다. 한 칸씩 우리 반 사진으로 바꿀 수 있다
    const wide = s.mode === 'wide', ph = wide ? Math.min(45, H - 13.6) : 45, zoom = 45 / ph, small = s.pick(3, H < 112 ? 3.2 : 3.4), name = s.pick(4.2, H < 112 ? 4.6 : 5.6);
    const e = wide ? 0 : s.text('알에서 나비까지\n35일', m, 5, 86, H < 112 ? 10 : 13, { ...BIG, color: COBALT }), py = wide ? 0 : e + (H < 112 ? 2 : 9);
    STAGES.forEach(([, , , alt], i) => s.photo('soft-life', i * 25, py, 25.05, ph, { at: [0.125 + i * 0.25, 1], zoom, alt }));
    if (wide) s.text('알에서 나비까지 35일', m, 2.7, 88, 7.2, { ...BIG, color: INK });
    STAGES.forEach(([head, day, text], i) => {
      const x = m + i * s.pick(24, 23.5), b = s.text(head, x, py + ph + s.pick(1.3, 2.6), 20, name, { bold: true, color: COBALT, lh: 1.2 });
      s.text(H > (wide ? 62 : 95) ? `${day}\n${text}` : day, x, b + 0.2, 23, small, { color: COBALT, lh: 1.4 });
    });
    return s.items;
  }
  const e = s.text(s.pick('', '알에서 나비까지 35일', '알에서 나비까지\n35일'), m, s.pick(0, 5, 10), 86, 12, { ...BIG, color: COBALT });
  const top = e + s.pick(0, 2.4, 5), cell = (H - top - s.pick(0, 1.6, 3)) / 2, name = s.pick(0, 4.4, 5.6), cap = name * 2.1, ph = cell - cap;
  const zoom = Math.max(1, Math.min(1, (50.05 / ph) / (1600 / 720)) / 0.245);
  STAGES.forEach(([head, day, , alt], i) => {
    const x = (i % 2) * 50, y = top + cell * Math.floor(i / 2), base = y + ph + (cap - name * 1.2) / 2, tx = x + (i % 2 ? 3 : m);
    s.photo('soft-life', x, y, 50.05, ph, { at: [0.125 + i * 0.25, s.pick(0, 0.555, 0.585)], zoom, alt });
    s.text(head, tx, base, 22, name, { bold: true, color: COBALT, lh: 1.2 });
    s.text(day, tx + head.length * name * 1.02 + 2, base + (name - size) * 0.95, 26, size, { color: COBALT, lh: 1.2 });
  });
  return s.items;
}

function count(a) {
  const s = sheet(a), { H } = s, m = edge(s), size = note(s);
  const w = s.pick(42, 60, 90), x = s.pick(1.6, 20, 5), top = s.pick(4, 5, 10), h = w * 760 / 1200;
  s.cutout('soft-swing', x, top, w, { alt: '크게 도는 꽈배기 줄' });
  const num = s.pick(10.6, 15, 22.6);
  s.text('52번', x, top + h * 0.95 - num * 1.1, w, num, { bold: true, color: COBALT, align: 'c', lh: 1.1 });
  const text = s.pick('3월 첫 도전은 일곱 번이었습니다.\n7월 13일 화요일에는\n쉰두 번을 이어서 넘었습니다.', '3월에는 일곱 번, 7월에는 쉰두 번을 넘었습니다.', '3월에는 일곱 번이었습니다.\n7월에는 쉰두 번을 이어서 넘었습니다.');
  const e = top + h + s.pick(4, 2.4, 5);
  s.text(text, s.pick(m, m, m), s.pick(Math.min(e, H - 5 - 4.5 * size), e), s.pick(42, 86), size, { color: COBALT, lh: 1.5, ...(s.mode === 'wide' ? {} : { align: 'c' }) });
  const cy = s.pick(4, e + size * 1.5 * s.pick(1, 1, 2) + 2);
  s.chart(s.pick(44.6, 5, 5), cy, s.pick(53, 90), H - cy - s.pick(4, 5, 12), { kind: 'bar', labels: ['3월', '4월', '5월', '6월', '7월'], series: [{ name: '한 번에 넘은 횟수', values: [7, 15, 24, 38, 52] }], colors: ['#FA5B33'], unit: '번', color: COBALT });
  return s.items;
}

function bye(a) {
  const s = sheet(a), { H } = s, m = edge(s), size = note(s), alt = '말랑한 물결 위로 떠오른 해와 튜브', wide = s.mode === 'wide';
  if (wide) s.photo('soft-sea', 0, 0, 100, H, { at: [0.5, 0.7], alt });
  const e = s.text('여름방학\n잘 보내세요', m, s.pick(4, 5, 11), s.pick(60, 86), s.pick(10.2, H < 112 ? 12 : 14.6, 16), { ...BIG, color: INK });
  const low = s.text('방학식은 7월 21일 수요일입니다.\n8월 23일 월요일에 다시 만나요.', m, e + s.pick(1.2, 2.6, 4), 80, size, { color: INK, lh: 1.5 }) + s.pick(0, 3, 7);
  if (!wide) { const top = Math.max(low, H - 104); s.rect(-1, -1, 102, top + 1, YELLOW); s.items.unshift(s.items.pop()); s.photo('soft-sea', 0, top, 100, H - top + 0.4, { at: [0.72, 0.7], alt }); }
  return s.items;
}

export const SOFT = family('soft', '말랑한 오후', '학부모님께 우리 반 이야기를 들려줄 때', [
  ['cover', '표지', CREAM, cover],
  ['talk', '차례', CREAM, talk],
  ['nine', '큰 한마디', DEEP, nine],
  ['rope', '그림과 설명', CORAL, rope],
  ['voice', '전과 후', '#FBDB1C', voice],
  ['butterfly', '과정', CREAM, butterfly],
  ['count', '차트', CREAM, count],
  ['bye', '마무리', '#FA5B33', bye],
]);
