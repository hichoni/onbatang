// 고치는 화면 안(격리된 iframe)에서 도는 부분: 요소 고르기 · 끌어 옮기기 · 크기 · 돌리기 · 화면에서 글 고치기.
// 고친 것은 바깥(index.js)에 알리기만 하고, 바깥이 정한 목록(apply)을 player.js 가 입힌다. 문서 안에 글자로 들어가므로 바깥 것을 쓰지 않는다.
import { installEdits } from './player.js';

function runtime(player, channel) {
  const ATTR = 'data-oe', send = parent.postMessage.bind(parent), post = (type, data = {}) => send({ channel, type, ...data }, '*');
  const metas = new Map();
  post('hello');
  let k = 1, editing = true, selected = null, typing = null, drag = null, serial = 0, lastBox = '', host = null, ui = null;
  const editOf = (id) => player.state.edits.find((e) => e.id === id);
  const cssOf = (id) => editOf(id)?.css || {};
  const isSvg = (n) => n.namespaceURI === 'http://www.w3.org/2000/svg' && n.localName !== 'svg';
  const round = (n) => Math.round(n * 100) / 100;

  // ---------- 무엇을 골랐는지 ----------
  const MEDIA = new Set(['img', 'canvas', 'video', 'image', 'path', 'rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline', 'use', 'hr', 'input', 'button', 'iframe']);
  const seen = (n) => { for (let p = n; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (Number(s.opacity) < 0.03 || s.visibility === 'hidden') return false; } return true; };
  const clear = (c) => /^(transparent|rgba\([^)]*,\s*0\))$/.test(c);
  function painted(n, x, y) {
    if (MEDIA.has(n.localName)) return true;
    for (const t of n.childNodes) if (t.nodeType === 3 && t.data.trim()) { const r = document.createRange(); r.selectNodeContents(t); for (const b of r.getClientRects()) if (x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2) return true; }
    if (isSvg(n)) return n.localName === 'text' || n.localName === 'tspan';
    const s = getComputedStyle(n);
    return !clear(s.backgroundColor) || s.backgroundImage !== 'none' || (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && !clear(s.borderTopColor));
  }
  /** 글자를 쪼갠 조각(span · 한 글자씩)을 누르면 그 조각이 든 글 덩어리를 고른다. */
  function block(n) {
    if (n.localName === 'tspan') { const t = n.closest('text'); return t.querySelectorAll('tspan').length > 1 && n.textContent.trim().length > 1 ? n : t; }
    if (n.closest('svg') && n.localName !== 'svg') return n;
    let at = n;
    while (at.parentElement && at.parentElement !== document.body && !MEDIA.has(at.localName) && /^inline/.test(getComputedStyle(at).display) && !/flex|grid/.test(getComputedStyle(at.parentElement).display) && at.parentElement.textContent.trim().length > at.textContent.trim().length) at = at.parentElement;
    return at;
  }
  function hit(x, y) {
    const list = document.elementsFromPoint(x, y).filter((n) => n !== host && n !== document.documentElement && n !== document.body);
    // 글 옆의 빈 곳(제목 줄의 오른쪽 등)을 눌러도 그 글을 고른다.
    const found = list.find((n) => painted(n, x, y) && seen(n)) || list.find((n) => hasText(n) && seen(n));
    return found ? block(found) : null;
  }
  function idOf(node) {
    let id = node.getAttribute(ATTR);
    if (!id) {
      id = `g${Date.now().toString(36)}${(serial++).toString(36)}`;
      const scene = player.scene(), meta = { path: player.pathOf(node), sig: player.signature(node) };
      if (scene !== null) meta.scene = scene;
      metas.set(id, meta); node.setAttribute(ATTR, id); player.state.nodes.set(id, node);
    }
    return id;
  }
  const hex = (color) => {
    if (!color || clear(color)) return '';
    const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#000'; x.fillStyle = color; x.fillRect(0, 0, 1, 1); return '#' + [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('');
  };
  const hasText = (n) => !!n.textContent.trim() && !['script', 'style', 'svg'].includes(n.localName) && (isSvg(n) ? ['text', 'tspan'].includes(n.localName) : [...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim()) || [...n.querySelectorAll('*')].every((c) => /^inline|^contents$/.test(getComputedStyle(c).display) || c.localName === 'br'));
  function info(node = selected) {
    const s = getComputedStyle(node), trail = [];
    for (let p = node.parentElement; p && p !== document.body && trail.length < 6; p = p.parentElement) trail.push({ tag: p.localName, words: p.textContent.replace(/\s+/g, ' ').trim().slice(0, 24) });
    const svg = isSvg(node), background = s.backgroundImage.match(/^url\(/) ? true : false;
    return { id: idOf(node), meta: metas.get(node.getAttribute(ATTR)) || null, tag: node.localName, svg, words: node.textContent.replace(/\s+/g, ' ').trim().slice(0, 80), trail,
      text: hasText(node), plain: svg ? node.textContent : null, image: ['img', 'image'].includes(node.localName), background,
      shape: svg && !['text', 'tspan', 'g', 'image', 'use'].includes(node.localName), drawn: node.localName === 'canvas',
      color: hex(svg ? s.fill : s.color), fill: svg ? hex(s.fill) : hex(s.backgroundColor), stroke: svg ? hex(s.stroke) : '',
      fontSize: round(parseFloat(s.fontSize)), fontFamily: s.fontFamily.split(',')[0].replace(/["']/g, '').trim(), fontWeight: Number(s.fontWeight), italic: s.fontStyle !== 'normal', underline: /underline/.test(s.textDecorationLine),
      align: s.textAlign, lineHeight: s.lineHeight === 'normal' ? 0 : round(parseFloat(s.lineHeight) / parseFloat(s.fontSize)), spacing: s.letterSpacing === 'normal' ? 0 : round(parseFloat(s.letterSpacing)),
      opacity: round(Number(s.opacity)), radius: round(parseFloat(s.borderTopLeftRadius) || 0), rotate: s.rotate === 'none' ? 0 : round(parseFloat(s.rotate)) };
  }
  function select(node, tell = true) {
    if (typing && typing.node !== node) finish();
    selected = node?.isConnected ? node : null; lastBox = '';
    if (tell) post('selected', { info: selected ? info() : null });
  }

  // ---------- 고친 것 알리기 ----------
  const change = (css, more = {}) => { if (!selected) return; const id = idOf(selected); post('change', { id, meta: metas.get(id) || null, css, ...more }); };
  /** 끄는 동안의 모습. 놓으면 change 로 알려 목록에 남긴다. */
  function preview(css) {
    const id = idOf(selected), list = player.state.edits, old = editOf(id);
    player.apply(old ? list.map((e) => (e === old ? { ...e, css: { ...e.css, ...css } } : e)) : [...list, { id, ...metas.get(id), css }]);
  }
  /** 화면의 점 1px 이 이 요소의 translate 로 얼마인지. 줄이거나 돌린 무대 안에서도 손끝을 따라간다. */
  function basis(node) {
    const old = node.getAttribute('style'), [x, y] = moved(node), rect = () => { const r = node.getBoundingClientRect(); return [r.left, r.top]; };
    const put = (a, b) => { node.style.setProperty('transition', 'none', 'important'); node.style.setProperty('translate', `${a}px ${b}px`, 'important'); return rect(); };
    const o = put(x, y), a = put(x + 100, y), b = put(x, y + 100);
    if (old === null) node.removeAttribute('style'); else node.setAttribute('style', old);
    const m = [(a[0] - o[0]) / 100, (a[1] - o[1]) / 100, (b[0] - o[0]) / 100, (b[1] - o[1]) / 100], d = m[0] * m[3] - m[1] * m[2] || 1;
    return (dx, dy) => [(dx * m[3] - dy * m[2]) / d, (dy * m[0] - dx * m[1]) / d];
  }
  const moved = (node) => { const v = cssOf(node.getAttribute(ATTR)).translate || getComputedStyle(node).translate; const p = v && v !== 'none' ? v.split(/\s+/).map(parseFloat) : [0, 0]; return [p[0] || 0, p[1] || 0]; };
  const loose = (node) => (!isSvg(node) && getComputedStyle(node).display === 'inline' ? { display: 'inline-block' } : {});
  const shift = (from, at) => ({ translate: `${round(from[0] + at[0])}px ${round(from[1] + at[1])}px` });
  function begin(type, e) {
    const node = selected, box = node.getBoundingClientRect(), css = loose(node);
    if (css.display) preview(css);
    const s = getComputedStyle(node);
    drag = { type, node, x: e.clientX, y: e.clientY, box, css, to: basis(node), from: moved(node), live: false,
      w: parseFloat(s.width), h: parseFloat(s.height), scale: Number.parseFloat(s.scale) || 1, rotate: parseFloat(s.rotate) || 0,
      lines: type === 'move' ? guides(node) : null };
  }
  function guides(node) {
    const xs = [innerWidth / 2], ys = [innerHeight / 2];
    for (const n of [...(node.parentElement?.children || [])].slice(0, 40)) {
      if (n === node || n === host) continue; const r = n.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight) continue;
      xs.push(r.left, r.left + r.width / 2, r.right); ys.push(r.top, r.top + r.height / 2, r.bottom);
    }
    return { xs, ys };
  }
  function snap(d, dx, dy, off) {
    const near = 6 / k, out = { x: dx, y: dy, gx: null, gy: null };
    if (off) return out;
    for (const [axis, list, a, size, v] of [['x', d.lines.xs, d.box.left, d.box.width, dx], ['y', d.lines.ys, d.box.top, d.box.height, dy]]) {
      let best = near; for (const line of list) for (const part of [0, 0.5, 1]) { const gap = line - (a + v + size * part); if (Math.abs(gap) < best) { best = Math.abs(gap); out[axis] = v + gap; out['g' + axis] = line; } }
    }
    return out;
  }
  function moveDrag(e) {
    const d = drag, dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.live && Math.hypot(dx, dy) < 3 / k) return;
    d.live = true;
    if (d.type === 'move') { const s = snap(d, e.shiftKey && Math.abs(dy) > Math.abs(dx) ? 0 : dx, e.shiftKey && Math.abs(dx) >= Math.abs(dy) ? 0 : dy, e.altKey); d.next = { ...d.css, ...shift(d.from, d.to(s.x, s.y)) }; line(s.gx, s.gy); } else if (d.type === 'rotate') {
      const cx = d.box.left + d.box.width / 2, cy = d.box.top + d.box.height / 2;
      let a = d.rotate + (Math.atan2(e.clientY - cy, e.clientX - cx) - Math.atan2(d.y - cy, d.x - cx)) * 180 / Math.PI; a = Math.round(((a + 540) % 360) - 180);
      for (const stop of [-180, -90, 0, 90, 180]) if (Math.abs(a - stop) < 4) a = stop;
      d.next = { ...d.css, rotate: `${a}deg` };
    } else {
      // 맞은편을 붙들고 바꾼다: 크기를 먼저 바꾸고, 붙들 곳이 움직인 만큼 되돌린다.
      const west = d.type.includes('w'), north = d.type.includes('n'); let size;
      if (d.type.length === 2) { const r = Math.max(0.05, Math.max((d.box.width + (west ? -dx : dx)) / d.box.width, (d.box.height + (north ? -dy : dy)) / d.box.height)); size = { scale: String(round(d.scale * r * 100) / 100) }; } else if (d.type === 'e') size = { width: `${round(Math.max(8, d.w * (d.box.width + dx) / d.box.width))}px`, 'max-width': 'none', 'flex-shrink': '0' };
      else size = { height: `${round(Math.max(4, d.h * (d.box.height + dy) / d.box.height))}px`, 'max-height': 'none' };
      const base = { ...d.css, ...size, ...shift(d.from, [0, 0]) }; preview(base);
      const now = d.node.getBoundingClientRect();
      d.next = { ...base, ...shift(d.from, d.to((west ? d.box.right - now.right : d.box.left - now.left), (north ? d.box.bottom - now.bottom : d.box.top - now.top))) };
    }
    preview(d.next); frame();
  }
  function endDrag() {
    const d = drag; drag = null; line(null, null);
    if (d?.live && d.next) change(d.next, { label: { move: '옮김', rotate: '돌림' }[d.type] || '크기' });
    else if (d) { if (Object.keys(d.css).length) post('reset'); if (d.pick) select(d.pick); }
  }

  // ---------- 화면에서 글 고치기 ----------
  function type(node) {
    if (!hasText(node) || isSvg(node)) { post('need-text'); return; }
    select(node); idOf(node); player.keep(node);
    typing = { node, before: node.innerHTML, mode: node.getAttribute('contenteditable') };
    node.setAttribute('contenteditable', 'true'); node.focus({ preventScroll: true });
    const r = document.createRange(); r.selectNodeContents(node); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    ui.querySelector('.box').classList.add('typing'); post('typing', { on: true });
  }
  function finish(cancel = false) {
    if (!typing) return;
    const { node, before, mode } = typing; typing = null;
    if (mode === null) node.removeAttribute('contenteditable'); else node.setAttribute('contenteditable', mode);
    ui.querySelector('.box').classList.remove('typing'); getSelection().removeAllRanges(); node.blur();
    if (cancel) node.innerHTML = before;
    else if (node.innerHTML !== before) { const id = idOf(node); post('text', { id, meta: metas.get(id) || null, before, html: node.innerHTML, plain: node.innerText }); }
    post('typing', { on: false });
  }

  // ---------- 새로 넣기 ----------
  /** 지금 보이는 장(화면을 거의 채운 가장 안쪽 칸). 여기에 넣어야 다른 장에 함께 나오지 않는다. */
  function home() {
    let n = (selected && !isSvg(selected) ? selected : document.elementsFromPoint(innerWidth / 2, innerHeight / 2).find((v) => v !== host && seen(v))) || document.body;
    for (; n && n !== document.body; n = n.parentElement) {
      if (n.closest('svg') || MEDIA.has(n.localName)) continue; const r = n.getBoundingClientRect();
      if (r.width >= innerWidth * 0.5 && r.height >= innerHeight * 0.5) return n;
    }
    return document.body;
  }
  function insert({ id, tag, attrs, html, src, css }) {
    const at = home(), scene = player.scene(), edit = { id, add: { tag, attrs, path: player.pathOf(at) }, html, src, css: { position: 'absolute', left: '0px', top: '0px', 'z-index': '50', margin: '0', ...css } };
    if (scene !== null) edit.scene = scene;
    player.apply([...player.state.edits, edit]);
    const node = player.nodeOf(id), r = node.getBoundingClientRect(), p = basis(node)((innerWidth - r.width) / 2 - r.left, (innerHeight - r.height) / 2 - r.top);
    edit.css.left = `${round(p[0])}px`; edit.css.top = `${round(p[1])}px`;
    post('add', { edit: JSON.parse(JSON.stringify(edit)) });
  }
  /** #id 로 적은 모양은 복제한 것에 걸리지 않는다. 원래 것과 달라진 값을 직접 적어 같은 모습으로 만든다. */
  function alike(from, to, css) {
    const olds = [from, ...from.querySelectorAll('*')].slice(0, 300), news = [to, ...to.querySelectorAll('*')];
    olds.forEach((old, i) => {
      if (!news[i] || (i && !old.id && !from.id)) return; const a = getComputedStyle(old), b = getComputedStyle(news[i]), add = {};
      for (const name of a) if (!/^(-webkit-|transform-origin|perspective-origin|inline-size|block-size|(min|max)-(inline|block)|(margin|padding|border|inset)-(inline|block)|animation|transition)/.test(name) && a.getPropertyValue(name) !== b.getPropertyValue(name)) add[name] = a.getPropertyValue(name);
      if (i) for (const [name, value] of Object.entries(add)) news[i].style.setProperty(name, value); else for (const [name, value] of Object.entries(add)) if (!(name in css)) css[name] = value;
    });
  }
  function copy(id) {
    const node = selected; if (!node) return;
    const from = editOf(node.getAttribute(ATTR)), attrs = {}, inner = node.cloneNode(true);
    for (const a of node.attributes) if (![ATTR, 'id', 'contenteditable'].includes(a.name)) attrs[a.name] = a.value;
    for (const n of inner.querySelectorAll('*')) { n.removeAttribute(ATTR); n.removeAttribute('id'); }
    const edit = { id, add: { tag: node.localName, attrs, path: player.pathOf(node.parentElement) }, html: inner.innerHTML, css: { ...from?.css } }, scene = player.scene();
    if (scene !== null) edit.scene = scene;
    player.apply([...player.state.edits, edit]);
    const made = player.nodeOf(id);
    alike(node, made, edit.css); edit.html = made.innerHTML; player.apply([...player.state.edits.filter((v) => v.id !== id), edit]);
    const a = node.getBoundingClientRect(), b = made.getBoundingClientRect();
    if (Math.hypot(a.left - b.left, a.top - b.top) < 12) edit.css.translate = shift(moved(made), basis(made)(24 / k, 24 / k)).translate;
    post('add', { edit: JSON.parse(JSON.stringify(edit)) });
  }

  // ---------- 고른 테두리와 손잡이 ----------
  function build() {
    host = document.createElement('onba-edit-ui'); host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;pointer-events:none!important;display:block!important';
    ui = host.attachShadow({ mode: 'open' });
    ui.innerHTML = `<style>.box,.hover{position:fixed;box-sizing:border-box;pointer-events:none}.box{border:calc(2px*var(--u)) solid #2f7bff}.box.typing{border-style:dashed}.hover{border:calc(1.5px*var(--u)) solid #2f7bff99}
.box i{position:absolute;width:calc(13px*var(--u));height:calc(13px*var(--u));margin:calc(-7px*var(--u));background:#fff;border:calc(2px*var(--u)) solid #2f7bff;border-radius:50%;box-sizing:border-box;pointer-events:auto;touch-action:none}
.box i::after{content:"";position:absolute;inset:calc(-9px*var(--u))}
[data-h=nw]{left:0;top:0;cursor:nwse-resize}[data-h=ne]{left:100%;top:0;cursor:nesw-resize}[data-h=sw]{left:0;top:100%;cursor:nesw-resize}[data-h=se]{left:100%;top:100%;cursor:nwse-resize}
[data-h=e]{left:100%;top:50%;border-radius:calc(4px*var(--u))!important;cursor:ew-resize}[data-h=s]{left:50%;top:100%;border-radius:calc(4px*var(--u))!important;cursor:ns-resize}[data-h=rotate]{left:50%;top:calc(-28px*var(--u));cursor:grab;background:#2f7bff!important}
.typing i{display:none}.gx,.gy{position:fixed;background:#ff3d81}.gx{top:0;bottom:0;width:calc(1.5px*var(--u))}.gy{left:0;right:0;height:calc(1.5px*var(--u))}[hidden]{display:none!important}</style>
<div class="hover" hidden></div><div class="box" hidden>${['nw', 'ne', 'sw', 'se', 'e', 's', 'rotate'].map((h) => `<i data-h="${h}"></i>`).join('')}</div><div class="gx" hidden></div><div class="gy" hidden></div>`;
    document.documentElement.append(host); scaleUi();
    ui.addEventListener('pointerdown', (e) => { const h = e.target.dataset?.h; if (!h || !selected) return; e.preventDefault(); e.stopImmediatePropagation(); begin(h, e); host.setPointerCapture?.(e.pointerId); });
  }
  const scaleUi = () => host?.style.setProperty('--u', String(1 / k));
  const fit = (node, box) => { const r = node.getBoundingClientRect(); Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }); };
  function line(x, y) { const a = ui.querySelector('.gx'), b = ui.querySelector('.gy'); a.hidden = x === null; b.hidden = y === null; if (x !== null) a.style.left = `${x}px`; if (y !== null) b.style.top = `${y}px`; }
  function frame() {
    const box = ui.querySelector('.box'); let node = selected;
    if (node && !node.isConnected) { const again = player.nodeOf(node.getAttribute(ATTR)); if (again?.isConnected) node = selected = again; else { select(null); node = null; } }
    const r = node?.getBoundingClientRect(), show = editing && !!r && (r.width > 0 || r.height > 0);
    if (box.hidden === show) box.hidden = !show;
    if (!show) return;
    const key = `${r.left}|${r.top}|${r.width}|${r.height}`;
    if (key !== lastBox) { lastBox = key; fit(node, box); for (const h of ['e', 's']) box.querySelector(`[data-h=${h}]`).hidden = isSvg(node); }
  }
  const loop = () => { if (!host.isConnected) document.documentElement.append(host); frame(); requestAnimationFrame(loop); };

  // ---------- 누르기 · 글쇠: 발표의 스크립트보다 먼저 받는다 ----------
  const inside = (e) => typing && typing.node.contains(e.target);
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  const ours = (e) => e.composedPath()[0]?.dataset?.h && e.target === host;
  addEventListener('pointerdown', (e) => {
    if (!editing || ours(e)) return;
    if (inside(e)) { e.stopImmediatePropagation(); return; }
    stop(e); if (e.button) return;
    window.focus(); post('focus');       // 누르기를 막아 두어서 글쇠가 이 화면으로 오지 않는다. 직접 옮긴다.
    const node = hit(e.clientX, e.clientY); ui.querySelector('.hover').hidden = true;
    if (typing) finish();
    // 바깥 칸을 고른 채 그 안을 끌면 바깥 칸이 움직이고, 끌지 않고 누르기만 하면 안의 것을 고른다.
    if (selected && node && selected !== node && selected.contains(node)) { begin('move', e); drag.pick = node; return; }
    // 화면을 다 덮은 바탕은 처음 누를 때 끌려가지 않게 하고, 고른 뒤에 끌면 움직인다.
    const r = node?.getBoundingClientRect(), ground = !!r && node !== selected && r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9;
    if (node !== selected) select(node);
    if (node && !ground) begin('move', e);
  }, true);
  addEventListener('pointermove', (e) => {
    if (!editing) return;
    if (drag) { stop(e); moveDrag(e); return; }
    if (inside(e)) { e.stopImmediatePropagation(); return; }
    if (ours(e)) return;
    e.stopImmediatePropagation();
    const node = e.pointerType === 'touch' ? null : hit(e.clientX, e.clientY), hover = ui.querySelector('.hover');
    hover.hidden = !node || node === selected; if (!hover.hidden) fit(node, hover);
  }, true);
  for (const name of ['pointerup', 'pointercancel']) addEventListener(name, (e) => { if (!editing) return; if (!inside(e)) e.stopImmediatePropagation(); if (drag) endDrag(); }, true);
  addEventListener('dblclick', (e) => { if (!editing || inside(e)) return; stop(e); const node = hit(e.clientX, e.clientY); if (node) { select(node); if (['img', 'image'].includes(node.localName)) post('need-image'); else type(node); } }, true);
  for (const name of ['click', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'contextmenu', 'submit', 'dragstart', 'auxclick', 'mouseover', 'mouseenter']) addEventListener(name, (e) => { if (!editing || ours(e)) return; if (inside(e)) { e.stopImmediatePropagation(); return; } if (/^touch|^mouse(over|enter|move)$/.test(name)) e.stopImmediatePropagation(); else stop(e); }, { capture: true, passive: false });
  addEventListener('wheel', (e) => { if (editing) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  addEventListener('keydown', (e) => {
    if (e.__oe) return;
    const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
    if (!editing) return;
    if (typing) { e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); finish(); } else if (mod && key === 's') { e.preventDefault(); finish(); post('save'); } return; }
    if (mod && 'zysd'.includes(key)) { stop(e); post('key', { key: key === 'z' && e.shiftKey ? 'y' : key }); return; }
    if (mod) return;
    stop(e);
    if (!selected) { if (e.key === 'ArrowRight' || e.key === 'PageDown') step(1); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') step(-1); return; }
    const n = e.shiftKey ? 10 : 1, by = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[e.key];
    if (by) { const css = loose(selected), from = moved(selected); change({ ...css, ...shift(from, basis(selected)(...by)) }, { label: '옮김', merge: 'nudge' }); } else if (e.key === 'Delete' || e.key === 'Backspace') post('key', { key: 'delete' });
    else if (e.key === 'Enter') type(selected); else if (e.key === 'Escape') select(null);
  }, true);
  for (const name of ['keyup', 'keypress', 'beforeinput', 'input', 'paste', 'copy', 'cut']) addEventListener(name, (e) => {
    if (!editing || e.__oe) return; e.stopImmediatePropagation();
    if (name === 'paste' && typing) { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') || ''); }
  }, true);
  addEventListener('blur', () => { if (drag) endDrag(); });

  // ---------- 장 넘기기 ----------
  const deck = () => { try { const s = window.onbatangPresentation?.getState?.(); return Number.isInteger(s?.index) && Number.isInteger(s?.total) ? { index: s.index, total: s.total } : null; } catch { return null; } };
  const tellDeck = () => post('deck', { deck: deck() });
  function step(by, to = null) {
    if (typing) finish(); select(null);
    const d = deck();
    try {
      if (d && window.onbatangPresentation.go) window.onbatangPresentation.go(Math.max(0, Math.min(d.total - 1, to ?? d.index + by)));
      else if (window.Reveal?.next) { if (by > 0) window.Reveal.next(); else window.Reveal.prev(); } else {
        const key = by > 0 ? 'ArrowRight' : 'ArrowLeft';
        for (const name of ['keydown', 'keyup']) { const e = new KeyboardEvent(name, { key, code: key, keyCode: by > 0 ? 39 : 37, which: by > 0 ? 39 : 37, bubbles: true, cancelable: true }); e.__oe = true; (document.activeElement || document.body).dispatchEvent(e); }
      }
    } catch (error) { console.warn(error); }
    setTimeout(tellDeck, 60);
  }
  addEventListener('onbatang:change', tellDeck);
  /** 문서가 :root 에 적어 둔 색 이름들. 하나를 바꾸면 그 색을 쓰는 곳이 모두 바뀐다. */
  function palette() {
    const found = new Map(), root = getComputedStyle(document.documentElement);
    for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch { continue; } if (sheet.ownerNode?.id === 'onba-html-edits') continue; for (const r of rules) if (r.selectorText && /(^|,)\s*(:root|html)\s*(,|$)/.test(r.selectorText)) for (const name of r.style) if (name.startsWith('--')) found.set(name, 1); }
    const out = []; for (const name of found.keys()) { const v = root.getPropertyValue(name).trim(); if (/^(#[\da-f]{3,8}|rgba?\(|hsla?\(|oklch\()/i.test(v) && CSS.supports('color', v)) out.push({ name, color: hex(v) || '#ffffff' }); if (out.length >= 24) break; }
    return out;
  }

  addEventListener('message', (e) => {
    const m = e.data; if (e.source !== parent || m?.channel !== channel) return;
    if (m.type === 'apply') { player.apply(m.edits); lastBox = ''; if (m.select !== undefined) select(m.select ? player.nodeOf(m.select) : null, false); if (selected && !selected.isConnected) select(null); post('selected', { info: selected ? info() : null }); } else if (m.type === 'view') { k = m.k; scaleUi(); lastBox = ''; } else if (m.type === 'mode') { if (typing) finish(); editing = m.editing; if (!editing) select(null); ui.querySelector('.hover').hidden = true; reach.disabled = !editing; } else if (m.type === 'parent') { if (selected?.parentElement && selected.parentElement !== document.body) select(selected.parentElement); } else if (m.type === 'type') { if (selected) type(selected); } else if (m.type === 'finish') { finish(); post('finished', { request: m.request }); } else if (m.type === 'insert') insert(m); else if (m.type === 'copy') copy(m.id); else if (m.type === 'step') step(m.by, m.to); else if (m.type === 'font') { if (![...document.querySelectorAll('style[data-onba-html-font]')].some((n) => n.dataset.onbaHtmlFont === m.id)) { const s = document.createElement('style'); s.dataset.onbaHtmlFont = m.id; s.textContent = m.css; document.head.append(s); } }
  });
  // 발표에는 누를 수 없게 해 둔 글과 그림이 많다. 고치는 동안에는 모두 고를 수 있게 한다.
  let reach = null;
  const ready = () => {
    if (host) return;
    reach = document.createElement('style'); reach.textContent = '*{pointer-events:auto!important;user-select:auto!important}'; document.head.append(reach);
    build(); loop(); // 장으로 넘기지 않고 아래로 길게 내려가는 문서인지. 글꼴과 그림이 다 온 뒤에 한 번 더 본다.
    const long = () => !deck() && document.documentElement.scrollHeight > innerHeight * 1.2;
    post('ready', { deck: deck(), palette: palette(), long: long() });
    addEventListener('load', () => { tellDeck(); post('palette', { palette: palette(), long: long() }); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true }); else ready();
}

/** 고치는 화면의 문서 앞에 넣는 스크립트 */
export const runtimeScript = (channel, edits) => `<script>(${runtime.toString()})((${installEdits.toString()})(${JSON.stringify(edits).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')},true),${JSON.stringify(channel)});</script>`;
