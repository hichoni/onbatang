// 꾸미는 화면의 확대와 화면 옮기기. 100% 는 화면에 맞춘 크기이고, 저장하지 않는다(자료를 열 때마다 맞춤으로 시작).
// 장을 CSS transform 으로 늘이지 않고 실제 너비를 바꾼다(app.css 의 --cv-zoom): 손잡이와 테두리는 화면에서 늘 같은 크기이고,
// 편집기는 장의 화면 위치(getBoundingClientRect)로 셈하므로 끌기 · 크기 바꾸기 · 자르기가 그대로 맞는다.
import {el} from './ui.js';

export const ZOOM_MIN = 0.25, ZOOM_MAX = 4;
const STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4];

export const clampZoom = value => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number.isFinite(value) ? value : 1));
/** 단추 · 글쇠의 한 걸음: 지금 값보다 큰(작은) 다음 눈금. */
export function stepZoom(zoom, direction) {
  if (direction > 0) return STEPS.find(step => step > zoom + 0.005) ?? ZOOM_MAX;
  return [...STEPS].reverse().find(step => step < zoom - 0.005) ?? ZOOM_MIN;
}
/** Ctrl+휠 한 번의 배율. 마우스 한 칸은 1.2배쯤, 트랙패드의 잔걸음은 그만큼 조금씩. */
export function wheelFactor({deltaY = 0, deltaMode = 0} = {}) {
  const by = deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? 240 : 1);
  return Math.exp(-Math.max(-18, Math.min(18, by)) * 0.01);
}
/** 두 손가락: 시작할 때의 배율과 벌어진 거리로 지금 배율을 낸다. */
export const pinchZoom = (zoom, from, to) => clampZoom(zoom * Math.max(1, to) / Math.max(1, from));

// 글을 쓰는 곳 · 스페이스를 제 뜻으로 쓰는 것. 여기서는 스페이스를 가져가지 않는다.
const SPACE_KEEPS = 'input:not([type=range],[type=checkbox],[type=radio],[type=color],[type=file],[type=button]),textarea,audio,video,iframe,[role="textbox"],.cv-activity-config';
const PRESSABLE = 'button,summary,[role="button"]';
const editable = node => !!node?.isContentEditable;

/**
 * @param canvas   장을 놓는 작업대(.cv-canvas)
 * @param stage    편집기의 꾸미기 판(.fe-stage)
 * @param cancelGesture 이미 시작한 끌기를 처음 자리로 되돌리고 그만두는 편집기의 함수(두 손가락으로 바뀔 때)
 * @param clear    도구 칸에 가려지지 않은 작업대의 네모 {left, top, right, bottom}. 없으면 작업대 전체
 * @returns { controls, zoom(), setZoom, fit, reveal, picked, destroy }
 */
export function bindCanvasView({canvas, stage, cancelGesture = () => {}, clear = () => canvas.getBoundingClientRect()}) {
  const controller = new AbortController();
  const on = (node, type, fn, options = {}) => node.addEventListener(type, fn, {...options, signal: controller.signal});
  const sheet = el('div', {class: 'cv-canvas-sheet'}, stage);
  const view = el('div', {class: 'cv-canvas-view'}, sheet);
  const bars = {x: el('span', {class: 'cv-pan-bar x', 'aria-hidden': 'true'}), y: el('span', {class: 'cv-pan-bar y', 'aria-hidden': 'true'})};
  canvas.prepend(view, bars.x, bars.y);

  const button = (label, title, text, run, cls = '') => el('button', {class: `cv-zoom-btn${cls}`, type: 'button', 'aria-label': label, title, onClick: run}, text);
  const value = el('output', {class: 'cv-zoom-value', 'aria-live': 'polite', 'aria-label': '지금 크기'}, '100%');
  const minus = button('작게 보기', '작게 보기 (Ctrl -)', '−', () => step(-1));
  const plus = button('크게 보기', '크게 보기 (Ctrl +)', '+', () => step(1));
  const fitButton = button('화면에 맞추기', '화면에 맞추기 (Ctrl 0)', '맞춤', () => fit(), ' cv-zoom-fit');
  const controls = el('div', {class: 'cv-zoom', role: 'group', 'aria-label': '화면 크기', dataset: {viewControl: ''}}, minus, value, plus, fitButton);
  // 마우스로 크기를 바꿔도 고치던 글과 고른 조각의 초점을 가져오지 않는다.
  on(controls, 'mousedown', event => { if (canvas.contains(document.activeElement)) event.preventDefault(); });

  let zoom = 1, centre = null, wheelAnchor = null, frame = 0;
  let space = false, pan = null, pinch = null;
  const touches = new Map();         // 작업대에 닿아 있는 손가락들
  const down = new Set();            // 작업대에서 누르고 있는 포인터(끄는 중에는 글쇠 · 휠로 화면을 바꾸지 않는다)

  // 큰 창 · 발표 · HTML 화면 · 만드는 중에는 듣지 않는다.
  const active = () => canvas.isConnected && canvas.clientWidth > 0 && !canvas.closest('[inert]') && !document.querySelector('.modal-backdrop,.cv-show');
  const own = target => target instanceof Node && canvas.contains(target) && !target.closest?.('.cv-activity-config');
  const middle = (r = canvas.getBoundingClientRect()) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
  const fraction = (x, y) => { const r = stage.getBoundingClientRect(); return [(x - r.left) / (r.width || 1), (y - r.top) / (r.height || 1)]; };
  // 장의 (fx, fy) 자리를 화면의 (x, y) 에 놓는다.
  function place([fx, fy], x, y) {
    const r = stage.getBoundingClientRect();
    view.scrollLeft += r.left + fx * r.width - x;
    view.scrollTop += r.top + fy * r.height - y;
    settle();
  }
  function settle() {
    centre = zoom > 1 ? fraction(...middle()) : null;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(paint);
  }
  // 옮기는 막대, 그리고 장 위에 뜨는 안내가 보이는 곳에 있게 하는 자리(--cv-view-x · --cv-view-y).
  function paint() {
    const box = canvas.getBoundingClientRect();
    for (const [axis, size, scroll, total, client] of [['x', 'width', view.scrollLeft, view.scrollWidth, view.clientWidth], ['y', 'height', view.scrollTop, view.scrollHeight, view.clientHeight]]) {
      const bar = bars[axis], range = total - client;
      bar.hidden = !(zoom > 1 && range > 1);
      if (bar.hidden) continue;
      const room = client - 20, length = Math.max(36, room * client / total);
      bar.style[size] = `${length}px`;
      bar.style.transform = `translate${axis.toUpperCase()}(${10 + (room - length) * scroll / range}px)`;
    }
    if (zoom <= 1) { stage.style.removeProperty('--cv-view-x'); stage.style.removeProperty('--cv-view-y'); return; }
    const r = stage.getBoundingClientRect();
    stage.style.setProperty('--cv-view-x', `${(Math.max(r.left, box.left) + Math.min(r.right, box.right)) / 2 - r.left}px`);
    stage.style.setProperty('--cv-view-y', `${Math.max(0, box.top - r.top)}px`);
  }
  function apply(next) {
    zoom = clampZoom(next);
    if (Math.abs(zoom - 1) < 0.0005) zoom = 1;
    canvas.style.setProperty('--cv-zoom', String(zoom));
    canvas.classList.toggle('cv-zoomed', zoom > 1);
    canvas.classList.toggle('cv-off-fit', zoom !== 1);
    if (zoom <= 1) { view.scrollLeft = 0; view.scrollTop = 0; }
    value.textContent = `${Math.round(zoom * 100)}%`;
    minus.disabled = zoom <= ZOOM_MIN; plus.disabled = zoom >= ZOOM_MAX;
    fitButton.setAttribute('aria-pressed', String(zoom === 1));
  }
  /** (x, y): 확대해도 그 자리에 머물 화면의 점. 없으면 고른 조각의 가운데, 고른 것이 없거나 안 보이면 작업대의 가운데. */
  function setZoom(next, x, y, at = null) {
    if (x == null) [x, y] = focusPoint();
    const kept = at || fraction(x, y);
    apply(next);
    place(kept, x, y);
  }
  function picked() {
    return [...stage.querySelectorAll('.fe-sel,.fe-groupbox')].find(node => !node.hidden && node.getClientRects().length)?.getBoundingClientRect() || null;
  }
  function focusPoint(r = picked()) {
    const box = clear();
    if (r) {
      const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
      if (x > box.left && x < box.right && y > box.top && y < box.bottom) return [x, y];
    }
    return middle(box);
  }
  // 고른 테두리는 다음 그리기에서야 새 크기를 따라온다: 키우기 전에 장 안의 자리를 적어 두고, 이어 누르는 동안 그것을 쓴다.
  let held = null;
  function step(direction) {
    wheelAnchor = null;
    const r = picked();
    if (r && !held) {
      held = [fraction(r.left, r.top), fraction(r.right, r.bottom)];
      requestAnimationFrame(() => requestAnimationFrame(() => { held = null; }));
    }
    const [from, to] = held || [];
    const spot = () => { const s = stage.getBoundingClientRect(); return {left: s.left + from[0] * s.width, top: s.top + from[1] * s.height, right: s.left + to[0] * s.width, bottom: s.top + to[1] * s.height}; };
    setZoom(stepZoom(zoom, direction), ...focusPoint(from ? spot() : null));
    if (from) reveal(spot());
  }
  function fit() { wheelAnchor = null; apply(1); settle(); }
  function scrollBy(dx, dy) { view.scrollLeft += dx; view.scrollTop += dy; settle(); }
  /** 고른 조각이 확대한 화면 밖에 있으면(막 넣은 것, 단추로 키워 밀려난 것) 다 보일 만큼만 옮긴다. */
  function reveal(r = picked()) {
    if (!r || zoom <= 1) return;
    const box = clear(), edge = 40;            // 돌리기 손잡이까지 보이게
    const by = (from, to, low, high) => {
      if (to - from <= high - low - edge * 2) return from < low + edge ? from - low - edge : to > high - edge ? to - high + edge : 0;
      const at = (from + to) / 2;
      return at < low + edge || at > high - edge ? at - (low + high) / 2 : 0;       // 화면보다 크면 가운데만 맞춘다
    };
    const dx = by(r.left, r.right, box.left, box.right), dy = by(r.top, r.bottom, box.top, box.bottom);
    if (dx || dy) scrollBy(dx, dy);
  }

  // ---------- 휠 ----------
  on(canvas, 'wheel', event => {
    if (!own(event.target) || !active()) return;
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();                       // 브라우저 화면 전체가 커지지 않게
      if (down.size || pan || pinch) return;
      const now = performance.now(), {clientX: x, clientY: y} = event;
      // 같은 자리에서 이어 굴리면 처음 가리킨 점을 그대로 쓴다(반올림이 쌓여 밀리지 않게).
      if (!wheelAnchor || wheelAnchor.x !== x || wheelAnchor.y !== y || now - wheelAnchor.at > 600) wheelAnchor = {x, y, point: fraction(x, y)};
      wheelAnchor.at = now;
      setZoom(zoom * wheelFactor(event), x, y, wheelAnchor.point);
      return;
    }
    if (zoom <= 1) return;
    event.preventDefault();
    if (down.size || pan || pinch) return;
    wheelAnchor = null;
    const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? view.clientHeight : 1;
    const [dx, dy] = event.shiftKey && !event.deltaX ? [event.deltaY, 0] : [event.deltaX, event.deltaY];
    scrollBy(dx * unit, dy * unit);
  }, {passive: false});
  // 맥 사파리의 트랙패드 두 손가락. 아이폰 · 아이패드의 손가락은 아래의 포인터가 맡고 페이지 확대만 막는다.
  let gestureFrom = 1;
  on(canvas, 'gesturestart', event => { if (!own(event.target)) return; event.preventDefault(); gestureFrom = zoom; });
  on(canvas, 'gesturechange', event => { if (!own(event.target)) return; event.preventDefault(); if (!touches.size) setZoom(gestureFrom * event.scale, event.clientX, event.clientY); });

  // ---------- 글쇠 ----------
  let pressed = null;                // 작업대 밖에서 마지막으로 누른 것: 초점이 마우스로 간 것인지 글쇠(Tab)로 간 것인지 가른다
  let over = false;                  // 마우스가 작업대 위에 있다
  let used = false;                  // 스페이스를 누른 동안 화면을 옮겼다
  on(window, 'pointerdown', event => { if (!own(event.target)) pressed = event.target; }, {capture: true});
  on(window, 'pointermove', event => { over = own(event.target); }, {capture: true, passive: true});
  const hand = () => canvas.classList.toggle('cv-hand', space || !!pan);
  const letGo = () => { if (!space) return; space = false; used = false; hand(); };
  on(document, 'keydown', event => {
    if (event.key === 'Tab') pressed = null;
    if (event.defaultPrevented || event.isComposing || !active()) return;
    if ((event.ctrlKey || event.metaKey) && !event.altKey) {
      const direction = ['Equal', 'NumpadAdd'].includes(event.code) ? 1 : ['Minus', 'NumpadSubtract'].includes(event.code) ? -1 : 0;
      if (!direction && !['Digit0', 'Numpad0'].includes(event.code)) return;
      event.preventDefault();
      if (down.size || pan || pinch) return;
      if (direction) step(direction); else fit();
      return;
    }
    if (event.code !== 'Space' || event.altKey || event.shiftKey) return;
    const target = event.target;
    if (editable(target) || target.closest?.(SPACE_KEEPS)) return;
    // 단추를 마우스로 누르면 초점이 거기 남는다. 그 뒤 작업대 위에서 누른 스페이스는 화면 옮기기이고,
    // Tab 으로 간 단추에서는 그대로 누르기다(누른 채 화면을 끌었으면 떼어도 단추를 누르지 않는다).
    const button = target.closest?.(PRESSABLE), mine = !button && (target === document.body || own(target));
    if (mine) event.preventDefault();
    else if (over && pressed instanceof Node && target.contains(pressed)) { event.preventDefault(); used = true; }
    else if (!button) return;
    if (!space) { space = true; hand(); }
  });
  on(window, 'keyup', event => { if (event.code !== 'Space') return; if (used) event.preventDefault(); letGo(); }, {capture: true});
  on(window, 'blur', () => { letGo(); endPan(); touches.clear(); pinch = null; down.clear(); });

  // ---------- 끌어서 화면 옮기기 ----------
  function startPan(event, axis = '') {
    used = space;
    pan = {id: event.pointerId, x: event.clientX, y: event.clientY, left: view.scrollLeft, top: view.scrollTop, axis};
    canvas.classList.add('cv-grabbing');
    hand();
    try { canvas.setPointerCapture(event.pointerId); } catch { /* 잡지 못해도 창에서 움직임을 듣는다 */ }
  }
  function movePan(event) {
    const dx = event.clientX - pan.x, dy = event.clientY - pan.y;
    if (pan.axis) {
      // 막대를 끌면 막대가 간 만큼의 비율로 화면이 간다.
      const across = pan.axis === 'x', total = across ? view.scrollWidth : view.scrollHeight, client = across ? view.clientWidth : view.clientHeight;
      const length = bars[pan.axis].getBoundingClientRect()[across ? 'width' : 'height'], ratio = (total - client) / Math.max(1, client - 20 - length);
      if (across) view.scrollLeft = pan.left + dx * ratio; else view.scrollTop = pan.top + dy * ratio;
    } else { view.scrollLeft = pan.left - dx; view.scrollTop = pan.top - dy; }
    settle();
  }
  function endPan() {
    if (!pan) return;
    const {id} = pan;
    pan = null;
    canvas.classList.remove('cv-grabbing');
    hand();
    try { canvas.releasePointerCapture(id); } catch { /* 이미 놓았다 */ }
  }
  const stop = event => { event.preventDefault(); event.stopImmediatePropagation(); };

  // ---------- 두 손가락 ----------
  const spread = () => {
    const [a, b] = [...touches.values()];
    return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, far: Math.hypot(a.x - b.x, a.y - b.y)};
  };
  function startPinch() {
    cancelGesture();                                // 첫 손가락이 시작한 끌기 · 고르기 · 길게 누르기를 처음으로 되돌린다
    endPan();
    holdPinch();
  }
  // 지금 닿아 있는 두 손가락을 기준으로 삼는다.
  function holdPinch() {
    const at = spread();
    pinch = {zoom, far: at.far, point: fraction(at.x, at.y)};
  }
  function movePinch() {
    const at = spread(), next = pinchZoom(pinch.zoom, pinch.far, at.far);
    apply(next);
    if (zoom > 1) place(pinch.point, at.x, at.y); else settle();
  }

  // 창에서 먼저 듣는다: 화면을 옮기는 누름은 편집기(고르기 · 자르기 적용)에 닿지 않아야 한다.
  on(window, 'pointerdown', event => {
    if (!own(event.target) || !active()) return;
    const bar = event.target.closest('.cv-pan-bar');
    if (pan) { if (event.pointerId !== pan.id) stop(event); return; }
    if (event.pointerType !== 'touch' && (event.button === 1 || (event.button === 0 && (space || bar)))) {
      if (down.size) return;
      stop(event);
      startPan(event, bar ? (bar === bars.x ? 'x' : 'y') : '');
      return;
    }
    down.add(event.pointerId);
    if (event.pointerType !== 'touch') return;
    // 놓은 것을 듣지 못한 손가락이 남아 있으면(화면이 잠겼다 켜진 때 등) 새로 센다.
    if (event.isPrimary) { touches.clear(); pinch = null; }
    touches.set(event.pointerId, {x: event.clientX, y: event.clientY, sx: event.clientX, sy: event.clientY, target: event.target, alone: event.isPrimary});
    if (touches.size === 2) { for (const one of touches.values()) one.alone = false; startPinch(); }
    if (touches.size >= 2) stop(event);
  }, {capture: true});
  // 빈 자리(와 잠근 바탕)를 한 손가락으로 밀면 화면이 간다. 조각 · 손잡이 · 고치는 글 · 자르기는 편집기가 맡는다.
  function empty(one) {
    if (editable(one.target) || one.target.closest?.('.fe-h,.fe-crop-source,.fe-grow,button')) return false;
    if (stage.classList.contains('fe-cropping')) return true;       // 자르는 동안 다른 조각은 끌리지 않는다
    return !one.target.closest?.('.fi') || (zoom > 1 && !!stage.querySelector('.fe-sel.locked:not([hidden])'));
  }
  on(window, 'pointermove', event => {
    if (pan && event.pointerId === pan.id) { event.stopImmediatePropagation(); movePan(event); return; }
    const one = touches.get(event.pointerId);
    if (!one) return;
    const [dx, dy] = [event.clientX - one.x, event.clientY - one.y];
    one.x = event.clientX; one.y = event.clientY;
    if (pinch) { event.stopImmediatePropagation(); if (touches.size === 2) movePinch(); return; }
    if (!one.alone) { event.stopImmediatePropagation(); return; }     // 두 손가락이 끝난 뒤 남은 손가락
    if (!one.pan) {
      if (Math.hypot(one.x - one.sx, one.y - one.sy) < 8 || !empty(one)) return;
      cancelGesture();
      one.pan = true;
    }
    event.stopImmediatePropagation();
    if (zoom > 1) scrollBy(-dx, -dy);
  }, {capture: true});
  const lift = event => {
    down.delete(event.pointerId);
    if (pan && event.pointerId === pan.id) { event.stopImmediatePropagation(); endPan(); }
    if (!touches.delete(event.pointerId)) return;
    if (pinch) { if (touches.size < 2) pinch = null; else if (touches.size === 2) holdPinch(); }      // 셋 가운데 하나를 떼면 남은 둘로 다시 잰다
  };
  on(window, 'pointerup', lift, {capture: true});
  on(window, 'pointercancel', lift, {capture: true});
  // 가운데 단추의 저절로 넘기기, 스페이스를 누른 채 누른 뒤의 누름 처리를 막는다.
  on(window, 'mousedown', event => { if ((event.button === 1 || (event.button === 0 && space)) && own(event.target) && active()) stop(event); }, {capture: true});
  on(window, 'click', event => { if (space && own(event.target)) stop(event); }, {capture: true});
  on(window, 'dblclick', event => { if (space && own(event.target)) stop(event); }, {capture: true});

  on(view, 'scroll', settle);
  // 창 크기 · 칸 너비가 바뀌어도 보던 곳을 가운데에 둔다.
  const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (centre) place(centre, ...middle()); else paint(); }) : null;
  watcher?.observe(canvas);
  apply(1);
  paint();
  return {
    controls, setZoom, fit, reveal: () => reveal(), picked, zoom: () => zoom,
    destroy() { controller.abort(); watcher?.disconnect(); cancelAnimationFrame(frame); },
  };
}
