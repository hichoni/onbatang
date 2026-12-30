// 오른쪽 칸: 고른 것의 글, 글자, 모양을 바꾼다.
import { el } from '../ui.js';
import { fontBox } from '../../src/font-window.js';
import { HTML_TEXT_FONTS, embeddedHtmlFont } from '../html-text-fonts.js';
import { arrangeGroup } from './tool-arrange.js';
import { inked, shapeOf } from './tool-shape.js';

const TAGS = { img: '그림', image: '그림', canvas: '코드가 그린 화면', video: '영상', iframe: '안에 든 화면', svg: '벡터 그림', text: '글', tspan: '글', path: '도형', rect: '도형', circle: '도형', ellipse: '도형', line: '선', g: '묶음', button: '단추', a: '링크', table: '표', td: '표 칸', th: '표 칸', section: '구역', ul: '목록', ol: '목록', li: '목록 줄' };
const nameOf = (info) => (info.words && info.text ? '글' : TAGS[info.tag] || (info.text ? '글' : /^h\d$|^p$/.test(info.tag) ? '글' : '칸'));

export function lookTool(app) {
  let line = null;      // 한 줄짜리 벡터 글을 적는 칸
  const { source, edits, tell, commit, put, patch, style, remove, drop, newId, fonts, toast, button, field, number, color, toggle, group } = app;
  /** 온바탕 글꼴을 틀에 넣고, 저장할 때 함께 담기게 적어 둔다. */
  async function bring(font) { const css = await embeddedHtmlFont(font.id); if (app.closed()) return; fonts.set(font.family, css); tell('font', { id: font.family, css }); }
  /** list 에 든 것마다 css(하나의 모양 또는 요소를 받아 모양을 돌려주는 함수)를 입힌다. 실행 취소 한 번이다. */
  const dress = (list, css, merge = '') => commit(list.reduce((next, i) => put(next, i.id, i.meta, typeof css === 'function' ? css(i) : css), edits()), { merge: merge && `${list.map((i) => i.id)}:${merge}` });
  /** 발표 전체에서 그 이름의 글꼴을 다른 글꼴로 바꿔 두었으면(tool-words.js) 그 글꼴 */
  const worn = (family) => { const id = edits().find((e) => e.id === 'all-fonts')?.fonts?.[family]; return HTML_TEXT_FONTS.find((f) => f.id === id); };
  async function setFont(id) {
    const font = HTML_TEXT_FONTS.find((f) => f.id === id), list = app.many().filter((i) => i.text); if (!list.length) return;
    if (!font) { dress(list, { 'font-family': '' }); return; }
    if (worn(font.family)) { toast(`‘${font.name}’ 글꼴은 ‘글꼴 바꾸기’에서 ‘${worn(font.family).name}’ 글꼴로 바꿔 두었어요. 그쪽을 원래 글꼴로 돌린 뒤 골라 주세요.`, 5000); app.repaint(); return; }
    try { await bring(font); dress(list, { 'font-family': `"${font.family}"` }); } catch { toast('글꼴을 불러오지 못했어요. 다시 골라 주세요.'); }
  }
  /** 고른 글꼴 가운데 원본 파일에도, 불러온 것에도 없는 것. 이어서 고치는 목록(draft)을 열면 생긴다. */
  function missing() {
    const inFile = (font) => source.inside.doc.querySelector(`style[data-onba-html-font="${font.family}"]`), used = (font) => edits().some((e) => e.css['font-family']?.includes(`"${font.family}"`));
    return HTML_TEXT_FONTS.filter((font) => !fonts.has(font.family) && used(font) && !inFile(font));
  }
  const refill = () => missing().forEach((font) => bring(font).catch(() => toast('글꼴을 불러오지 못했어요. 글꼴을 다시 골라 주세요.')));
  /** 되살리자마자 저장해도 고른 글꼴이 파일에 들어가게 마저 불러온다. */
  const before = () => Promise.all(missing().map((font) => bring(font).catch(() => { throw Error('고른 글꼴을 불러오지 못해 저장을 멈췄어요. 인터넷이 되는지 보고 다시 저장해 주세요.'); })));
  /** 맨 위 묶음: 이름과 놓기, 이것에만 하는 일(own)과 모양 복사, 무엇에나 하는 일. 무엇을 골라도 같은 자리에 있다. */
  function head(name, say, own, up) {
    const { pair = [], style: brush, note } = app.clipParts();
    return group('', el('div', { class: 'cv-hx-picked' }, el('b', { text: name }), say ? el('span', { text: say, title: say }) : null, el('div', {}, up ? button('바깥 칸 고르기', () => tell('parent')) : null, button('고른 것 놓기', drop, { title: 'Esc를 눌러도 놓아요' }))),
      el('div', { class: 'cv-hx-row' }, own, brush), el('div', { class: 'cv-hx-row cv-hx-even' }, ...pair, button('복제', () => tell('copy', { id: newId() }), { title: '바로 옆에 하나 더 만들어요 (Ctrl+D)' }), button('지우기', remove, { title: 'Delete를 눌러도 지워요' })), note);
  }
  /** 고친 것을 거둔다. 새로 넣은 것은 처음 모습이 없어 그대로 둔다. */
  const restore = (text, ids) => { const old = (e) => ids.has(e.id) && !e.add; return edits().some(old) ? group('', button(text, () => commit(edits().filter((e) => !old(e))))) : null; };
  /** 여럿을 골랐을 때: 함께 바꿀 수 있는 것만 보인다. 글자는 글에만, 바탕색은 칸에만(칸이 없으면 글에) 입힌다. */
  function several(i, many) {
    const madeOf = (v) => shapeOf(edits().find((e) => e.id === v.id)), made = many.filter(madeOf), texts = many.filter((v) => v.text), shapes = many.filter((v) => v.shape || made.includes(v)), html = many.filter((v) => !v.svg && !v.image && !['canvas', 'svg'].includes(v.tag) && !made.includes(v)), boxes = html.some((v) => !v.text) ? html.filter((v) => !v.text) : html, ids = new Set(many.map((v) => v.id));
    return [
      head(`${many.length}개를 골랐어요`, '끌거나 모서리를 당기면 함께 바뀌어요'), ...app.over(),
      arrangeGroup(app, many),
      texts.length ? group('글자', texts.length < many.length ? el('p', { class: 'muted', text: `글 ${texts.length}개에만 입혀요.` }) : null,
        field('글꼴', fontBox(el('select', { 'aria-label': '글꼴', onChange: (e) => setFont(e.target.value) }, el('option', { value: '-', text: '글꼴 고르기', selected: true, disabled: true }), el('option', { value: '', text: '원래 글꼴' }), ...HTML_TEXT_FONTS.map((f) => el('option', { value: f.id, text: f.name }))), HTML_TEXT_FONTS)),
        el('div', { class: 'cv-hx-row' }, button('글자 작게', () => tell('arrange', { kind: 'smaller' })), button('글자 크게', () => tell('arrange', { kind: 'bigger' }))),
        color('글자색', i.text ? i.color : '#1d2433', (v) => dress(texts, (t) => (t.svg ? { fill: v } : { color: v, '-webkit-text-fill-color': v }), 'color'))) : null,
      group('모양', el('div', { class: 'cv-hx-two' },
        shapes.length ? color('도형 색', shapes.some((v) => v.id === i.id) ? (i.shape || madeOf(i)?.css ? i.fill : i.color) : '', (v) => dress(shapes, (m) => (madeOf(m) ? inked(madeOf(m), v) : { fill: v }), 'shapes'), made.length ? null : () => dress(shapes, { fill: 'none' })) : null,
        boxes.length ? color('바탕색', boxes.some((v) => v.id === i.id) ? i.fill : '', (v) => dress(boxes, { 'background-color': v, 'background-image': 'none' }, 'fill'), () => dress(boxes, { 'background-color': 'transparent', 'background-image': 'none' })) : null,
        number('진하기', Math.round(i.opacity * 100), (n) => style({ opacity: String(n / 100) }), { max: 100, unit: '%' }))),
      restore('고른 것을 처음대로', ids),
    ].filter(Boolean);
  }
  function details(i, many) {
    if (many.length > 1) return several(i, many);
    const css = edits().find((e) => e.id === i.id)?.css || {}, art = app.art(i), out = [];      // art: 넣은 도형이나 통째로 고른 벡터 그림(tool-shape.js)
    const font = worn(i.fontFamily) || HTML_TEXT_FONTS.find((f) => f.family === i.fontFamily);
    out.push(head(art?.name || nameOf(i), i.words || (i.drawn || i.tag === 'iframe' ? '안의 내용은 바꿀 수 없고 자리와 크기만 바꿔요' : art?.hint || (i.roomy ? '두 번 누르면 안에 글을 써요' : '')),
      (i.text || i.roomy) && !i.svg ? button(i.text ? '글 고치기' : '글 쓰기', () => { tell('type'); app.focus(); }) : i.image ? button('그림 바꾸기', () => app.swap()) : null, i.trail.length));
    if (i.text && i.svg) {
      const one = !i.plain.includes('\n'), area = el('textarea', { rows: 3, value: i.plain, 'aria-label': '글 내용', onInput: () => { if (one && area.value.includes('\n')) area.value = area.value.replace(/\s*\n\s*/g, ' '); patch(i.id, i.meta, {}, { text: area.value }, { merge: `${i.id}:text` }); } });
      line = one ? area : null; out.push(group('글', area));
    }
    out.push(...app.over()); if (i.text) out.push(group('글자',
      field('글꼴', fontBox(el('select', { 'aria-label': '글꼴', onChange: (e) => setFont(e.target.value) }, el('option', { value: '', text: font ? '원래 글꼴' : `원래 글꼴 (${i.fontFamily.slice(0, 20)})`, selected: !font }), ...HTML_TEXT_FONTS.map((f) => el('option', { value: f.id, text: f.name, selected: f === font }))), HTML_TEXT_FONTS)),
      el('div', { class: 'cv-hx-two' }, number('크기', i.fontSize, (n) => style({ 'font-size': `${n}px` }), { min: 4, max: 600, unit: 'px' }), color('색', i.color, (v) => style({ [i.svg ? 'fill' : 'color']: v, ...(i.svg ? {} : { '-webkit-text-fill-color': v }) }, 'color'))),
      el('div', { class: 'cv-hx-row' }, toggle('굵게', i.fontWeight >= 600, (on) => style({ 'font-weight': on ? '700' : '400' })), toggle('기울임', i.italic, (on) => style({ 'font-style': on ? 'italic' : 'normal' })), toggle('밑줄', i.underline, (on) => style({ 'text-decoration-line': on ? 'underline' : 'none' }))),
      i.svg ? null : el('div', { class: 'cv-hx-row', role: 'group', 'aria-label': '정렬' }, ...[['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']].map(([v, text]) => toggle(text, i.align === v || (v === 'left' && i.align === 'start'), () => style({ 'text-align': v })))),
      i.svg ? null : el('div', { class: 'cv-hx-two' }, number('줄 간격', i.lineHeight || 1.4, (n) => style({ 'line-height': String(n) }), { min: 0.6, max: 4, step: 0.05 }), number('글자 사이', i.spacing, (n) => style({ 'letter-spacing': `${n}px` }), { min: -20, max: 60, step: 0.5, unit: 'px' }))));
    const size = i.text || art?.thin ? null : number('크기', Math.round(parseFloat(css.scale || 1) * 100), (n) => tell('resize', { to: n }), { min: 5, max: 1000, unit: '%' }), frame = app.frame(i, size);
    out.push(...frame, group('모양', el('div', { class: 'cv-hx-two' },
      ...(i.shape ? [color('채우기', i.fill, (v) => style({ fill: v }, 'fill'), () => style({ fill: 'none' })), color('선', i.stroke, (v) => style({ stroke: v }, 'stroke'), () => style({ stroke: 'none' }))] : []),
      ...(art?.fields || []),
      !i.svg && !i.image && !i.drawn && !art ? color('바탕색', i.fill, (v) => style({ 'background-color': v, 'background-image': 'none' }, 'fill'), () => style({ 'background-color': 'transparent', 'background-image': 'none' })) : null,
      frame.length ? null : size, number('진하기', Math.round(i.opacity * 100), (n) => style({ opacity: String(n / 100) }), { max: 100, unit: '%' }), number('돌리기', i.rotate, (n) => tell('turn', { to: n }), { min: -180, max: 180, unit: '도' }),
      i.svg || (art && !art.corner) ? null : number('둥근 모서리', i.radius, (n) => style({ 'border-radius': `${n}px` }), { max: 500, unit: 'px' })),
      i.svg ? null : el('div', { class: 'cv-hx-row' }, button('맨 앞으로', () => tell('layer', { to: 'front' }), { title: '겹친 것들 위로 올려요' }), button('맨 뒤로', () => tell('layer', { to: 'back' }), { title: '겹친 것들 아래로 내려요' }))));
    return [...out, arrangeGroup(app, many), restore('이 요소를 처음대로', new Set([i.id]))].filter(Boolean);
  }
  /** 한 줄짜리 벡터 글은 화면에서 줄이 나뉘지 않는다. */
  function keys(e) {
    if (e.target !== line || e.key !== 'Enter' || e.isComposing) return false;
    toast('이 글은 한 줄이라 줄을 나눌 수 없어요. 다른 줄은 그 줄을 눌러 따로 고쳐 주세요.', 4000); return true;
  }
  return { details, keys, hear: { ready: refill } };
}
