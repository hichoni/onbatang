// 새 기본 틀(app/studio/)을 짜는 도구. DOM 을 쓰지 않는 순수 함수만 둔다(node 에서 그대로 읽힌다).
//
// 자리와 크기는 모두 장의 너비를 100 으로 본 값이다(왼쪽 위가 0, 0. 세로는 0 ~ H). 편집기가 받는 값으로 바꾸는 일은 여기에서 한다.
// 글은 칸(w)을 넘지 않게 크기를 알아서 줄이고, 줄 수는 글의 줄바꿈으로 정한다. 그래서 글마다 어디에서 끝나는지(돌려주는 값)를 믿고 다음 것을 놓을 수 있다.
import { hasPlate, plateRatio, plateUrl } from '../plates/index.js';

export const SERIF = 'gowun-batang';     // 단정한 바탕체
export const SOFT = 'gowun-dodum';       // 부드러운 고딕
export const HEAVY = 'do-hyeon';         // 굵고 반듯한 제목
export const BRUSH = 'yeon-sung';        // 붓으로 쓴 듯한
export const ROUND = 'jua';              // 둥근 제목
export const POP = 'bagel-fat-one';      // 통통한 제목
export const SMALLEST = 2.6;

// 글 한 줄의 너비(글자 크기의 배수). 넉넉하게 어림한다.
const em = (line, bold) => [...String(line)].reduce((sum, ch) => sum
  + (ch === ' ' ? 0.28 : /[.,:;!'|·ilI1]/.test(ch) ? 0.38 : /[A-Z@%&MWmw]/.test(ch) ? 0.8 : /[a-z0-9?~()/+\-]/.test(ch) ? 0.61 : 1), 0) * (bold ? 1.02 : 1);

/** a: 장의 가로 ÷ 세로. */
export function sheet(a) {
  const H = 100 / a, items = [], pct = (v) => Math.round((v / H) * 1000) / 10, r1 = (v) => Math.round(v * 100) / 100;
  const s = {
    a, H, items,
    /** 모양: 'wide'(발표 화면, A4 가로) · 'even'(정사각형, 4:5, A4 세로) · 'tall'(휴대폰처럼 긴 것) */
    mode: a >= 1.3 ? 'wide' : a >= 0.68 ? 'even' : 'tall',
    /** 모양마다 다른 값 고르기: s.pick(가로, 정사각형, 긴 것). 셋째를 빼면 둘째를 쓴다. */
    pick: (wide, even, tall = even) => (s.mode === 'wide' ? wide : s.mode === 'even' ? even : tall),
    /** 도형. more: r(모서리 0~100) · rot · op · fx · fy · line(테두리 굵기) · lc(테두리 색) · hollow(속 비움) */
    shape(id, x, y, w, h, color, more = {}) { items.push({ t: 'shape', shape: id, x: r1(x + w / 2), y: pct(y + h / 2), w: r1(w), h: r1(h), color, ...more }); return s; },
    rect: (x, y, w, h, color, more) => s.shape('rect', x, y, w, h, color, more),
    /** 모서리가 둥근 네모. r 은 모서리의 반지름(너비 100 기준) */
    tile: (x, y, w, h, color, r = 2, more = {}) => s.shape('rect', x, y, w, h, color, { r: Math.min(100, Math.round((r / (Math.min(w, h) / 2)) * 100)), ...more }),
    /** 동그라미: 가운데 점과 지름 */
    dot: (cx, cy, d, color, more) => s.shape('circle', cx - d / 2, cy - d / 2, d, d, color, more),
    /** 속이 빈 동그라미 선 */
    ring: (cx, cy, d, color, line = 0.4, more = {}) => s.shape('circle', cx - d / 2, cy - d / 2, d, d, color, { hollow: true, line, lc: color, ...more }),
    /** 가는 줄(가로 · 세로) */
    rule: (x, y, w, color, thick = 0.25) => s.shape('rect', x, y, w, Math.max(thick, 0.62 / a), color),
    post: (x, y, h, color, thick = 0.62) => s.shape('rect', x, y, thick, h, color),
    /**
     * 글. 왼쪽 위(x, y)와 칸의 너비 w, 글자 크기 size(너비 100 기준). 돌려주는 값은 글의 아래 끝 y.
     * o: bold · color · align('l' · 'c' · 'r') · font · lh(줄 간격, 기본 1.3) · op · rot · runs · max(높이 한도: 넘으면 글자를 줄인다) · fit:false(줄이지 않는다)
     */
    text(text, x, y, w, size, o = {}) {
      const { bold = false, color = '#111111', align = 'l', font, lh = 1.3, max, fit = true, ...more } = o;
      const rows = String(text).split('\n'), wide = Math.max(...rows.map((line) => em(line, bold)), 0.5);
      let real = fit ? Math.min(size, (w * 0.985) / wide, max ? max / (rows.length * lh) : Infinity) : size;
      real = Math.max(SMALLEST, Math.floor(real * 10) / 10);
      const tall = rows.length * real * lh;
      items.push({ t: 'text', text: String(text), x: r1(x + w / 2), y: pct(y + tall / 2), w: r1(w), size: real, color, bold, align, ...(lh !== 1.3 ? { lh } : {}), ...(font ? { font } : {}), ...more });
      return y + tall;
    },
    /** 글이 차지할 높이(놓지 않고 재기만 한다). */
    tall(text, w, size, { bold = false, lh = 1.3 } = {}) {
      const rows = String(text).split('\n');
      return rows.length * Math.max(SMALLEST, Math.floor(Math.min(size, (w * 0.985) / Math.max(...rows.map((l) => em(l, bold)), 0.5)) * 10) / 10) * lh;
    },
    /** 선 아이콘 · 컬러 그림 · 픽셀 그림: art('tb:rocket', 왼쪽, 위, 너비, 색). 높이는 그림의 비율(사람 그림 pp 는 1.2배) */
    art(id, x, y, w, color, more = {}) { const h = w * (id.startsWith('pp:') ? 1.2024 : 1); items.push({ t: 'art', art: id, x: r1(x + w / 2), y: pct(y + h / 2), w: r1(w), h: pct(h), ...(color ? { color } : {}), ...more }); return s; },
    /**
     * 틀 그림(app/plates). 왼쪽 위와 너비 · 높이(너비 100 기준)의 칸을 가득 채우고 남는 곳은 자른다.
     * o: at([가로, 세로] 0~1, 자를 때 남길 가운데. 기본 [0.5, 0.5]) · zoom(1 이상, 더 당겨 보기) · mask('round' · 'circle') · alt(그림 설명, 꼭 적는다) · fx · rot · op
     */
    photo(id, x, y, w, h, { at = [0.5, 0.5], zoom = 1, ...more } = {}) {
      if (!hasPlate(id)) throw Error(`없는 그림: ${id}`);
      const own = plateRatio(id), frame = w / h, cw = Math.min(1, frame / own) / zoom, ch = Math.min(1, own / frame) / zoom;
      const crop = { x: Math.min(1 - cw, Math.max(0, at[0] - cw / 2)), y: Math.min(1 - ch, Math.max(0, at[1] - ch / 2)), w: cw, h: ch };
      items.push({ t: 'image', url: plateUrl(id), deco: true, x: r1(x + w / 2), y: pct(y + h / 2), w: r1(w), h: pct(h), ...(cw < 0.999 || ch < 0.999 ? { crop } : {}), ...more });
      return s;
    },
    /** 바탕이 투명한 틀 그림(오려 낸 그림). 자르지 않고 제 비율 그대로 너비 w 로 놓는다. 돌려주는 값은 그림의 아래 끝 y. */
    cutout(id, x, y, w, more = {}) {
      if (!hasPlate(id)) throw Error(`없는 그림: ${id}`);
      const h = w / plateRatio(id); items.push({ t: 'image', url: plateUrl(id), deco: 'cut', x: r1(x + w / 2), y: pct(y + h / 2), w: r1(w), h: pct(h), ...more });
      return y + h;
    },
    /** 차트: { kind:'bar'|'hbar'|'line'|'pie'|'donut', labels, series:[{name, values}], palette:'basic'|'warm'|'cool'|'mono', unit, title, vals, color(글자색) } */
    chart(x, y, w, h, data) { items.push({ t: 'chart', x: r1(x + w / 2), y: pct(y + h / 2), w: r1(w), h: pct(h), big: true, ...data }); return s; },
    /** 표: lines 는 [[칸, 칸], …], o: cols(칸 너비 비) · size(글자) · color · lc(선 색) · line(선 굵기) · hr(첫 줄 제목) · hbg(제목 바탕) · looks({'줄:칸': {bg, color, bold}}) */
    table(lines, x, y, w, h, { cols = lines[0].map(() => 1), size = 3, looks = {}, ...more } = {}) {
      items.push({ t: 'table', x: r1(x + w / 2), y: pct(y + h / 2), w: r1(w), h: pct(h), size, cols, rows: lines.map(() => 1), cells: lines.flatMap((line, r) => line.map((text, c) => ({ ...(text ? { text } : {}), ...(looks[`${r}:${c}`] || {}) }))), line: 0.12, ...more });
      return s;
    },
  };
  return s;
}

/**
 * 한 벌: id(영문) · name(화면 이름) · hint(언제 쓰는지 한 줄) · pages [[쪽 id, 쪽 이름, 바탕색, (a) => items], …]. 첫 쪽이 표지다.
 * 첫 화면에서 표지를 고르면 모든 쪽이 차례로 들어간 자료가 열리고, 꾸미는 화면에서는 한 쪽씩 넣는다.
 */
export const family = (id, name, hint, pages) => pages.map(([page, label, bg, items], i) => ({
  id: `studio-${id}-${page}`, name: label, group: name, studio: id, hint, bg, items, ...(i === 0 ? { first: true } : {}),
}));
