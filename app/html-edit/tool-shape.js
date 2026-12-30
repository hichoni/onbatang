// 글과 도형 넣기, 고른 도형과 작은 벡터 그림의 색과 두께. 도형의 그림과 처음 크기는 온바탕 편집기와 같은 자료(src/shapes.js)를 쓴다.
import { el, hideToast } from '../ui.js';
import { SHAPE_ASSETS, SHAPE_GROUPS, shapeAsset, shapeSvg } from '../../src/shapes.js';
import { shapeThumb } from '../../src/render.js';

const MARK = 'data-onba-shape';      // 넣은 도형에 적어 두는 이름표. 틀 안(runtime.js)도 이것으로 알아본다
const COLORS = [...new Set(SHAPE_ASSETS.map((s) => s.color))];
const GROUPS = SHAPE_GROUPS.filter((g) => ['basic', 'flow', 'mark'].includes(g.id));
/** 고친 목록의 것이 넣은 도형이면 그 도형의 자료 */
export const shapeOf = (e) => shapeAsset(e?.add?.attrs?.[MARK]);
/** 도형을 물들이는 모양: 칸으로 만든 것은 바탕색, 벡터 그림은 글자색 */
export const inked = (shape, color) => ({ [shape.css ? 'background-color' : 'color']: color });

/** 도형 하나를 틀에 넣을 모양. 네모처럼 칸으로 만드는 것은 안에 글을 칠 수 있다. */
function recipe({ id, css: plain, thin, w, h, r, color }) {
  const attrs = { [MARK]: id }, slim = thin ? { height: '6px', 'min-height': '0' } : {};
  if (!plain) {
    // 원래 글(<path/>)은 고친 글을 추릴 때 HTML 로 읽혀 조각이 서로 안으로 들어간다. 브라우저가 다시 적은 글(<path></path>)로 넣는다.
    const box = el('template', { html: shapeSvg(id) }).content.firstChild;
    return { tag: 'svg', attrs: { ...attrs, viewBox: box.getAttribute('viewBox'), preserveAspectRatio: 'none', 'aria-hidden': 'true' }, html: box.innerHTML, css: { display: 'block', color, fill: 'currentColor', 'max-width': 'none', ...slim }, size: thin ? { width: w } : { width: w, height: h } };
  }
  const css = { display: 'block', 'box-sizing': 'border-box', height: 'auto', 'max-width': 'none', padding: '0', 'background-color': color, 'border-radius': { circle: '50%', pill: '9999px', line: '99px' }[id] || '0', ...slim };
  if (thin) return { tag: 'div', attrs, css, size: { width: w } };
  // 글은 위아래 가운데에 오고, 길어지면 칸이 아래로 늘어난다.
  Object.assign(css, { display: 'grid', 'align-content': 'center', padding: '0.4em 0.7em', color: '#ffffff', 'font-weight': '700', 'line-height': '1.35', 'text-align': 'center', 'white-space': 'normal', 'word-break': 'keep-all', 'overflow-wrap': 'anywhere' });
  return { tag: 'div', attrs, css, size: { width: w, 'min-height': h, 'font-size': 3.6, ...(r ? { 'border-radius': Math.min(w, h) * r / 200 } : {}) } };
}

export function shapeTool(app) {
  const { edits, style, color, number, button, tell } = app; let fresh = '', menu = null, ink = null;
  const addText = () => { fresh = app.newId(); tell('insert', { id: fresh, tag: 'div', attrs: {}, html: '새 글을 적어 주세요', css: { 'font-size': '48px', 'line-height': '1.35', 'white-space': 'nowrap', 'font-weight': '700' } }); app.focus(); }, text = button('글 넣기', addText);

  // ---------- 도형 고르는 창 ----------
  const open = button('도형 넣기', () => (menu ? shut() : show()), { 'aria-expanded': 'false', title: '네모, 화살표, 말풍선 같은 도형을 넣어요' });
  const shut = (focus = false) => { if (!menu) return; menu.remove(); menu = null; open.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', away, true); removeEventListener('resize', resized); if (focus) open.focus(); };
  const resized = () => shut(), away = (e) => { if (!menu?.contains(e.target) && e.target !== open) shut(); };
  const add = (shape) => { shut(); tell('insert', { id: app.newId(), ...recipe(shape), spare: COLORS }); app.focus(); };
  function show() {
    hideToast(); const tile = (s) => el('button', { type: 'button', dataset: { shape: s.id }, onClick: () => add(s) }, el('i', {}, shapeThumb(s.id)), el('span', { text: s.name }));
    menu = el('div', { class: 'cv-hx-shapes', role: 'group', 'aria-label': '도형 고르기', onFocusout: (e) => { if (e.relatedTarget && e.relatedTarget !== open && !menu?.contains(e.relatedTarget)) shut(); } }, ...GROUPS.flatMap((g) => [el('h3', { text: g.name }), el('div', { role: 'group', 'aria-label': g.name }, ...SHAPE_ASSETS.filter((s) => s.group === g.id).map(tile))]));
    open.after(menu); open.setAttribute('aria-expanded', 'true'); addEventListener('pointerdown', away, true); addEventListener('resize', resized);
    const r = open.getBoundingClientRect(); Object.assign(menu.style, { top: `${r.bottom + 6}px`, left: `${Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, r.left))}px` }); menu.style.maxHeight = `${innerHeight - r.bottom - 18}px`; menu.querySelector('button').focus();
  }
  /** 창 안에서는 화살표로 옆과 위아래의 도형으로 간다. 고른 것을 옮기거나 지우는 데 쓰이지 않는다. */
  function keys(e) {
    if (menu && e.key === 'Escape' && (e.target === open || menu.contains(e.target))) { shut(true); return true; } if (!menu?.contains(e.target)) return false;
    if (/^(Delete|Backspace)$/.test(e.key)) return true; const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 0, ArrowDown: 0 }[e.key]; if (by === undefined || e.ctrlKey || e.metaKey || e.altKey) return false;
    const all = [...menu.querySelectorAll('button')], at = all.indexOf(document.activeElement), spot = (n) => { const r = n.getBoundingClientRect(); return [r.left, r.top]; }, [x, y] = spot(all[at]), down = e.key === 'ArrowDown';
    const rows = all.map((n) => [n, ...spot(n)]).filter(([, , t]) => (down ? t > y + 2 : t < y - 2)).sort((a, b) => Math.abs(a[2] - y) - Math.abs(b[2] - y) || Math.abs(a[1] - x) - Math.abs(b[1] - x));
    (by ? all[at + by] : rows[0]?.[0])?.focus(); return true;
  }

  // ---------- 오른쪽 칸 ----------
  /** 고른 것이 넣은 도형이거나 통째로 고른 벡터 그림이면 그 이름, 한 줄 안내, 색과 두께 칸. 아니면 null (tool-look.js 가 쓴다) */
  app.art = (i) => {
    const edit = edits().find((e) => e.id === i.id), css = edit?.css || {}, shape = shapeOf(edit), roomy = !!shape?.css && !shape.thin;
    if (shape) return { name: shape.name, thin: shape.thin, corner: shape.corner, hint: roomy ? '두 번 누르면 안에 글을 써요' : shape.thin ? '옆 손잡이를 끌면 길이가 바뀌어요' : '', fields: [color('도형 색', shape.css ? i.fill : i.color, (v) => style(inked(shape, v), 'made')), ...(shape.thin ? [number('두께', Math.round(parseFloat(css.height)), (n) => style({ height: `${n}px` }), { min: 1, max: 200, unit: 'px' })] : [])] };
    if (i.tag !== 'svg' || ink?.id !== i.id) return null;
    return ink.by ? { hint: '두 번 누르면 안의 조각을 골라요', fields: [color('그림 색', css[ink.by] || ink.color, (v) => style({ [ink.by]: v }, 'ink'))] }
      : { fields: [el('p', { class: 'muted', text: '조각마다 색이 정해진 그림이에요. 두 번 눌러 조각을 골라 바꾸세요.' })] };
  };
  const word = (v, ok) => (typeof v === 'string' && ok.test(v) ? v : '');
  return {
    bar: [text, open], keys, shown: (editing) => { text.disabled = open.disabled = !editing; shut(); },
    hear: {
      // 넣은 글이 목록에 담기면 바로 치게 한다.
      add: (m) => { if (!fresh || m.edit?.id !== fresh) return; tell('type', { id: fresh }); fresh = ''; },
      ink: (m) => { ink = { id: m.id, by: word(m.by, /^(color|fill|stroke)$/), color: word(m.color, /^#[\da-f]{6}$/i) }; app.repaint(); },
      focus: () => shut(),
      'need-box': () => app.toast('이 도형 안에는 글을 쓸 수 없어요. ‘글 넣기’로 만든 글 상자를 위에 올려 주세요.', 4000),
    },
  };
}
