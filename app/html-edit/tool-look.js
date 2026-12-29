// 오른쪽 칸: 고른 것의 글, 글자, 모양을 바꾼다.
import { el } from '../ui.js';
import { HTML_TEXT_FONTS, embeddedHtmlFont } from '../html-text-fonts.js';

const TAGS = { img: '그림', image: '그림', canvas: '코드가 그린 화면', video: '영상', svg: '벡터 그림', text: '글', tspan: '글', path: '도형', rect: '도형', circle: '도형', ellipse: '도형', line: '선', g: '묶음', button: '단추', a: '링크', table: '표', td: '표 칸', th: '표 칸', section: '구역', ul: '목록', ol: '목록', li: '목록 줄' };
const nameOf = (info) => (info.words && info.text ? '글' : TAGS[info.tag] || (info.text ? '글' : /^h\d$|^p$/.test(info.tag) ? '글' : '칸'));

export function lookTool(app) {
  const { source, edits, tell, commit, patch, style, remove, newId, fonts, toast, button, field, number, color, toggle, group } = app;
  /** 온바탕 글꼴을 틀에 넣고, 저장할 때 함께 담기게 적어 둔다. */
  async function bring(font) { const css = await embeddedHtmlFont(font.id); if (app.closed()) return; fonts.set(font.family, css); tell('font', { id: font.family, css }); }
  async function setFont(id) {
    const font = HTML_TEXT_FONTS.find((f) => f.id === id), target = app.info(); if (!target) return;
    if (!font) { style({ 'font-family': '' }); return; }
    try { await bring(font); patch(target.id, target.meta, { 'font-family': `"${font.family}"` }); } catch { toast('글꼴을 불러오지 못했어요. 다시 골라 주세요.'); }
  }
  /** 이어서 고치는 목록(draft)에서 고른 글꼴은 원본 파일에 들어 있지 않다. 열릴 때 불러온다. */
  function refill() {
    const inFile = (font) => source.inside.doc.querySelector(`style[data-onba-html-font="${font.family}"]`), used = (font) => edits().some((e) => e.css['font-family']?.includes(`"${font.family}"`));
    for (const font of HTML_TEXT_FONTS) if (!fonts.has(font.family) && used(font) && !inFile(font)) bring(font).catch(() => toast('글꼴을 불러오지 못했어요. 글꼴을 다시 골라 주세요.'));
  }
  function details(i) {
    const css = edits().find((e) => e.id === i.id)?.css || {}, out = [];
    const font = HTML_TEXT_FONTS.find((f) => f.family === i.fontFamily);
    out.push(group('', el('div', { class: 'cv-hx-picked' }, el('b', { text: nameOf(i) }), el('span', { text: i.words || (i.drawn ? '안의 내용은 바꿀 수 없고 자리와 크기만 바꿔요' : '') })),
      el('div', { class: 'cv-hx-row' }, i.text && !i.svg ? button('글 고치기', () => { tell('type'); app.focus(); }) : null, i.image ? button('그림 바꾸기', () => app.swap()) : null, i.trail.length ? button('바깥 칸 고르기', () => tell('parent')) : null, button('복제', () => tell('copy', { id: newId() })), button('지우기', remove))));
    if (i.text && i.svg) out.push(group('글', el('textarea', { rows: 3, value: i.plain, 'aria-label': '글 내용', onInput: (e) => patch(i.id, i.meta, {}, { text: e.target.value }, { merge: `${i.id}:text` }), onKeydown: (e) => { if (e.key === 'Escape') e.target.blur(); } })));
    if (i.text) out.push(group('글자',
      field('글꼴', el('select', { 'aria-label': '글꼴', onChange: (e) => setFont(e.target.value) }, el('option', { value: '', text: font ? '원래 글꼴' : `원래 글꼴 (${i.fontFamily.slice(0, 20)})`, selected: !font }), ...HTML_TEXT_FONTS.map((f) => el('option', { value: f.id, text: f.name, selected: f === font })))),
      el('div', { class: 'cv-hx-two' }, number('크기', i.fontSize, (n) => style({ 'font-size': `${n}px` }), { min: 4, max: 600, unit: 'px' }), color('색', i.color, (v) => style({ [i.svg ? 'fill' : 'color']: v, ...(i.svg ? {} : { '-webkit-text-fill-color': v }) }, 'color'))),
      el('div', { class: 'cv-hx-row' }, toggle('굵게', i.fontWeight >= 600, (on) => style({ 'font-weight': on ? '700' : '400' })), toggle('기울임', i.italic, (on) => style({ 'font-style': on ? 'italic' : 'normal' })), toggle('밑줄', i.underline, (on) => style({ 'text-decoration-line': on ? 'underline' : 'none' }))),
      i.svg ? null : el('div', { class: 'cv-hx-row', role: 'group', 'aria-label': '정렬' }, ...[['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']].map(([v, text]) => toggle(text, i.align === v || (v === 'left' && i.align === 'start'), () => style({ 'text-align': v })))),
      i.svg ? null : el('div', { class: 'cv-hx-two' }, number('줄 간격', i.lineHeight || 1.4, (n) => style({ 'line-height': String(n) }), { min: 0.6, max: 4, step: 0.05 }), number('글자 사이', i.spacing, (n) => style({ 'letter-spacing': `${n}px` }), { min: -20, max: 60, step: 0.5, unit: 'px' }))));
    out.push(group('모양',
      i.shape ? el('div', { class: 'cv-hx-two' }, color('채우기', i.fill, (v) => style({ fill: v }, 'fill'), () => style({ fill: 'none' })), color('선', i.stroke, (v) => style({ stroke: v }, 'stroke'), () => style({ stroke: 'none' }))) : null,
      !i.svg && !i.image && !i.drawn ? color('바탕색', i.fill, (v) => style({ 'background-color': v, 'background-image': 'none' }, 'fill'), () => style({ 'background-color': 'transparent', 'background-image': 'none' })) : null,
      el('div', { class: 'cv-hx-two' }, number('진하기', Math.round(i.opacity * 100), (n) => style({ opacity: String(n / 100) }), { max: 100, unit: '%' }), number('돌리기', i.rotate, (n) => tell('turn', { to: n }), { min: -180, max: 180, unit: '도' })),
      i.svg ? null : number('둥근 모서리', i.radius, (n) => style({ 'border-radius': `${n}px` }), { max: 500, unit: 'px' }),
      i.svg ? null : el('div', { class: 'cv-hx-row' }, button('맨 앞으로', () => style({ 'z-index': '9999', ...(css.position ? {} : { position: 'relative' }) }), { title: '겹친 것들 위로 올려요' }), button('맨 뒤로', () => style({ 'z-index': '-1', ...(css.position ? {} : { position: 'relative' }) })))));
    if (edits().some((e) => e.id === i.id)) out.push(group('', button('이 요소를 처음대로', () => commit(edits().filter((e) => e.id !== i.id)))));
    return out;
  }
  return { details, hear: { ready: refill } };
}
