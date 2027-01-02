// 내려받기 창의 "카드로 찍기" 칸: 카드 크기 고르기 · 한 쪽 채우기 · 자르는 선 · 종이 미리 보기.
// 자리 셈은 app/print.js 가 한다. 이 칸은 고른 것을 스스로 고쳐 그린다(창 전체를 다시 그리면 적던 숫자의 커서가 사라진다).
import { el } from '../src/dom.js';
import { cardPaper } from './designs.js';
import { cardPages, cardSheet, cutLines } from './print.js';

const CARD_COUNTS = [2, 4, 6, 8, 10, 12, 16, 20];
const CARD_WIDTHS = { min: 20, max: 281 };      // 가로 A4 에서 둘레 8mm 를 뺀 너비까지
const PREVIEW = 20;                                     // 미리 보기에 실제 장을 그려 넣는 수
const LONG = 226, DRAWN = 320;                          // 작은 A4 의 긴 쪽(px) · 장을 그리는 너비(px. 작은 글자가 뭉개지지 않게 크게 그려 줄인다)
const size = (v) => String(Math.round(v * 10) / 10);

/**
 * pages: 찍을 장 [{ page, aspect, … }](숨긴 장은 뺀 것) · aspect: 장이 없을 때의 비율 · view(pages 의 하나): 장의 작은 그림 · onChange: 고른 것이 바뀌면
 * 돌려주는 것: { node, options()(printHtml 의 cards 값), text()("한 장 90 × 55mm, 한 쪽에 10장, 모두 3쪽") }
 */
export function printCards({ pages, aspect, view, onChange = () => {} }) {
  const shape = pages[0]?.aspect || aspect, own = cardPaper(shape);
  const pick = { ...(own ? { width: own.w } : { count: 8 }), fill: pages.length === 1, marks: true };      // 한 장뿐이면 종이 한 쪽을 그 카드로 채운다
  const sheet = () => cardSheet({ aspect: shape, count: pick.count, width: pick.width });
  const text = () => { const s = sheet(); return `한 장 ${size(s.w)} × ${size(s.h)}mm, 한 쪽에 ${s.per}장, 모두 ${cardPages(s, pages.length, pick.fill)}쪽`; };

  const chip = (label, name, changes) => el('button', { class: 'btn chip', type: 'button', 'aria-label': name, dataset: { cardSize: changes.width ? 'own' : String(changes.count) }, onClick: () => set(changes) }, label);
  const chips = [...(own ? [chip(`원래 크기(${own.w} × ${own.h}mm)`, null, { width: own.w })] : []), ...CARD_COUNTS.map((n) => chip(`${n}장`, `한 쪽에 ${n}장`, { count: n }))];
  const field = el('input', { type: 'number', min: String(CARD_WIDTHS.min), max: String(CARD_WIDTHS.max), step: 'any', inputmode: 'decimal', 'aria-label': '카드 가로 크기(mm)', dataset: { cardWidth: '' },
    // 적는 동안에는 쓸 수 있는 값만 반영하고(95 를 적으려고 9 를 누른 때), 다 적으면 범위 안으로 맞춘다.
    onInput: () => { const v = Number(field.value); if (v >= CARD_WIDTHS.min && v <= CARD_WIDTHS.max) set({ width: Math.round(v * 10) / 10 }, true); },
    onChange: () => { const v = Number(field.value); set(v > 0 ? { width: Math.round(Math.min(CARD_WIDTHS.max, Math.max(CARD_WIDTHS.min, v)) * 10) / 10 } : {}); } });
  const check = (key, label, hint) => el('label', { class: 'cv-pcard-check' }, el('input', { type: 'checkbox', checked: pick[key], dataset: { card: key }, onChange: (e) => set({ [key]: e.currentTarget.checked }) }), el('span', {}, el('b', { text: label }), el('small', { text: hint })));
  const paper = el('div', { class: 'cv-pcard-paper', role: 'img' }), result = el('p', { class: 'cv-pcard-text' }), where = el('p', { class: 'cv-down-note' }), warn = el('p', { class: 'cv-down-note warn', hidden: true });
  const node = el('div', { class: 'cv-pcard' },
    el('fieldset', { class: 'cv-down-section' }, el('legend', { class: 'cv-down-heading', text: '카드 크기' }),
      own ? el('div', { class: 'cv-down-chips' }, chips[0]) : null,
      el('div', { class: 'cv-pcard-row' }, el('span', { text: '한 쪽에', 'aria-hidden': 'true' }), el('div', { class: 'cv-down-chips' }, ...chips.slice(own ? 1 : 0))),
      el('label', { class: 'cv-pcard-row cv-pcard-width' }, el('span', { text: '가로 크기' }), field, `mm (${CARD_WIDTHS.min}~${CARD_WIDTHS.max})`), warn),
    el('fieldset', { class: 'cv-down-section' }, el('legend', { class: 'cv-down-heading', text: '첫 쪽 미리 보기' }),
      el('div', { class: 'cv-pcard-look' }, el('div', { class: 'cv-pcard-mat' }, paper),
        el('div', { class: 'cv-pcard-side' }, result, where,
          check('fill', '같은 장으로 한 쪽 채우기', '장마다 한 쪽씩, 같은 카드로 가득 채워요.'),
          check('marks', '자르는 선 넣기', '카드 사이의 점선과 종이 가장자리의 짧은 선을 따라 오려요.')))),
    el('p', { class: 'cv-down-note cv-pcard-scale', text: '인쇄 창에서 배율을 100%(실제 크기)로 두어야 적힌 크기로 나와요.' }));

  // 한 번 그린 작은 그림은 다시 쓴다(크기를 바꿀 때마다 스무 장을 새로 그리지 않는다).
  const drawn = new Map();
  const thumb = (at, slot) => { const key = `${at}:${slot}`; if (!drawn.has(key)) drawn.set(key, view(pages[at])); return drawn.get(key); };
  function set(changes, typing = false) {
    if ('width' in changes || 'count' in changes) { delete pick.width; delete pick.count; }
    Object.assign(pick, changes);
    draw(typing); onChange();
  }
  function draw(typing = false) {
    const s = sheet(), [W, H] = s.wide ? [297, 210] : [210, 297], n = pages.length ? (pick.fill ? s.per : Math.min(s.per, pages.length)) : 0;
    for (const b of chips) { const on = b.dataset.cardSize === 'own' ? pick.width === own.w : Number(b.dataset.cardSize) === pick.count; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    if (!typing) field.value = size(s.w);
    const line = cutLines(s, n || s.per), zoom = LONG / 297, px = (v) => `${v * zoom}px`;
    Object.assign(paper.style, { width: px(W), height: px(H) });
    paper.setAttribute('aria-label', `${s.wide ? '가로' : '세로'} A4 한 쪽에 카드 ${n}장을 ${s.cols}칸 ${Math.ceil(n / s.cols)}줄로 놓은 모습`);
    paper.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="${pick.marks ? 'cut' : 'edge'}" d="${line.cut}"/>${pick.marks ? `<path class="crop" d="${line.crop}"/>` : ''}</svg>`;
    for (let k = 0; k < Math.min(n, PREVIEW); k++) {
      const at = pick.fill ? 0 : k, card = thumb(at, k), slot = el('div', { class: 'cv-pcard-slot', inert: true }, card);
      Object.assign(slot.style, { left: px(s.left + k % s.cols * s.w), top: px(s.top + Math.floor(k / s.cols) * s.h), width: px(s.w), height: px(s.h) });
      const w = Math.min(s.w, s.h * pages[at].aspect), h = w / pages[at].aspect;             // 비율이 다른 장은 잘리지 않게 칸 안에
      Object.assign(card.style, { width: `${DRAWN}px`, left: px((s.w - w) / 2), top: px((s.h - h) / 2), transform: `scale(${w * zoom / DRAWN})` });
      paper.prepend(slot);
    }
    // 줄은 쉼표에서만 바뀐다("한 / 쪽에"로 갈라지지 않게)
    result.replaceChildren(...`${text()}이에요.`.split(', ').flatMap((part, i, all) => [el('span', { text: i < all.length - 1 ? `${part},` : part }), ' ']).slice(0, -1));
    where.textContent = `${s.wide ? '가로' : '세로'} A4에 나와요.`;
    warn.hidden = !s.shrunk;
    warn.textContent = s.shrunk ? `이 모양의 카드는 가로 ${size(s.w)}mm까지 A4에 들어가요. 그 크기로 줄였어요.` : '';
  }
  draw();
  return { node, options: () => ({ ...pick }), text };
}
