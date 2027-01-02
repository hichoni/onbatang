// 학교 문서(A4)를 짜는 도구. 자리와 크기는 mm, 글자는 pt 로 적는다(sheet 가 장의 % 로 바꾼다). DOM 을 쓰지 않는다.
import { TITLE_FONT } from './templates.js';
import { fitted } from './fit-page.js';

const PT = 25.4 / 72;
const LH = 1.5;
/** wide: A4 가로. 카드처럼 A4 가 아닌 종이는 { W, H } 를 mm 로 준다. { items, text, table, bar } */
export function sheet(wide = false, { W = wide ? 297 : 210, H = wide ? 210 : 297 } = {}) {
  const items = [];
  const place = (x, y, w, h) => ({ x: (x + w / 2) / W * 100, y: (y + h / 2) / H * 100, w: w / W * 100 });
  const cqw = (pt) => pt * PT / W * 100;
  return {
    W, H, items,
    /** 글: 왼쪽 위(x, y)부터. 줄 수에 맞춰 높이를 셈한다. */
    text(value, x, y, w, pt, { align = 'l', color = '#1d2433', bold = false, lh = LH, title = false } = {}) {
      const h = value.split('\n').length * pt * PT * lh;
      items.push({ t: 'text', text: value, ...place(x, y, w, h), size: cqw(pt), align, color, bold, lh, ...(cqw(pt) < 2.5 ? { layout: 'slide', long: true, hangingPunct: false } : {}), ...(title && TITLE_FONT ? { font: TITLE_FONT } : {}) });
      return y + h;
    },
    /** 표: 줄마다의 글. rows 는 줄 높이(mm), cols 는 너비의 비율. looks: { 'r:c': 꾸밈 } */
    table(lines, x, y, w, { cols, row = 9, rows = lines.map(() => row), pt = 10.5, looks = {}, ...more }) {
      const h = rows.reduce((a, b) => a + b, 0);
      items.push({ t: 'table', ...place(x, y, w, h), h: h / H * 100, size: cqw(pt), cols, rows, cells: lines.flatMap((line, r) => line.map((text, c) => ({ ...(text ? { text } : {}), ...(looks[`${r}:${c}`] || {}) }))), line: 0.12, ...more });
      return y + h;
    },
    /** 채운 네모(선으로도 쓴다). 높이는 장 너비에 대한 값으로 적는다(layoutItems 가 바꾼다). */
    bar(x, y, w, h, color) { items.push({ t: 'shape', shape: 'rect', ...place(x, y, w, h), h: h / W * 100, color }); },
    /** 속이 빈 테두리. line 은 굵기(mm). */
    frame(x, y, w, h, line, color) { items.push({ t: 'shape', shape: 'rect', ...place(x, y, w, h), h: h / W * 100, color, hollow: true, line: line / W * 100, lc: color }); },
  };
}
/** 여백(mm)과 본문 너비(A4 세로). 프린터가 찍지 못하는 둘레(5mm)보다 넉넉하다. */
export const M = 18, WIDE = 210 - M * 2;
export const DOC_KIND = '학교 문서';
/** 문서 틀 하나. group: 꾸미는 화면에서 묶어 보여 줄 이름. more: tags(찾는 낱말) 등 */
export const doc = (id, name, draw, { ratio = '210:297', group = '서식', tags = [], ...more } = {}) => {
  const [w, h] = ratio.split(':').map(Number);
  return { id: `doc-${id}`, name, group: `${DOC_KIND} · ${group}`, paper: true, ratio, bg: '#ffffff', items: (aspect) => fitted(draw(), w / h, aspect), tags: typeof tags === 'string' ? tags.split(/[,\s]+/).filter(Boolean) : tags, ...more };
};
