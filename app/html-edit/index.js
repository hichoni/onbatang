// HTML 고치기(시험판): HTML 로 만든 발표 · 쪽을 열어 화면에서 바로 고르고, 옮기고, 글과 그림과 색을 바꾸고, 다시 HTML 로 저장한다.
// 온바탕 장을 꾸미는 화면과는 따로 도는 모드다. 문서는 격리된 iframe 안에서만 돌고, 여기서는 고친 목록만 다룬다.
// 저장은 saving.js 가, 기능마다 나눈 부분은 tool-….js 가 맡는다. 저마다 app 을 받아 아래 가운데 쓰는 것만 돌려주는 함수다.
// - bar: 위 막대에 놓을 단추들. details(info, many): 고른 것이 있을 때, overview(): 없을 때 오른쪽 칸에 놓을 것들
// - hear: { 메시지이름: (m) => {} } 틀에서 온 메시지. 발표의 스크립트가 흉내 냈을 수 있으니 받은 값은 다시 거른다.
// - keys(e): 글쇠를 맡아서 했으면 참. clip(e): 복사, 잘라내기, 붙여넣기, 파일 놓기 신호를 맡아서 했으면 참. shown(editing): 고치기와 눌러 보기를 바꿀 때
// - before(): 저장할 HTML 을 만들기 전에 마칠 일(약속). 어기면 저장을 멈추고 그 오류의 글을 보인다.
// - step(by): 이전이나 다음으로 갈 장의 원래 번호. 정한 차례가 없으면 undefined, 더 갈 곳이 없으면 지금 장의 번호
// - page(): 위 막대에 적을 쪽 번호. 발표가 알려 준 번호를 그대로 적으면 되면 undefined
import { el, toast } from '../ui.js';
import { HTML_FILE_SANDBOX, htmlFileSource } from '../../src/html-file.js';
import { openSource, tidy, tidyAll } from './source.js';
import { runtimeScript } from './runtime.js';
import { htmlEditSaving } from './saving.js';
import { lookTool } from './tool-look.js';
import { arrangeTool } from './tool-arrange.js';
import { deckTool, editedList } from './tool-deck.js';
import { wordsTool } from './tool-words.js';
import { clipTool } from './tool-clip.js';
import { shapeTool } from './tool-shape.js';
import { pictureTool } from './tool-picture.js';
import { fitTool } from './tool-fit.js';
import { afterFontWindow, fontWindowOpen } from '../../src/font-window.js';

const WIDTH = 1920, PAGE = 1280, HISTORY = 100, IMAGE_MAX = 8 * 1024 * 1024, SELECT_MAX = 300, ADD_MAX = 100, PRESSES = ['mousedown', 'mouseup', 'change', 'focusout'], CLIPS = ['copy', 'cut', 'paste', 'dragover', 'drop'];
const words = (v, max) => (typeof v === 'string' ? v.slice(0, max) : ''), count = (v, other = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : other), hue = (v) => (/^#[\da-f]{6}$/i.test(v) ? v : '');
const known = (id) => typeof id === 'string' && /^(\d+|[gn][\w-]+)$/.test(id), metaOf = (i) => (i.meta && typeof i.meta === 'object' ? i.meta : null), flags = (i, names) => Object.fromEntries(names.map((k) => [k, i[k] === true]));
// 발표 화면에서 온 것은 발표의 스크립트가 흉내 냈을 수 있다. 쓰는 것만 알맞은 모양으로 추린다.
const cleanInfo = (i) => (!known(i?.id) ? null : {
  id: i.id, meta: metaOf(i), tag: words(i.tag, 40), words: words(i.words, 80), plain: words(i.plain, 20000), fontFamily: words(i.fontFamily, 80), align: words(i.align, 20),
  trail: Array.isArray(i.trail) ? i.trail.slice(0, 6) : [], color: hue(i.color), fill: hue(i.fill), stroke: hue(i.stroke), ...flags(i, ['svg', 'text', 'image', 'background', 'shape', 'drawn', 'italic', 'underline', 'roomy']),
  fontSize: count(i.fontSize, 16), fontWeight: count(i.fontWeight, 400), lineHeight: count(i.lineHeight), spacing: count(i.spacing), opacity: count(i.opacity, 1), radius: count(i.radius), rotate: count(i.rotate) });
/** 고른 것 모두. 목록이 이상하면 info 하나로 본다. */
const cleanMany = (list, info) => {
  const brief = (i) => ({ id: i.id, meta: metaOf(i), tag: words(i.tag, 40), ...flags(i, ['text', 'svg', 'image', 'shape', 'whole']) });
  const all = (Array.isArray(list) ? list : []).slice(0, SELECT_MAX).filter((i, n, from) => known(i?.id) && from.findIndex((v) => v?.id === i.id) === n).map(brief);
  return !info ? [] : all.some((i) => i.id === info.id) ? all : [brief(info)];
};
const cleanPalette = (list) => (Array.isArray(list) ? list.filter((c) => c && /^--[\w-]+$/.test(c.name) && hue(c.color)).slice(0, 24) : []);
/** 글쇠의 글자. 한글로 치는 중에는 Ctrl+Z 가 'ㅋ' 으로 올 수 있어 글쇠의 자리로 본다(틀 안의 letter 와 같다). */
const letter = (e) => ((e.ctrlKey || e.metaKey) && /^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : e.key).toLowerCase();
const cleanDeck = (d) => (d && Number.isInteger(d.index) && Number.isInteger(d.total) && d.total > 0 ? { index: d.index, total: d.total } : null);

/**
 * 고치는 화면을 연다. save(html) 은 저장한 뒤 참을 돌려준다(온바탕 보관함). 내려받기는 saving.js 에서 한다.
 * 닫으면 onClose 를 부른다. tries: 예시 발표에서 처음 해 볼 만한 것(오른쪽 칸에 적는다).
 * draft: 지난번에 고치던 목록. 이어서 고치고, 실행 취소 한 번이면 파일을 처음 연 모습이 된다.
 */
export function openHtmlEdit({ html, filename = 'HTML 자료.html', save = null, tries = [], draft = null, onClose = () => {} }) {
  const source = openSource(html), channel = crypto.randomUUID();
  let edits = draft ? tidyAll(draft) : source.edits, past = draft ? [source.edits] : [], future = [], info = null, many = [], deck = null, colors = [], editing = true, long = false, closed = false, scale = 1, waking = 0, lastMerge = '', serial = 0, held = false, fitting = '', begun = false, probing = false, pressing = null, owed = false, anew = false, back = null, opened = 0, trips = 0;
  const fonts = new Map(), waiting = new Map(), watchers = [], opener = document.activeElement;
  const frame = el('iframe', { class: 'cv-hx-frame', title: `HTML 고치기: ${filename}`, sandbox: HTML_FILE_SANDBOX, referrerpolicy: 'no-referrer', allow: 'autoplay' });
  const tell = (type, data = {}) => frame.contentWindow?.postMessage({ channel, type, ...data }, '*');
  const newId = () => `n${Date.now().toString(36)}${(serial++).toString(36)}`;
  const typing = () => shell.classList.contains('typing');

  // ---------- 고친 목록 ----------
  let sent = new Map(), turn = 0;      // 바로 앞에 보낸 목록에 있던 긴 글(그림의 자료) → 번호
  /** 고친 목록을 틀에 보낸다. 큰 그림까지 매번 보내면 끌기가 무거워져, 앞에서 보낸 긴 글은 번호만 보낸다(player.js 의 apply 가 받는다). */
  function push(more) {
    const next = new Map(), brief = (text) => { const n = next.get(text) ?? sent.get(text), fresh = n === undefined; next.set(text, n ?? ++turn); return fresh ? { n: turn, text } : { n }; };
    const list = edits.map((e) => { const out = { ...e }; for (const k of ['html', 'src', 'orig']) if (e[k]?.length > 20000) out[k] = brief(e[k]); return out; }); sent = next; tell('apply', { edits: list, ...more });
  }
  const drop = () => push({ select: null });      // 고른 것을 놓는다
  const show = (select) => { push(select === undefined ? {} : { select }); paint(); };
  const changed = () => watchers.forEach((fn) => fn(edits));
  function commit(next, { merge = '', select } = {}) {
    if (closed || next === edits) return;
    if (!(merge && merge === lastMerge)) { past.push(edits); if (past.length > HISTORY) past.shift(); }
    lastMerge = merge; future = []; edits = next; show(select); changed();
  }
  const undo = () => { if (typing()) { saving.cancel(); return; } if (!past.length) return; future.push(edits); edits = past.pop(); lastMerge = ''; anew = true; show(); changed(); };
  const redo = () => { if (!future.length) return; past.push(edits); edits = future.pop(); lastMerge = ''; anew = true; show(); changed(); };
  /** 목록(base)에서 요소 하나의 고친 내용에 더한 다음 목록. css 값이 '' 이면 그 값은 원래대로 돌린다. 쓸 수 없는 것이면 base 그대로 돌려준다. */
  function put(base, id, meta, css = {}, more = {}) {
    const old = base.find((e) => e.id === id), merged = { ...old?.css };
    css = css && typeof css === 'object' ? css : {}; for (const [key, value] of Object.entries(css)) if (value === '') delete merged[key]; else merged[key] = value;
    const next = tidy({ ...meta, ...old, ...more, id, css: merged }); if (!next) return base;
    if (fitting && !/^(root|all-.+)$/.test(id) && !(many.find((i) => i.id === id) || next).svg && Object.keys(css).length) next.fit = fitting;
    return old ? base.map((e) => (e === old ? next : e)) : [...base, next];
  }
  const patch = (id, meta, css, more, options) => commit(put(edits, id, meta, css, more), options);
  /** 새로 넣은 것이 그 장을 기준으로 자리 잡게 하는 모양을 함께 적는다. */
  const grounded = (base, also) => { const seat = Object.fromEntries([['position', 'relative'], ['isolation', 'isolate']].filter(([k, v]) => also?.css?.[k] === v)); if (!known(also?.id) || !Object.keys(seat).length) return base; const old = base.find((e) => e.id === also.id), next = tidy({ ...metaOf(also), ...old, id: also.id, css: { ...old?.css, ...seat } }); if (!next) return base; return old ? base.map((e) => (e === old ? next : e)) : [...base, next]; };
  /** 새로 넣은 것들을 목록에 더하고 고른다. */
  function add(list, also) {
    const fresh = list.map(tidy).filter((e, n, all) => e?.add && !edits.some((v) => v.id === e.id) && all.findIndex((v) => v?.id === e.id) === n); if (!fresh.length) return;
    for (const e of fresh) if (fitting && !e.svg) e.fit = fitting;
    commit([...also.reduce(grounded, edits), ...fresh], { select: fresh.map((e) => e.id) });
  }
  // 고른 것이 바뀌면 묶이지 않게, 묶는 이름에 고른 번호를 모두 넣는다.
  const mergeOf = (list, merge) => (merge ? `${list.map((i) => i.id)}:${merge}` : '');
  const style = (css, merge = '') => commit(many.reduce((list, i) => put(list, i.id, i.meta, css), edits), { merge: mergeOf(many, merge) });
  /** 고른 것을 지운다. 장의 바탕은 지우지 않는다. 장이 통째로 비는데 장 목록에는 그대로 남는다. */
  const remove = () => (many.some((i) => i.whole) ? toast(`장의 바탕은 지울 수 없어요. ${app.hides?.() ? '이 장을 빼려면 아래 장 목록에서 ⋯를 누르고 숨기기를 골라 주세요.' : '지울 글이나 그림을 하나씩 눌러 골라 주세요.'}`, 5000) : commit(many.reduce((list, { id, meta }) => (list.some((e) => e.id === id && e.add) ? list.filter((e) => e.id !== id && !e.id.startsWith(`${id}-`)) : put(list, id, meta, { display: 'none' })), edits), { select: null }));

  const readImage = async (file) => {
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml|avif)$/.test(file?.type || '')) throw Error('그림 파일(PNG, JPG, WEBP, GIF, SVG)을 골라 주세요.');
    if (file.size > IMAGE_MAX) throw Error('그림은 8MB까지 넣을 수 있어요.');
    return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(Error('그림을 읽지 못했어요.')); r.readAsDataURL(file); });
  };

  // ---------- 칸과 단추 ----------
  const button = (text, onClick, more = {}) => el('button', { type: 'button', class: 'btn', onClick, ...more }, text);
  const field = (label, control) => el('label', { class: 'cv-hx-field' }, el('span', { text: label }), control);
  /** 숫자 칸. 이미 입힌 값은 defaultValue 에도 적어 두어, 적는 중인지 아닌지를 가린다(keys). */
  function number(label, value, set, { min = 0, max = 999, step = 1, unit = '' } = {}) {
    const keep = (v) => { input.value = input.defaultValue = String(v); }, input = el('input', { type: 'number', min, max, step, 'aria-label': label, onChange: () => { if (input.value === '') { input.value = input.defaultValue; return; } const n = Math.min(max, Math.max(min, Number(input.value))); keep(n); set(n); } });
    keep(value); return field(unit ? `${label} (${unit})` : label, input);
  }
  const color = (label, value, set, none) => field(label, el('span', { class: 'cv-hx-color' }, el('input', { type: 'color', value: value || '#ffffff', 'aria-label': label, onInput: (e) => set(e.target.value) }), none ? el('button', { type: 'button', class: 'btn btn-ghost', onClick: none, text: '없음' }) : null));
  const toggle = (text, on, set) => el('button', { type: 'button', class: 'btn', 'aria-pressed': String(!!on), onClick: () => set(!on), text });
  const group = (title, ...body) => el('div', { class: 'cv-hx-group' }, title ? el('h3', { text: title }) : null, ...body);

  // ---------- 나눈 부분들 ----------
  const foot = el('div', { class: 'cv-hx-foot' });      // 무대 아래. 비어 있으면 높이가 없다
  // 저장과 도구가 쓰는 것. put 은 다음 목록을 셈만 하고, commit 이 실행 취소 한 번으로 담는다. style 과 remove 는 고른 것 모두에 한다.
  // 도구를 만드는 때에는 아직 화면이 없다. 화면을 쓰는 일은 돌려준 함수 안에서 한다.
  const app = {
    source, filename, save, fonts, foot, tell, newId, commit, put, patch, style, remove, drop, undo, readImage, toast,
    edits: () => edits, info: () => info, many: () => many, deck: () => deck, long: () => long, editing: () => editing, typing, closed: () => closed,
    repaint: () => paint(), focus: () => frame.focus(), onChange: (fn) => { watchers.push(fn); },
    before: () => Promise.all(gather('before')), letter, button, field, number, color, toggle, group,
  };
  const saving = htmlEditSaving(app); Object.assign(app, { run: saving.run, onSaved: saving.onSaved, onDown: saving.onDown, say: saving.say });
  const tools = [clipTool, lookTool, arrangeTool, deckTool, fitTool, wordsTool, shapeTool, pictureTool].map((t) => t(app));
  const gather = (name, ...args) => tools.flatMap((t) => t[name]?.(...args) || []);
  /** 이전이나 다음으로 갈 장의 원래 번호. 정한 차례가 없으면 undefined */
  const goal = (by) => tools.map((t) => t.step?.(by)).find(Number.isInteger);
  const stepBy = (by) => { const to = goal(by); tell('step', to === undefined ? { by } : { to }); };
  const atEnd = (by) => { const to = goal(by); return !!deck && (to === undefined ? (by < 0 ? deck.index <= 0 : deck.index >= deck.total - 1) : to === deck.index); };

  async function close() { if (await saving.leave()) destroy(); }
  function destroy() { if (closed) return; closed = true; clearTimeout(waking); removeEventListener('message', receive); removeEventListener('keydown', keys, true); removeEventListener('beforeunload', saving.unload); PRESSES.forEach((name) => removeEventListener(name, touched, true)); CLIPS.forEach((name) => removeEventListener(name, clipped, true)); watcher.disconnect(); shell.remove(); behind.forEach((n) => { n.inert = false; }); document.body.classList.remove('cv-hx-open'); if (opener?.isConnected) opener.focus({ preventScroll: true }); onClose(); }

  // ---------- 화면 ----------
  const undoBtn = button('실행 취소', undo), redoBtn = button('다시 실행', redo);
  const place = el('span', { class: 'cv-hx-page', role: 'status' });
  const prev = button('이전 장', () => stepBy(-1)), next = button('다음 장', () => stepBy(1));
  const modes = ['고치기', '눌러 보기'].map((text, i) => el('button', { type: 'button', class: 'cv-seg-btn', title: i ? '발표의 단추와 움직임을 그대로 써 봐요' : '화면의 글과 그림을 골라 고쳐요', onClick: () => { editing = !i; tell('mode', { editing }); gather('shown', editing); paint(); if (i) frame.focus(); } }, text));
  const holdBtn = button('움직임 이어서', () => tell('hold', { on: !held }), { class: 'btn cv-hx-hold', title: '멈춘 발표의 움직임과 소리를 이어서 돌려요. 화면을 누르면 다시 멈춰요.' });
  const status = el('div', { class: 'cv-hx-wait', role: 'status', text: 'HTML을 여는 중이에요…' });
  const desk = el('div', { class: 'cv-hx-desk' }, status);
  const panel = el('aside', { class: 'cv-hx-panel', 'aria-label': '고른 것의 모양' });
  // 화면을 덮은 그림은 어디를 눌러도 골라진다. 화면 바깥의 회색 자리를 누르면 고른 것을 놓는다.
  const shell = el('section', { class: 'cv-hx', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'HTML 고치기', onPointerdown: (e) => { if (info && [shell, desk].includes(e.target)) drop(); } },
    el('header', { class: 'cv-hx-bar' }, el('div', { class: 'cv-hx-tools' }, button('나가기', close), el('b', { class: 'cv-hx-name', text: filename, title: filename }), el('span', { class: 'cv-hx-beta', text: '시험판' }),
      el('div', { class: 'cv-seg', role: 'group', 'aria-label': '화면 쓰는 방법' }, ...modes), holdBtn, undoBtn, redoBtn,
      el('span', { class: 'cv-hx-space' }), prev, place, next, el('span', { class: 'cv-hx-space' }),
      el('div', { class: 'cv-hx-adds' }, ...tools.flatMap((t) => t.bar || [])), ...saving.bar), saving.saveBtn), desk, foot, panel);

  function overview() {
    const out = [group('', el('p', { text: editing ? '화면의 글이나 그림을 눌러 고르세요. 끌면 옮겨지고, 글을 두 번 누르면 바로 고칠 수 있어요.' : '발표의 단추와 움직임을 그대로 쓰고 있어요. 고치려면 위에서 고치기를 눌러 주세요.' }))];
    if (tries.length && editing) out.push(group('이렇게 해 보세요', el('ol', { class: 'cv-hx-tries' }, ...tries.map((text) => el('li', { text })))));
    if (colors.length) out.push(group('전체 색', el('p', { class: 'muted', text: '하나를 바꾸면 그 색을 쓰는 곳이 모두 바뀌어요.' }), el('div', { class: 'cv-hx-swatches' }, ...colors.map((c) => el('input', { type: 'color', value: edits.find((e) => e.id === 'root')?.css[c.name] || c.color, title: c.name.slice(2), 'aria-label': `전체 색 ${c.name.slice(2)}`, onInput: (e) => patch('root', null, { [c.name]: e.target.value }, {}, { merge: `root:${c.name}` }) })))));
    return [...out, ...gather('overview'), ...editedList(app)];
  }
  function paint() {
    undoBtn.disabled = !past.length && !typing(); redoBtn.disabled = !future.length; saving.paint();
    holdBtn.disabled = !editing || !held;
    modes.forEach((b, i) => { const on = editing === !i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    place.textContent = tools.map((t) => t.page?.()).find(Boolean) ?? (deck ? `${deck.index + 1} / ${deck.total}` : ''); prev.disabled = atEnd(-1); next.disabled = atEnd(1);
    const active = panel.contains(document.activeElement) ? document.activeElement : null, picked = many.map((i) => i.id).join(), same = !anew && panel.dataset.for === picked, top = panel.scrollTop;
    // 누르는 사이에 새로 그리면 누르던 단추가 없어지고, 색을 고르거나 글자를 적거나 밀대를 미는 중에 그리면 색 창이 닫히고 커서가 빠진다. 떼거나 그 칸을 떠난 뒤에 그린다.
    if (fontWindowOpen()) { owed = true; afterFontWindow(settle); return; }
    owed = (!anew && !!pressing) || (same && !!active?.matches('input:is([type=color],[type=range],[type=text],[type=search]),textarea')); if (owed) return;
    const at = active ? alike(active).indexOf(active) : -1, kept = same && active?.type === 'number' ? active.closest('.cv-hx-group') : null;
    panel.dataset.for = picked; const groups = info ? gather('details', info, many) : overview(), spot = kept ? groups.findIndex((g) => [...g.querySelectorAll('input')].some((n) => nameOf(n) === nameOf(active))) : -1;
    if (spot < 0) panel.replaceChildren(...groups);
    else { for (const n of [...panel.children]) if (n !== kept) n.remove(); kept.before(...groups.slice(0, spot)); kept.after(...groups.slice(spot + 1)); owed = true; }      // 숫자를 적는 칸이 든 묶음은 두고 나머지만 새로 그린다
    // 초점이 빠지면 다음에 누른 글쇠가 고른 것에 쓰인다(Backspace 면 지워진다). 이름과 차례가 같은 것에 돌려준다.
    if (active && !panel.contains(document.activeElement)) { const all = alike(active); (all[at] || all.at(-1))?.focus({ preventScroll: true }); }
    panel.scrollTop = top;
  }
  const nameOf = (n) => n.getAttribute('aria-label') || n.textContent, alike = (n) => [...panel.querySelectorAll(n.localName)].filter((v) => nameOf(v) === nameOf(n));
  const settle = () => { if (owed && !pressing && !closed) paint(); };
  /** 오른쪽 칸에서 누르고 있는 것(pressing)을 적어 둔다. 펼친 목록과 글꼴 창은 떼어도 열려 있으므로 고르거나 떠날 때까지 둔다. */
  function touched({ type, target, button: key }) {
    if (type === 'mousedown') { anew = false; pressing = !key && panel.contains(target) ? target.closest('select') || target.closest('.fe-fontbox')?.querySelector('select') || target : null; }
    setTimeout(() => {
      if (type === 'mouseup' ? !pressing?.matches('select') : target === pressing && (type === 'change' || (type === 'focusout' && !(target.closest('.fe-fontbox') || target).contains(document.activeElement)))) pressing = null;
      settle();
    });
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
    // 틀의 크기를 바꾼 바로 뒤에는 누른 것이 틀 안으로 가지 않는다. 새 크기로 그려질 때까지 잠깐 기다린다.
    const drawn = () => new Promise((r) => setTimeout(r, 200)); if (long) { await drawn(); return; } probing = true;
    const ask = () => new Promise((resolve) => { const request = crypto.randomUUID(), timer = setTimeout(() => { waiting.delete(request); resolve({}); }, 2000); waiting.set(request, (m) => { clearTimeout(timer); resolve(m); }); tell('measure', { request }); });
    const look = async (w, h) => { Object.assign(frame.style, { width: `${w}px`, height: `${h}px` }); await new Promise((r) => setTimeout(r, 300)); const { sizes } = await ask(); return Array.isArray(sizes) ? sizes.map((v) => count(v)) : []; };
    const full = await look(WIDTH, 1080), shrunk = (list) => { if (list.length !== full.length || !list.length) return false; const r = list.map((v, i) => v / (full[i] || 1)).sort((a, b) => a - b)[list.length >> 1]; return Math.abs(r - 0.8) < 0.03; };
    const w = shrunk(await look(WIDTH * 0.8, 1080)), h = shrunk(await look(WIDTH, 1080 * 0.8));
    fitting = w && h ? 'wh' : w ? 'w' : h ? 'h' : ''; probing = false; if (closed) return; fit(); await drawn();
    // 그림과 글꼴이 와서 길어진 것은 재는 동안에는 믿을 수 없어 흘려보냈다(palette). 원래 크기로 돌아온 지금 다시 묻는다.
    if ((await ask()).long === true) { fitting = ''; stretch(true); await drawn(); } tell('fit', { fit: fitting });
  }
  async function start(m) {
    clearTimeout(waking); stretch(m.long === true); deck = cleanDeck(m.deck); colors = cleanPalette(m.palette); tell('view', { k: scale });
    if (!begun) { begun = true; await probe(); if (closed) return; if (draft) push(); status.hidden = true; } else if (!probing) { info = null; many = []; tell('fit', { fit: fitting }); tell('mode', { editing }); push(); }
    if (back) { if (back.deck) tell('step', { to: back.deck.index }); back = null; status.hidden = true; toast('발표가 다른 쪽으로 넘어가서 화면을 다시 열었어요. 고친 것은 그대로예요.', 5000); }
    paint();
  }

  /** 저장은 사람이 글쇠나 단추를 누른 때만 한다. 발표의 스크립트가 보낸 신호만으로는 하지 않는다. */
  const asked = () => document.activeElement === frame && navigator.userActivation?.isActive !== false;
  const hears = {
    hello: () => { clearTimeout(waking); waking = 0; sent = new Map(); },      // 새로 열린 틀은 앞에서 보낸 것을 모른다
    ready: (m) => void start(m),
    palette: (m) => { if (!probing) stretch(m.long === true); colors = cleanPalette(m.palette); if (!info) paint(); },
    deck: (m) => { deck = cleanDeck(m.deck); paint(); },
    // 고친 요소가 같은 장의 어느 조각까지 그대로 있었는지. 고친 것이 아니라서 실행 취소에 담지 않고 목록에 바로 적는다.
    grown: (m) => { for (const v of Array.isArray(m.list) ? m.list.slice(0, 1000) : []) { const e = edits.find((e) => e.id === v?.id && Number.isInteger(e.scene)), more = e && tidy({ ...e, name: v.name, span: v.span }); if (more?.name) e.name = more.name; else if (more) delete e.name; if (more?.span && more.span[0] <= e.scene && more.span[1] >= e.scene) e.span = more.span; } },
    held: (m) => { held = m.held === true; paint(); },
    selected: (m) => { const old = info?.id; info = cleanInfo(m.info); many = cleanMany(m.many, info); paint(); if (info?.tag === 'iframe' && info.id !== old) toast('다른 화면을 통째로 넣어 둔 곳이라 안쪽은 고칠 수 없어요. 자리와 크기만 바꿀 수 있어요.', 5000); },
    focus: () => { if (panel.contains(document.activeElement)) document.activeElement.blur(); },
    typing: (m) => { shell.classList.toggle('typing', !!m.on); paint(); },
    reset: () => show(),
    change: (m) => { if (known(m.id)) patch(m.id, metaOf(m), m.css, {}, { merge: mergeOf([m], words(m.merge, 40)) }); },
    changes: (m) => {
      if (!Array.isArray(m.list) || m.list.length > SELECT_MAX) return; const list = m.list.filter((i) => known(i?.id));
      commit(list.reduce((next, i) => put(next, i.id, metaOf(i), i.css), edits), { merge: mergeOf(list, words(m.merge, 40)) });
    },
    text: (m) => {
      if (!known(m.id)) return;
      // 안쪽에서 따로 고친 글은 이 글에 함께 들어 있다. 두 번 적지 않게 뺀다.
      const inside = new Set(Array.isArray(m.inside) ? m.inside : []), base = edits.map((e) => { if (!inside.has(e.id)) return e; const { html, text, ...rest } = e; return rest; });
      const next = put(base, m.id, metaOf(m), {}, { html: String(m.html), split: m.split === true }); if (next !== base) commit(next);
    },
    add: (m) => add([m.edit], [m.also]),
    adds: (m) => { if (Array.isArray(m.edits) && m.edits.length <= ADD_MAX) add(m.edits, Array.isArray(m.also) ? m.also.slice(0, ADD_MAX) : []); },
    measured: (m) => { waiting.get(m.request)?.(m); waiting.delete(m.request); },
    'need-text': () => { const area = info?.svg && panel.querySelector('textarea'); if (area) { area.focus(); area.select(); } else toast(`여기에는 고칠 글이 없어요. 글을 새로 쓰려면 위에서 글 넣기를${info?.image ? ', 이 그림을 바꾸려면 그림 바꾸기를' : ''} 눌러 주세요.`, 4000); },
    save: () => { if (asked()) void saving.keep(); },
    key: (m) => { if (m.key === 'z') undo(); else if (m.key === 'y') redo(); else if (m.key === 's') { if (asked()) void saving.keep(); } else if (m.key === 'd') tell('copy', { id: newId() }); else if (m.key === 'delete') remove(); },
  };
  function receive(event) {
    const m = event.data; if (!m || m.channel !== channel || typeof m.type !== 'string') return;
    if (m.type === 'left') { strayed(); return; }      // 이미 떠난 틀이 보낸 것이라 보낸 곳(source)이 비어 있다
    if (event.source !== frame.contentWindow) return;
    for (const hear of [hears, saving.hear, ...tools.map((t) => t.hear)]) if (hear && Object.hasOwn(hear, m.type)) hear[m.type](m);
  }
  function keys(e) {
    if (closed || fontWindowOpen() || (e.target.matches?.('.fe-fontbox > select') && (['Enter', ' ', 'F4'].includes(e.key) || (e.altKey && e.key === 'ArrowDown')))) return;      // 글꼴 창의 글쇠와 글꼴 창을 여는 글쇠
    const mod = e.ctrlKey || e.metaKey, key = letter(e), field = e.target.closest?.('input:not([type=color]),textarea,select');
    // 글을 적는 칸의 Ctrl+Z 는 그 칸의 글을 되돌린다. 목록, 밀대, 이미 입힌 숫자에서는 고친 것을 되돌린다.
    const writing = field && (field.type === 'number' ? field.value !== field.defaultValue : !field.matches('select,[type=checkbox],[type=range]')); anew = false;
    if (e.key === 'Tab' && panel.contains(e.target)) { pressing = panel; setTimeout(() => { pressing = null; settle(); }); }      // 옮겨 갈 칸이 없어지지 않게, 옮긴 뒤에 그린다
    if (tools.some((t) => t.keys?.(e))) e.preventDefault();
    else if (mod && key === 's') { e.preventDefault(); void saving.keep(); } else if (mod && !writing && (key === 'z' || key === 'y')) { e.preventDefault(); if (key === 'y' || e.shiftKey) redo(); else undo(); } else if (e.key === 'Delete' && !field && info && !foot.contains(e.target)) { e.preventDefault(); remove(); }
    else if (mod && key === 'a' && !field) e.preventDefault();      // 편집기의 글자가 파랗게 칠해지지 않게
    else if (e.key === 'Escape' && field && !e.isComposing) { e.preventDefault(); field.blur(); }
    e.stopImmediatePropagation();      // 뒤에 있는 온바탕 화면의 글쇠가 함께 눌리지 않게
  }
  const clipped = (e) => { if (!closed && !fontWindowOpen() && tools.some((t) => t.clip?.(e))) { e.preventDefault(); e.stopImmediatePropagation(); } };
  addEventListener('message', receive); CLIPS.forEach((name) => addEventListener(name, clipped, true)); addEventListener('keydown', keys, true); addEventListener('beforeunload', saving.unload); PRESSES.forEach((name) => addEventListener(name, touched, true));
  const behind = [...document.body.children].filter((n) => n.id !== 'toast' && !n.inert); behind.forEach((n) => { n.inert = true; });      // Tab 으로 뒤에 가려진 화면까지 나가지 않게
  document.body.append(shell); document.body.classList.add('cv-hx-open'); stretch(source.long); watcher.observe(desk); fit(); paint();
  frame.srcdoc = htmlFileSource(runtimeScript(channel, source.edits) + source.marked(), { dpr: Math.min(2, devicePixelRatio * scale) });
  // 컴퓨터가 바쁘면 브라우저가 격리된 틀을 열지 못하고 빈 화면으로 멈출 때가 있다. 문서의 첫 신호(hello)가 없으면 다시 붙여 새로 연다.
  const open = (left) => { desk.prepend(frame); waking = setTimeout(() => { if (closed) return; if (left) { frame.remove(); open(left - 1); } else status.textContent = 'HTML을 열지 못했어요. 나갔다가 다시 열어 주세요.'; }, 4000 + html.length / 5000); };
  /** 틀이 다른 쪽으로 떠났다. 곧 새 신호(hello)가 오면 발표가 스스로 새로 연 것이고, 아니면 고친 목록으로 다시 연다. 열자마자 떠나는 발표를 끝없이 다시 열지는 않는다. */
  function strayed() {
    if (closed || !begun || waking) return; back ||= { deck };
    waking = setTimeout(() => {
      const now = performance.now(); trips = now - opened < 10000 ? trips + 1 : 1; opened = now; status.hidden = false; shell.classList.remove('typing');
      status.textContent = trips > 5 ? '이 HTML은 열리자마자 다른 쪽으로 넘어가서 더 고칠 수 없어요. 고친 것은 저장할 수 있어요.' : 'HTML을 다시 여는 중이에요…';
      if (trips <= 5) { frame.remove(); open(3); }
    }, 1200);
  }
  open(3);
  modes[0].focus({ preventScroll: true });
  return { close: destroy, first: source.edits, edits: () => edits, onChange: app.onChange, onSaved: app.onSaved, say: app.say, spare: saving.spare };
}
