// PDF·인쇄용 문서를 만든다(화면을 모르는 순수한 함수: 그림 주소와 노트를 받아 HTML 글을 돌려준다).
// 쪽 나누기는 CSS @page · break-after 로 한다. 브라우저 인쇄 창의 "PDF로 저장"이 그대로 PDF 를 만든다.
export const PRINT_LAYOUTS = Object.freeze([
  { id: 'slides', name: '슬라이드 한 장씩', per: 1, hint: 'A4 한 쪽에 슬라이드 한 장을 크게 담아요. 세로로 긴 자료는 세로 종이에, 가로 자료는 가로 종이에 나와요.' },
  { id: 'notes', name: '노트와 함께', per: 1, hint: '세로 A4 위쪽에 슬라이드, 아래쪽에 발표자 노트를 담아요(발표 준비용).' },
  { id: 'h2', name: '한 쪽에 2장', per: 2, hint: '세로 A4 한 쪽에 슬라이드 두 장(학생 나눔용).' },
  { id: 'h4', name: '한 쪽에 4장', per: 4, hint: '세로 A4 한 쪽에 슬라이드 네 장.' },
  { id: 'h6', name: '한 쪽에 6장', per: 6, hint: '세로 A4 한 쪽에 슬라이드 여섯 장(복습 자료용).' },
]);
/** 슬라이드 한 장씩 뽑을 때의 종이: 여백(쪽 번호와 얇은 테두리가 붙는다) 또는 꽉 차게(둘 다 없다). */
export const PRINT_EDGES = Object.freeze([
  { id: 'margin', name: '여백 두기', hint: '둘레에 여백을 두고 쪽 번호를 붙여요.' },
  { id: 'full', name: '여백 없이 꽉 차게', hint: '테두리와 쪽 번호 없이 종이 끝까지 키워요. 자료와 종이의 비율이 다르면 잘리지 않게 한쪽에 흰 자리가 남아요. 현수막과 배너는 PDF로 저장하면 그 비율의 종이로 나와서 인쇄소에 맡기기 좋아요. 프린터에 따라 맨 가장자리는 안 찍힐 수 있어요.' },
]);
const escape = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = (url) => (/^(blob:|data:image\/(png|jpeg);)/.test(String(url)) ? String(url) : '');

/**
 * pages: [{ url(blob: 또는 data:image), aspect, notes, number }] · layout: PRINT_LAYOUTS 의 id · edge: PRINT_EDGES 의 id('slides' 에만 쓴다)
 * 'slides' 는 쪽마다 그 쪽의 비율(aspect)대로 종이를 세로나 가로로 놓는다(여러 파트의 비율이 달라도 된다).
 * 돌려주는 것: 인쇄용 HTML 글 한 벌(바깥 파일·스크립트 없음).
 */
export function printHtml(title, pages, layout = 'slides', { edge = 'margin' } = {}) {
  const kind = PRINT_LAYOUTS.find((v) => v.id === layout) || PRINT_LAYOUTS[0];
  const single = kind.id === 'slides', full = single && edge === 'full';
  const tall = (p) => p.aspect > 0 && p.aspect < 1;
  const landscape = single && !tall(pages[0] || {});
  const mixed = single && pages.some((p) => tall(p) === landscape);
  const cols = kind.per >= 4 ? 2 : 1, rows = Math.ceil(kind.per / cols);
  // 현수막과 배너는 A4 에 얹지 않고, 여백 없이 뽑을 때 그 비율의 종이로 만든다(긴 쪽 500mm. 인쇄소에서 그대로 키운다).
  const banner = full && pages.length > 0 && pages.every((p) => p.aspect === pages[0].aspect) && (pages[0].aspect >= 3 || pages[0].aspect <= 0.34) ? pages[0].aspect : 0;
  const mm = (v) => Math.round(v * 10) / 10;
  const slide = (p) => `<figure class="slide"><img src="${escape(safeUrl(p.url))}" alt="${p.number}쪽">${full ? '' : `<figcaption>${p.number}</figcaption>`}</figure>`;
  const sheets = [];
  if (kind.id === 'notes') {
    for (const p of pages) sheets.push(`<section class="sheet notes">${slide(p)}<div class="note${p.notes ? '' : ' empty'}">${escape(p.notes || '노트 없음')}</div></section>`);
  } else {
    for (let i = 0; i < pages.length; i += kind.per) sheets.push(`<section class="sheet grid${mixed ? (tall(pages[i]) ? ' tall' : ' wide') : ''}">${pages.slice(i, i + kind.per).map(slide).join('')}</section>`);
  }
  // A4: 가로 297×210mm · 세로 210×297mm. 여백 10mm 를 뺀 높이에 맞춘다. 꽉 차게는 종이 높이에서 아주 조금만 뺀다(반올림으로 빈 쪽이 더 나오지 않게).
  const heightOf = (wide) => (wide ? 210 : 297) - (full ? 0.2 : 22);
  const height = banner ? mm(banner >= 1 ? 500 / banner : 500) - 0.2 : heightOf(landscape), margin = full ? '0' : '10mm';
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
.slide img { width: 100%; height: 100%; max-height: none; border: 0; }` : ''}${named}
.notes { display: grid; grid-template-rows: 125mm minmax(0, 1fr); gap: 6mm; }
.note { padding: 4mm 5mm; border-top: .4mm solid #c9cfdc; font-size: 11.5pt; line-height: 1.6; white-space: pre-wrap; overflow: hidden; }
.note.empty { color: #9aa0b4; }
</style></head><body>${sheets.join('')}</body></html>`;
}
