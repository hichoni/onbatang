// HTML 고치기(시험판): HTML 로 만든 발표 · 쪽을 열어 화면에서 바로 고르고, 옮기고, 글과 그림과 색을 바꾸고, 다시 HTML 로 저장한다.
// 온바탕 장을 꾸미는 화면과는 따로 도는 모드다. 문서는 격리된 iframe 안에서만 돌고, 여기서는 고친 목록만 다룬다.
import { el, toast } from '../ui.js';
import { HTML_FILE_SANDBOX, HTML_FILE_MAX_BYTES, htmlFileSource } from '../../src/html-file.js';
import { HTML_TEXT_FONTS, embeddedHtmlFont } from '../html-text-fonts.js';
import { openSource, tidy } from './source.js';
import { runtimeScript } from './runtime.js';

const WIDTH = 1920, PAGE = 1280, HISTORY = 100, IMAGE_MAX = 8 * 1024 * 1024;
const TAGS = { img: '그림', image: '그림', canvas: '코드가 그린 화면', video: '영상', svg: '벡터 그림', text: '글', tspan: '글', path: '도형', rect: '도형', circle: '도형', ellipse: '도형', line: '선', g: '묶음', button: '단추', a: '링크', table: '표', td: '표 칸', th: '표 칸', section: '구역', ul: '목록', ol: '목록', li: '목록 줄' };
const words = (v, max) => (typeof v === 'string' ? v.slice(0, max) : ''), count = (v, other = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : other), hue = (v) => (/^#[\da-f]{6}$/i.test(v) ? v : '');
// 발표 화면에서 온 것은 발표의 스크립트가 흉내 냈을 수 있다. 쓰는 것만 알맞은 모양으로 추린다.
const cleanInfo = (i) => (!i || typeof i !== 'object' || !/^(\d+|[gn][\w-]+)$/.test(i.id) ? null : {
  id: i.id, meta: i.meta && typeof i.meta === 'object' ? i.meta : null, tag: words(i.tag, 40), words: words(i.words, 80), plain: words(i.plain, 20000), fontFamily: words(i.fontFamily, 80), align: words(i.align, 20),
  trail: Array.isArray(i.trail) ? i.trail.slice(0, 6) : [], color: hue(i.color), fill: hue(i.fill), stroke: hue(i.stroke), ...Object.fromEntries(['svg', 'text', 'image', 'background', 'shape', 'drawn', 'italic', 'underline'].map((k) => [k, i[k] === true])),
  fontSize: count(i.fontSize, 16), fontWeight: count(i.fontWeight, 400), lineHeight: count(i.lineHeight), spacing: count(i.spacing), opacity: count(i.opacity, 1), radius: count(i.radius), rotate: count(i.rotate) });
const cleanPalette = (list) => (Array.isArray(list) ? list.filter((c) => c && /^--[\w-]+$/.test(c.name) && hue(c.color)).slice(0, 24) : []);
const cleanDeck = (d) => (d && Number.isInteger(d.index) && Number.isInteger(d.total) && d.total > 0 ? { index: d.index, total: d.total } : null);
const nameOf = (info) => (info.words && info.text ? '글' : TAGS[info.tag] || (info.text ? '글' : /^h\d$|^p$/.test(info.tag) ? '글' : '칸'));

/**
 * 고치는 화면을 연다. save(html) 은 저장한 뒤 참을 돌려준다(온바탕 보관함). 내려받기는 여기서 한다.
 * 닫으면 onClose 를 부른다. tries: 예시 발표에서 처음 해 볼 만한 것(오른쪽 칸에 적는다).
 */
export function openHtmlEdit({ html, filename = 'HTML 자료.html', save = null, tries = [], onClose = () => {} }) {
  const source = openSource(html), channel = crypto.randomUUID();
  let edits = source.edits, past = [], future = [], saved = edits, info = null, deck = null, colors = [], editing = true, long = false, closed = false, scale = 1, busy = false, waking = 0, lastMerge = '', serial = 0, held = false, fitting = '', begun = false, probing = false;
  const fonts = new Map(), waiting = new Map(), opener = document.activeElement;
  const frame = el('iframe', { class: 'cv-hx-frame', title: `HTML 고치기: ${filename}`, sandbox: HTML_FILE_SANDBOX, referrerpolicy: 'no-referrer', allow: 'autoplay' });
  const tell = (type, data = {}) => frame.contentWindow?.postMessage({ channel, type, ...data }, '*');
  const newId = () => `n${Date.now().toString(36)}${(serial++).toString(36)}`;

  // ---------- 고친 목록 ----------
  const show = (select) => { tell('apply', { edits, ...(select === undefined ? {} : { select }) }); paint(); };
  function commit(next, { merge = '', select } = {}) {
    if (!(merge && merge === lastMerge)) { past.push(edits); if (past.length > HISTORY) past.shift(); }
    lastMerge = merge; future = []; edits = next; show(select);
  }
  const undo = () => { if (shell.classList.contains('typing')) { tell('cancel'); return; } if (!past.length) return; future.push(edits); edits = past.pop(); lastMerge = ''; show(); };
  const redo = () => { if (!future.length) return; past.push(edits); edits = future.pop(); lastMerge = ''; show(); };
  /** 요소 하나의 고친 내용에 더한다. css 값이 '' 이면 그 값은 원래대로 돌린다. */
  function patch(id, meta, css = {}, more = {}, options, base = edits) {
    const old = base.find((e) => e.id === id), merged = { ...old?.css };
    css = css && typeof css === 'object' ? css : {}; for (const [key, value] of Object.entries(css)) if (value === '') delete merged[key]; else merged[key] = value;
    const next = tidy({ ...meta, ...old, ...more, id, css: merged }); if (!next) return;
    if (fitting && id !== 'root' && !(info?.id === id ? info.svg : next.svg) && Object.keys(css).length) next.fit = fitting;
    commit(old ? base.map((e) => (e === old ? next : e)) : [...base, next], options);
  }
  /** 새로 넣은 것이 그 장을 기준으로 자리 잡게 하는 모양을 함께 적는다. */
  const grounded = (also) => { if (!also || !/^(\d+|[gn][\w-]+)$/.test(also.id)) return edits; const old = edits.find((e) => e.id === also.id), next = tidy({ ...also.meta, ...old, id: also.id, css: { ...old?.css, position: 'relative' } }); if (!next) return edits; return old ? edits.map((e) => (e === old ? next : e)) : [...edits, next]; };
  const style = (css, merge = '') => { if (info) patch(info.id, info.meta, css, {}, { merge: merge && `${info.id}:${merge}` }); };
  const remove = () => { if (!info) return; if (edits.some((e) => e.id === info.id && e.add)) commit(edits.filter((e) => e.id !== info.id && !e.id.startsWith(`${info.id}-`)), { select: null }); else patch(info.id, info.meta, { display: 'none' }, {}, { select: null }); };

  // ---------- 그림 · 글꼴 ----------
  const readImage = async (file) => {
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml|avif)$/.test(file?.type || '')) throw Error('그림 파일(PNG, JPG, WEBP, GIF, SVG)을 골라 주세요.');
    if (file.size > IMAGE_MAX) throw Error('그림은 8MB까지 넣을 수 있어요.');
    return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(Error('그림을 읽지 못했어요.')); r.readAsDataURL(file); });
  };
  const picker = (use) => el('input', { type: 'file', hidden: true, accept: 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif', onChange: async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; try { use(await readImage(file), file); } catch (error) { toast(error.message, 4000); } } });
  const swapInput = picker((src) => { if (info?.image) patch(info.id, info.meta, {}, { src }); });
  const addInput = picker((src, file) => tell('insert', { id: newId(), tag: 'img', attrs: { alt: file.name.replace(/\.\w+$/, '') }, src, css: { width: '480px', height: 'auto', 'max-width': 'none' } }));
  const addText = () => tell('insert', { id: newId(), tag: 'div', attrs: {}, html: '새 글을 적어 주세요', css: { 'font-size': '48px', 'line-height': '1.35', color: '#1d2433', 'white-space': 'nowrap', 'font-weight': '700' } });
  async function setFont(id) {
    const font = HTML_TEXT_FONTS.find((f) => f.id === id), target = info; if (!target) return;
    if (!font) { style({ 'font-family': '' }); return; }
    try { const css = await embeddedHtmlFont(id); if (closed) return; fonts.set(font.family, css); tell('font', { id: font.family, css }); patch(target.id, target.meta, { 'font-family': `"${font.family}"` }); } catch { toast('글꼴을 불러오지 못했어요. 다시 골라 주세요.'); }
  }

  // ---------- 저장 ----------
  /** 고치던 글을 먼저 마친 뒤 새 HTML 을 만든다. */
  const settle = () => new Promise((resolve) => { const request = crypto.randomUUID(), timer = setTimeout(() => { waiting.delete(request); resolve(); }, 1500); waiting.set(request, () => { clearTimeout(timer); resolve(); }); tell('finish', { request }); });
  async function result(limit = false) {
    await settle();
    const made = source.build(edits, fonts);
    if (limit && new Blob([made]).size > HTML_FILE_MAX_BYTES) throw Error('고친 HTML이 50MB를 넘어 여기에는 저장할 수 없어요. HTML 내려받기로 저장해 주세요.');
    return made;
  }
  async function run(job) { if (busy || closed) return false; busy = true; try { paint(); return await job(); } catch (error) { console.warn(error); toast(error.message || '저장하지 못했어요.', 5000); return false; } finally { busy = false; if (!closed) paint(); } }
  const keep = () => run(async () => { const list = await result(!!save), at = edits; if (!save) return down(list); if (await save(list) === false) return false; saved = at; toast('고친 HTML을 저장했어요.'); return true; });
  const down = (made) => { const url = URL.createObjectURL(new Blob([made], { type: 'text/html' })); const a = el('a', { href: url, download: `${filename.replace(/\.html?$/i, '')}_고침.html` }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); saved = edits; return true; };
  async function close() {
    await settle();
    if (edits !== saved && !confirm('저장하지 않은 내용이 있어요. 그대로 나갈까요?')) return;
    destroy();
  }
  function destroy() { if (closed) return; closed = true; clearTimeout(waking); removeEventListener('message', receive); removeEventListener('keydown', keys, true); removeEventListener('beforeunload', leaving); watcher.disconnect(); shell.remove(); document.body.classList.remove('cv-hx-open'); if (opener?.isConnected) opener.focus({ preventScroll: true }); onClose(); }

  // ---------- 화면 ----------
  const button = (text, onClick, more = {}) => el('button', { type: 'button', class: 'btn', onClick, ...more }, text);
  const undoBtn = button('실행 취소', undo), redoBtn = button('다시 실행', redo);
  const place = el('span', { class: 'cv-hx-page', role: 'status' });
  const prev = button('이전 장', () => tell('step', { by: -1 })), next = button('다음 장', () => tell('step', { by: 1 }));
  const modes = ['고치기', '눌러 보기'].map((text, i) => el('button', { type: 'button', class: 'cv-seg-btn', title: i ? '발표의 단추와 움직임을 그대로 써 봐요' : '화면의 글과 그림을 골라 고쳐요', onClick: () => { editing = !i; tell('mode', { editing }); paint(); if (i) frame.focus(); } }, text));
  const holdBtn = button('이어서', () => tell('hold', { on: !held }), { class: 'btn cv-hx-hold', title: '멈춘 발표의 움직임과 소리를 이어서 돌려요. 화면을 누르면 다시 멈춰요.' });
  const saveBtn = button(save ? '저장' : 'HTML로 저장', keep, { class: 'btn btn-primary' });
  const downBtn = button('HTML 내려받기', () => run(async () => down(await result())));
  const status = el('div', { class: 'cv-hx-wait', role: 'status', text: 'HTML을 여는 중이에요…' });
  const desk = el('div', { class: 'cv-hx-desk' }, status);
  const panel = el('aside', { class: 'cv-hx-panel', 'aria-label': '고른 것의 모양' });
  const shell = el('section', { class: 'cv-hx', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'HTML 고치기' },
    el('header', { class: 'cv-hx-bar' }, button('나가기', close), el('b', { class: 'cv-hx-name', text: filename, title: filename }), el('span', { class: 'cv-hx-beta', text: '시험판' }),
      el('div', { class: 'cv-seg', role: 'group', 'aria-label': '화면 쓰는 방법' }, ...modes), holdBtn, undoBtn, redoBtn,
      el('span', { class: 'cv-hx-space' }), prev, place, next, el('span', { class: 'cv-hx-space' }),
      button('글 넣기', addText), button('그림 넣기', () => addInput.click()), addInput, swapInput, ...(save ? [downBtn] : []), saveBtn), desk, panel);

  const field = (label, control) => el('label', { class: 'cv-hx-field' }, el('span', { text: label }), control);
  const number = (label, value, set, { min = 0, max = 999, step = 1, unit = '' } = {}) => field(unit ? `${label} (${unit})` : label, el('input', { type: 'number', min, max, step, value: String(value), 'aria-label': label, onChange: (e) => { const n = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(n)) set(Math.min(max, Math.max(min, n))); } }));
  const color = (label, value, set, none) => field(label, el('span', { class: 'cv-hx-color' }, el('input', { type: 'color', value: value || '#ffffff', 'aria-label': label, onInput: (e) => set(e.target.value) }), none ? el('button', { type: 'button', class: 'btn btn-ghost', onClick: none, text: '없음' }) : null));
  const toggle = (text, on, set) => el('button', { type: 'button', class: 'btn', 'aria-pressed': String(!!on), onClick: () => set(!on), text });
  const group = (title, ...body) => el('div', { class: 'cv-hx-group' }, title ? el('h3', { text: title }) : null, ...body);
  const drawn = (e) => /^(img|image)\|/.test(e.sig || '');      // 그림의 sig 는 글이 아니라 주소의 끝이라 보여 주지 않는다
  const describe = (e) => (e.id === 'root' ? '전체 색' : e.add ? (e.add.tag === 'img' ? '넣은 그림' : '넣은 글이나 칸') : e.css?.display === 'none' ? '지운 것' : e.html !== undefined ? '글' : e.src !== undefined || drawn(e) ? '그림' : '모양') + (e.html ? `: ${new DOMParser().parseFromString(e.html, 'text/html').body.textContent.trim().slice(0, 18)}` : e.sig && !drawn(e) ? `: ${e.sig.slice(e.sig.indexOf('|') + 1).slice(0, 18)}` : '');

  function details() {
    const i = info, css = edits.find((e) => e.id === i.id)?.css || {}, out = [];
    const font = HTML_TEXT_FONTS.find((f) => f.family === i.fontFamily);
    out.push(group('', el('div', { class: 'cv-hx-picked' }, el('b', { text: nameOf(i) }), el('span', { text: i.words || (i.drawn ? '안의 내용은 바꿀 수 없고 자리와 크기만 바꿔요' : '') })),
      el('div', { class: 'cv-hx-row' }, i.text && !i.svg ? button('글 고치기', () => { tell('type'); frame.focus(); }) : null, i.image ? button('그림 바꾸기', () => swapInput.click()) : null, i.trail.length ? button('바깥 칸 고르기', () => tell('parent')) : null, button('복제', () => tell('copy', { id: newId() })), button('지우기', remove))));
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
    if (edits.some((e) => e.id === i.id)) out.push(group('', button('이 요소를 처음대로', () => commit(edits.filter((e) => e.id !== i.id)))));
    return out;
  }
  function overview() {
    const out = [group('', el('p', { text: editing ? '화면의 글이나 그림을 눌러 고르세요. 끌면 옮겨지고, 글을 두 번 누르면 바로 고칠 수 있어요.' : '발표의 단추와 움직임을 그대로 쓰고 있어요. 고치려면 위에서 고치기를 눌러 주세요.' }))];
    if (tries.length && editing) out.push(group('이렇게 해 보세요', el('ol', { class: 'cv-hx-tries' }, ...tries.map((text) => el('li', { text })))));
    if (colors.length) out.push(group('전체 색', el('p', { class: 'muted', text: '하나를 바꾸면 그 색을 쓰는 곳이 모두 바뀌어요.' }), el('div', { class: 'cv-hx-swatches' }, ...colors.map((c) => el('input', { type: 'color', value: edits.find((e) => e.id === 'root')?.css[c.name] || c.color, title: c.name.slice(2), 'aria-label': `전체 색 ${c.name.slice(2)}`, onInput: (e) => patch('root', null, { [c.name]: e.target.value }, {}, { merge: `root:${c.name}` }) })))));
    if (edits.length) out.push(group(`고친 곳 ${edits.length}개`, el('ul', { class: 'cv-hx-list' }, ...edits.slice(-60).reverse().map((e) => el('li', {}, el('span', { text: describe(e) }), button('되돌리기', () => commit(edits.filter((v) => v !== e)), { class: 'btn btn-ghost' }))))));
    return out;
  }
  function paint() {
    undoBtn.disabled = !past.length && !shell.classList.contains('typing'); redoBtn.disabled = !future.length; saveBtn.disabled = busy || (!!save && edits === saved); downBtn.disabled = busy;
    holdBtn.disabled = !editing || !held;
    modes.forEach((b, i) => { const on = editing === !i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    place.textContent = deck ? `${deck.index + 1} / ${deck.total}` : ''; prev.disabled = !!deck && deck.index <= 0; next.disabled = !!deck && deck.index >= deck.total - 1;
    // 색을 고르거나 글자를 적는 중에는 그 칸을 다시 그리지 않는다(색 창이 닫힌다).
    const active = document.activeElement;
    if (panel.contains(active) && active.matches('input[type=color],textarea') && panel.dataset.for === (info?.id || '')) return;
    panel.dataset.for = info?.id || ''; const top = panel.scrollTop;
    panel.replaceChildren(...(info ? details() : overview())); panel.scrollTop = top;
  }
  const stretch = (on) => { if (long || !on) return; long = true; prev.hidden = next.hidden = true; fit(); };
  function fit() {
    const w = desk.clientWidth, h = desk.clientHeight; if (!w || !h || probing) return;
    // 발표는 화면(16:9)을 통째로, 길게 내려가는 쪽은 자리를 꽉 채워 보인다.
    const width = long ? PAGE : WIDTH, height = long ? h * width / w : WIDTH * 9 / 16;
    scale = Math.min(w / width, h / height);
    Object.assign(frame.style, { width: `${width}px`, height: `${height}px`, transform: `translate(${(w - width * scale) / 2}px,${(h - height * scale) / 2}px) scale(${scale})` });
    tell('view', { k: scale });
  }
  const watcher = new ResizeObserver(fit);
  /**
   * 창 크기에 맞춰 글이 커지고 작아지는 발표인지 알아본다: 화면의 너비만, 높이만 줄여 보고 글이 함께 줄어드는지 잰다.
   * 그런 발표에서는 고친 자리와 크기도 함께 줄어들어야 다른 크기의 화면에서 어긋나지 않는다.
   */
  async function probe() {
    if (long) return; probing = true;
    const look = async (w, h) => { Object.assign(frame.style, { width: `${w}px`, height: `${h}px` }); await new Promise((r) => setTimeout(r, 300)); return new Promise((resolve) => { const request = crypto.randomUUID(), timer = setTimeout(() => { waiting.delete(request); resolve([]); }, 2000); waiting.set(request, (list) => { clearTimeout(timer); resolve(Array.isArray(list) ? list.map((v) => count(v)) : []); }); tell('measure', { request }); }); };
    const full = await look(WIDTH, 1080), shrunk = (list) => { if (list.length !== full.length || !list.length) return false; const r = list.map((v, i) => v / (full[i] || 1)).sort((a, b) => a - b)[list.length >> 1]; return Math.abs(r - 0.8) < 0.03; };
    const w = shrunk(await look(WIDTH * 0.8, 1080)), h = shrunk(await look(WIDTH, 1080 * 0.8));
    fitting = w && h ? 'wh' : w ? 'w' : h ? 'h' : ''; probing = false; if (closed) return; fit(); tell('fit', { fit: fitting }); await new Promise((r) => setTimeout(r, 200));
  }
  async function start(m) {
    clearTimeout(waking); stretch(m.long === true); deck = cleanDeck(m.deck); colors = cleanPalette(m.palette); tell('view', { k: scale });
    if (!begun) { begun = true; await probe(); if (closed) return; status.hidden = true; } else if (!probing) { info = null; tell('fit', { fit: fitting }); tell('mode', { editing }); tell('apply', { edits }); }
    paint();
  }

  /** 저장은 사람이 글쇠나 단추를 누른 때만 한다. 발표의 스크립트가 보낸 신호만으로는 하지 않는다. */
  const asked = () => document.activeElement === frame && navigator.userActivation?.isActive !== false;
  function receive(event) {
    const m = event.data; if (event.source !== frame.contentWindow || !m || m.channel !== channel) return;
    const known = typeof m.id === 'string' && /^(\d+|[gn][\w-]+)$/.test(m.id);
    if (m.type === 'hello') clearTimeout(waking); else if (m.type === 'ready') void start(m); else if (m.type === 'palette') { if (!probing) stretch(m.long === true); colors = cleanPalette(m.palette); if (!info) paint(); } else if (m.type === 'deck') { deck = cleanDeck(m.deck); paint(); } else if (m.type === 'held') { held = m.held === true; paint(); } else if (m.type === 'selected') { info = cleanInfo(m.info); paint(); } else if (m.type === 'focus') { if (panel.contains(document.activeElement)) document.activeElement.blur(); } else if (m.type === 'typing') { shell.classList.toggle('typing', !!m.on); paint(); } else if (m.type === 'reset') show(); else if (m.type === 'change' && known) patch(m.id, m.meta, m.css, {}, { merge: m.merge ? `${m.id}:${m.merge}` : '' }); else if (m.type === 'text' && known) {
      // 안쪽에서 따로 고친 글은 이 글에 함께 들어 있다. 두 번 적지 않게 뺀다.
      const inside = new Set(Array.isArray(m.inside) ? m.inside : []), base = edits.map((e) => { if (!inside.has(e.id)) return e; const { html, text, ...rest } = e; return rest; });
      patch(m.id, m.meta, {}, { html: String(m.html), split: m.split === true }, {}, base);
    } else if (m.type === 'add' && tidy(m.edit)?.add) { const made = tidy(m.edit); if (fitting && !made.svg) made.fit = fitting; commit([...grounded(m.also), made], { select: made.id }); } else if (m.type === 'finished' || m.type === 'measured') { waiting.get(m.request)?.(m.sizes); waiting.delete(m.request); } else if (m.type === 'need-image') swapInput.click(); else if (m.type === 'need-text') { const area = panel.querySelector('textarea'); area?.focus(); area?.select(); } else if (m.type === 'save') { if (asked()) void keep(); } else if (m.type === 'key') { if (m.key === 'z') undo(); else if (m.key === 'y') redo(); else if (m.key === 's') { if (asked()) void keep(); } else if (m.key === 'd') tell('copy', { id: newId() }); else if (m.key === 'delete') remove(); }
  }
  function keys(e) {
    if (closed) return; const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase(), field = e.target.closest?.('input:not([type=color]),textarea,select');
    if (mod && key === 's') { e.preventDefault(); void keep(); } else if (mod && !field && (key === 'z' || key === 'y')) { e.preventDefault(); if (key === 'y' || e.shiftKey) redo(); else undo(); } else if (e.key === 'Delete' && !field && info) { e.preventDefault(); remove(); }
    e.stopImmediatePropagation();      // 뒤에 있는 온바탕 화면의 글쇠가 함께 눌리지 않게
  }
  const leaving = (e) => { if (edits !== saved) e.preventDefault(); };
  addEventListener('message', receive); addEventListener('keydown', keys, true); addEventListener('beforeunload', leaving);
  document.body.append(shell); document.body.classList.add('cv-hx-open'); watcher.observe(desk); fit(); paint();
  frame.srcdoc = htmlFileSource(runtimeScript(channel, edits) + source.marked(), { dpr: Math.min(2, devicePixelRatio * scale) });
  // 컴퓨터가 바쁘면 브라우저가 격리된 틀을 열지 못하고 빈 화면으로 멈출 때가 있다. 문서의 첫 신호(hello)가 없으면 다시 붙여 새로 연다.
  const open = (left) => { desk.prepend(frame); waking = setTimeout(() => { if (closed) return; if (left) { frame.remove(); open(left - 1); } else status.textContent = 'HTML을 열지 못했어요. 나갔다가 다시 열어 주세요.'; }, 4000 + html.length / 5000); };
  open(3);
  modes[0].focus({ preventScroll: true });
  return { close: destroy, edits: () => edits };
}
