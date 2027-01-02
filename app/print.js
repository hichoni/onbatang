// PDF·인쇄용 문서를 만든다(화면을 모르는 순수한 함수: 그림 주소와 노트를 받아 HTML 글을 돌려준다).
// 쪽 나누기는 CSS @page · break-after 로 한다. 브라우저 인쇄 창의 "PDF로 저장"이 그대로 PDF 를 만든다.
import { cleanGoSpots, goesToPage, goIndex } from '../src/go.js';
export const PRINT_LAYOUTS = Object.freeze([
  { id: 'slides', name: '슬라이드 한 장씩', per: 1, hint: 'A4 한 쪽에 슬라이드 한 장을 크게 담아요. 세로로 긴 자료는 세로 종이에, 가로 자료는 가로 종이에 나와요.' },
  { id: 'notes', name: '노트와 함께', per: 1, hint: '세로 A4 위쪽에 슬라이드, 아래쪽에 발표자 노트를 담아요(발표 준비용).' },
  { id: 'h2', name: '한 쪽에 2장', per: 2, hint: '세로 A4 한 쪽에 슬라이드 두 장(학생 나눔용).' },
  { id: 'h4', name: '한 쪽에 4장', per: 4, hint: '세로 A4 한 쪽에 슬라이드 네 장.' },
  { id: 'h6', name: '한 쪽에 6장', per: 6, hint: '세로 A4 한 쪽에 슬라이드 여섯 장(복습 자료용).' },
  { id: 'cards', name: '카드로 찍기', hint: 'A4 한 쪽에 여러 장을 틈 없이 붙여 담아요. 이름표나 낱말 카드처럼 오려서 쓰는 자료에 좋아요.' },
]);
/** 슬라이드 한 장씩 뽑을 때의 종이: 여백(쪽 번호와 얇은 테두리가 붙는다) 또는 꽉 차게(둘 다 없다). */
export const PRINT_EDGES = Object.freeze([
  { id: 'margin', name: '여백 두기', hint: '둘레에 여백을 두고 쪽 번호를 붙여요.' },
  { id: 'full', name: '여백 없이 꽉 차게', hint: '테두리와 쪽 번호 없이 종이 끝까지 키워요. 자료와 종이의 비율이 다르면 잘리지 않게 한쪽에 흰 자리가 남아요. 현수막과 배너는 PDF로 저장하면 그 비율의 종이로 나와서 인쇄소에 맡기기 좋아요. 프린터에 따라 맨 가장자리는 안 찍힐 수 있어요.' },
]);
/** 카드를 놓지 않는 종이 둘레(mm). 프린터는 종이 맨 가장자리를 찍지 못한다. */
export const CARD_EDGE = 8;
const paperOf = (wide) => (wide ? [297, 210] : [210, 297]);

/**
 * A4 한 쪽에 같은 크기의 카드를 틈 없이 붙여 놓는 자리(mm). 카드는 종이 가운데에 모은다.
 * aspect: 카드의 가로 ÷ 세로 · count: 한 쪽에 몇 장(카드가 가장 커지는 짜임) · width: 카드의 가로 mm(가장 많이 들어가는 짜임. count 보다 먼저)
 * 돌려주는 것: { wide(가로 종이), cols, rows, per, w, h, left, top, shrunk(적은 크기가 종이보다 커서 한 장이 들어가게 줄였다) }
 */
export function cardSheet({ aspect, count, width } = {}) {
  const a = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const place = (wide, cols, rows, w, shrunk = false) => {
    const [W, H] = paperOf(wide), h = w / a;
    return { wide, cols, rows, per: cols * rows, w, h, left: (W - cols * w) / 2, top: (H - rows * h) / 2, shrunk };
  };
  const room = [false, true].map((wide) => [wide, ...paperOf(wide).map((v) => v - CARD_EDGE * 2)]);
  let best = null;
  if (width > 0) {
    for (const [wide, W, H] of room) {
      const cols = Math.floor(W / width + 1e-6), rows = Math.floor(H * a / width + 1e-6);     // 꼭 맞는 크기(90 × 130 두 줄)가 반올림으로 빠지지 않게
      if (cols * rows > (best?.per || 0)) best = place(wide, cols, rows, width);
    }
    return best || { ...cardSheet({ aspect: a, count: 1 }), shrunk: true };
  }
  const n = Math.max(1, Math.round(count) || 8);
  for (const [wide, W, H] of room) for (let cols = 1; cols <= n; cols++) {
    if (n % cols) continue;
    const w = Math.floor(Math.min(W / cols, H * a * cols / n) * 10 + 1e-6) / 10;
    if (w > (best?.w || 0)) best = place(wide, cols, n / cols, w);
  }
  return best;
}
/** 카드 total 장을 찍으면 몇 쪽인가. fill 이면 장마다 한 쪽을 같은 카드로 채운다. */
export const cardPages = (sheet, total, fill = false) => (fill ? total : Math.ceil(total / sheet.per));
/** 카드 한 장의 그림 가로(px): 300dpi. 큰 카드는 긴 쪽 2400px 에서 멈추고, 장이 많으면 모두 합쳐 3억 칸을 넘지 않게 줄인다(200장도 메모리가 넘치지 않게). */
export const cardPixels = ({ w, h }, total = 1) => Math.round(w * Math.min(300 / 25.4, 2400 / Math.max(w, h), Math.sqrt(3e8 / (Math.max(1, total) * w * h))));
/** 카드 n 장이 놓인 쪽의 자르는 선(SVG path 글, mm): cut 은 카드 사이와 둘레, crop 은 종이 가장자리의 짧은 재단 표시. 빈 자리에는 긋지 않는다. */
export function cutLines(sheet, n = sheet.per) {
  const { wide, cols, rows, w, h, left, top } = sheet, [W, H] = paperOf(wide), r = (v) => Math.round(v * 1000) / 1000;
  const full = Math.floor(Math.min(n, sheet.per) / cols), rest = Math.min(n, sheet.per) - full * cols, used = full + (rest ? 1 : 0);
  const x = (i) => r(left + i * w), y = (i) => r(top + i * h), cut = [], crop = [];
  // 재단 표시는 프린터가 찍는 자리(가장자리에서 4mm)부터 카드에 닿기 전까지만 긋는다.
  const end = (space) => r(Math.min(9, space - 1.5));
  for (let i = 0; i <= (full ? cols : rest); i++) {
    cut.push(`M${x(i)} ${y(0)}V${y(rest && i <= rest ? used : full)}`);
    crop.push(`M${x(i)} 4V${end(top)}M${x(i)} ${H - 4}V${r(H - end(H - top - rows * h))}`);
  }
  for (let j = 0; j <= used; j++) {
    cut.push(`M${x(0)} ${y(j)}H${x(j <= full && full ? cols : rest)}`);
    crop.push(`M4 ${y(j)}H${end(left)}M${W - 4} ${y(j)}H${r(W - end(W - left - cols * w))}`);
  }
  return { cut: cut.join(''), crop: crop.join('') };
}
const escape = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// 누르면 가는 링크(PDF 로 저장하면 눌린다): links 는 장 그림 위의 자리들(src/go.js 의 cleanGoSpots), ids 는 담는 장들의 이름표.
// 자리는 장의 %다. 그림과 똑같은 크기(w × h mm)의 상자 안에 그림과 링크를 함께 놓는다.
function withAnchors(p, ids, img, w, h) {
  const rows = cleanGoSpots(p.links).flatMap((row) => {
    const to = goesToPage(row.go) ? goIndex(row.go, ids, p.number - 1) : -1;
    if (goesToPage(row.go) && to < 0) return [];
    return [`<a href="${to >= 0 ? `#p${to + 1}` : escape(row.go)}" title="${escape(row.label)}" style="left:${row.x}%;top:${row.y}%;width:${row.w}%;height:${row.h}%;transform:translate(-50%,-50%) rotate(${row.rot}deg)"></a>`];
  });
  const wide = Math.min(w, h * p.aspect), mm = (v) => `${Math.round(v * 100) / 100}mm`;
  return rows.length && p.aspect > 0 ? `<span class="go" style="width:${mm(wide)};height:${mm(wide / p.aspect)}">${img}${rows.join('')}</span>` : img;
}
const safeUrl = (url) => (/^(blob:|data:image\/(png|jpeg);)/.test(String(url)) ? String(url) : '');

/**
 * pages: [{ url(blob: 또는 data:image), aspect, notes, number }] · layout: PRINT_LAYOUTS 의 id · edge: PRINT_EDGES 의 id('slides' 에만 쓴다)
 * 'slides' 는 쪽마다 그 쪽의 비율(aspect)대로 종이를 세로나 가로로 놓는다(여러 파트의 비율이 달라도 된다).
 * cards: 'cards' 에만 쓴다. { count 또는 width, fill(같은 장으로 한 쪽 채우기), marks(자르는 선. 기본 켬) }
 * 돌려주는 것: 인쇄용 HTML 글 한 벌(바깥 파일·스크립트 없음).
 */
export function printHtml(title, pages, layout = 'slides', { edge = 'margin', cards = {} } = {}) {
  const kind = PRINT_LAYOUTS.find((v) => v.id === layout) || PRINT_LAYOUTS[0];
  if (kind.id === 'cards') return cardsHtml(title, pages, cards || {});
  const single = kind.id === 'slides', full = single && edge === 'full';
  const tall = (p) => p.aspect > 0 && p.aspect < 1;
  const landscape = single && !tall(pages[0] || {});
  const mixed = single && pages.some((p) => tall(p) === landscape);
  const cols = kind.per >= 4 ? 2 : 1, rows = Math.ceil(kind.per / cols);
  // 현수막과 배너는 A4 에 얹지 않고, 여백 없이 뽑을 때 그 비율의 종이로 만든다(긴 쪽 500mm. 인쇄소에서 그대로 키운다).
  const banner = full && pages.length > 0 && pages.every((p) => p.aspect === pages[0].aspect) && (pages[0].aspect >= 3 || pages[0].aspect <= 0.34) ? pages[0].aspect : 0;
  const mm = (v) => Math.round(v * 10) / 10;
  // A4: 가로 297×210mm · 세로 210×297mm. 여백 10mm 를 뺀 높이에 맞춘다. 꽉 차게는 종이 높이에서 아주 조금만 뺀다(반올림으로 빈 쪽이 더 나오지 않게).
  const heightOf = (wide) => (wide ? 210 : 297) - (full ? 0.2 : 22);
  const height = banner ? mm(banner >= 1 ? 500 / banner : 500) - 0.2 : heightOf(landscape), margin = full ? '0' : '10mm';
  // 장으로 가는 링크는 '#p3' 처럼 그 쪽의 이름표로 간다. 링크가 하나도 없으면 인쇄용 글은 예전과 같다.
  const linked = single && pages.some((p) => p.links?.length), ids = linked ? pages.map((p) => p.id) : [];
  const picture = (p) => {
    const img = `<img src="${escape(safeUrl(p.url))}" alt="${p.number}쪽">`;
    if (!linked || !p.links?.length) return img;
    const wide = mixed ? !tall(p) : landscape, paper = banner ? (banner >= 1 ? 500 : 500 * banner) : (wide ? 297 : 210) - (full ? 0 : 20);
    return withAnchors(p, ids, img, paper, (banner ? height : heightOf(wide)) - (full ? 0 : 6));
  };
  const slide = (p) => `<figure class="slide"${linked ? ` id="p${p.number}"` : ''}>${picture(p)}${full ? '' : `<figcaption>${p.number}</figcaption>`}</figure>`;
  const sheets = [];
  if (kind.id === 'notes') {
    for (const p of pages) sheets.push(`<section class="sheet notes">${slide(p)}<div class="note${p.notes ? '' : ' empty'}">${escape(p.notes || '노트 없음')}</div></section>`);
  } else {
    for (let i = 0; i < pages.length; i += kind.per) sheets.push(`<section class="sheet grid${mixed ? (tall(pages[i]) ? ' tall' : ' wide') : ''}">${pages.slice(i, i + kind.per).map(slide).join('')}</section>`);
  }
  // 비율이 다른 쪽이 섞였을 때만 쪽마다 종이 방향을 따로 정한다.
  const named = mixed ? [['tall', false], ['wide', true]].map(([id, wide]) => `
@page ${id} { size: A4 ${wide ? 'landscape' : 'portrait'}; margin: ${margin}; }
.sheet.${id} { page: ${id}; height: ${heightOf(wide)}mm; }`).join('') : '';
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${escape(title || '온바탕')}</title><style>
@page { size: ${banner ? (banner >= 1 ? `500mm ${mm(500 / banner)}mm` : `${mm(500 * banner)}mm 500mm`) : `A4 ${landscape ? 'landscape' : 'portrait'}`}; margin: ${margin}; }
* { box-sizing: border-box; }
html, body { margin: 0; background: #fff; color: #1d2433; font-family: system-ui, -apple-system, "Malgun Gothic", sans-serif; }
.sheet { height: ${height}mm; break-after: page; page-break-after: always; overflow: hidden; }
.sheet:last-child { break-after: auto; page-break-after: auto; }
.grid { display: grid; grid-template-columns: repeat(${cols}, minmax(0, 1fr)); grid-template-rows: repeat(${rows}, minmax(0, 1fr)); gap: ${kind.per === 1 ? 0 : 6}mm; }
.slide { margin: 0; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.5mm; }
.slide img { display: block; max-width: 100%; max-height: calc(100% - 6mm); object-fit: contain; border: .3mm solid #c9cfdc; }
.slide figcaption { font-size: 8pt; color: #697399; }${full ? `
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.slide { gap: 0; }
.slide img { width: 100%; height: 100%; max-height: none; border: 0; }` : ''}${linked ? `
.go { position: relative; display: block; flex: none; }
.go img { width: 100%; height: 100%; max-height: none; }
.go a { position: absolute; display: block; }` : ''}${named}
.notes { display: grid; grid-template-rows: 125mm minmax(0, 1fr); gap: 6mm; }
.note { padding: 4mm 5mm; border-top: .4mm solid #c9cfdc; font-size: 11.5pt; line-height: 1.6; white-space: pre-wrap; overflow: hidden; }
.note.empty { color: #9aa0b4; }
</style></head><body>${sheets.join('')}</body></html>`;
}

// 카드로 찍기: 종이 여백 없이(@page margin 0) 카드를 mm 자리에 그대로 놓는다. 비율이 다른 장은 첫 장의 칸 안에 잘리지 않게 넣는다.
function cardsHtml(title, pages, { count, width, fill = false, marks = true }) {
  const sheet = cardSheet({ aspect: pages[0]?.aspect, count, width }), [W, H] = paperOf(sheet.wide), mm = (v) => `${Math.round(v * 1000) / 1000}mm`;
  const sheets = [];
  for (let i = 0; i < cardPages(sheet, pages.length, fill); i++) {
    const shown = fill ? Array(sheet.per).fill(pages[i]) : pages.slice(i * sheet.per, (i + 1) * sheet.per), line = marks ? cutLines(sheet, shown.length) : null;
    sheets.push(`<section class="sheet cards">${shown.map((p, k) => `<img src="${escape(safeUrl(p.url))}" alt="${fill && k ? '' : `${p.number}쪽`}" style="left:${mm(sheet.left + k % sheet.cols * sheet.w)};top:${mm(sheet.top + Math.floor(k / sheet.cols) * sheet.h)}">`).join('')}${
      line ? `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="cut" d="${line.cut}"/><path class="crop" d="${line.crop}"/></svg>` : ''}</section>`);
  }
  // 쪽의 높이는 종이보다 아주 조금 작게 둔다(반올림으로 빈 쪽이 더 나오지 않게).
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${escape(title || '온바탕')}</title><style>
@page { size: A4 ${sheet.wide ? 'landscape' : 'portrait'}; margin: 0; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; background: #fff; }
.sheet { position: relative; width: ${W}mm; height: ${H - 0.2}mm; break-after: page; page-break-after: always; overflow: hidden; }
.sheet:last-child { break-after: auto; page-break-after: auto; }
.cards img { position: absolute; width: ${mm(sheet.w)}; height: ${mm(sheet.h)}; object-fit: contain; }
.cards svg { position: absolute; left: 0; top: 0; width: ${W}mm; height: ${H}mm; fill: none; }
.cut { stroke: #98a1ad; stroke-width: .2; stroke-dasharray: 2 1.5; }
.crop { stroke: #5b6472; stroke-width: .25; }
</style></head><body>${sheets.join('')}</body></html>`;
}
