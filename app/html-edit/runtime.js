// 고치는 화면 안(격리된 iframe)에서 도는 부분: 요소 고르기 · 끌어 옮기기 · 크기 · 돌리기 · 화면에서 글 고치기.
// 고친 것은 바깥(index.js)에 알리기만 하고, 바깥이 정한 목록(apply)을 player.js 가 입힌다. 문서 안에 글자로 들어가므로 바깥 것을 쓰지 않는다.
//
// 기능마다 나눈 부분(in-….js)은 kit 을 받아 { hear, key, press, clip, draw } 를 돌려주는 함수다. 이것도 글자로 들어가므로 파일 바깥의 것을 쓰지 않는다.
// - hear: { 메시지이름: (m) => {} }. key(e, mod, key) 와 press(e), clip(복사, 잘라내기, 붙여넣기 신호) 는 맡아서 했으면 참을 돌려준다. draw() 는 화면을 그릴 때마다 돈다.
// - 발표가 화면을 통째로 새로 쓰면(document.open) 처음부터 다시 부른다. 창에 건 듣기는 이 함수 안에서 걸면 된다.
import { installEdits } from './player.js';
import { htmlEditArrange } from './in-arrange.js';
import { htmlEditDeck } from './in-deck.js';
import { htmlEditWords } from './in-words.js';
import { htmlEditClip } from './in-clip.js';
import { htmlEditShape } from './in-shape.js';
import { htmlEditPicture } from './in-picture.js';
import { htmlEditFit } from './in-fit.js';

function htmlEditRuntime(player, channel, parts = []) {
  const ATTR = 'data-oe', AWAY = 'data-oe-away', OFF = 'data-oe-off', HOLD = 'data-oe-hold', READY = 'data-oe-ready', SHAPE = 'data-onba-shape', send = parent.postMessage.bind(parent), post = (type, data = {}) => send({ channel, type, ...data }, '*');
  const metas = new Map();
  post('hello'); player.show(false);
  let k = 1, editing = true, chosen = [], selected = null, typing = null, drag = null, serial = 0, lastBox = null, host = null, ui = null, fit = '', made = [];

  // ---------- 고치는 동안 발표의 시간을 멈춘다 ----------
  // 화면을 누르면 발표의 시계 · 차례 넘기기 · 소리가 멈추고, 장을 넘기거나 '움직임 이어서'를 누르면 멈춘 곳부터 다시 흐른다.
  // 그러지 않으면 1초마다 장을 다시 그리는 발표에서 고르던 것이 사라지고, 저절로 넘어가는 발표에서 엉뚱한 장을 고치게 된다.
  const later = setTimeout.bind(window), nextFrame = requestAnimationFrame.bind(window), clock = performance.now.bind(performance), today = Date.now.bind(Date);
  const frames = new Map(), timers = new Map(), sounds = new Set(), players = new Set(), studios = new Set(); let frozen = false, held = false, lost = 0, since = 0;
  const behind = () => lost + (frozen ? clock() - since : 0);
  const arm = (id, t) => { t.due = clock() + t.left; t.real = later(() => { timers.delete(id); t.fn(); }, t.left); };
  (() => {
    const stopTimer = clearTimeout.bind(window), every = setInterval.bind(window), stopFrame = cancelAnimationFrame.bind(window), play = HTMLMediaElement.prototype.play; let next = 1e6;
    window.setTimeout = (fn, ms, ...rest) => { const id = next++, t = { fn: typeof fn === 'function' ? () => fn.apply(window, rest) : () => (0, eval)(String(fn)), left: Math.max(0, Number(ms) || 0) }; timers.set(id, t); if (!frozen) arm(id, t); return id; };
    window.setInterval = (fn, ms, ...rest) => (typeof fn !== 'function' ? every(fn, ms) : every(() => { if (!frozen) fn.apply(window, rest); }, ms));
    window.clearTimeout = window.clearInterval = (id) => { const t = timers.get(id); if (t) { stopTimer(t.real); timers.delete(id); } else stopTimer(id); };
    window.requestAnimationFrame = (fn) => { const id = nextFrame((time) => { if (frozen) frames.set(id, fn); else fn(time - lost); }); return id; };
    window.cancelAnimationFrame = (id) => { frames.delete(id); stopFrame(id); };
    performance.now = () => clock() - behind(); Date.now = () => Math.round(today() - behind());
    HTMLMediaElement.prototype.play = function () { players.add(this); if (frozen && !this.muted) { sounds.add(this); return Promise.resolve(); } return play.call(this); };
    for (const name of ['AudioContext', 'webkitAudioContext']) if (window[name]) window[name] = new Proxy(window[name], { construct(target, args) { const made = new target(...args); studios.add(made); if (frozen) made.suspend(); return made; } });
    freeze.stop = stopTimer;
  })();
  function freeze(on) {
    if (on === frozen) return;
    if (on) {
      since = clock(); frozen = true; for (const t of timers.values()) { freeze.stop(t.real); t.left = Math.max(0, t.due - clock()); }
      for (const m of new Set([...players, ...document.querySelectorAll('audio,video')])) if (!m.paused && !m.ended) { sounds.add(m); m.pause(); }
      for (const c of studios) if (c.state === 'running') c.suspend();
    } else {
      lost += clock() - since; frozen = false; for (const [id, t] of timers) arm(id, t);
      for (const [id, fn] of [...frames]) nextFrame((time) => { if (frames.delete(id)) fn(time - lost); });
      for (const m of sounds) m.play().catch(() => {}); sounds.clear(); for (const c of studios) if (c.state === 'suspended') c.resume();
    }
  }
  const pace = () => freeze(!!(typing || drag || (held && editing)));
  const hold = (on) => { if (held !== on) { held = on; post('held', { held }); } pace(); };
  const editOf = (id) => player.state.edits.find((e) => e.id === id);
  const cssOf = (id) => editOf(id)?.css || {};
  const LENT = 'data-onba-lent', OWN = `*:not([${LENT}],[${LENT}] *,[${OFF}],[${OFF}] *,script)`, lends = (value) => /url\(["']?#/.test(value);      // 같은 문서의 다른 것을 이름으로 빌려 쓰는 값인지
  const isSvg = (n) => n.namespaceURI === 'http://www.w3.org/2000/svg' && n.localName !== 'svg';
  const round = (n) => Math.round(n * 100) / 100;

  // ---------- 무엇을 골랐는지 ----------
  const MEDIA = new Set(['img', 'canvas', 'video', 'image', 'path', 'rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline', 'use', 'hr', 'input', 'button', 'iframe']);
  const seen = (n) => { for (let p = n; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (Number(s.opacity) < 0.03 || s.visibility === 'hidden') return false; } return true; };
  const clear = (c) => /^(transparent|rgba\([^)]*,\s*0\))$/.test(c);
  /** 그 자리에 그림이나 이 요소의 글자가 있는지. 칸의 바탕과 테두리는 치지 않는다. */
  function solid(n, x, y) {
    if (MEDIA.has(n.localName)) return true;
    for (const t of n.childNodes) if (t.nodeType === 3 && t.data.trim()) { const r = document.createRange(); r.selectNodeContents(t); for (const b of r.getClientRects()) if (x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2) return true; }
    return false;
  }
  function painted(n, x, y) {
    if (solid(n, x, y)) return true;
    if (isSvg(n)) return n.localName === 'text' || n.localName === 'tspan';
    const s = getComputedStyle(n);
    return !clear(s.backgroundColor) || s.backgroundImage !== 'none' || (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && !clear(s.borderTopColor));
  }
  /**
   * 통째로 고르는 벡터 그림: 넣은 도형, 그리고 아이콘처럼 창의 30%가 안 되고 안에 글이나 사진이 없는 그림. 아니면 null.
   * 두 번 눌러 안의 조각을 골라 둔 동안에는 그 그림의 조각을 하나씩 고른다.
   */
  function unit(n) {
    let svg = n.closest('svg'); while (svg && svg.parentElement?.namespaceURI === svg.namespaceURI) svg = svg.parentElement.closest('svg'); if (!svg) return null;
    if (!svg.hasAttribute(SHAPE)) { const r = svg.getBoundingClientRect(); if (r.width * r.height >= innerWidth * innerHeight * 0.3 || svg.querySelector('text,image,foreignObject')) return null; }
    return n !== svg && chosen.some((v) => v !== svg && svg.contains(v)) ? null : svg;
  }
  /** 작은 벡터 그림의 빈틈. 선으로 그린 아이콘은 선을 딱 누르기 어렵다. */
  const hollow = (n) => { if (n.localName !== 'svg' || painted(n) || !unit(n)) return false; const r = n.getBoundingClientRect(); return r.width * r.height < innerWidth * innerHeight * 0.05 && seen(n); };
  /** 배지나 단추처럼 색이나 테두리가 있는 작은 칸. 한 글자씩 쪼갠 조각과, 바탕을 글자 모양으로 오린 것은 치지 않는다. */
  const chip = (n) => /^inline-/.test(getComputedStyle(n).display) && (n.localName === 'a' || n.textContent.trim().length > 1) && painted(n) && getComputedStyle(n).backgroundClip !== 'text';
  /** 글자를 쪼갠 조각(span, 한 글자씩)을 누르면 그 조각이 든 글 덩어리를 고른다. 그 칸에 다른 덩어리나 배지, 단추가 함께 있으면 올라가지 않는다. */
  function block(n) {
    if (n.localName === 'tspan') { const t = n.closest('text'); return t.querySelectorAll('tspan').length > 1 && n.textContent.trim().length > 1 ? n : t; }
    const whole = unit(n); if (whole) return whole;
    if (n.closest('svg') && n.localName !== 'svg') return n;
    let at = n;
    while (at.parentElement && at.parentElement !== document.body && !MEDIA.has(at.localName) && /^inline/.test(getComputedStyle(at).display) && !/flex|grid/.test(getComputedStyle(at.parentElement).display) && at.parentElement.textContent.trim().length > at.textContent.trim().length && (written(at.parentElement) || worded(at.parentElement))) at = at.parentElement;
    return at;
  }
  /** inert 로 막아 둔 층은 누르기와 글 고치기에서 통째로 빠진다. 고치는 동안에만 풀고, 장을 넘기거나 눌러 볼 때 돌려놓는다. */
  const shut = new Set(), open = () => { for (const n of document.querySelectorAll('body [inert]')) { shut.add(n); n.removeAttribute('inert'); } }, close = () => { for (const n of shut) n.setAttribute('inert', ''); shut.clear(); };
  /** 넣은 선은 가늘어서, 글이나 그림이 없는 자리를 조금 빗나가게 눌러도 고른다. */
  const THIN = ['line', 'dash'].map((v) => `[${SHAPE}="${v}"]`).join();
  function slim(list, x, y) {
    if (!document.querySelector(THIN)) return null; const top = list.find((n) => painted(n, x, y) && seen(n)), far = 7 / k; if (top && !wide(top) && (solid(top, x, y) || top.matches(THIN))) return null;
    for (const [a, b] of [[0, -far], [0, far], [-far, 0], [far, 0]]) { const n = document.elementsFromPoint(x + a, y + b).find((v) => v !== host)?.closest(THIN); if (n && seen(n)) return n; }
    return null;
  }
  /** 누른 자리가 이 글의 줄에서 가운데로부터 얼마나 떨어졌는지(0 가운데, 0.5 끝). 글자 위가 아니면 1 */
  function rim(n, x, y) { for (const t of n.childNodes) if (t.nodeType === 3 && t.data.trim()) { const r = document.createRange(); r.selectNodeContents(t); for (const b of r.getClientRects()) if (x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2) return Math.abs(y - (b.top + b.bottom) / 2) / b.height; } return 1; }
  /** 큰 글의 위아래 빈 자리를 눌렀는데 그 밑에 다른 글이 있는지. 사파리에서는 큰 제목의 빈 자리가 바로 위의 작은 글을 덮는다. */
  function airy(list, n, x, y) {
    const at = rim(n, x, y); if (at < 0.41 || at === 1 || !clear(getComputedStyle(n).backgroundColor)) return false;
    const low = list.slice(list.indexOf(n) + 1).find((v) => painted(v, x, y) && seen(v)); return !!low && !low.contains(n) && rim(low, x, y) < at;
  }
  function hit(x, y) {
    open();
    const list = document.elementsFromPoint(x, y).filter((n) => n !== host && n !== document.documentElement && n !== document.body);
    // 글 옆의 빈 곳(제목 줄의 오른쪽 등)을 눌러도 그 글을 고른다.
    // 화면을 통째로 덮은 비치는 무늬나 막은 지나쳐 그 밑의 것을 고른다. 밑에 아무것도 없을 때만 그 막을 고른다.
    // 작은 벡터 그림의 빈틈을 누르면 뒤의 칸보다 그 그림을 고른다. 빈틈으로 보이는 글이나 그림은 그것을 고른다.
    const line = slim(list, x, y); if (line) return line; let cover = null, gap = null, under = null;
    for (const n of list) {
      if (hollow(n)) { gap ||= n; continue; }
      if (!painted(n, x, y) || !seen(n) || airy(list, n, x, y)) continue;
      if (gap && (wide(n) || !solid(n, x, y))) return gap;
      if (!wide(n)) { const bare = floor(n); return block(nearby(list, x, y, n, bare).find((v) => bare || (n.contains(v) && (cell(v) || among(v, x, y)))) || n); }
      if (n === selected) { cover = under = n; break; } if (sheer(n, x, y)) { cover ||= n; continue; }
      if (!cover || ['img', 'image', 'video'].includes(n.localName)) cover = n; under = n; break;
    }
    const found = gap || nearby(list, x, y, under, true)[0] || cover || list.find((n) => hasText(n) && seen(n));
    return found ? block(found) : null;
  }
  /**
   * 누른 자리 옆의 글들. 그 자리에 놓인 것(list) 가운데 바탕(under)보다 위에 있고 같은 줄인 글이고, 가까운 것이 먼저다. 줄이 붙은 글은 두 줄의 칸이 겹칠 때가 많다.
   * edge 면 글의 가장자리를 조금 빗나가게 눌러 글의 칸 밖으로 나온 것도 본다.
   */
  function nearby(list, x, y, under, edge) {
    const far = 8 / k, all = new Map(); for (const n of under ? list.slice(0, list.indexOf(under)) : list) if (!painted(n, x, y) && !wide(n) && (cell(n) || level(n, y)) && seen(n)) all.set(n, cell(n) ? 0 : off(n, x, y));
    if (edge) for (const [a, b] of [[0, -far], [0, far], [-far, 0], [far, 0]]) for (const n of document.elementsFromPoint(x + a, y + b)) {
      if (n === under) break; if (n === host || wide(n) || !seen(n)) continue;
      if (!all.has(n) && !isSvg(n) && hasText(n) && !painted(n, x, y) && off(n, x, y) <= far) all.set(n, off(n, x, y)); if (painted(n, x + a, y + b)) break;
    }
    return [...all].sort((a, b) => a[1] - b[1]).map(([n]) => n);
  }
  const wide = (n) => { const r = n.getBoundingClientRect(); return r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9; };
  /** 장의 바탕인지. 여기를 끌면 바탕이 움직이지 않고 네모로 여러 개를 고른다. 화면보다 좁은 무대(4:3)와 아래로 긴 쪽의 구역도 바탕이다. */
  function floor(n) {
    if (wide(n)) return true; if (hasText(n)) return false; const r = n.getBoundingClientRect(), w = r.width / innerWidth, h = r.height / innerHeight;
    return (w >= 0.9 && h >= 0.7) || (h >= 0.9 && w >= 0.7) || (w >= 0.9 && h >= 0.5 && !MEDIA.has(n.localName) && long());
  }
  /** 글이 적힌 자리를 모두 감싼 네모 */
  const lines = (n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); };
  /** 글이 적힌 네모에서 (x, y)까지의 거리. 안이면 0 이다. */
  const off = (n, x, y) => { const r = lines(n); return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); };
  /** 글과 같은 줄인지(level), 글이 적힌 네모 안인지(among). 줄과 줄 사이도 그 글로 본다. */
  const level = (n, y) => { if (!hasText(n)) return false; const r = lines(n); return y >= r.top - 4 && y <= r.bottom + 4; }, among = (n, x, y) => { const r = lines(n); return level(n, y) && x >= r.left - 4 && x <= r.right + 4; };
  /** 아직 글이 없는 표 칸, 목록 줄, 문단. 여기에도 글을 쓸 수 있다. */
  const blank = (n) => /^(td|th|li|p|h[1-6])$/.test(n.localName) && !n.textContent.trim() && !n.querySelector('img,svg,canvas,video,audio,iframe,input,button,hr');
  /** 어디를 눌러도 그 칸을 고르는 것: 글이 바로 든 표 칸과, 글을 쓸 빈 칸 */
  const cell = (n) => blank(n) || (/^t[dh]$/.test(n.localName) && hasText(n));
  /** 장의 것을 통째로 담은 칸인지. 지우면 그 장이 비고, 복제하면 다른 장까지 덮는다. 화면을 덮은 그림이나 무늬, 넣은 것을 크게 키운 것은 아니다. */
  const whole = (n) => !n.closest(`[${ATTR}^="n"]`) && (long() ? n.getBoundingClientRect().height >= document.documentElement.scrollHeight * 0.8 : floor(n)) && (/^(section|article|main)$/.test(n.localName) ? n.childElementCount > 0 : !!(n.innerText ?? n.textContent).trim());
  /** 이 요소가 놓인 장의 네모. 하나만 맞출 때와 맞춤선의 기준이다. 아래로 긴 쪽에서는 화면 너비를 채운 구역을 본다. */
  function room(node) {
    for (let n = node.parentElement; n && n !== document.body; n = n.parentElement) if (!isSvg(n) && (long() ? n.getBoundingClientRect().width >= innerWidth * 0.9 : floor(n))) return n.getBoundingClientRect();
    return new DOMRect(0, 0, innerWidth, innerHeight);
  }
  /** 그 자리에 겹친 것들(위에서부터). 화면을 덮은 것은 맨 뒤에 둔다. */
  function layers(x, y) {
    open(); const all = [...new Set(document.elementsFromPoint(x, y).filter((n) => n !== host && n !== document.documentElement && n !== document.body && painted(n, x, y) && seen(n)).map(block))];
    return [...all.filter((n) => !wide(n)), ...all.filter(wide)];
  }
  /** 발표가 원래 누를 수 없게 해 둔 것인지. 고치는 동안 걸어 둔 규칙을 잠깐 끄고 읽는다. */
  const idle = new WeakMap(), passive = (n) => { if (!idle.has(n)) { reach.disabled = true; idle.set(n, getComputedStyle(n).pointerEvents === 'none'); reach.disabled = !editing; } return idle.get(n); };
  let pen = null; const sheetOf = () => (pen ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })), dot = () => [...pen.getImageData(0, 0, 1, 1).data];
  /** 그림에서 그 자리의 점([빨강, 초록, 파랑, 진하기]). 그림이 없는 자리면 빈 목록, 읽을 수 없는 그림(다른 곳의 주소)이면 null */
  function dotOf(n, x, y) {
    const s = getComputedStyle(n), r = n.getBoundingClientRect(), iw = n.naturalWidth ?? n.videoWidth ?? n.width, ih = n.naturalHeight ?? n.videoHeight ?? n.height; if (!iw || !ih) return [];
    const sx = r.width / iw, sy = r.height / ih, z = s.objectFit === 'cover' ? Math.max(sx, sy) : ['contain', 'scale-down'].includes(s.objectFit) ? Math.min(sx, sy) : 0, zx = z || sx, zy = z || sy;
    const px = (x - r.left - (r.width - iw * zx) / 2) / zx, py = (y - r.top - (r.height - ih * zy) / 2) / zy; if (px < 0 || py < 0 || px >= iw || py >= ih) return [];
    try { sheetOf().clearRect(0, 0, 1, 1); pen.drawImage(n, Math.floor(px), Math.floor(py), 1, 1, 0, 0, 1, 1); return dot(); } catch { pen = null; return null; }      // 다른 곳의 그림을 한 번 그리면 이 판은 더 읽을 수 없다
  }
  /** 밑이 비쳐 보이는 막인지 */
  function sheer(n, x, y) {
    const s = getComputedStyle(n); if (Number(s.opacity) < 0.95 || s.mixBlendMode !== 'normal' || s.maskImage !== 'none') return true;
    if (n.localName === 'img') { const v = dotOf(n, x, y); return !!v && !(v[3] >= 200); }      // 누른 자리의 점이 비치는지 직접 본다. 읽을 수 없으면 막힌 것으로 본다
    if (MEDIA.has(n.localName) || isSvg(n)) return n.localName !== 'video' && passive(n);
    const alpha = /^rgba\(.*,\s*([\d.]+)\)$/.exec(s.backgroundColor); if (!alpha || Number(alpha[1]) > 0.95) return clear(s.backgroundColor) && passive(n);
    return s.backgroundImage === 'none' || /transparent|rgba\(/.test(s.backgroundImage) || passive(n);
  }
  function idOf(node) {
    let id = node.getAttribute(ATTR);
    if (!id) { id = `g${Date.now().toString(36)}${(serial++).toString(36)}`; metas.set(id, player.describe(node, id)); node.setAttribute(ATTR, id); player.state.nodes.set(id, node); } else if (!metas.has(id) && !/^n/.test(id)) metas.set(id, player.describe(node, id));
    return id;
  }
  /** 고르고 있는 사이에 글이 저절로 바뀌는 요소(시계, 카운터)는 글이 달라도 같은 것으로 찾게 표시한다. */
  function metaOf(id) {
    const meta = metas.get(id); if (!meta) return null; const node = player.nodeOf(id);
    if (node && !editOf(id) && !meta.live && player.signature(node) !== meta.sig && player.scene() === (meta.scene ?? null)) meta.live = true;
    return meta;
  }
  /** 색 글자를 [빨강, 초록, 파랑, 진하기]로 읽는다. */
  const rgba = (color) => { const x = sheetOf(); x.clearRect(0, 0, 1, 1); x.fillStyle = '#000'; x.fillStyle = color; x.fillRect(0, 0, 1, 1); return dot(); };
  const hex = (color) => (!color || clear(color) || !CSS.supports('color', color) ? '' : '#' + rgba(color).slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join(''));
  const written = (n) => [...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim());
  // 배지나 단추만 늘어놓은 줄은 글이 아니다. 그 줄의 글로 고치면 배지와 단추가 사라진다.
  const hasText = (n) => !!n.textContent.trim() && !['script', 'style', 'svg'].includes(n.localName) && (isSvg(n) ? ['text', 'tspan'].includes(n.localName) : written(n) || ((/^h[1-6]$/.test(n.localName) || ![...n.children].some(chip)) && [...n.querySelectorAll('*')].every((c) => /^inline|^contents$|^none$/.test(getComputedStyle(c).display) || c.localName === 'br')));
  /** 여러 요소를 한꺼번에 볼 때(pieces) 같은 칸의 답을 거듭 구하지 않게 적어 둔다. */
  let answers = null; const worded = (n) => { if (!answers) return hasText(n); if (!answers.has(n)) answers.set(n, hasText(n)); return answers.get(n); };
  const rowsOf = (node) => (node.localName === 'text' ? [...node.children].filter((c) => c.localName === 'tspan') : []);
  const brief = (node) => { const svg = isSvg(node), id = idOf(node); return { id, meta: metaOf(id), tag: node.localName, svg, text: hasText(node), image: ['img', 'image'].includes(node.localName), shape: svg && !['text', 'tspan', 'g', 'image', 'use'].includes(node.localName), whole: whole(node) }; };
  /** 고른 것을 알아보게 보여 줄 글. 칸과 칸 사이를 띄우고, 긴 칸은 앞부분만 읽는다. */
  function glance(node) {
    if (isSvg(node) || node.localName === 'svg' || hasText(node)) return player.say(node); let out = '';
    for (const c of node.childNodes) { if (out.length > 200) break; if (c.nodeType === 3) out += c.data; else if (c.nodeType === 1 && !c.hasAttribute(OFF) && !apart(c) && !['script', 'style', 'template', 'noscript'].includes(c.localName)) out += ` ${glance(c)} `; }
    return out;
  }
  function info(node = selected) {
    const s = getComputedStyle(node), trail = [];
    for (let p = node.parentElement; p && p !== document.body && trail.length < 6; p = p.parentElement) trail.push({ tag: p.localName, words: p.textContent.replace(/\s+/g, ' ').trim().slice(0, 24) });
    const svg = isSvg(node), background = s.backgroundImage.match(/^url\(/) ? true : false;
    return { ...brief(node), roomy: !svg && roomy(node), words: glance(node).replace(/\s+/g, ' ').trim().slice(0, 80), trail,
      plain: svg ? (rowsOf(node).length > 1 ? rowsOf(node).map((n) => n.textContent).join('\n') : node.textContent) : null, background, drawn: node.localName === 'canvas',
      color: hex(svg ? s.fill : s.color), fill: svg ? hex(s.fill) : hex(s.backgroundColor), stroke: svg ? hex(s.stroke) : '',
      fontSize: round(parseFloat(s.fontSize)), fontFamily: s.fontFamily.split(',')[0].replace(/["']/g, '').trim(), fontWeight: Number(s.fontWeight), italic: s.fontStyle !== 'normal', underline: /underline/.test(s.textDecorationLine),
      align: s.textAlign, lineHeight: s.lineHeight === 'normal' ? 0 : round(parseFloat(s.lineHeight) / parseFloat(s.fontSize)), spacing: s.letterSpacing === 'normal' ? 0 : round(parseFloat(s.letterSpacing)),
      opacity: round(Number(s.opacity)), radius: round(parseFloat(s.borderTopLeftRadius) || 0), rotate: s.rotate === 'none' ? 0 : round(parseFloat(s.rotate)) };
  }
  /** 고른 것 안에 또 고른 것이 있으면 바깥 것만 남긴다. 함께 옮길 때 안의 것이 두 번 움직이지 않게 한다. */
  const outer = (list) => { const all = new Set(list); return [...all].filter((n) => { for (let p = n.parentElement; p; p = p.parentElement) if (all.has(p)) return false; return true; }); };
  /** 요소나 번호의 목록을 고른다(300개까지). selected 는 그 가운데 마지막 것이다. */
  function pick(list, tell = true) {
    const nodes = list.map((v) => (typeof v === 'string' ? player.nodeOf(v) : v)); if (typing && (nodes.length > 1 || typing.node !== nodes[0])) finish();
    chosen = outer(nodes.filter((n) => n?.isConnected)).slice(-300); selected = chosen.at(-1) ?? null; lastBox = null;
    if (tell) tellPicked();
  }
  const select = (node, tell = true) => pick(node ? [node] : [], tell);
  const picked = () => [...chosen];
  /** Shift 를 누른 채 누르면 고른 것에 넣거나 뺀다. */
  function toggle(node) { const list = chosen.filter((n) => !floor(n)), on = list.find((n) => n.contains(node)); pick(on ? list.filter((n) => n !== on) : [...list, node]); }
  /** 이 장에서 고를 수 있는 것들(문서 차례로). 장의 바탕과, 위에 놓인 다른 장에 가려진 것은 뺀다. far 이면 화면 밖에 있는 것까지 모은다. */
  function pieces(far = false) {
    open();
    answers = new Map(); const out = new Set(), x = innerWidth / 2, y = innerHeight / 2, sheet = (n) => { let at = n; for (let p = n; p; p = p.parentElement) if (p.localName === 'svg') at = p; return at; };
    const top = document.elementsFromPoint(x, y).find((n) => n !== host && wide(n) && painted(n, x, y) && seen(n) && !sheer(n, x, y)), lid = top && sheet(top);
    const bare = (n) => { const r = n.getBoundingClientRect(), list = document.elementsFromPoint((Math.max(0, r.left) + Math.min(innerWidth, r.right)) / 2, (Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2), at = list.indexOf(sheet(n)), over = list.indexOf(lid); return at >= 0 && (!lid || lid.contains(n) || over < 0 || at < over); };
    for (const n of document.body.querySelectorAll('*')) {
      if (out.size >= (far ? 3000 : 300)) break; const r = n.getBoundingClientRect();
      if (!(isSvg(n) ? r.width || r.height : r.width && r.height) || (!far && (r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight)) || !(hasText(n) || painted(n)) || !seen(n)) continue;
      const at = block(n); if (!out.has(at) && !floor(at) && (far || bare(at))) out.add(at);
    }
    answers = null; return [...out];
  }
  const tellPicked = () => post('selected', { info: selected ? info() : null, many: chosen.map(brief) });

  // ---------- 고친 것 알리기 ----------
  /** 여러 요소의 모양 바꾸기([{ id, css }])와 여러 개 넣기를 한 번에 알린다. 바깥에서 실행 취소 한 번으로 묶인다. */
  const changes = (list, more = {}) => post('changes', { list: list.map((v) => ({ meta: metaOf(v.id), ...v })), ...more });
  const adds = (list, also) => post('adds', { edits: list, also });
  /** 끄는 동안의 모습([{ id, css }]). 여럿이어도 한 번만 입힌다. 놓으면 changes 로 알려 목록에 남긴다. */
  function show(list) {
    const css = new Map(list.map((v) => [v.id, v.css])), next = player.state.edits.map((e) => { const more = css.get(e.id); if (!more) return e; css.delete(e.id); return { ...e, css: { ...e.css, ...more } }; });
    player.apply([...next, ...[...css].map(([id, more]) => ({ id, ...metaOf(id), css: more }))]);
  }
  const preview = (css) => show([{ id: idOf(selected), css }]);
  /** 바꾼 모습을 여기서 먼저 입히고 바깥에 알린다. 바깥의 답을 기다리지 않아서, 잇달아 눌러도 한 번씩 모두 더해진다. */
  function land(list, more) { const nodes = list.map((v) => player.nodeOf(v.id)).filter(Boolean); still(nodes); show(list); changes(list, more); nextFrame(() => unstill(nodes)); }
  // 끌거나 옮기는 동안에는 천천히 바뀌는 모습(transition)을 끈다. 잰 자리가 어긋난다.
  const still = (nodes) => { for (const n of nodes) n.setAttribute(HOLD, ''); }, unstill = (nodes) => { for (const n of nodes) if (!drag?.all?.some((v) => v.node === n)) n.removeAttribute(HOLD); };
  /** 화면의 점 1px 이 이 요소의 translate 로 얼마인지(to), 거꾸로 translate 1px 이 화면에서 얼마인지(out). 줄이거나 돌린 무대 안에서도 손끝을 따라간다. */
  function basis(node) {
    const old = node.getAttribute('style'), [x, y] = moved(node), rect = () => { const r = node.getBoundingClientRect(); return [r.left, r.top]; };
    const put = (a, b) => { node.style.setProperty('transition', 'none', 'important'); node.style.setProperty('translate', `${a}px ${b}px`, 'important'); return rect(); };
    const o = put(x, y), a = put(x + 100, y), b = put(x, y + 100);
    if (old === null) { node.setAttribute('style', ''); node.removeAttribute('style'); } else node.setAttribute('style', old);
    const m = [(a[0] - o[0]) / 100, (a[1] - o[1]) / 100, (b[0] - o[0]) / 100, (b[1] - o[1]) / 100], d = m[0] * m[3] - m[1] * m[2] || 1;
    return { to: (dx, dy) => [(dx * m[3] - dy * m[2]) / d, (dy * m[0] - dx * m[1]) / d], out: (px, py) => [px * m[0] + py * m[2], px * m[1] + py * m[3]] };
  }
  /** 요소 자신의 가로 · 세로 1px 이 부모 안에서 어느 쪽으로 얼마인지. 돌려 놓은 요소의 크기를 바꿀 때 쓴다. */
  function own(node) {
    const s = getComputedStyle(node), m = new DOMMatrix(); if (s.rotate !== 'none') m.rotateSelf(parseFloat(s.rotate) || 0);
    if (s.scale !== 'none') { const [x, y = x] = s.scale.split(/\s+/).map(Number); m.scaleSelf(x, y); }
    if (s.transform !== 'none') m.multiplySelf(new DOMMatrix(s.transform));
    return { x: [m.a, m.b], y: [m.c, m.d] };
  }
  const sizeOf = (node) => { if (!isSvg(node)) return node.offsetWidth === undefined ? [node.getBoundingClientRect().width, node.getBoundingClientRect().height] : [node.offsetWidth, node.offsetHeight]; try { const b = node.getBBox(); return [b.width, b.height]; } catch { return [0, 0]; } };
  const middle = (node) => { const r = node.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const moved = (node) => { const v = cssOf(node.getAttribute(ATTR)).translate || getComputedStyle(node).translate; const p = v && v !== 'none' ? v.split(/\s+/).map(parseFloat) : [0, 0]; return [p[0] || 0, p[1] || 0]; };
  const loose = (node) => (!isSvg(node) && getComputedStyle(node).display === 'inline' ? { display: 'inline-block' } : {});
  const shift = (from, at) => ({ translate: `${round(from[0] + at[0])}px ${round(from[1] + at[1])}px` });
  /** 벡터 글의 한 줄(tspan)은 혼자 움직일 수 없다. 옮기기와 크기는 글 전체에 한다. */
  const mover = (node) => (node.localName === 'tspan' ? node.closest('text') : node);
  const movers = () => [...new Set(chosen.map(mover))];
  const around = (rects) => { const left = Math.min(...rects.map((r) => r.left)), top = Math.min(...rects.map((r) => r.top)), right = Math.max(...rects.map((r) => r.right)), bottom = Math.max(...rects.map((r) => r.bottom)); return { left, top, right, bottom, width: right - left, height: bottom - top }; };
  /** 옮길 요소마다 처음 자리와, 화면의 점을 translate 로 바꾸는 셈. 이 셈은 놓인 칸이 정하므로 같은 칸의 것끼리는 한 번만 잰다. */
  function hands(nodes) {
    const all = nodes.map((node) => ({ id: idOf(node), node, css: loose(node) })), seenAt = new Map(), inline = all.filter((v) => v.css.display); still(nodes);
    if (inline.length) show(inline);
    for (const v of all) { const at = v.node.parentElement; if (!seenAt.has(at)) seenAt.set(at, basis(v.node)); Object.assign(v, seenAt.get(at), { from: moved(v.node) }); }
    return all;
  }
  /** 요소들을 옮긴다. by 는 요소들의 네모를 받아 저마다 화면에서 옮길 만큼([가로, 세로])을 돌려준다. */
  function carry(nodes, by, more) { const all = hands(nodes), to = by(all.map((v) => v.node.getBoundingClientRect())); land(all.map((v, i) => ({ id: v.id, css: { ...v.css, ...shift(v.from, v.to(...to[i])) } })), more); }
  function begin(type, e) {
    freeze(true); if (chosen.length === 1 && mover(selected) !== selected && type !== 'move') select(mover(selected));
    const all = hands(movers()), node = all[0].node, s = getComputedStyle(node);
    for (const v of all) { v.mid = middle(v.node); v.scale = getComputedStyle(v.node).scale; }
    drag = { ...all[0], type, all, x: e.clientX, y: e.clientY, box: around(all.map((v) => v.node.getBoundingClientRect())), own: own(node), live: false, size: sizeOf(node), seat: cssOf(all[0].id).translate || '',
      w: parseFloat(s.width), h: parseFloat(s.height), rotate: parseFloat(s.rotate) || 0 };
  }
  /** 붙들고 있을 곳(a, b: 가운데에서 가로 · 세로로 몇 번째 끝인지)의 화면 자리 */
  const pin = (d, node, a, b) => { const [w, h] = sizeOf(node), at = own(node), [cx, cy] = middle(node), v = d.out(at.x[0] * w / 2 * a + at.y[0] * h / 2 * b, at.x[1] * w / 2 * a + at.y[1] * h / 2 * b); return [cx + v[0], cy + v[1]]; };
  /** css 를 입힌 뒤에도 붙든 곳이 제자리에 있게 옮길 양을 더한다. */
  function pinned(d, css, a, b) {
    const was = d.pin ||= pin(d, d.node, a, b), base = { ...d.css, ...css, ...shift(d.from, [0, 0]) }; preview(base);
    const now = pin(d, d.node, a, b); return { ...base, ...shift(d.from, d.to(was[0] - now[0], was[1] - now[1])) };
  }
  /** 맞춤선: 놓인 장과 이 장의 다른 것들의 가장자리와 가운데. 옮기는 것과 그 안팎은 뺀다. */
  function guides(nodes) {
    const at = room(nodes[0]), xs = [innerWidth / 2], ys = long() ? [] : [innerHeight / 2];
    for (const r of [at, ...pieces().filter((n) => !nodes.some((v) => v.contains(n) || n.contains(v))).map((n) => n.getBoundingClientRect())]) {
      if (r.width < 4 || r.height < 4) continue;
      xs.push(r.left, r.left + r.width / 2, r.right); ys.push(r.top, r.top + r.height / 2, r.bottom);
    }
    return { xs, ys };
  }
  /** 가까운 맞춤선에 붙인다. fixed 는 Shift 로 막은 방향이라 붙이지 않는다. */
  function snap(d, dx, dy, off, fixed) {
    const near = 6 / k, out = { x: dx, y: dy, gx: null, gy: null };
    if (off) return out;
    for (const [axis, list, a, size, v] of [['x', d.lines.xs, d.box.left, d.box.width, dx], ['y', d.lines.ys, d.box.top, d.box.height, dy]]) {
      if (axis === fixed) continue;
      let best = near; for (const line of list) for (const part of [0, 0.5, 1]) { const gap = line - (a + v + size * part); if (Math.abs(gap) < best) { best = Math.abs(gap); out[axis] = v + gap; out['g' + axis] = line; } }
    }
    return out;
  }
  const times = (scale, r) => (scale === 'none' ? '1' : scale).split(/\s+/).map((v) => round(v * r * 100) / 100).join(' ');
  /** 여럿을 한 모서리로 함께 키운다. 배율을 모두 입힌 뒤 가운데를 재서, 있어야 할 자리로 옮긴다. */
  function swell(d, dx, dy) {
    const west = d.type.includes('w') ? -1 : 1, north = d.type.includes('n') ? -1 : 1, { width: w, height: h } = d.box, r = Math.max(0.05, 1 + (dx * west * w + dy * north * h) / (w * w + h * h || 1));
    const x = west < 0 ? d.box.right : d.box.left, y = north < 0 ? d.box.bottom : d.box.top, sized = d.all.map((v) => ({ id: v.id, css: { ...v.css, scale: times(v.scale, r), ...shift(v.from, [0, 0]) } })); show(sized);
    const now = d.all.map((v) => middle(v.node));
    return sized.map((v, i) => { const { mid, from, to } = d.all[i]; return { id: v.id, css: { ...v.css, ...shift(from, to(x + (mid[0] - x) * r - now[i][0], y + (mid[1] - y) * r - now[i][1])) } }; });
  }
  /** 빈 곳에서 끌어 네모에 닿는 것을 모두 고른다. 놓을 때까지는 테두리만 보인다. */
  function sweep(d, e) {
    const net = ui.querySelector('.net'), left = Math.min(d.x, e.clientX), top = Math.min(d.y, e.clientY), right = Math.max(d.x, e.clientX), bottom = Math.max(d.y, e.clientY);
    d.rects ||= pieces().map((n) => [n, n.getBoundingClientRect()]); d.found = outer([...d.base, ...d.rects.filter(([, r]) => r.right >= left && r.left <= right && r.bottom >= top && r.top <= bottom).map(([n]) => n)]);
    Object.assign(net.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px` }); net.hidden = false;
  }
  function moveDrag(e) {
    const d = drag, dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.live && Math.hypot(dx, dy) < 3 / k) return;
    if (d.type === 'net') { d.live = true; sweep(d, e); frame(); return; }
    if (!d.live) { if (chosen.length === 1 && selected !== d.node) select(d.node); d.live = true; }
    if (d.type === 'move') {
      d.lines ||= guides(d.all.map((v) => v.node)); const fixed = !e.shiftKey ? '' : Math.abs(dy) > Math.abs(dx) ? 'x' : 'y', s = snap(d, fixed === 'x' ? 0 : dx, fixed === 'y' ? 0 : dy, e.altKey, fixed);
      d.list = d.all.map((v) => ({ id: v.id, css: { ...v.css, ...shift(v.from, v.to(s.x, s.y)) } })); show(d.list); line(s.gx, s.gy); frame(); return;
    }
    if (d.all.length > 1) { d.list = swell(d, dx, dy); show(d.list); frame(); return; }
    if (!d.pin) preview({ ...d.css });
    if (d.type === 'rotate') {
      const cx = d.box.left + d.box.width / 2, cy = d.box.top + d.box.height / 2;
      let a = d.rotate + (Math.atan2(e.clientY - cy, e.clientX - cx) - Math.atan2(d.y - cy, d.x - cx)) * 180 / Math.PI; a = Math.round(((a + 540) % 360) - 180);
      for (const stop of [-180, -90, 0, 90, 180]) if (Math.abs(a - stop) < 4) a = stop;
      d.next = pinned(d, { rotate: `${a}deg` }, 0, 0);
    } else {
      // 맞은편을 붙들고 바꾼다: 크기를 먼저 바꾸고, 붙들 곳이 움직인 만큼 되돌린다. 돌린 요소는 그 요소의 가로 · 세로로 잰다.
      const west = d.type.includes('w') ? -1 : 1, north = d.type.includes('n') ? -1 : 1, row = getComputedStyle(d.node.parentElement);
      const [px, py] = d.to(dx, dy), { x: u, y: v } = d.own, det = u[0] * v[1] - u[1] * v[0] || 1, ox = (px * v[1] - py * v[0]) / det, oy = (py * u[0] - px * u[1]) / det;
      const flex = /flex/.test(row.display), across = /^row/.test(row.flexDirection), grow = (main) => (flex && main ? { 'flex-grow': '0', 'flex-shrink': '0', 'flex-basis': 'auto' } : {});
      if (d.type.length === 2) {
        const [w, h] = d.size, far = [ox * west * w + oy * north * h, w * w + h * h || 1], r = Math.max(0.05, 1 + far[0] / far[1]);
        d.next = pinned(d, { scale: times(d.scale, r) }, -west, -north);
      } else if (d.node.localName === 'img') {
        // 그림은 한쪽만 늘이거나 줄여도 눌리지 않게, 틀의 두 쪽을 모두 적고 남는 쪽을 자른다(in-picture.js).
        const wide = d.type === 'e'; d.next = pinned(d, kit.framed(d.node, Math.max(8, d.w + (wide ? ox : 0)), Math.max(4, d.h + (wide ? 0 : oy))), wide ? -1 : 0, wide ? 0 : -1);
      } else if (d.type === 'e') d.next = pinned(d, { width: `${round(Math.max(8, d.w + ox))}px`, 'max-width': 'none', 'min-width': '0', ...grow(across) }, -1, 0);
      else {
        // 글이 든 도형은 글보다 작아지지 않게 가장 낮은 높이만 적는다.
        const tall = `${round(Math.max(4, d.h + oy))}px`; d.next = pinned(d, { ...(d.node.hasAttribute(SHAPE) && roomy(d.node) ? { height: 'auto', 'min-height': tall } : { height: tall, 'min-height': '0' }), 'max-height': 'none', ...grow(!across) }, 0, -1);
      }
    }
    preview(d.next); d.list = [{ id: d.id, css: d.next }]; frame();
  }
  function endDrag() {
    const d = drag; drag = null; line(null, null); ui.querySelector('.net').hidden = true; pace(); if (!d) return;
    // 네모로 고르기. 끌지 않고 누르기만 했으면 누른 바탕이나 글을 고르고, Shift 를 누르고 있었으면 글만 더하거나 뺀다.
    if (d.type === 'net') { lastBox = null; if (d.live) pick(d.found.filter(seen)); else if (!d.add) select(d.pick); else if (d.pick && !floor(d.pick)) toggle(d.pick); return; }
    nextFrame(() => unstill(d.all.map((v) => v.node)));
    // 글처럼 차례로 놓인 것은 크기가 바뀌면 옆의 것과 함께 자리를 잡는다. 끄는 동안 붙들던 자리(translate)를 남기면 나란한 것끼리 어긋난다.
    if (/^[es]$/.test(d.type) && d.next && !d.rotate && !isSvg(d.node) && /static|relative/.test(getComputedStyle(d.node).position)) d.list = [{ id: d.id, css: { ...d.next, translate: d.seat } }];
    if (d.live && d.list) changes(d.list); else { if (d.all.some((v) => v.css.display)) post('reset'); if ('pick' in d) select(d.pick); }
  }

  /** 오른쪽 칸에 적은 각도로 돌린다. 끌어서 돌릴 때처럼 가운데를 붙든다. */
  function turn(to) { if (chosen.length !== 1) return; begin('rotate', { clientX: 0, clientY: 0 }); const d = drag; preview({ ...d.css }); d.list = [{ id: d.id, css: pinned(d, { rotate: `${to}deg` }, 0, 0) }]; d.live = true; endDrag(); }

  // ---------- 화면에서 글 고치기 ----------
  /** 글을 고치기 전의 조각들. 발표의 스크립트가 쥐고 있을 수 있어 고친 뒤에 제자리로 돌려놓는다. */
  function snapshot(node) { const all = []; (function walk(n) { all.push([n, [...n.childNodes], n.nodeType === 3 ? n.data : null]); n.childNodes.forEach(walk); })(node); return () => { for (const [n, kids, data] of all) if (data !== null) { if (n.data !== data) n.data = data; } else if (n.childNodes.length !== kids.length || kids.some((c, i) => n.childNodes[i] !== c)) n.replaceChildren(...kids); }; }
  /** 칸 안에 따로 넣은 것들. 글과 모양이 목록에 따로 있으므로 그 칸의 글로 치지 않는다. 안쪽 번호(n…-1)는 넣은 것의 일부다. */
  const apart = (n) => /^n[^-]+$/.test(n.getAttribute(ATTR) || ''), aparts = (node) => [...node.querySelectorAll(`[${ATTR}]`)].filter(apart);
  /** 저장할 글: 고치느라 붙은 것과 숨긴 조각, 따로 넣은 것을 뺀다. */
  function clean(node) {
    const box = node.cloneNode(true); [...box.querySelectorAll(`[${OFF}]`), ...aparts(box)].forEach((n) => n.remove());
    for (const n of box.querySelectorAll('*')) { for (const a of [HOLD, AWAY, READY, 'contenteditable']) n.removeAttribute(a); if (n.getAttribute('style') === '') n.removeAttribute('style'); }
    return box.innerHTML;
  }
  /** 발표의 스크립트가 글자나 낱말마다 쪼개 놓은 글인지. 이런 글은 쪼갠 조각을 저장하지 않는다(다음에 열 때 두 번 쪼개진다). */
  function split(node) {
    const kids = [...node.querySelectorAll('*')].filter((n) => n.localName !== 'br' && !n.closest(`[${OFF}]`)); if (!kids.length) return false;
    if (/^\d+$/.test(node.getAttribute(ATTR) || node.getAttribute(AWAY) || '') && kids.some((n) => !/^(\d+|n.+)$/.test(n.getAttribute(ATTR) || n.getAttribute(AWAY) || ''))) return true;
    const ends = kids.filter((n) => !n.children.length && n.textContent.trim());
    return ends.length >= 3 && ends.every((n) => /^(inline|contents)/.test(getComputedStyle(n).display) && !/\s/.test(n.textContent.trim()) && n.localName === ends[0].localName && n.className === ends[0].className) && !/^n/.test(node.getAttribute(ATTR) || '');
  }
  /** 글이 넘치면 커서를 따라 장(overflow:hidden)이 밀리는데, 손으로는 되돌릴 수 없다. 지금 자리를 적어 두고 되돌리는 함수를 준다. */
  function seats(node) {
    const all = [], root = document.scrollingElement, fixed = (v) => /hidden|clip/.test(v);
    for (let n = node; n; n = n.parentElement) { const s = getComputedStyle(n); for (const at of n.contains(document.body) ? [n, root] : [n]) { if (fixed(s.overflowX)) all.push([at, 'scrollLeft', at.scrollLeft]); if (fixed(s.overflowY)) all.push([at, 'scrollTop', at.scrollTop]); } }
    return () => { for (const [at, side, was] of all) if (at[side] !== was) at[side] = was; };
  }
  /** 비어 있어도 글을 칠 수 있는 것: 칸으로 만든 도형(네모, 동그라미)과 아직 글이 없는 표 칸, 목록 줄, 문단 */
  const roomy = (n) => (n.hasAttribute(SHAPE) ? n.localName !== 'svg' && !n.matches(THIN) : blank(n));
  /** 칸 안의 빈 곳(y)과 같은 줄에 있는 글. 여럿이면 가장 가까운 것이다. */
  function inRow(node, x, y) {
    const all = [...node.querySelectorAll('*')].filter((n) => !isSvg(n) && level(n, y) && seen(n));
    return all.length ? block(all.sort((a, b) => off(a, x, y) - off(b, x, y))[0]) : null;
  }
  /** 벡터 그림 안으로 들어가 그 자리의 조각을 고른다. 딱 맞는 조각이 없으면 가장 가까운 것(같으면 작은 것)을 고른다. */
  function enter(svg, [x, y] = middle(svg)) {
    const all = [...svg.querySelectorAll('*')].filter((n) => isSvg(n) && MEDIA.has(n.localName) && !n.closest('defs,symbol,clipPath,mask,pattern,marker') && seen(n)), at = document.elementsFromPoint(x, y).find((n) => all.includes(n));
    const far = (n) => { const r = n.getBoundingClientRect(); return [Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)), r.width * r.height, n]; };
    const found = at || all.map(far).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]?.[2]; if (found) select(found);
  }
  function type(node, spot) {
    if (node.localName === 'svg' && !node.hasAttribute(SHAPE) && unit(node)) { enter(node, spot); return; }
    if (isSvg(node) || !(hasText(node) || roomy(node))) {
      const near = spot && !isSvg(node) && !floor(node) && !node.hasAttribute(SHAPE) && inRow(node, ...spot); if (near) type(near); else post(node.hasAttribute(SHAPE) ? 'need-box' : 'need-text');
      return;
    }
    if (typing?.node === node) { node.focus({ preventScroll: true }); return; }
    select(node); prime(null); idOf(node); freeze(true);
    const back = snapshot(node); if (!node.hasChildNodes()) node.append(document.createElement('br'));      // 빈 칸에서도 커서가 글이 놓일 가운데에 보인다
    typed(node, back); node.setAttribute('contenteditable', 'true'); node.focus({ preventScroll: true });
    const r = document.createRange(); r.selectNodeContents(node); if (typing.put.length) { const end = tail(); r.setEnd(end.startContainer, end.startOffset); } const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }
  /** 이제부터 이 요소의 글을 친다. */
  function typed(node, back = snapshot(node), mode = node.getAttribute('contenteditable')) {
    typing = { node, put: aparts(node), before: node.innerHTML, words: node.innerText, back, split: split(node), mode, seat: seats(node) }; player.state.hold = node;
    ui.querySelector('.box').classList.add('typing'); post('typing', { on: true });
  }
  /**
   * 도형이나 빈 칸을 고르면 커서를 보이지 않게 미리 넣어 둔다. 바로 글자를 치면 그 안에 적힌다(write). 다른 글쇠는 전처럼 고른 것에 쓴다.
   * 글쇠를 누른 뒤에 넣으면 한글의 첫 글자가 영문으로 들어간다. 손가락으로 쓰는 기기에서는 화면 자판이 올라오므로 하지 않는다.
   */
  let primed = null; const keyed = matchMedia('(pointer: fine)');
  function prime(node) {
    if (primed === node) return;
    if (primed) { primed.removeAttribute('contenteditable'); primed.removeAttribute(READY); if (document.activeElement === primed) primed.blur(); }
    primed = node; if (!node) return;
    node.setAttribute(READY, ''); node.setAttribute('contenteditable', 'true'); node.focus({ preventScroll: true }); getSelection().selectAllChildren(node); getSelection().collapseToEnd();
  }
  /** 미리 넣어 둔 커서에서 글자를 치기 시작한다. */
  function write() { const node = primed; if (!node || typing) return; primed = null; node.removeAttribute(READY); if (document.activeElement !== node) node.focus({ preventScroll: true }); idOf(node); freeze(true); typed(node, snapshot(node), null); recall(); }
  /** 치는 칸에서 따로 넣은 것을 뺀 제 글의 끝. 넣은 것의 바로 앞자리는 브라우저가 넣은 것의 첫머리로 볼 때가 있어, 마지막 글이나 줄바꿈을 찾아 잡는다. */
  function tail() {
    const walker = document.createTreeWalker(typing.node, 5, (n) => (typing.put.includes(n) ? 2 : (n.localName === 'br' || (n.nodeType === 3 && n.data.trim())) && (n.nodeType === 3 ? n.parentElement : n).getClientRects().length ? 1 : 3)), r = document.createRange(); r.setStart(typing.node, 0);
    while (walker.nextNode()) { const n = walker.currentNode; if (n.nodeType === 3) r.setStart(n, n.length); else r.setStartBefore(n); }
    r.collapse(true); return r;
  }
  /** 따로 넣은 것 안으로 들어간 커서를 제 글의 끝으로 데려온다. 거기에 친 글은 이 칸의 글로 치지 않아 사라진다. */
  function recall() {
    const s = getSelection(); if (!typing || !s.isCollapsed || !typing.put.some((n) => n.contains(s.anchorNode))) return;
    const r = tail(); s.removeAllRanges(); s.addRange(r);
  }
  /** 이미 글을 고친 바깥 칸이나 새로 넣은 칸 안의 글은 그 칸의 글로 함께 적는다. 둘이 서로 덮지 않게 한다. */
  function owner(node) { for (let n = node; !apart(n) && (n = n.parentElement) && n !== document.body;) { const id = n.getAttribute(ATTR), e = id && editOf(id); if (e && (e.html !== undefined)) return n; } return null; }
  function finish(cancel = false) {
    if (!typing) return;
    const { node, before, words, back, mode, seat } = typing, changed = !cancel && node.innerHTML !== before && !(typing.split && node.innerText === words); typing = null;
    if (mode === null) node.removeAttribute('contenteditable'); else node.setAttribute('contenteditable', mode);
    ui.querySelector('.box').classList.remove('typing'); getSelection().removeAllRanges(); node.blur();
    let note = null;
    if (changed) {
      const at = owner(node) || node, id = idOf(at), pieces = at === node && split(node), plain = document.createElement('i'), put = aparts(at); plain.textContent = (put.length ? player.say(node) : node.innerText).replace(/\u00a0/g, ' ').trim();
      note = { id, meta: metaOf(id), html: pieces ? plain.innerHTML.replace(/\n+/g, '<br>') : clean(at), split: pieces, inside: [...at.querySelectorAll(`[${ATTR}]`)].filter((n) => !put.some((v) => v.contains(n))).map((n) => n.getAttribute(ATTR)).filter((v) => { const e = editOf(v); return e && (e.html !== undefined || e.text !== undefined); }) };
    }
    back(); player.state.hold = null;
    if (note) {
      const list = player.state.edits.map((e) => { if (!note.inside.includes(e.id)) return e; const { html, text, ...rest } = e; return rest; }), old = list.find((e) => e.id === note.id), next = { ...note.meta, ...old, id: note.id, css: old?.css || {}, html: note.html, split: note.split };
      player.apply(old ? list.map((e) => (e === old ? next : e)) : [...list, next]); post('text', note);
    } else player.place();
    seat(); pace(); post('typing', { on: false });
  }

  // ---------- 새로 넣기 ----------
  /** 지금 보이는 장(화면을 거의 채운 가장 안쪽 칸). 여기에 넣어야 다른 장에 함께 나오지 않는다. 표의 안은 WebKit 이 자리의 기준으로 삼지 않아 건너뛴다. 긴 쪽을 내려와 고른 것이 안 보이면 지금 보이는 칸을 찾는다. */
  function home() {
    const r = selected?.getBoundingClientRect(), near = r && r.bottom >= 0 && r.top <= innerHeight;
    let n = (near && !isSvg(selected) ? selected : document.elementsFromPoint(innerWidth / 2, innerHeight / 2).find((v) => v !== host && seen(v))) || document.body;
    for (; n && n !== document.body; n = n.parentElement) {
      if (n.closest('svg,table') || MEDIA.has(n.localName) || n.hasAttribute(SHAPE)) continue; const r = n.getBoundingClientRect();
      if (r.width >= innerWidth * 0.5 && r.height >= innerHeight * 0.5) return n;
    }
    return document.body;
  }
  /**
   * 장 안에 자리를 잡으려면 그 장이 기준이 되어야 한다. 기준으로 삼아도 안의 것이 움직이지 않을 때만 그렇게 한다.
   * 길게 내려가는 쪽에서는 앞뒤 차례도 그 칸 안에 가둔다(isolation). 그러지 않으면 넣은 것이 위에 붙는 머리줄을 덮는다. 안에 떠 있는 단추나 뒤로 보낸 것이 있으면 그 차례가 바뀌므로 가두지 않는다(rise).
   */
  function ground(at) {
    const id = at === document.body ? '' : idOf(at), old = editOf(id), list = player.state.edits, css = { ...based(at), ...(long() && at !== document.body && !sealed(at) && ![...at.querySelectorAll('*')].map((n) => getComputedStyle(n)).some((s) => Number(s.zIndex) < 0 || floats(s)) ? { isolation: 'isolate' } : {}) }; if (!Object.keys(css).length) return null;
    const next = { ...metaOf(id), ...old, id, css: { ...old?.css, ...css } }; player.apply(old ? list.map((e) => (e === old ? next : e)) : [...list, next]);
    return { id, meta: metaOf(id), css };
  }
  function based(at) {
    const s = getComputedStyle(at); if (at === document.body || s.position !== 'static' || s.transform !== 'none' || s.translate !== 'none' || s.rotate !== 'none' || s.scale !== 'none' || s.filter !== 'none' || s.perspective !== 'none' || /paint|layout|strict|content/.test(s.contain)) return {};
    const kids = [...at.querySelectorAll('*')].slice(0, 200), rects = () => kids.map((n) => { const r = n.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)}`; }).join(), id = idOf(at), old = editOf(id), before = rects(), list = player.state.edits;
    const css = { position: 'relative' }, next = { ...metaOf(id), ...old, id, css: { ...old?.css, ...css } }; player.apply(old ? list.map((e) => (e === old ? next : e)) : [...list, next]);
    const still = rects() === before; player.apply(list); return still ? css : {};
  }
  const INK = '#1d2433', LIGHT = '#ffffff';
  /** 모양의 값에 적힌 색들의 가운데 색. 반 넘게 비치는 색은 뺀다. 남는 색이 없으면 null */
  const mix = (...values) => { const all = values.flatMap((v) => v.match(/[a-z]+\([^()]*\)/g) || []).filter((v) => CSS.supports('color', v)).map(rgba).filter((v) => v[3] > 127); return all.length ? [0, 1, 2].map((i) => all.reduce((sum, v) => sum + v[i], 0) / all.length) : null; };
  /** 빛의 양으로 바꾼 빨강, 초록, 파랑과 그 밝기, 두 밝기가 갈리는 정도(1에서 21) */
  const linear = (rgb) => rgb.slice(0, 3).map((v) => (v / 255 <= 0.04 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)), light = (rgb) => linear(rgb).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0), contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  /** 그 자리에서 node 뒤로 보이는 바탕의 색. 사진 무늬처럼 알 수 없으면 null. skip: 바탕으로 치지 않을 것 */
  function backOf(node, x, y, skip = () => false) {
    for (const n of document.elementsFromPoint(x, y)) {
      if (n === host || node.contains(n) || skip(n) || ['text', 'tspan'].includes(n.localName) || !painted(n, x, y) || !seen(n)) continue; const s = getComputedStyle(n), lent = isSvg(n) && /url\(["']?#([^"')]+)/.exec(s.fill);
      if (['img', 'canvas', 'video'].includes(n.localName)) { const v = dotOf(n, x, y); if (v && !(v[3] > 127)) continue; return v; }
      if (n.localName === 'image' || (!isSvg(n) && s.backgroundImage.includes('url('))) return null;
      const color = isSvg(n) ? mix(...(lent ? [...document.getElementById(lent[1])?.querySelectorAll('stop') || []].map((v) => getComputedStyle(v).stopColor) : [s.fill])) : mix(s.backgroundImage) || mix(s.backgroundColor); if (color) return color;
    }
    return null;
  }
  /** 새로 넣은 글(node)을 (x, y)를 가운데로 놓을 때의 색. 뒤의 바탕이 어두우면 흰색이다. 바탕의 색을 알 수 없으면 이 장에서 가장 큰 글이 밝은지 본다(밝은 글을 쓴 장은 바탕이 어둡다). */
  function inkOver(node, x, y) {
    const across = node.getBoundingClientRect().width, backs = [-0.4, 0, 0.4].map((part) => backOf(node, Math.max(0, Math.min(innerWidth - 1, x + across * part)), y)).filter(Boolean).map(light), sizeOf = (n) => parseFloat(getComputedStyle(n).fontSize);
    const least = (ink) => Math.min(...backs.map((v) => contrast(v, ink))); if (backs.length) return least(1) > least(light(rgba(INK))) ? LIGHT : INK;
    const title = pieces().filter((n) => n !== node && hasText(n)).sort((a, b) => sizeOf(b) - sizeOf(a))[0]; return title && light(rgba(getComputedStyle(title)[isSvg(title) ? 'fill' : 'color'])) > 0.4 ? LIGHT : INK;
  }
  /**
   * 새로 넣은 도형(node)을 (x, y)를 가운데로 놓을 때의 색. 가운데와 네 쪽을 보아 반 넘게 바탕과 구별되지 않을 때만 color 를 바꾼다. 발표의 색(전체 색)을 먼저 보고, 잘 보이는 것이 없으면 온바탕 도형의 색(spare)을 본다. 잘 보이는 것이 여럿이면 선명한 색을 쓴다.
   * 먼저 넣은 도형은 새 도형을 다 담을 만큼 클 때만 바탕으로 본다. 넣은 것은 모두 가운데에 놓여, 곧 옮길 것끼리 겹쳐 있을 때가 많다.
   */
  function tintOver(node, x, y, color, spare) {
    const { width: w, height: h } = node.getBoundingClientRect(), small = (n) => { const v = n.closest(`[${SHAPE}]`), r = v?.getBoundingClientRect(); return !!v && !(r.left <= x - w / 2 && r.right >= x + w / 2 && r.top <= y - h / 2 && r.bottom >= y + h / 2); };
    const backs = [[0, 0], [-0.3, 0], [0.3, 0], [0, -0.3], [0, 0.3]].map(([a, b]) => backOf(node, Math.max(0, Math.min(innerWidth - 1, x + w * a)), Math.max(0, Math.min(innerHeight - 1, y + h * b)), small)).filter(Boolean), mine = rgba(color);
    // 밝기가 비슷해도 노랑과 흰색처럼 빛깔이 다르면 잘 보인다.
    const lost = backs.filter((v) => contrast(light(v), light(mine)) < 2 && Math.hypot(...linear(v).map((c, i) => c - linear(mine)[i])) < 0.35); if (lost.length * 2 <= backs.length) return color;
    const least = (c) => Math.min(...backs.map((v) => contrast(light(v), light(rgba(c))))), vivid = (c) => { const v = rgba(c).slice(0, 3); return Math.max(...v) - Math.min(...v); };
    const own = palette().map((v) => v.color), clear = (list) => list.filter((c) => least(c) >= 3).sort((a, b) => vivid(b) - vivid(a))[0];
    return clear(own) || clear(spare) || [...own, ...spare].sort((a, b) => least(b) - least(a))[0] || color;
  }
  /** 안의 앞뒤 차례가 이미 바깥과 섞이지 않는 칸인지. 흔한 것만 본다. 놓쳐도 isolation 을 한 번 더 적을 뿐 모습은 같다. */
  const sealed = (n) => { const s = getComputedStyle(n); return s.isolation === 'isolate' || (s.zIndex !== 'auto' && s.position !== 'static') || s.transform !== 'none' || Number(s.opacity) < 1; };
  /** 화면에 붙어 떠 있는 것(위에 붙는 머리줄, 떠 있는 단추)인지 */
  const floats = (s) => /fixed|sticky/.test(s.position) && Number(s.zIndex) > 0;
  /** 넣은 것의 앞뒤 차례. 긴 쪽에서 앞뒤 차례를 가두지 못한 칸에 넣을 때는 떠 있는 것보다 아래에 둔다. */
  const rise = (at) => (!long() || (at !== document.body && sealed(at)) ? '50' : String(Math.min(50, ...[...document.body.querySelectorAll('*')].map((n) => getComputedStyle(n)).filter(floats).map((s) => Number(s.zIndex) - 1))));
  /** spare: 도형이 바탕에 묻힐 때 대신 쓸 색들. size: 놓일 칸의 짧은 쪽을 100 으로 본 크기들({ width: 32 }). 어떤 크기의 무대에서도 비슷하게 보이도록 여기서 px 로 바꾼다. */
  async function insert({ id, tag, attrs, html, src, css, size = {}, spare = [] }) {
    if (tag === 'img') { const shot = new Image(); shot.src = src; try { await shot.decode(); } catch { /* 크기를 모르면 정한 너비로 넣는다 */ } const tall = shot.naturalHeight / (shot.naturalWidth || 1); if (tall && parseFloat(css.width) * tall > innerHeight * 0.8) css = { ...css, width: `${round(innerHeight * 0.8 / tall)}px` }; if (tall) css = { ...css, 'aspect-ratio': String(round(1 / tall * 1000) / 1000) }; }
    if (typing) finish();
    // 길게 내려가는 쪽은 좁은 화면으로도 본다. 가로 자리를 px 로 적지 않고 가운데에 두어 너비 안에 들게 한다(옮긴 뒤는 player.js 의 within).
    const page = long(); if (page) css = { right: '0px', margin: '0 auto', width: 'fit-content', 'max-width': '100%', ...css, 'white-space': 'normal' };
    const at = home(), body = at === document.body, short = Math.min((!body && at.clientWidth) || innerWidth, (!body && !page && at.clientHeight) || innerHeight); css = { ...css, ...Object.fromEntries(Object.entries(size).map(([name, v]) => [name, `${Math.round(short * v / 100)}px`])) };
    const also = ground(at), scene = player.scene(), edit = { id, add: { tag, attrs, path: player.pathOf(at, true) }, ctx: player.chunks(at).slice(0, 12), html, src, css: { position: 'absolute', left: '0px', top: '0px', 'z-index': rise(at), margin: '0', ...css } };
    if (scene !== null) edit.scene = scene;
    player.apply([...player.state.edits, edit]);
    const node = player.nodeOf(id); if (!node) return; const r = node.getBoundingClientRect(), step = 24 / k; let x = innerWidth / 2, y = innerHeight / 2;
    // 같은 자리에 먼저 넣은 것이 있으면 가려지지 않게 비켜 놓는다. 화면 밖으로 나가기 전에 왼쪽 줄로 옮긴다. 글은 도형 위에 얹을 때가 많아 도형은 비키지 않는다.
    const words = tag !== 'img' && !node.hasAttribute(SHAPE), taken = player.state.edits.filter((e) => e.add && e.id !== id).map((e) => player.nodeOf(e.id)).filter((n) => n?.isConnected && !(words && n.hasAttribute(SHAPE))).map(middle);
    const rows = Math.max(1, Math.floor(Math.min(innerWidth - r.width, innerHeight - r.height) / 2 / step)) + 1;
    for (let i = 1; taken.some(([a, b]) => Math.hypot(a - x, b - y) < step / 2); i++) { x = innerWidth / 2 + (i % rows - 2 * Math.floor(i / rows)) * step; y = innerHeight / 2 + i % rows * step; }
    const p = basis(node).to(x - r.width / 2 - r.left, y - r.height / 2 - r.top);
    if (tag === 'div' && !css.color) edit.css.color = inkOver(node, x, y);
    if (spare.length) {
      const by = tag === 'div' ? 'background-color' : 'color', tint = tintOver(node, x, y, css[by], spare);
      if (tint !== css[by]) { edit.css[by] = tint; if (by !== 'color' && css.color) { const v = light(rgba(tint)); edit.css.color = contrast(v, 1) > contrast(v, light(rgba(INK))) ? LIGHT : INK; } }      // 안의 글은 새 색 위에서 읽히는 색으로
    }
    if (!page) edit.css.left = `${round(p[0])}px`; else if (Math.abs(p[0]) >= 1) edit.css.translate = `${round(p[0])}px 0px`; edit.css.top = `${round(p[1])}px`;
    post('add', { edit: JSON.parse(JSON.stringify(edit)), also });
  }
  /** 마우스를 올려 떠오른 모습(:hover)을 잠깐 풀고 일한다. 그러지 않으면 떠오른 자리와 색이 복사한 것에 굳는다. */
  function calm(job) {
    const HOVER = /(?<!\\):hover\b/g, off = [], walk = (rules) => { for (const r of rules) { if (r.selectorText?.match(HOVER)) off.push([r, r.selectorText]); if (r.cssRules) walk(r.cssRules); } }, hush = document.createElement('style');
    for (const s of [...document.styleSheets, ...document.adoptedStyleSheets]) try { walk(s.cssRules); } catch { /* 다른 곳에서 불러온 모양은 읽을 수 없다 */ }
    if (!off.length) return job();
    // 천천히 바뀌는 모습(transition)이 끼면 떠오른 값이 그대로 읽힌다. 되돌릴 때도 한 번 읽어, 바뀌는 모습이 새로 돌지 않게 한다.
    hush.textContent = '*:not(#_oe#_oe#_oe),*::before,*::after{transition:none!important}'; document.head.append(hush);
    try { for (const [r, text] of off) r.selectorText = text.replace(HOVER, ':not(*)'); return job(); } finally { for (const [r, text] of off) r.selectorText = text; void document.body.offsetWidth; hush.remove(); }
  }
  /** #id 로 적은 모양은 복제한 것에 걸리지 않는다. 원래 것과 달라진 값을 직접 적어 같은 모습으로 만든다. */
  function alike(from, to, css) {
    const olds = [from, ...from.querySelectorAll(OWN)].slice(0, 300), news = [to, ...to.querySelectorAll(OWN)];
    olds.forEach((old, i) => {
      if (!news[i] || (i && !old.id && !from.id)) return; const a = getComputedStyle(old), b = getComputedStyle(news[i]), add = {};
      for (const name of a) if (!/^(-webkit-|transform-origin|perspective-origin|inline-size|block-size|(min|max)-(inline|block)|(margin|padding|border|inset)-(inline|block)|animation|transition)/.test(name) && a.getPropertyValue(name) !== b.getPropertyValue(name) && !lends(a.getPropertyValue(name))) add[name] = a.getPropertyValue(name);
      if (i) for (const [name, value] of Object.entries(add)) news[i].style.setProperty(name, isSvg(old) ? value : player.scaled(value, fit)); else for (const [name, value] of Object.entries(add)) if (!(name in css)) css[name] = value;
    });
  }
  /**
   * 벡터 그림이 이름으로 빌려 쓰는 것(그라데이션, 자르기, 그림자)을 복사본(top) 안에 두고 새 이름으로 부른다. 다른 이름은 지운다.
   * 원래 것이 든 장이 숨으면 빌려 쓰던 색이 함께 사라지기 때문이다. 밖에 있는 것은 room(복사본 안의 svg) 끝에 하나 옮겨 온다.
   */
  function borrow(top, id, room) {
    const all = [top, ...top.querySelectorAll('*')], names = []; let shelf = null;
    const take = (name, far) => {
      const old = names.findIndex((v) => v.name === name); if (old >= 0) return `onba-${id}-${old}`;
      let n = all.find((v) => v.id === name); const there = !n && far && room && document.getElementById(name);
      if (there && isSvg(there)) { n = there.cloneNode(true); if (!shelf) { shelf = document.createElementNS(room.namespaceURI, 'defs'); shelf.setAttribute(LENT, ''); room.append(shelf); } shelf.append(n); all.push(n, ...n.querySelectorAll('*')); }
      return n ? `onba-${id}-${names.push({ name, n }) - 1}` : name;
    };
    for (const n of all) for (const a of [...n.attributes]) {      // 옮겨 온 것도 뒤에 붙어 함께 본다
      if (/(^|:)href$/.test(a.name)) { if (a.value[0] === '#') a.value = `#${take(a.value.slice(1), n.localName !== 'use')}`; } else if (lends(a.value)) a.value = a.value.replace(/url\((["']?)#([^"')]+)\1\)/g, (_, q, name) => `url(#${take(name, true)})`);
    }
    for (const n of all) n.removeAttribute('id'); names.forEach(({ n }, i) => { n.id = `onba-${id}-${i}`; });
  }
  /** 캔버스에 그려진 것은 복사되지 않는다. 지금 모습의 그림(img)으로 바꾼다. 읽을 수 없으면 null */
  function shot(canvas) {
    let src = ''; try { src = canvas.toDataURL(); if (src.length > 2e6) src = canvas.toDataURL('image/webp', 0.9); } catch { return null; }
    const out = document.createElement('img'), s = getComputedStyle(canvas); for (const a of canvas.attributes) if (!['width', 'height'].includes(a.name)) out.setAttribute(a.name, a.value);
    out.alt = canvas.getAttribute('aria-label') || ''; out.src = src; for (const name of ['width', 'height']) out.style.setProperty(name, player.scaled(s[name], fit));
    if (s.maxWidth !== 'none') Object.assign(out.style, { maxWidth: s.maxWidth, height: 'auto', aspectRatio: `${parseFloat(s.width)} / ${parseFloat(s.height)}` }); return out;      // 좁은 화면에서도 눌리지 않게
  }
  /** 복제한 것을 고친 목록에 적을 모양으로 만든다. 스크립트는 뺀다. 저장본에서 한 번 더 돈다. */
  function twin(node, id) {
    const from = editOf(node.getAttribute(ATTR)), attrs = {}; let inner = node.cloneNode(true); inner.querySelectorAll(`[${OFF}],script`).forEach((n) => n.remove());
    // 안의 요소에도 번호를 붙여 두어야 복제한 것 안의 글과 모양을 따로 고칠 수 있다. 원래 것에 입힌 모양과 css 로 빌려 쓰던 색은 그대로 옮겨 적는다. !important 로 적으면 나중에 그 안쪽을 고친 모양이 진다.
    const deep = [node, ...node.querySelectorAll('*')].filter((n) => !n.closest(`[${OFF}],script`));
    [inner, ...inner.querySelectorAll('*')].forEach((n, i) => {
      const old = deep[i], flat = old?.localName === 'canvas' && shot(old); if (!old) return; if (flat) { if (i) n.replaceWith(flat); else inner = flat; n = flat; } if (isSvg(old) || old.localName === 'svg') for (const p of ['fill', 'stroke', 'filter', 'clip-path', 'mask']) { const v = getComputedStyle(old).getPropertyValue(p); if (lends(v)) n.style.setProperty(p, v); }
      if (i) { for (const [name, value] of Object.entries(cssOf(old.getAttribute(ATTR)))) n.style.setProperty(name, isSvg(old) ? value : player.scaled(value, fit)); n.setAttribute(ATTR, `${id}-${i}`); }
      for (const a of [AWAY, HOLD, READY]) n.removeAttribute(a);
    });
    borrow(inner, id, inner.localName === 'svg' ? inner : inner.querySelector('svg'));
    for (const a of inner.attributes) if (![ATTR, 'id', 'contenteditable'].includes(a.name)) attrs[a.name] = a.value;
    const edit = { id, add: { tag: inner.localName, attrs, path: player.pathOf(node.parentElement, true) }, ctx: player.chunks(node.parentElement).slice(0, 12), html: inner.innerHTML, css: { ...from?.css }, ...(isSvg(node) ? { svg: true } : {}) }, scene = player.scene();
    if (scene !== null) edit.scene = scene; if (inner.localName === 'img' && attrs.src) { edit.src = attrs.src; delete attrs.src; }      // 임시 저장이 같은 그림을 한 번만 담게
    return edit;
  }
  /** 고른 것을 모두 복제한다. 여럿이면 새 번호는 id_0, id_1 … 이다. */
  function copy(id) {
    if (typing) finish(); const nodes = movers(); if (!nodes.length) return; if (nodes.length > 100) { post('too-many'); return; } if (nodes.some(whole)) { post('whole'); return; }
    const base = player.state.edits, all = nodes.map((node, i) => ({ node, edit: twin(node, nodes.length > 1 ? `${id}_${i}` : id) })), put = () => player.apply([...base, ...all.map((v) => v.edit)]);
    calm(() => { put(); for (const v of all) { v.made = player.nodeOf(v.edit.id); alike(v.node, v.made, v.edit.css); v.edit.html = v.made.innerHTML; } });
    put(); for (const v of all) { const a = v.node.getBoundingClientRect(), b = v.made.getBoundingClientRect(); if (Math.hypot(a.left - b.left, a.top - b.top) < 12) v.edit.css.translate = shift(moved(v.made), basis(v.made).to(24 / k, 24 / k)).translate; }
    // 긴 쪽에서는 목록의 맨 끝처럼 화면 밖에 놓일 때가 있다. 그 자리로 데려간다.
    const last = all.at(-1).made, far = () => { const r = last.getBoundingClientRect(); return r.top >= innerHeight || r.bottom <= 0; }; if (long() && far()) { last.scrollIntoView({ block: 'nearest', behavior: 'instant' }); post('copied'); }
    adds(JSON.parse(JSON.stringify(all.map((v) => v.edit))));
  }

  // ---------- 고른 테두리와 손잡이 ----------
  function build() {
    host = document.createElement('onba-edit-ui'); host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;pointer-events:none!important;display:block!important';
    ui = host.attachShadow({ mode: 'open' });
    ui.innerHTML = `<style>.box,.hover{position:fixed;box-sizing:border-box;pointer-events:none}.box{border:calc(2px*var(--u)) solid #2f7bff}.box.typing{border-style:dashed}.hover{border:calc(1.5px*var(--u)) solid #2f7bff99}
.box i{position:absolute;width:calc(13px*var(--h));height:calc(13px*var(--h));margin:calc(-7px*var(--h));background:#fff;border:calc(2px*var(--h)) solid #2f7bff;border-radius:50%;box-sizing:border-box;pointer-events:auto;touch-action:none}
.box i::after{content:"";position:absolute;inset:calc(-9px*var(--h))}
.box.small [data-h=e]{margin-left:calc(5px*var(--h))}.box.small [data-h=s]{margin-top:calc(5px*var(--h))}.box.small [data-h=ne],.box.small [data-h=se]{margin-left:calc(3px*var(--h))}.box.small [data-h=nw],.box.small [data-h=sw]{margin-left:calc(-17px*var(--h))}.box.small [data-h=nw],.box.small [data-h=ne]{margin-top:calc(-17px*var(--h))}.box.small [data-h=sw],.box.small [data-h=se]{margin-top:calc(3px*var(--h))}.box.small [data-h=rotate]{margin-top:calc(-17px*var(--h))}
/* 잡는 자리는 바깥쪽으로만 넓힌다. 안쪽은 끌어 옮기는 자리다. */
[data-h=e]::after,[data-h=ne]::after,[data-h=se]::after{left:0!important}[data-h=nw]::after,[data-h=sw]::after{right:0!important}[data-h=s]::after,[data-h=sw]::after,[data-h=se]::after{top:0!important}[data-h=nw]::after,[data-h=ne]::after,[data-h=rotate]::after{bottom:0!important}
[data-h=nw]{left:0;top:0;cursor:nwse-resize}[data-h=ne]{left:100%;top:0;cursor:nesw-resize}[data-h=sw]{left:0;top:100%;cursor:nesw-resize}[data-h=se]{left:100%;top:100%;cursor:nwse-resize}
[data-h=e]{left:100%;top:50%;border-radius:calc(4px*var(--h))!important;cursor:ew-resize}[data-h=s]{left:50%;top:100%;border-radius:calc(4px*var(--h))!important;cursor:ns-resize}[data-h=rotate]{left:50%;top:calc(-28px*var(--h));cursor:grab;background:#2f7bff!important}
.typing i,.box.many :is([data-h=e],[data-h=s],[data-h=rotate]){display:none}.box.many{border-style:dashed;border-width:calc(1.5px*var(--u))}
.marks i{position:fixed;box-sizing:border-box;border:calc(2px*var(--u)) solid #2f7bff}.net{position:fixed;box-sizing:border-box;border:calc(1.5px*var(--u)) solid #2f7bff;background:#2f7bff1f}
.gx,.gy{position:fixed;background:#ff3d81}.gx{top:0;bottom:0;width:calc(1.5px*var(--u))}.gy{left:0;right:0;height:calc(1.5px*var(--u))}[hidden]{display:none!important}</style>
<div class="hover" hidden></div><div class="marks"></div><div class="net" hidden></div><div class="box" hidden>${['nw', 'ne', 'sw', 'se', 'e', 's', 'rotate'].map((h) => `<i data-h="${h}"></i>`).join('')}</div><div class="gx" hidden></div><div class="gy" hidden></div>`;
    document.documentElement.append(host); scaleUi();
    ui.addEventListener('pointerdown', (e) => { const h = e.target.dataset?.h; if (!h || !selected || second(e)) return; e.preventDefault(); e.stopImmediatePropagation(); begin(h, e); host.setPointerCapture?.(e.pointerId);
      // 손잡이는 보이는 것보다 넓게 잡힌다. 그 넓힌 자리를 끌지 않고 누르기만 했으면 손잡이 밑의 다른 것을 고른다. 그러지 않으면 고른 것 바로 밑의 글이 눌리지 않는다.
      const r = e.target.getBoundingClientRect(), node = !e.shiftKey && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) ? hit(e.clientX, e.clientY) : null; if (drag && node && !floor(node) && !node.contains(selected)) drag.pick = node; });
  }
  /** 선(--u)과 손잡이(--h)의 크기. 손가락으로 쓰는 기기에서는 손잡이만 잡기 쉽게 1.5배로 한다. */
  const thick = () => (keyed.matches ? 1 : 1.5), scaleUi = () => { host?.style.setProperty('--u', String(1 / k)); host?.style.setProperty('--h', String(thick() / k)); };
  const wrap = (node, box, r = node.getBoundingClientRect()) => { Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }); };
  /** 요소가 화면에서 얼마나 돌아가 있는지(도) */
  function turned(node) { const m = [1, 0]; let x = m[0], y = m[1]; for (let n = node; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.rotate === 'none' && s.transform === 'none') continue; const { x: u, y: v } = own(n); [x, y] = [x * u[0] + y * v[0], x * u[1] + y * v[1]]; } return { angle: Math.atan2(y, x) * 180 / Math.PI, scale: Math.hypot(x, y) }; }
  function outline(node, box) {
    const { angle } = turned(node); if (Math.abs(angle) < 0.5) { box.style.transform = ''; wrap(node, box); return; }
    // 가운데는 같고, 가로 · 세로는 화면에 보이는 네모를 그 각도로 되돌려 구한다.
    const r = node.getBoundingClientRect(), [w, h] = sizeOf(node), a = angle * Math.PI / 180, c = Math.abs(Math.cos(a)), t = Math.abs(Math.sin(a)), zoom = r.width / (w * c + h * t || 1);
    Object.assign(box.style, { left: `${r.left + r.width / 2 - w * zoom / 2}px`, top: `${r.top + r.height / 2 - h * zoom / 2}px`, width: `${w * zoom}px`, height: `${h * zoom}px`, transform: `rotate(${angle}deg)` });
  }
  function line(x, y) { const a = ui.querySelector('.gx'), b = ui.querySelector('.gy'); a.hidden = x === null; b.hidden = y === null; if (x !== null) a.style.left = `${x}px`; if (y !== null) b.style.top = `${y}px`; }
  /** 발표가 장을 다시 그려 고른 요소가 새것으로 바뀌면 같은 자리의 새 요소를 이어서 고른다. 못 찾은 것은 고른 것에서 뺀다. */
  function follow(tell = true) {
    if (chosen.every((n) => n.isConnected)) return;
    const again = (n) => {
      if (n.isConnected) return n; const id = n.getAttribute(ATTR), at = player.nodeOf(id); if (at?.isConnected) return at;
      const meta = metas.get(id), found = meta?.path && player.locate({ id, ...meta }); if (found) player.bind(found, { id }); return found || null;
    };
    const kept = chosen.map(again).filter(Boolean), moving = drag?.all?.map((v) => again(v.node)); lastBox = null;
    if (moving?.every(Boolean)) { drag.all.forEach((v, i) => { v.node = moving[i]; }); drag.node = moving[0]; still(moving); } else if (moving) { const old = drag.all.map((v) => v.node); drag = null; line(null, null); pace(); unstill(old); }
    if (kept.length < chosen.length) pick(kept, tell); else { chosen = kept; selected = kept.at(-1); }
  }
  function frame() {
    follow(); prime(keyed.matches && editing && !typing && !drag && chosen.length === 1 && document.hasFocus() && !isSvg(selected) && roomy(selected) && (selected === primed || !selected.isContentEditable) ? selected : null);
    // 하나면 손잡이가 있는 테두리를, 여럿이면 저마다의 테두리와 그것을 모두 감싼 테두리를 그린다. 네모로 고르는 중에는 닿은 것의 테두리만 보인다.
    const box = ui.querySelector('.box'), net = drag?.type === 'net' && drag.live, nodes = !editing ? [] : net ? drag.found : chosen, rects = nodes.map((n) => n.getBoundingClientRect()), one = !net && nodes.length === 1, on = !net && rects.some((r) => r.width > 0 || r.height > 0);
    if (box.hidden === on) box.hidden = !on;
    const key = `${net}|${rects.map((r) => `${r.left}|${r.top}|${r.width}|${r.height}`)}`;
    if (key !== lastBox) {
      lastBox = key; ui.querySelector('.marks').replaceChildren(...(one ? [] : nodes.map((n) => { const mark = document.createElement('i'); outline(n, mark); return mark; })));
      if (on) { const r = around(rects); if (one) outline(nodes[0], box); else { box.style.transform = ''; wrap(null, box, r); } box.classList.toggle('many', !one); box.classList.toggle('small', Math.min(r.width, r.height) * k < 48 * thick()); for (const h of ['e', 's']) box.querySelector(`[data-h=${h}]`).hidden = isSvg(nodes[0]); }
    }
    for (const p of made) p.draw?.();
  }
  let page = null;
  const loop = () => {
    // 발표가 화면을 통째로 새로 쓰면(document.open) 창에 걸어 둔 듣기가 모두 떨어진다. 새 문서에 다시 건다.
    if (page !== document.documentElement && document.head && document.body) { page = document.documentElement; chosen = []; selected = typing = drag = null; player.state.hold = null; metas.clear(); document.head.append(reach); listen(); pace(); player.apply(player.state.edits); announce(); }
    if (!reach.isConnected) document.head?.append(reach);
    if (!host.isConnected) document.documentElement?.append(host); frame(); nextFrame(loop);
  };

  /** 글쇠의 글자. 한글로 치는 중에는 Ctrl+A 가 'ㅁ' 으로 오므로 글쇠의 자리로 본다. */
  const letter = (e) => ((e.ctrlKey || e.metaKey) && /^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : e.key).toLowerCase();
  /** 글쇠로 하는 일. 바깥 화면에 초점이 있을 때 누른 것도 key 메시지로 여기에 온다. */
  function strike(name, key, shifted, mod) {
    if (mod) { if (key === 'a') all(); else if (key === 'd') post('key', { key }); return; }
    if (!selected) { if (name === 'ArrowRight' || name === 'PageDown') step(1); else if (name === 'ArrowLeft' || name === 'PageUp') step(-1); return; }
    const n = shifted ? 10 : 1, by = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[name];
    if (by) { if (chosen.length === 1 && mover(selected) !== selected) select(mover(selected)); carry(movers(), (rects) => rects.map(() => by), { merge: 'nudge' }); } else if (name === 'Delete' || name === 'Backspace') post('key', { key: 'delete' });
    else if (name === 'Enter') { if (chosen.length === 1) type(selected); } else if (name === 'Escape') select(null);
  }
  const all = () => { if (editing) pick(pieces()); };
  /** 문서 차례로 다음(back 이면 앞) 조각을 고른다. 더 없으면 거짓을 돌려준다. */
  function tab(back) {
    const list = pieces(long()), to = !selected ? list.at(back ? -1 : 0) : back ? list.findLast((n) => selected.compareDocumentPosition(n) & 2) : list.find((n) => selected.compareDocumentPosition(n) & 4);
    if (!to) return false; select(to); if (long()) to.scrollIntoView({ block: 'nearest', behavior: 'instant' }); return true;
  }

  // ---------- 누르기 · 글쇠: 발표의 스크립트보다 먼저 받는다 ----------
  const inside = (e) => typing && typing.node.contains(e.target) && !typing.put.some((n) => n.contains(e.target));
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  const ours = (e) => e.composedPath()[0]?.dataset?.h && e.target === host;
  // 손가락이나 펜으로 누른 자리(touch)와 바로 앞에 누른 때와 자리(tapped)
  let touch = null, tapped = null, opened = -1000;
  /** 끌던 것을 처음 자리로 돌려놓는다. */
  function giveUp() { touch = tapped = null; const d = drag; if (!d) return; drag = null; line(null, null); ui.querySelector('.net').hidden = true; lastBox = null; pace(); if (d.type === 'net') return; nextFrame(() => unstill(d.all.map((v) => v.node))); if (d.live || d.all.some((v) => v.css.display)) post('reset'); }
  /** 두 손가락으로 벌리거나 오므리는 것인지. 끌던 것을 놓는다. 그러지 않으면 고른 것이 두 손가락 사이를 오간다. */
  const second = (e) => { if (e.pointerType !== 'touch' || e.isPrimary) return false; stop(e); giveUp(); return true; };
  /** 두 번 누른 자리의 글을 치거나 그림을 바꾼다. */
  function twice(e) { const node = hit(e.clientX, e.clientY); select(node); if (!node || (floor(node) && !hasText(node))) post('need-text'); else if (['img', 'image'].includes(node.localName)) post('need-image'); else type(node, [e.clientX, e.clientY]); }
  /** 손가락을 떼었을 때. 밀지 않고 누르기만 했으면 그것을 고르고, 잇달아 두 번 눌렀으면 글을 친다. 손가락과 펜은 dblclick 이 오지 않는 브라우저가 있어 직접 센다. */
  function lifted(e) {
    const was = touch; touch = null; if (!was || Math.hypot(e.clientX - was.x, e.clientY - was.y) > 10 / k) { tapped = null; return; } if (was.pick) select(was.pick);
    const now = e.timeStamp, again = tapped && was.at - tapped.at < 350 && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 30 / k; tapped = again ? null : { at: now, x: e.clientX, y: e.clientY }; if (again) { opened = now; twice(e); }
  }
  function listen() {
  addEventListener('pointerdown', (e) => {
    if (!editing || ours(e)) return; touch = null;
    if (inside(e)) { e.stopImmediatePropagation(); return; } if (second(e)) return;
    if (made.some((p) => p.press?.(e))) { stop(e); return; }
    stop(e); if (e.button) return; hold(true);
    window.focus(); post('focus');       // 누르기를 막아 두어서 글쇠가 이 화면으로 오지 않는다. 직접 옮긴다.
    const x = e.clientX, y = e.clientY, node = hit(x, y), bare = !node || floor(node), aside = !!node && (hasText(node) || blank(node)) && !painted(node, x, y) && !among(node, x, y); ui.querySelector('.hover').hidden = true;
    if (typing) finish(); if (e.pointerType !== 'mouse') touch = { x, y, at: e.timeStamp, pick: null };
    // Ctrl(Cmd)을 누른 채 누르면 그 자리에 겹친 것 가운데 바로 아래 것을 고른다. 거듭 누르면 차례로 내려가고, 맨 아래 다음은 맨 위다.
    if (e.ctrlKey || e.metaKey) { const list = layers(x, y); select(list[(Math.max(0, list.indexOf(selected)) + 1) % list.length] || node); return; }
    if (e.shiftKey && !bare && !aside) { toggle(node); return; }
    // 이미 고른 것 위에서 끌면 위에 다른 것이 겹쳐 있어도 고른 것이 움직이고, 끌지 않고 누르기만 하면 맨 위의 것 하나를 고른다. 화면을 덮은 것은 그림이나 글일 때만 끌린다.
    const under = document.elementsFromPoint(x, y), on = !e.shiftKey && chosen.find((n) => (floor(n) ? n === node && (hasText(n) || ['img', 'image', 'video', 'canvas'].includes(n.localName)) : under.includes(n) || n.contains(node)));
    if (on) { begin('move', e); if (on !== node || chosen.length > 1) drag.pick = node; return; }
    // 아래로 내려가는 쪽은 손가락으로 밀어 내려야 한다. 밀지 않고 떼었을 때만 고르고(lifted), 고른 뒤에 끌 때만 옮긴다.
    if (e.pointerType === 'touch' && document.documentElement.scrollHeight > innerHeight * 1.2) { touch.pick = node; return; }
    // 글 옆의 빈 곳을 누르면 그 글을 고르지만, 거기서 끌면 바탕에서처럼 네모로 여럿을 고른다.
    if (bare || aside) { drag = { type: 'net', x, y, live: false, add: e.shiftKey, base: e.shiftKey ? chosen.filter((n) => !floor(n)) : [], pick: node }; return; }
    select(node); begin('move', e);
  }, true);
  addEventListener('pointermove', (e) => {
    if (!editing) return; if (e.pointerType === 'touch' && !e.isPrimary) { stop(e); return; }
    if (drag) { stop(e); moveDrag(e); return; }
    if (inside(e)) { e.stopImmediatePropagation(); return; }
    if (ours(e)) return;
    e.stopImmediatePropagation();
    const node = e.pointerType === 'touch' ? null : hit(e.clientX, e.clientY), hover = ui.querySelector('.hover');
    hover.hidden = !node || chosen.includes(node); if (!hover.hidden) wrap(node, hover);
  }, true);
  addEventListener('pointerup', (e) => { if (!editing) return; if (!inside(e)) e.stopImmediatePropagation(); if (e.pointerType === 'touch' && !e.isPrimary) return; if (drag) endDrag(); lifted(e); }, true);
  addEventListener('pointercancel', (e) => { if (!editing) return; if (!inside(e)) e.stopImmediatePropagation(); giveUp(); }, true);      // 쪽을 밀어 내리기 시작했거나 기기가 손가락을 가져갔다
  addEventListener('dblclick', (e) => { if (!editing || inside(e)) return; stop(e); if (!e.shiftKey && !e.ctrlKey && !e.metaKey && !(e.timeStamp - opened < 500)) twice(e); }, true);
  for (const name of ['click', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'contextmenu', 'submit', 'dragstart', 'auxclick', 'mouseover', 'mouseenter']) addEventListener(name, (e) => { if (!editing || ours(e)) return; if (inside(e)) { e.stopImmediatePropagation(); if (name === 'click') e.preventDefault(); return; } if (/^touch|^mouse(over|enter|move)$/.test(name)) { e.stopImmediatePropagation(); if (/^touch(start|move)$/.test(name) && drag && e.cancelable) e.preventDefault(); } else stop(e); }, { capture: true, passive: false });      // 끄는 손가락에 브라우저가 밀기나 글 고르기로 답하지 않게
  addEventListener('wheel', (e) => { if (editing) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  addEventListener('keydown', (e) => {
    if (e.__oe) return;
    const mod = e.ctrlKey || e.metaKey, key = letter(e);
    if (!editing) return;
    if (!typing && made.some((p) => p.key?.(e, mod, key))) { stop(e); return; }
    if (primed && !mod && !e.altKey && (e.isComposing || e.key === 'Process' || (e.key.length === 1 && e.key !== ' '))) { e.stopImmediatePropagation(); write(); return; }
    if (typing) { e.stopImmediatePropagation(); recall(); if (e.key === 'Escape') { e.preventDefault(); finish(); } else if (mod && key === 's') { e.preventDefault(); finish(); post('save'); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); document.execCommand('insertLineBreak'); } return; }
    if (mod && 'zys'.includes(key)) { stop(e); post('key', { key: key === 'z' && e.shiftKey ? 'y' : key }); return; }
    if (e.key === 'Tab' && !mod && !e.altKey) {
      if (tab(e.shiftKey)) { stop(e); return; }
      // 더 고를 것이 없으면 막지 않는다. 발표에 있는 단추에 걸리지 않고 곧장 바깥 단추로 나가게 잠깐만 막아 둔다.
      e.stopImmediatePropagation(); document.body.inert = true; later(() => { document.body.inert = false; }); return;
    }
    if (mod && !'ad'.includes(key)) return;
    // 길게 내려가는 쪽은 고른 것이 없으면 글쇠로 오르내린다.
    if (!mod && !selected && [' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key) && long()) { e.stopImmediatePropagation(); return; }
    stop(e); strike(e.key, key, e.shiftKey, mod);
  }, true);
  // 미리 넣어 둔 커서에서는 글자만 받는다. 굵게나 낱말 지우기 같은 브라우저의 글쇠는 듣지 않는다.
  addEventListener('compositionstart', write, true); addEventListener('beforeinput', (e) => { if (!primed) return; if (/^insert(Composition)?Text$/.test(e.inputType)) write(); else e.preventDefault(); }, true);
  for (const name of ['keyup', 'keypress', 'beforeinput', 'input', 'paste', 'copy', 'cut']) addEventListener(name, (e) => {
    if (!editing || e.__oe) return; e.stopImmediatePropagation();
    if (!typing && made.some((p) => p.clip?.(e))) e.preventDefault();
    // 단추(button)와 접는 제목(summary)은 띄어쓰기를 누르기로 받아 글에 적지 않는다. 직접 적는다.
    if (name === 'keypress' && typing && e.key === ' ' && typing.node.closest('button,summary')) { e.preventDefault(); document.execCommand('insertText', false, ' '); }
    if (name === 'paste' && typing) { e.preventDefault(); (e.clipboardData?.getData('text/plain') || '').replace(/\r/g, '').split('\n').forEach((text, i) => { if (i) document.execCommand('insertLineBreak'); if (text) document.execCommand('insertText', false, text); }); }
  }, true);
  addEventListener('selectionchange', recall, true);
  addEventListener('blur', () => { if (drag) endDrag(); });
  addEventListener('onbatang:change', tellDeck); addEventListener('message', heard); addEventListener('load', () => { tellDeck(); announce('palette'); });
  made = parts.map((p) => p(kit));
  }

  // ---------- 장 넘기기 ----------
  const deck = () => { try { const s = window.onbatangPresentation?.getState?.(); return Number.isInteger(s?.index) && Number.isInteger(s?.total) ? { index: s.index, total: s.total } : null; } catch { return null; } };
  const tellDeck = () => post('deck', { deck: deck() });
  function step(by, to = null) {
    if (typing) finish(); select(null); prime(null); close();
    const d = deck();
    try {
      if (d && window.onbatangPresentation.go) window.onbatangPresentation.go(Math.max(0, Math.min(d.total - 1, to ?? d.index + by)));
      else if (to !== null) { /* 장 번호로는 갈 수 없는 발표 */ } else if (window.Reveal?.next) { if (by > 0) window.Reveal.next(); else window.Reveal.prev(); } else {
        const key = by > 0 ? 'ArrowRight' : 'ArrowLeft';
        for (const name of ['keydown', 'keyup']) { const e = new KeyboardEvent(name, { key, code: key, keyCode: by > 0 ? 39 : 37, which: by > 0 ? 39 : 37, bubbles: true, cancelable: true }); e.__oe = true; (document.activeElement || document.body).dispatchEvent(e); }
      }
    } catch (error) { console.warn(error); }
    hold(false); later(tellDeck, 60);
  }
  /** 문서가 :root 에 적어 둔 색 이름들. 하나를 바꾸면 그 색을 쓰는 곳이 모두 바뀐다. */
  function palette() {
    const found = new Map(), root = getComputedStyle(document.documentElement);
    for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch { continue; } if (sheet.ownerNode?.id === 'onba-html-edits') continue; for (const r of rules) if (r.selectorText && /(^|,)\s*(:root|html)\s*(,|$)/.test(r.selectorText)) for (const name of r.style) if (name.startsWith('--')) found.set(name, 1); }
    const out = []; for (const name of found.keys()) { const v = root.getPropertyValue(name).trim(); if (/^(#[\da-f]{3,8}|rgba?\(|hsla?\(|oklch\()/i.test(v) && CSS.supports('color', v)) out.push({ name, color: hex(v) || '#ffffff' }); if (out.length >= 24) break; }
    return out;
  }

  function heard(e) {
    const m = e.data; if (e.source !== parent || m?.channel !== channel) return;
    if (m.type === 'apply') {
      player.apply(m.edits); lastBox = null;
      if (m.select !== undefined) pick(m.select === null ? [] : [m.select].flat(), false); else follow(false);
      tellPicked();
    }
    else if (m.type === 'view') { k = m.k; scaleUi(); lastBox = null; }
    else if (m.type === 'mode') {
      if (typing) finish(); editing = m.editing; player.show(!editing); if (!editing) { select(null); close(); hold(false); }
      pace(); ui.querySelector('.hover').hidden = true; reach.disabled = !editing;
    }
    else if (m.type === 'parent') { if (selected?.parentElement && selected.parentElement !== document.body) select(selected.parentElement); }
    else if (m.type === 'type' && editing) { const node = m.id === undefined ? selected : player.nodeOf(m.id); if (node) type(node); }
    else if (m.type === 'finish') { finish(); post('finished', { request: m.request }); }
    else if (m.type === 'cancel') finish(true);
    else if (m.type === 'insert') insert(m);
    else if (m.type === 'copy') copy(m.id);
    else if (m.type === 'all') all();
    else if (m.type === 'key') { const e = { key: String(m.key), shiftKey: m.shift === true, ctrlKey: m.mod === true, metaKey: false, altKey: false }, key = e.key.toLowerCase(); if (editing && !typing && !made.some((p) => p.key?.(e, e.ctrlKey, key))) strike(e.key, key, e.shiftKey, e.ctrlKey); }
    else if (m.type === 'step') step(m.by, m.to);
    else if (m.type === 'turn') turn(m.to);
    else if (m.type === 'hold') hold(m.on === true);
    else if (m.type === 'fit') fit = m.fit;
    else if (m.type === 'measure') post('measured', { request: m.request, sizes: sizes(), long: long() });
    else if (m.type === 'font') face(m);
    for (const p of made) p.hear?.[m.type]?.(m);
  }
  /** 글꼴 넣기. as 는 글꼴 바꾸기에서 원본이 쓰는 이름이고, css 가 빈 글이면 뺀다. */
  function face({ id, css, as }) {
    const key = as === undefined ? 'onbaHtmlFont' : 'onbaHtmlFontAs', name = as ?? id, old = [...document.querySelectorAll('style')].find((n) => n.dataset[key] === name);
    if (old && (as !== undefined || !css)) old.remove(); else if (old) return;
    if (css) { const s = document.createElement('style'); s.dataset[key] = name; s.textContent = css; document.head.append(s); }
  }
  // 발표에는 누를 수 없게 해 둔 글과 그림이 많다. 고치는 동안에는 모두 고를 수 있게 한다.
  const reach = document.createElement('style'); reach.textContent = '*:not(#_oe#_oe#_oe){pointer-events:auto!important;user-select:auto!important}[data-oe-hold]:not(#_oe#_oe#_oe){transition:none!important}[data-oe-ready]:not(#_oe#_oe#_oe){caret-color:transparent!important;outline:none!important}';
  /** 창 크기에 따라 글이 커지고 작아지는 발표인지 바깥에서 잴 수 있게, 글마다 놓인 크기를 알려 준다(무대를 통째로 줄이는 transform 은 세지 않는다). */
  function sizes() {
    const all = [...document.body.querySelectorAll('*')].filter((n) => n.localName !== 'script' && n.localName !== 'style' && !n.closest('button') && [...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim()));
    const shown = all.filter((n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; });
    return (shown.length > 2 ? shown : all).slice(0, 80).map((n) => parseFloat(getComputedStyle(n).fontSize) * (isSvg(n) ? n.ownerSVGElement.clientWidth || 1 : 1));
  }
  // 장으로 넘기지 않고 아래로 길게 내려가는 문서인지. 글꼴과 그림이 다 온 뒤에 한 번 더 본다.
  const long = () => !deck() && document.documentElement.scrollHeight > innerHeight * 1.2;
  const announce = (type = 'ready') => post(type, { deck: deck(), palette: palette(), long: long() });
  /** 나눈 부분들이 쓰는 것 */
  const kit = {
    player, post, k: () => k, fit: () => fit, editing: () => editing, typing: () => !!typing, selected: () => selected, picked, pick, pieces,
    idOf, metaOf, editOf, cssOf, info, isSvg, seen, painted, unit, wide, hit, home, ground, basis, moved, shift, loose, sizeOf, own, mover, movers, round, clear, hex, hasText, room, carry, land, scaled: player.scaled,
    type, finish, freeze, hold, step, changes, adds,
    twin, borrow, lends, long, OWN, whole, rise, calm,
    later,      // 발표의 시간을 멈춘 동안에도 도는 setTimeout
  };
  const ready = () => { if (host) return; page = document.documentElement; document.head.append(reach); build(); listen(); loop(); announce(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true }); else ready();
}

/** 고치는 화면의 문서 앞에 넣는 스크립트 */
export const runtimeScript = (channel, edits) => `<script>(${htmlEditRuntime.toString()})((${installEdits.toString()})(${JSON.stringify(edits).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')}),${JSON.stringify(channel)},[${htmlEditArrange.toString()},${htmlEditDeck.toString()},${htmlEditWords.toString()},${htmlEditClip.toString()},${htmlEditShape.toString()},${htmlEditPicture.toString()},${htmlEditFit.toString()}]);</script>`;
