// 모양 한 번에 바꾸기: 자료 전체의 색과 글꼴을 바꾸고 학교 로고와 쪽 번호를 넣는 창. 고른 모양은 "우리 학교" 묶음으로 이 기기에 저장해 두고 다시 쓴다.
// 이 창은 장을 직접 고치지 않는다. 고른 것으로 새 장 목록을 만들어 onApply 로 돌려주고, 넣고 되돌리는 일은 app.js 가 한다.
import { el, openModal, closeModal } from './ui.js';
import { deckColors, deckFonts, restyleDeck } from './deck-style.js';
import { fitFonts, loadFonts } from './deck-fit.js';
import { fontBox, fontWindowOpen } from '../src/font-window.js';
import { growTables } from '../src/table-fit.js';
import { fitRooms } from '../src/text-fit.js';
import { cleanItems } from '../src/model.js';
import { prepareLogo, logoColors, placeLogo, removeLogo, hasLogo } from './school-logo.js';
import { MARK_TEXT, PLAIN_MARKS, placeMarks, readMarks } from './page-marks.js';
import { listKits, saveKit, removeKit, MAX_KITS } from './my-shelf.js';

export const COLOR_SETS = Object.freeze([
  ['남색과 노랑', '#1f3a8a', '#f2b705'], ['초록과 주황', '#1f7a4d', '#ef8a24'], ['자주와 살구', '#8a1f3d', '#e8a06a'],
  ['바다와 산호', '#17759c', '#f06b57'], ['보라와 연두', '#5b3fa8', '#9dbb2f'], ['청록과 금색', '#0f6f69', '#d9a441'],
  ['먹색과 빨강', '#323b49', '#d64545'], ['분홍과 민트', '#c73a72', '#35ad95'],
].map(([name, main, accent]) => Object.freeze({ name, main, accent })));
const CORNERS = [['auto', '알아서'], ['tl', '왼쪽 위'], ['tr', '오른쪽 위'], ['bl', '왼쪽 아래'], ['br', '오른쪽 아래']];
const MARK_PLACES = [['tl', '왼쪽 위'], ['tc', '가운데 위'], ['tr', '오른쪽 위'], ['bl', '왼쪽 아래'], ['bc', '가운데 아래'], ['br', '오른쪽 아래']];
const MARK_KINDS = [['n', '3'], ['nt', '3 / 12'], ['p', '3쪽']], MARK_SCALES = [['s', '작게'], ['m', '보통'], ['l', '크게']];
const PLACE = { corner: 'auto', size: 9, plate: false, skipFirst: false };
const PAPER = '#faf6ec';
const THUMBS = 8;
const LOGO_ERRORS = { LOGO_TOO_BIG: '그림 파일이 너무 커요. 더 작은 그림으로 골라 주세요.', LOGO_EMPTY: '그림이 비어 있어요. 다른 그림을 골라 주세요.' };

/** 자료에 많이 쓴 색 가운데 색상이 서로 다른 둘. 없으면 남색과 노랑. */
function ownColors(slides) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const hue = ([r, g, b]) => { const max = Math.max(r, g, b), d = max - Math.min(r, g, b); return ((max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360; };
  const vivid = deckColors(slides).map((c) => c.hex).filter((hex) => { const c = rgb(hex); return Math.max(...c) - Math.min(...c) > 60; });
  const main = vivid[0] || '#1f3a8a', gap = (hex) => { const d = Math.abs(hue(rgb(hex)) - hue(rgb(main))); return Math.min(d, 360 - d); };
  return [main, vivid.find((hex) => gap(hex) > 35) || (gap('#f2b705') > 35 ? '#f2b705' : '#1f3a8a')];
}

/**
 * 창을 연다.
 * - slides(): 지금 장 목록 · at: 지금 장의 번호 · aspect: 장의 가로 ÷ 세로 · fonts: 고를 수 있는 글꼴 [{ id, name }]
 * - view(slide): 장 하나를 그리는 함수
 * - note: 맨 위에 덧붙일 안내(여러 파트 자료) · show: 'marks' 이면 쪽 번호 칸이 보이게 연다
 * - onApply(make, info): 입히기. make(slides) 는 새 장 목록을 돌려준다(Promise). 넣었으면 true, 넣지 못한 까닭이 있으면 그 글을 돌려준다. info: { one }
 */
export function openStylePanel({ slides, at, aspect, view, fonts, note = '', show = '', onApply, onClose }) {
  const base = slides();
  const state = { colors: null, map: new Map(), titleFont: '', bodyFont: '', logo: null, logoOn: false, drop: false, place: { ...PLACE }, marks: null, kit: '', name: '' };
  let kits = [], kitsOk = true, turn = 0, busy = false, showOld = false, armed = false, shown = base, closed = false;

  const opener = document.activeElement;
  // 다시 그려도 누르던 단추에 초점이 남게 한다(초점을 잃으면 Esc 와 Tab 이 창 밖으로 나간다)
  const repaint = (root, fill) => {
    const stops = () => [...root.querySelectorAll('button, input, select')], here = stops().indexOf(document.activeElement);
    fill();
    if (here < 0) return;
    const all = stops().filter((n) => !n.disabled && !n.hidden);
    (stops()[here]?.disabled === false && !stops()[here].hidden ? stops()[here] : all.at(-1) || box).focus({ preventScroll: true });
  };
  const chosen = () => !!(state.colors || state.map.size || state.titleFont || state.bodyFont || (state.logoOn && state.logo) || state.drop || state.marks);
  // 고른 것을 차례로 입힌다: 색과 글꼴 → 글 크기 맞추기 → 로고. 글 크기는 로고가 끼기 전에 맞춰야 앞뒤 조각의 차례가 같다.
  let missed = 0, moved = 0, bare = 0, shifted = 0, last = null;
  async function make(list) {
    let next = await dress(list);
    missed = moved = bare = shifted = 0;
    if (state.logoOn && state.logo) { const made = placeLogo(next, state.logo, { ...state.place, aspect }); missed = made.skipped; moved = made.moved; next = made.slides; }
    else if (state.drop) next = removeLogo(next).slides;
    if (state.marks) { const made = placeMarks(next, { ...state.marks, font: state.bodyFont || state.marks.font || nowFonts.body, aspect }); bare = made.skipped; shifted = made.moved; next = made.slides; }
    return next;
  }
  // 색과 글꼴을 입힌 것은 기억해 둔다: 로고만 옮길 때 글을 다시 재지 않는다
  async function dress(list) {
    const key = JSON.stringify([state.colors, [...state.map], state.titleFont, state.bodyFont]);
    if (last?.list === list && last.key === key) return last.next;
    let next = list;
    if (state.colors || state.titleFont || state.bodyFont) next = restyleDeck(next, { aspect, colors: state.colors || undefined, titleFont: state.titleFont, bodyFont: state.bodyFont }).slides;
    if (state.map.size) next = restyleDeck(next, { aspect, map: state.map }).slides;
    if (state.titleFont || state.bodyFont) {
      await loadFonts([state.titleFont, state.bodyFont, ...list.flatMap((s) => (s.items || []).map((it) => it.font))].filter(Boolean));
      next = fitFonts(list, next, view);
      // 틀의 큰 글은 원래 자리에 들어가게 맞추고, 표는 줄의 높이를 늘린다(그대로 두면 글이 표 밖으로 나온다)
      next = next.map((slide, s) => {
        if (slide === list[s] || !slide.items) return slide;
        const was = new Map(list[s].items.map((it, i) => [slide.items[i], it]));
        const mine = (it) => it.font !== was.get(it)?.font || it.typeface !== was.get(it)?.typeface, items = fitRooms(growTables(slide.items, aspect, mine), aspect, mine);
        return items === slide.items ? slide : { ...slide, items: cleanItems(items, { keepSpaces: true, strict: !!slide.id }) };
      });
    }
    last = { list, key, next };
    return next;
  }

  // ---------- 오른쪽: 미리 보기 ----------
  const big = el('div', { class: 'cv-style-big' }), small = el('div', { class: 'cv-style-thumbs', role: 'group', 'aria-label': '크게 볼 장 고르기' });
  const status = el('p', { class: 'cv-style-status', role: 'status', 'aria-live': 'polite' });
  const old = el('button', { class: 'btn small', type: 'button', 'aria-pressed': 'false', onClick: () => { showOld = !showOld; old.setAttribute('aria-pressed', String(showOld)); old.textContent = showOld ? '바꾼 모습 보기' : '바꾸기 전 보기'; draw(); } }, '바꾸기 전 보기');
  let focus = at;
  // 작은 그림은 자료 전체에서 고르게 고른다(앞의 여덟 장만 보면 뒤쪽 장의 모양을 알 수 없다)
  const picks = base.length <= THUMBS ? base.map((_, i) => i) : [...new Set(Array.from({ length: THUMBS }, (_, k) => Math.round(k * (base.length - 1) / (THUMBS - 1))))];
  const thumbs = base.length < 2 ? [] : picks.map((i) => {
    const sheet = el('span', { class: 'cv-style-sheet', 'aria-hidden': 'true' });
    return { i, sheet, node: el('button', { class: 'cv-style-thumb', type: 'button', 'aria-label': `${i + 1}번째 장 보기`, onClick: () => look(i) }, sheet, el('small', { 'aria-hidden': 'true', text: `${i + 1}` })) };
  });
  small.append(...thumbs.map((t) => t.node));
  const count = el('span', { class: 'cv-style-count' });
  const prev = el('button', { class: 'btn small', type: 'button', onClick: () => look(focus - 1) }, '이전 장'), next = el('button', { class: 'btn small', type: 'button', onClick: () => look(focus + 1) }, '다음 장');
  const steps = el('div', { class: 'cv-style-step', hidden: base.length < 2 }, prev, count, next);
  // 바뀌지 않은 장은 그려 둔 것을 다시 쓴다(사진이 많은 자료에서 색을 끌 때마다 사진을 새로 여는 것을 막는다)
  const drawn = [new WeakMap(), new WeakMap()], narrow = matchMedia('(max-width: 760px)');
  const viewOf = (slide, k) => { let node = drawn[k].get(slide); if (!node) drawn[k].set(slide, node = view(slide)); return node; };
  let later = 0;
  const look = (i) => { focus = Math.min(base.length - 1, Math.max(0, i)); draw(); };
  function draw() {
    const list = showOld ? base : shown;
    big.replaceChildren(viewOf(list[focus], 0));
    for (const t of thumbs) { t.node.classList.toggle('on', t.i === focus); t.node.setAttribute('aria-pressed', String(t.i === focus)); }
    count.textContent = `${focus + 1} / ${base.length}`;
    prev.disabled = focus < 1; next.disabled = focus > base.length - 2;
    one.textContent = `${focus + 1}번째 장만`;
    clearTimeout(later);
    later = setTimeout(drawThumbs, small.querySelector('.fe-card') ? 220 : 0);       // 작은 그림은 손을 멈춘 뒤에 그린다
  }
  function drawThumbs() {
    if (closed || narrow.matches) return;                                            // 좁은 화면에서는 작은 그림을 보이지 않는다
    const list = showOld ? base : shown;
    for (const t of thumbs) { const node = viewOf(list[t.i], 1); if (t.sheet.firstChild !== node) t.sheet.replaceChildren(node); }
  }
  async function update({ colors = true } = {}) {
    const mine = ++turn;
    if (showOld) { showOld = false; old.setAttribute('aria-pressed', 'false'); old.textContent = '바꾸기 전 보기'; }      // 새로 고른 것이 바로 보이게
    apply.disabled = one.disabled = !chosen() || busy;
    try {
      const next = chosen() ? await make(base) : base;
      if (mine !== turn || closed) return;
      shown = next;
      draw();
      if (colors) paintUsed();
      const n = shown.reduce((k, s, i) => k + (s === base[i] ? 0 : 1), 0);
      status.textContent = !chosen() ? '색, 글꼴, 로고, 쪽 번호를 골라 보세요. 고르는 대로 여기에 보여요.' : `${n ? `${base.length}장 가운데 ${n}장이 바뀌어요.` : '바뀌는 곳이 없어요.'}${missed ? ` ${missed}장은 자리가 없거나 웹사이트나 활동 장이라 로고를 넣지 않아요.` : ''}${moved ? ` ${moved}장은 글을 피해 로고를 다른 구석에 놓아요.` : ''}${bare ? ` ${bare}장은 웹사이트나 활동 장이라 쪽 번호를 넣지 않아요.` : ''}${shifted ? ` ${shifted}장은 글을 피해 쪽 번호를 다른 자리에 놓아요.` : ''}`;
      old.disabled = !n;
    } catch (error) { console.warn(error); if (mine === turn) status.textContent = '미리 보기를 만들지 못했어요. 다시 골라 주세요.'; }
  }

  // ---------- 왼쪽: 우리 학교 ----------
  const kitRow = el('div', { class: 'cv-style-kits', role: 'group', 'aria-label': '저장해 둔 우리 학교' });
  const swatch = (main, accent) => el('span', { class: 'cv-style-swatch', 'aria-hidden': 'true', style: { background: `linear-gradient(115deg, ${main} 0 62%, ${accent} 62%)` } });
  const paintKits = () => repaint(kitRow, fillKits);
  function fillKits() {
    kitRow.replaceChildren(...kits.map((kit) => el('button', {
      class: `cv-style-kit${state.kit === kit.id ? ' on' : ''}`, type: 'button', 'aria-pressed': String(state.kit === kit.id), dataset: { kit: kit.id }, onClick: () => useKit(kit),
    }, kit.logo ? el('img', { src: kit.logo.url, alt: '' }) : swatch(kit.colors?.main || '#d8dde6', kit.colors?.accent || '#eef0f4'), el('b', { text: kit.name }))));
    if (!kits.length) kitRow.append(el('p', { class: 'cv-down-note', text: kitsOk ? '아직 저장한 것이 없어요. 아래에서 고른 뒤 이름을 붙여 저장하면 다음부터 한 번만 누르면 돼요.' : '저장해 둔 것을 불러오지 못했어요. 색과 글꼴은 그대로 바꿀 수 있어요.' }));
  }
  function useKit(kit) {
    state.kit = kit.id; state.name = kit.name;
    state.colors = kit.colors?.main || kit.colors?.paper ? { ...kit.colors } : null;
    state.map.clear();
    state.titleFont = known(kit.titleFont); state.bodyFont = known(kit.bodyFont);
    state.logo = kit.logo || null; state.logoOn = !!kit.logo; state.drop = false;
    state.place = { ...PLACE, ...kit.place };
    paintAll(); update();
  }
  const known = (id) => (fonts.some((f) => f.id === id) ? id : '');

  // ---------- 색 ----------
  const sets = el('div', { class: 'cv-style-sets', role: 'group', 'aria-label': '색 묶음' });
  const custom = el('div', { class: 'cv-style-custom' });
  // 한 가지만 골랐으면 나머지는 자료에 이미 쓰인 색으로 둔다(고르지 않은 색이 끼어들지 않게)
  const [deckMain, deckAccent] = ownColors(base);
  const setColors = (patch) => { state.colors = patch ? { main: deckMain, accent: deckAccent, ...state.colors, ...patch } : null; state.map.clear(); paintColors(); update(); };
  const colorField = (label, value, onInput, attrs = {}) => el('label', { class: 'cv-style-color' }, el('input', { type: 'color', value, onInput: (e) => onInput(e.target.value), ...attrs }), el('span', { text: label }));
  // 색 고르는 창을 끄는 동안 값이 잇따라 들어온다: 잠깐 모았다가 한 번만 다시 그린다
  let wait = 0;
  const soon = () => { clearTimeout(wait); wait = setTimeout(() => { if (!closed) update(); }, 90); };
  const paintColors = () => { repaint(sets, fillSets); repaint(custom, fillCustom); };
  function fillSets() {
    const c = state.colors;
    sets.replaceChildren(
      el('button', { class: `cv-style-set${c ? '' : ' on'}`, type: 'button', 'aria-pressed': String(!c), onClick: () => setColors(null) }, el('span', { class: 'cv-style-swatch none', 'aria-hidden': 'true' }), el('small', { text: '그대로' })),
      ...COLOR_SETS.map((s) => { const on = c?.main === s.main && c?.accent === s.accent; return el('button', { class: `cv-style-set${on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(on), onClick: () => setColors({ main: s.main, accent: s.accent }) }, swatch(s.main, s.accent), el('small', { text: s.name })); }));
  }
  function fillCustom() {
    const c = state.colors;
    const own = (key) => (value) => { state.colors = { ...(key === 'paper' ? {} : { main: deckMain, accent: deckAccent }), ...state.colors, [key]: value }; state.map.clear(); soon(); for (const b of sets.children) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); } };
    const paper = el('input', { type: 'checkbox', checked: !!c?.paper, onChange: () => { if (paper.checked) { state.colors = { ...state.colors, paper: PAPER }; state.map.clear(); paintColors(); update(); } else { const { paper: gone, ...rest } = state.colors || {}; state.colors = rest.main ? rest : null; paintColors(); update(); } } });
    custom.replaceChildren(
      colorField('대표색', c?.main || deckMain, own('main'), { dataset: { styleMain: '' } }), colorField('강조색', c?.accent || deckAccent, own('accent'), { dataset: { styleAccent: '' } }),
      el('label', { class: 'cv-style-check' }, paper, ' 밝은 바탕도 바꾸기'), c?.paper ? colorField('바탕색', c.paper, own('paper')) : '');
  }
  // 쓰인 색 하나씩 바꾸기
  const used = el('div', { class: 'cv-style-used' });
  const usedBox = el('details', { class: 'cv-style-more', onToggle: () => { if (usedBox.open) paintUsed(); } }, el('summary', { text: '쓰인 색을 하나씩 바꾸기' }), used);
  const paintUsed = () => { if (usedBox.open) repaint(used, fillUsed); };
  function fillUsed() {
    const list = deckColors(state.colors ? restyleDeck(base, { aspect, colors: state.colors }).slides : base).slice(0, 14);
    used.replaceChildren(...list.map(({ hex, count }) => {
      const now = state.map.get(hex) || hex;
      const box = el('label', { class: `cv-style-one${now === hex ? '' : ' changed'}`, title: `${count}곳에 쓴 색` },
        el('input', { type: 'color', value: now, 'aria-label': `${hex} 색, ${count}곳`, onInput: (e) => { if (e.target.value === hex) state.map.delete(hex); else state.map.set(hex, e.target.value); clearTimeout(wait); box.classList.toggle('changed', state.map.has(hex)); wait = setTimeout(() => { if (!closed) update({ colors: false }); }, 90); } }),
        el('small', { text: `${count}곳` }));
      return box;
    }));
  }

  // ---------- 글꼴 ----------
  const nowFonts = deckFonts(base), nameOf = (id) => fonts.find((f) => f.id === id)?.name || '';
  const fontPick = (label, key, now) => {
    const pick = el('select', { 'aria-label': `${label} 글꼴`, dataset: { styleFont: key }, onChange: () => { state[key] = pick.value; update(); } },
      el('option', { value: '' }, now ? `그대로 (${now})` : '그대로'), ...fonts.map((f) => el('option', { value: f.id }, f.desc ? `${f.name}, ${f.desc}` : f.name)));
    return { pick, node: el('label', { class: 'cv-style-font' }, el('span', { text: label }), fontBox(pick, fonts)) };
  };
  const title = fontPick('제목', 'titleFont', nameOf(nowFonts.title)), body = fontPick('본문', 'bodyFont', nameOf(nowFonts.body));

  // ---------- 로고 ----------
  const logoBox = el('div', { class: 'cv-style-logo' });
  const logoFile = el('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-label': '학교 로고 그림', dataset: { styleLogo: '' }, onChange: async () => {
    const file = logoFile.files?.[0];
    logoFile.value = '';
    if (!file) return;
    say('로고를 준비하고 있어요.');
    try {
      const logo = await prepareLogo(file);
      if (closed) return;
      Object.assign(state, { logo, logoOn: true, drop: false });
      say(''); paintLogo(); update();
    } catch (error) { console.warn(error); say(LOGO_ERRORS[error?.code] || '이 그림은 읽을 수 없어요. PNG나 JPG 그림으로 골라 주세요.'); }
  } });
  const logoSay = el('p', { class: 'cv-down-note', role: 'status', 'aria-live': 'polite', hidden: true });
  const say = (text) => { logoSay.textContent = text; logoSay.hidden = !text; };
  const paintLogo = () => repaint(logoBox, fillLogo);
  function fillLogo() {
    const { logo, place } = state, pick = el('button', { class: 'btn small', type: 'button', onClick: () => logoFile.click() }, logo ? '다른 그림' : '로고 그림 고르기');
    const change = (patch) => { Object.assign(place, patch); paintLogo(); update({ colors: false }); };
    if (!logo) {
      logoBox.replaceChildren(pick, hasLogo(base) ? el('label', { class: 'cv-style-check' }, el('input', { type: 'checkbox', checked: state.drop, onChange: (e) => { state.drop = e.target.checked; update({ colors: false }); } }), ' 지금 있는 로고 빼기') : '', logoFile, logoSay);
      return;
    }
    const size = el('input', { type: 'range', min: '5', max: '24', step: '1', value: String(place.size), 'aria-label': '로고 크기', onInput: () => { place.size = Number(size.value); clearTimeout(wait); wait = setTimeout(() => { if (!closed) update({ colors: false }); }, 90); } });
    logoBox.replaceChildren(
      el('div', { class: 'cv-style-logo-row' }, el('img', { src: logo.url, alt: '고른 로고' }),
        el('div', {}, el('label', { class: 'cv-style-check' }, el('input', { type: 'checkbox', checked: state.logoOn, dataset: { styleLogoOn: '' }, onChange: (e) => { state.logoOn = e.target.checked; paintLogo(); update({ colors: false }); } }), ' 장마다 로고 넣기'),
          el('div', { class: 'cv-style-logo-do' }, pick,
            el('button', { class: 'btn small', type: 'button', dataset: { logoColors: '' }, onClick: async () => {
              const got = await logoColors(logo.url).catch(() => null);
              if (closed) return;
              if (!got) { say('로고에서 뚜렷한 색을 찾지 못했어요. 위에서 색을 직접 골라 주세요.'); return; }
              say(''); setColors(got);
            } }, '로고 색으로 맞추기'),
            el('button', { class: 'btn small', type: 'button', onClick: () => { state.logo = null; state.logoOn = false; paintLogo(); update({ colors: false }); } }, '로고 지우기')))),
      ...(state.logoOn ? [
        el('div', { class: 'cv-style-corners', role: 'group', 'aria-label': '로고 자리' }, ...CORNERS.map(([id, name]) => el('button', { class: `btn chip${place.corner === id ? ' on' : ''}`, type: 'button', 'aria-pressed': String(place.corner === id), dataset: { corner: id }, onClick: () => change({ corner: id }) }, name))),
        el('label', { class: 'cv-style-size' }, el('span', { text: '크기' }), size),
        el('div', { class: 'cv-style-checks' },
          el('label', { class: 'cv-style-check' }, el('input', { type: 'checkbox', checked: place.plate, onChange: (e) => change({ plate: e.target.checked }) }), ' 로고 뒤에 흰 바탕'),
          base.length > 1 ? el('label', { class: 'cv-style-check' }, el('input', { type: 'checkbox', checked: place.skipFirst, onChange: (e) => change({ skipFirst: e.target.checked }) }), ' 첫 장은 빼기') : null)] : []),
      logoFile, logoSay);
  }

  // ---------- 쪽 번호와 모든 장의 짧은 글 ----------
  const marksBox = el('div', { class: 'cv-style-marks' }), have = readMarks(base, aspect);
  const paintMarks = () => repaint(marksBox, fillMarks);
  function fillMarks() {
    const now = state.marks || have || PLAIN_MARKS, set = (patch, later = false) => {
      state.marks = { ...now, ...state.marks, ...patch };
      if (later) { clearTimeout(wait); wait = setTimeout(() => { if (!closed) update({ colors: false }); }, 200); } else { paintMarks(); update({ colors: false }); }
    };
    const check = (label, on, data, run) => el('label', { class: 'cv-style-check' }, el('input', { type: 'checkbox', checked: on, dataset: data, onChange: (e) => run(e.target.checked) }), ` ${label}`);
    const chips = (label, list, on, data, run) => el('div', { class: list === MARK_PLACES ? 'cv-style-corners cv-mark-places' : 'cv-style-corners', role: 'group', 'aria-label': label }, ...list.map(([id, text]) => el('button', { class: `btn chip${on === id ? ' on' : ''}`, type: 'button', 'aria-pressed': String(on === id), dataset: { [data]: id }, onClick: () => run(id) }, text)));
    const typed = state.words ?? now.text, words = el('input', { class: 'cv-find-input', type: 'text', maxlength: String(MARK_TEXT), value: typed, placeholder: '예) 우리초 3학년 2반', 'aria-label': '모든 장에 넣을 짧은 글', dataset: { markWords: '' }, onInput: () => { state.words = words.value; set({ text: words.value }, true); } });
    const writing = state.wordsOn ?? !!now.text;
    marksBox.replaceChildren(
      check('장마다 쪽 번호 넣기', !!now.number, { markNumber: '' }, (on) => set({ number: on ? 'n' : '' })),
      ...(now.number ? [chips('번호의 모양', MARK_KINDS, now.number, 'markKind', (number) => set({ number })), chips('번호의 자리', MARK_PLACES, now.spot, 'markSpot', (spot) => set({ spot }))] : []),
      check('장마다 짧은 글 넣기', writing, { markText: '' }, (on) => { state.wordsOn = on; set({ text: on ? state.words ?? have?.text ?? '' : '' }); if (on) marksBox.querySelector('[data-mark-words]')?.focus(); }),
      ...(writing ? [words, chips('짧은 글의 자리', MARK_PLACES, now.textSpot, 'markTextSpot', (textSpot) => set({ textSpot }))] : []),
      ...(now.number || writing ? [chips('글자 크기', MARK_SCALES, now.size, 'markSize', (size) => set({ size })),
        base.length > 1 ? el('div', { class: 'cv-style-checks' }, check('첫 장은 빼기', now.skipFirst, { markSkip: '' }, (skipFirst) => set({ skipFirst, zero: skipFirst && now.zero })),
          now.skipFirst && now.number ? check('둘째 장부터 1로 세기', now.zero, { markZero: '' }, (zero) => set({ zero })) : null) : '',
        el('p', { class: 'cv-down-note', text: '장을 옮기거나 지우면 번호가 저절로 바뀌어요. 발표에서 숨긴 장은 세지 않아요.' })] : []));
  }

  // ---------- 저장 ----------
  const name = el('input', { class: 'cv-find-input', type: 'text', maxlength: '24', placeholder: '예) 우리초 6학년', 'aria-label': '우리 학교 이름', onInput: () => { state.name = name.value; armed = false; paintSave(); } });
  let saving = false;
  const saveSay = el('p', { class: 'cv-down-note', role: 'status', 'aria-live': 'polite', hidden: true });
  const tell = (text) => { saveSay.textContent = text; saveSay.hidden = !text; };
  const keep = el('button', { class: 'btn', type: 'button', dataset: { styleSave: '' }, onClick: async () => {
    if (saving) return;
    const label = name.value.replace(/\s+/g, ' ').trim();
    if (!label) { tell('이름을 적어 주세요.'); name.focus(); return; }
    const logo = state.logoOn ? state.logo : null, oneByOne = state.map.size ? ' 하나씩 바꾼 색은 이 자료에만 쓰고 저장하지 않아요.' : '';
    if (!state.colors && !state.titleFont && !state.bodyFont && !logo) { tell(`색, 글꼴, 로고 가운데 하나는 골라야 저장할 수 있어요.${oneByOne}`); return; }
    const same = kits.find((k) => k.name === label);
    saving = true; keep.setAttribute('aria-disabled', 'true');
    try {
      const saved = await saveKit({ id: same?.id, name: label, colors: state.colors, titleFont: state.titleFont, bodyFont: state.bodyFont, logo, place: state.place });
      state.kit = saved.id;
      kits = await listKits();
      tell(`${same ? `'${label}'을(를) 새로 고쳐 저장했어요.` : `'${label}'을(를) 저장했어요. 다음부터 맨 위에서 한 번만 누르면 돼요.`}${oneByOne}`);
    } catch (error) {
      console.warn(error);
      tell(error?.code === 'KIT_LIMIT' ? `${MAX_KITS}개까지 저장할 수 있어요. 안 쓰는 것을 지운 뒤 저장해 주세요.` : error?.code === 'SHELF_FULL' ? '이 기기의 저장 공간이 모자라 저장하지 못했어요.' : '저장하지 못했어요. 다시 해 주세요.');
    }
    saving = false; keep.removeAttribute('aria-disabled');
    if (closed) return;
    paintKits(); paintSave();
  } }, '저장');
  const drop = el('button', { class: 'btn btn-ghost', type: 'button', dataset: { styleDrop: '' }, onClick: async () => {
    if (!armed) { armed = true; paintSave(); return; }
    armed = false;
    try { await removeKit(state.kit); kits = await listKits(); state.kit = ''; tell('지웠어요. 이미 입힌 자료는 그대로예요.'); } catch (error) { console.warn(error); tell('지우지 못했어요. 다시 해 주세요.'); }
    paintKits(); paintSave();
  } });
  function paintSave() {
    if (document.activeElement !== name) name.value = state.name;
    const typed = name.value.replace(/\s+/g, ' ').trim(), kept = kits.find((k) => k.id === state.kit);
    drop.hidden = !kept || kept.name !== typed;           // 이름 칸에 적힌 것과 지울 것이 다르면 보이지 않는다
    drop.textContent = armed && kept ? `'${kept.name}'을(를) 정말 지울까요?` : '지우기';
    keep.textContent = kits.some((k) => k.name === typed) ? '고쳐 저장' : '저장';
  }
  const paintFonts = () => { title.pick.value = state.titleFont; body.pick.value = state.bodyFont; };
  function paintAll() { armed = false; paintKits(); paintColors(); paintFonts(); paintLogo(); paintMarks(); paintSave(); }

  // ---------- 입히기 ----------
  async function go(only) {
    if (busy || !chosen()) return;
    busy = true;
    apply.disabled = one.disabled = true;
    status.textContent = '입히고 있어요.';
    let ok = false, gone = false;
    const target = base[focus], spot = focus;             // 미리 보기에 크게 보이는 장
    try {
      // 한 장만 바꿀 때에도 짝짓기는 자료 전체를 보고 한다(다른 장에 입힌 색과 같게)
      ok = await onApply(async (list) => { const all = await make(list); if (!only) return all; const k = target.id ? list.findIndex((s) => s.id === target.id) : spot; gone = k < 0; return list.map((s, i) => (i === k ? all[i] : s)); }, { one: only, isClosed: () => closed });
    } catch (error) { console.warn(error); }
    busy = false;
    if (closed) return;
    if (ok === true && !gone) { closeModal(); return; }
    apply.disabled = one.disabled = false;
    status.textContent = gone ? '그 장이 지워졌어요. 창을 닫고 다시 해 주세요.' : typeof ok === 'string' ? ok : '입히지 못했어요. 창을 닫고 다시 해 주세요.';
  }
  const apply = el('button', { class: 'btn btn-primary', type: 'button', disabled: true, dataset: { styleApply: 'all' }, onClick: () => go(false) }, base.length > 1 ? '모든 장에 입히기' : '입히기');
  const one = el('button', { class: 'btn', type: 'button', disabled: true, hidden: base.length < 2, dataset: { styleApply: 'one' }, onClick: () => go(true) });

  const part = (heading, ...nodes) => el('section', { class: 'cv-style-part' }, el('h3', { text: heading }), ...nodes);
  const box = el('section', { class: 'cv-style-box', tabindex: '-1', 'aria-labelledby': 'cv-style-title' },
    el('header', {}, el('h2', { id: 'cv-style-title', text: '모양 한 번에 바꾸기' }), note ? el('p', { class: 'cv-down-note', text: note }) : null),
    el('div', { class: 'cv-style-cols' },
      el('div', { class: 'cv-style-left' },
        part('우리 학교', kitRow),
        part('색', sets, custom, usedBox),
        part('글꼴', el('div', { class: 'cv-style-fonts' }, title.node, body.node)),
        part('로고', logoBox),
        part('쪽 번호', marksBox),
        part('이 모양 저장하기', el('div', { class: 'cv-style-save' }, name, keep, drop), saveSay, el('p', { class: 'cv-down-note', text: '이 기기에만 저장돼요.' }))),
      el('div', { class: 'cv-style-right' }, big, steps, small, el('div', { class: 'cv-style-see' }, status, old))),
    el('footer', { class: 'cv-style-foot' }, el('p', { class: 'cv-down-note', text: '글과 자리는 그대로 두고, 사진과 그림의 색은 바꾸지 않아요.' }), el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '닫기'), one, apply));
  // Esc 는 창을 닫고, Tab 은 창 안에서만 돈다
  const keys = (e) => {
    if (fontWindowOpen()) return;                          // 글꼴 창이 떠 있으면 그 창의 글쇠다
    const panel = box.closest('.modal-panel') || box;
    if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); closeModal(); return; }
    if (e.key !== 'Tab') return;
    const stops = [...panel.querySelectorAll('button, input, select, summary')].filter((n) => !n.disabled && n.getClientRects().length), first = stops[0], end = stops.at(-1), here = document.activeElement;
    if (!panel.contains(here) || here === (e.shiftKey ? first : end) || (e.shiftKey && here === box)) { e.preventDefault(); (e.shiftKey ? end : first)?.focus(); }
  };
  document.addEventListener('keydown', keys, true);
  narrow.addEventListener('change', drawThumbs);          // 휴대폰을 돌리면 작은 그림이 보인다
  openModal(box, { onClose: () => { closed = true; clearTimeout(wait); clearTimeout(later); document.removeEventListener('keydown', keys, true); narrow.removeEventListener('change', drawThumbs); onClose?.(); if (opener?.isConnected) opener.focus?.({ preventScroll: true }); } });
  paintAll(); draw(); update();
  requestAnimationFrame(() => { box.focus({ preventScroll: true }); if (show === 'marks') marksBox.parentElement.scrollIntoView({ block: 'start' }); });
  listKits().then((list) => { if (closed) return; kits = list; paintKits(); paintSave(); }, (error) => { console.warn(error); kitsOk = false; if (!closed) paintKits(); });
  return closeModal;
}
