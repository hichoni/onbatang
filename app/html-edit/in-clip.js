// 고치는 화면 안: 복사, 붙여넣기, 그림 놓기, 모양 복사. runtime.js 가 글자로 꺼내 틀 안에 넣는다. 함수 바깥의 것을 쓰지 않는다.
// - 복사한 요소는 이 안에 담아 두고, 컴퓨터 클립보드에는 그 글을 적는다. 붙일 때 클립보드의 글이 그대로면 담아 둔 요소를, 그사이 다른 것을 복사했으면 그것을 넣는다(온바탕 편집기와 같다).
// - 그림과 글은 바깥(tool-clip.js)에 건네고, 거기서 거른 것만 다시 받아 넣는다.
// - '눌러 보기'에서 링크나 놓은 파일 때문에 틀이 다른 쪽으로 떠나지 않게 막는다.
export function htmlEditClip(kit) {
  const { player, post } = kit, ATTR = 'data-oe', NS = 'http://www.w3.org/2000/svg', MOST = 100, DEEP = 300;
  // 발표가 화면을 새로 쓰면 이 함수를 다시 부른다. 담아 둔 것은 그대로 남아야 한다.
  const mine = kit.clip ||= { held: null, brush: null, look: null };
  const sheet = document.createElement('style');

  // ---------- 복사 ----------
  // 다른 장에서는 그 장의 css 가 달라 모습이 바뀔 수 있다. 복사할 때 본 값을 모두 적어 두고, 붙인 뒤 달라진 것만 직접 적는다.
  // 물려주는 값(글자)을 먼저, 크기를 맨 나중에 맞춘다. 앞의 것을 맞추면 뒤의 것은 저절로 같아질 때가 많다.
  const FIRST = /^(color|font-.+|line-height|letter-spacing|direction|writing-mode|white-space.*)$/, SIZE = /^(width|height|top|left|right|bottom|margin-.+|grid-template-(columns|rows))$/, ROUNDS = [FIRST, null, SIZE], roundOf = (name) => (FIRST.test(name) ? 0 : SIZE.test(name) ? 2 : 1);
  const SKIP = /^(-webkit-(?!text-|line-clamp|box-orient)|transform-origin|perspective-origin|inline-size|block-size|(min|max)-(inline|block)|(margin|padding|border|inset)-(inline|block)|animation|transition|cursor|pointer-events|user-select)/, PLACED = /^(position|top|left|right|bottom|margin-.+|z-index|float)$/;
  const values = (n) => { const s = getComputedStyle(n), out = {}; for (const name of s) if (!SKIP.test(name) && !kit.lends(s.getPropertyValue(name))) out[name] = s.getPropertyValue(name); return out; };
  const parts = (n) => [n, ...n.querySelectorAll(kit.OWN)].slice(0, DEEP);
  /** 너비와 높이를 안쪽 여백과 테두리까지 친 값으로 바꾼다. 긴 쪽은 너비를 화면에 맞춰 줄이는데(player.js 의 within), 여백을 따로 치면 그만큼 넘친다. */
  function boxed(look) {
    if (!look || look['box-sizing'] === 'border-box') return look; const full = (name, ...sides) => (/px$/.test(look[name]) ? { [name]: `${kit.round(sides.reduce((sum, side) => sum + parseFloat(look[`padding-${side}`]) + parseFloat(look[`border-${side}-width`]), parseFloat(look[name])))}px` } : {});
    return { ...look, 'box-sizing': 'border-box', ...full('width', 'left', 'right'), ...full('height', 'top', 'bottom') };
  }
  const wordsOf = (n) => (n.innerText ?? n.textContent).trim();
  /** 벡터 조각은 벡터 안에서만 보인다. 그 조각만 든 벡터 그림을 새로 만들어, 어느 장에나 붙일 수 있게 한다. */
  function vector(node) {
    const { left, top, width, height } = node.getBoundingClientRect(), rect = new DOMRect(left, top, Math.max(width, 2), Math.max(height, 2)), m = node.parentElement.getScreenCTM().inverse();
    const a = new DOMPoint(rect.left, rect.top).matrixTransform(m), b = new DOMPoint(rect.right, rect.bottom).matrixTransform(m), { add, html, css } = kit.twin(node, 'nclip'), piece = document.createElementNS(NS, add.tag);
    for (const [name, value] of Object.entries(add.attrs)) piece.setAttribute(name, value); piece.innerHTML = html; for (const [name, value] of Object.entries(css)) piece.style.setProperty(name, value); piece.setAttribute(ATTR, 'nclip-0');
    const box = document.createElementNS(NS, 'svg'); box.append(piece); kit.borrow(box, 'nclip', box);
    return { rect, looks: [null, ...parts(node).map(values)], edit: { add: { tag: 'svg', attrs: { viewBox: [a.x, a.y, b.x - a.x, b.y - a.y].map(kit.round).join(' '), preserveAspectRatio: 'none' } }, html: box.innerHTML, css: { overflow: 'visible' } } };
  }
  /** 고른 것을 담는다. 문서 차례로 담아야 겹친 차례가 그대로다. */
  function take() {
    const nodes = kit.movers().sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1)); if (!nodes.length) return false; if (nodes.length > MOST) { post('clip', { what: 'many' }); return false; } if (nodes.some(kit.whole)) { post('whole'); return false; }
    const list = kit.calm(() => nodes.map((node) => (kit.isSvg(node) ? vector(node) : { rect: node.getBoundingClientRect(), looks: parts(node).map(values), text: kit.hasText(node), edit: kit.twin(node, 'nclip') })));
    mine.held = { list, scroll: scrollY, spots: [{ id: kit.idOf(nodes[0]), scene: player.scene() }], text: nodes.map(wordsOf).filter(Boolean).join('\n') || `HTML 조각 ${nodes.length}개` };
    post('clip', { what: 'copied', text: mine.held.text }); return true;
  }
  const cut = () => { const done = take(); if (done) post('key', { key: 'delete' }); return done; };

  // ---------- 붙여넣기 ----------
  /** 화면의 rects 자리에 놓을 것을 넣을 칸. 넘치는 것을 가리는 칸이나 담아 둔 것(ids)의 안이면 바깥으로 나간다. 담아 둔 것을 지울 때 함께 사라지지 않게 한다. */
  function slot(rects, ids = []) {
    const held = ids.map((id) => player.nodeOf(id)).filter(Boolean), shared = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const hides = (n) => { const r = n.getBoundingClientRect(), all = r.width >= innerWidth - 2 && r.height >= innerHeight - 2 && r.top < 2 && r.bottom > innerHeight - 2; return !all && getComputedStyle(n).overflow !== 'visible' && rects.some((v) => shared(r, v) < v.width * v.height / 2); };
    let at = kit.home(); for (let n = at; n && n !== document.body; n = n.parentElement) if (held.some((v) => v.contains(n)) || hides(n)) at = n.parentElement;
    return at;
  }
  /** 담아 둔 모습과 달라진 것만 적는다. 고른 것 자신의 모양은 목록에(css), 안의 것은 그 요소에 바로 적는다. */
  function dress(all, put) {
    const far = (a, b) => a !== b && a !== 'auto' && !(Math.abs(parseFloat(a) - parseFloat(b)) < 0.6);
    for (const round of ROUNDS.keys()) {
      for (const { made, looks: [look], text, edit: { css } } of all) {
        if (!look) continue; const now = getComputedStyle(made);
        for (const [name, was] of Object.entries(look)) {
          if (roundOf(name) !== round || PLACED.test(name) || name in css || now.getPropertyValue(name) === was) continue;
          if (round < 2) css[name] = was; else if (far(was, now.getPropertyValue(name))) css[text && name === 'height' ? 'min-height' : name] = text && kit.long() && name === 'width' ? `${Math.ceil(parseFloat(was)) + 1}px` : was;      // 글은 더 길게 고칠 수 있게 아래로 열어 둔다
        }
      }
      put();
      for (const { made, looks, edit } of all) {
        [...made.querySelectorAll(kit.OWN)].slice(0, DEEP - 1).forEach((n, i) => {
          const look = looks[i + 1], now = getComputedStyle(n); if (!look) return;
          for (const [name, was] of Object.entries(look)) { const is = roundOf(name) === round ? now.getPropertyValue(name) : was; if (round < 2 ? is !== was : far(was, is)) n.style.setProperty(name, kit.isSvg(n) ? was : kit.scaled(was, kit.fit())); }
        });
        edit.html = made.innerHTML;
      }
      put();
    }
  }
  /** 이 장의 칸(at) 맨 끝에 놓고, 저마다 화면의 정한 자리(spot)로 옮겨 바깥에 알린다. 바깥에서 실행 취소 한 번으로 묶인다. */
  function lay(list, at, fix = () => {}) {
    const also = kit.ground(at), page = kit.long(), base = player.state.edits, scene = player.scene(), path = player.pathOf(at, true), ctx = player.chunks(at).slice(0, 12);
    // 길게 내려가는 쪽은 좁은 화면에서도 너비 안에 들게 가운데를 기준으로 놓는다(runtime.js 의 insert 와 같다).
    const seat = page ? { left: '0px', right: '0px', margin: '0 auto', 'max-width': '100%' } : { left: '0px', right: 'auto', margin: '0' };
    const all = list.map(({ edit, ...more }) => ({ ...more, edit: { ...edit, add: { ...edit.add, path }, ctx, ...(scene === null ? {} : { scene }), css: { 'z-index': kit.rise(at), ...edit.css, position: 'absolute', top: '0px', bottom: 'auto', ...seat } } }));
    const put = () => player.apply([...base, ...all.map((v) => v.edit)]);
    put(); for (const v of all) v.made = player.nodeOf(v.edit.id); if (!all.every((v) => v.made)) { player.apply(base); return; }
    fix(all, put); put();
    for (const { made, spot, edit: { css } } of all) {
      const r = made.getBoundingClientRect(), [x, y] = spot(r), p = kit.basis(made).to(x - r.left, y - r.top);
      if (page) css.translate = kit.shift(kit.moved(made), [p[0], 0]).translate; else css.left = `${kit.round(p[0])}px`; css.top = `${kit.round(p[1])}px`;
    }
    kit.adds(JSON.parse(JSON.stringify(all.map((v) => v.edit))), also ? [also] : []);
  }
  /** 담아 둔 것을 지금 장에 붙인다. 복사한 자리에 놓되, 그 자리에 원래 것이나 먼저 붙인 것이 보이면 조금씩 비켜 놓는다. */
  function paste(id) {
    const { held } = mine; if (!held || !kit.editing()) return; kit.finish();
    const name = (i) => (held.list.length > 1 ? `${id}_${i}` : id), named = (text, i) => text.replace(/(data-oe="|onba-)nclip-/g, `$1${name(i)}-`), first = held.list[0].rect, up = kit.long() ? held.scroll - scrollY : 0;
    const flows = (look) => (kit.long() && /nowrap/.test(look?.['text-wrap-mode'] || look?.['white-space']) ? { 'white-space': 'normal', 'text-wrap-mode': 'wrap' } : {});      // 좁은 화면에서도 너비 안에 들게
    const down = first.bottom + up > 0 && first.top + up < innerHeight ? up : 0, now = player.scene(), step = 24 / kit.k();      // 긴 쪽에서 멀리 내려왔으면 복사할 때 보던 높이에 놓는다
    const taken = (by) => held.spots.some((v) => { const n = v.scene === now && player.nodeOf(v.id); if (!n?.isConnected || !kit.seen(n)) return false; const r = n.getBoundingClientRect(); return r.width + r.height > 0 && Math.abs(r.left - first.left - by) < 3 && Math.abs(r.top - first.top - down - by) < 3; });
    let by = 0; while (taken(by)) by += step;
    const at = slot(held.list.map(({ rect: r }) => new DOMRect(r.left, r.top + down, r.width, r.height)), held.spots.map((v) => v.id)); held.spots.push({ id: name(0), scene: now });
    lay(held.list.map(({ edit, rect, looks: [look, ...inner], ...more }, i) => ({ ...more, rect, looks: [kit.long() ? boxed(look) : look, ...inner], spot: () => [rect.left + by, rect.top + down + by], edit: { ...edit, id: name(i), add: { ...edit.add, attrs: Object.fromEntries(Object.entries(edit.add.attrs).map(([key, value]) => [key, named(value, i)])) }, html: named(edit.html, i), css: { ...edit.css, ...flows(more.text && look) } } })), at, (all, put) => {
      for (const { made, rect, looks, edit: { css } } of all) if (!looks[0]) { const { to } = kit.basis(made); css.width = `${kit.round(Math.abs(to(rect.width, 0)[0]))}px`; css.height = `${kit.round(Math.abs(to(0, rect.height)[1]))}px`; }
      dress(all, put);
    });
  }
  /** 바깥이 거른 그림들을 놓은 자리(없으면 화면 가운데)에 넣는다. 여럿이면 조금씩 비켜 놓는다. */
  async function pictures({ list, x = innerWidth / 2, y = innerHeight / 2 }) {
    const all = await Promise.all(list.map(async ({ id, src, name }, i) => {
      const shot = new Image(); shot.src = src; try { await shot.decode(); } catch { /* 크기를 모르면 정한 너비로 넣는다 */ }
      const tall = shot.naturalHeight / shot.naturalWidth || 0, by = i * 24 / kit.k(), wide = Math.min(480, tall ? innerHeight * 0.8 / tall : 480);
      return { spot: (r) => [x + by - r.width / 2, y + by - r.height / 2], edit: { id, src, add: { tag: 'img', attrs: { alt: name } }, css: { width: `${kit.round(wide)}px`, height: 'auto', 'max-width': 'none', ...(tall ? { 'aspect-ratio': String(kit.round(100 / tall) / 100) } : {}) } } };
    }));
    if (!kit.editing()) return; kit.finish(); lay(all, slot([new DOMRect(x - 60, y - 60, 120, 120)]));
  }
  /** 클립보드에서 온 것을 어떻게 넣을지 정한다. 문서에서 글을 복사하면 그 모습의 그림이 함께 오기도 해서, 글이 있으면 글이 먼저다. */
  function given({ files, text = '', html = '' }) {
    const plain = text.replace(/\r\n?/g, '\n'), images = files.filter((f) => /^image\//.test(f.type)), { held } = mine;
    if (files.length && (!plain.trim() || (images.length && /<img[\s>]/i.test(html)))) post('dropped', { files: images.length ? images : files, swap: images.length === 1 && pictured(kit.picked()) });
    else if (held && (plain.trim() === held.text.trim() || !plain.trim())) post('clip', { what: 'paste' });
    else if (/^HTML 조각 \d+개$/.test(plain.trim())) post('clip', { what: 'lost' });      // 글이 없는 것을 복사한 뒤 창을 새로 열었다
    else if (plain.trim()) post('clip', { what: 'text', text: plain.replace(/^\n+|\s+$/g, '') });
  }
  const pictured = (nodes) => nodes.length === 1 && ['img', 'image'].includes(nodes[0].localName);
  const copied = (e, job) => { if (!job()) return false; e.clipboardData.setData('text/plain', mine.held.text); return true; };
  const signals = { copy: (e) => copied(e, take), cut: (e) => copied(e, cut), paste: ({ clipboardData: d }) => { given({ files: [...d.files], text: d.getData('text/plain'), html: d.getData('text/html') }); return true; } };

  // ---------- 모양 복사 ----------
  /** 화면의 1px 이 이 요소가 놓인 칸에서 얼마인지. 줄인 무대나 벡터 사이에서도 글자가 같은 크기로 보이게 한다. */
  const zoom = (n) => Math.hypot(...kit.basis(n).out(1, 0)) || 1;
  function read(node) {
    // own: 이것을 물들이는 모양의 이름, tint: 지금 그 색(칠이 없으면 빈 글). shape: 넣은 도형이면 그 이름
    const s = getComputedStyle(node), v = (name) => s.getPropertyValue(name), svg = kit.isSvg(node), root = node.localName === 'svg', own = root ? kit.inkOf(node) : svg ? 'fill' : 'background-color', shape = node.getAttribute('data-onba-shape') || '', px = parseFloat(v('font-size')), kind = kit.hasText(node) ? 'text' : ['img', 'image', 'canvas', 'video'].includes(node.localName) ? 'image' : 'box', ink = svg ? v('fill') : v('-webkit-text-fill-color'), tint = own && !(svg && kind === 'text') && CSS.supports('color', v(own)) && !kit.clear(v(own)) ? v(own) : '';
    const lined = parseFloat(v('border-top-width')) > 0 && v('border-top-style') !== 'none', cast = v('box-shadow') !== 'none', rounded = parseFloat(v('border-top-left-radius')) > 0, picture = /url\(/.test(v('background-image'));
    return { html: !svg && !root, svg, kind, own, tint, shape, ink: CSS.supports('color', ink) ? ink : '', size: px * zoom(node), opacity: v('opacity'), align: v('text-align'),
      letters: { 'font-family': kit.cssOf(node.getAttribute(ATTR))['font-family'] || v('font-family'), 'font-weight': v('font-weight'), 'font-style': v('font-style'), 'text-decoration-line': v('text-decoration-line'), 'text-shadow': v('text-shadow'),
        'letter-spacing': v('letter-spacing') === 'normal' ? 'normal' : `${kit.round(parseFloat(v('letter-spacing')) / px)}em`, 'line-height': v('line-height') === 'normal' ? 'normal' : String(kit.round(parseFloat(v('line-height')) / px)) },
      filled: !!tint || (!svg && !root && v('background-image') !== 'none'), edged: lined || cast || rounded, stroke: { fill: v('fill'), stroke: v('stroke'), 'stroke-width': v('stroke-width'), 'stroke-dasharray': v('stroke-dasharray') },
      fill: { 'background-color': v('background-color'), ...(picture ? {} : { 'background-image': v('background-image'), 'background-clip': v('background-clip') }) }, edge: Object.fromEntries(['border-width', 'border-style', 'border-color', 'border-radius', 'box-shadow'].map((name) => [name, v(name)])) };
  }
  /** look 의 모양을 node 에 입힐 css. 자리와 크기, 도형의 생김새는 옮기지 않는다. 칠과 테두리가 없는 글의 모양을 칸이나 도형에 입혀 그것이 사라지지 않게, 갈래가 다르면 있는 것만 입힌다. */
  function worn(look, node) {
    const to = read(node), { svg } = to, alike = look.kind === to.kind, css = { opacity: look.opacity };
    if (look.kind === 'text' && (to.kind === 'text' || (look.shape && to.html && to.shape && to.shape !== 'line'))) {
      Object.assign(css, look.letters, { 'font-size': `${kit.round(look.size / zoom(node))}px` }, svg || look.svg ? {} : { 'text-align': look.align });
      if (look.ink) Object.assign(css, svg ? { fill: look.ink } : { color: look.ink, '-webkit-text-fill-color': look.ink });
    }
    const paints = look.kind !== 'image' && to.kind !== 'image';
    if (svg && look.svg) { if (alike && paints) Object.assign(css, look.stroke); } else if (to.html && look.html) {
      if (paints && (look.filled || (alike && !to.shape))) Object.assign(css, look.fill);
      if (alike || look.edged) { Object.assign(css, look.edge); if (look.shape !== to.shape) delete css['border-radius']; }
    } else if (paints && look.tint && to.own && (to.kind === 'box' || to.shape)) Object.assign(css, { [to.own]: look.tint }, to.html ? { 'background-image': 'none' } : {});
    return css;
  }
  function wear(look, nodes) {
    const list = nodes.map((n) => ({ id: kit.idOf(n), css: worn(look, n), was: getComputedStyle(n).opacity })).filter(({ css, was }) => Object.keys(css).length > 1 || css.opacity !== was);
    if (list.length) kit.land(list.map(({ id, css }) => ({ id, css }))); else post('brush', { what: 'none' });
  }
  /** 모양 복사를 켜고 끈다. keep 이면 끌 때까지 누르는 것마다 입힌다. */
  function brush(on, keep = false) {
    const node = kit.selected(); if (!on) mine.brush = null; else if (!mine.brush && node) { kit.finish(); mine.brush = { look: kit.calm(() => read(node)) }; }
    if (mine.brush) mine.brush.keep = keep; sheet.textContent = mine.brush ? '*:not(#_oe#_oe#_oe){cursor:copy!important}' : ''; if (!sheet.isConnected) document.head.append(sheet);
    post('brush', { on: !!mine.brush, keep });
  }
  function press(e) {
    if (!mine.brush || e.button) return false; const { look, keep } = mine.brush, x = e.clientX, y = e.clientY; let node = kit.hit(x, y); window.focus();
    // 글의 모양은 글 옆의 빈 곳을 눌러도 그 줄의 글에 입힌다.
    if (look.kind === 'text' && node && !kit.hasText(node)) node = document.elementsFromPoint(x, y).find((n) => node.contains(n) && kit.hasText(n)) || node;
    if (!node || kit.wide(node)) return true;      // 장의 바탕에는 입히지 않는다
    if (look.kind === 'text' && !kit.hasText(node) && !look.filled && !look.edged) { post('brush', { what: 'letters' }); return true; }
    wear(look, [node]); kit.pick([node]); if (!keep) brush(false); return true;
  }
  /** 글쇠로 하는 모양 복사. 고른 것 모두에 입힌다. */
  function style(what) {
    const node = kit.selected(); if (!node || !kit.editing()) return; kit.finish();
    if (what === 'copy') { mine.look = kit.calm(() => read(node)); post('brush', { what: 'copied' }); } else if (mine.look) wear(mine.look, kit.picked());
  }
  function key(e, mod, name) {
    if (e.key === 'Escape' && mine.brush) { brush(false); return true; }
    if (!mod || !e.altKey || !'cv'.includes(name)) return false; style(name === 'c' ? 'copy' : 'paste'); return true;
  }

  // ---------- 그림 놓기 ----------
  const holds = (e, type) => [...(e.dataTransfer?.types || [])].includes(type);
  let inner = false; addEventListener('dragstart', () => { inner = true; }, true); addEventListener('dragend', () => { inner = false; }, true);
  /** 치는 중에 놓은 글은 꾸밈을 빼고 글자만 받는다. */
  function write(e) {
    const text = e.dataTransfer.getData('text/plain').replace(/\r/g, ''), at = document.caretRangeFromPoint?.(e.clientX, e.clientY); if (!text || !at) return;
    const s = getSelection(); s.removeAllRanges(); s.addRange(at); text.split('\n').forEach((line, i) => { if (i) document.execCommand('insertLineBreak'); if (line) document.execCommand('insertText', false, line); });
  }
  for (const type of ['dragenter', 'dragover', 'drop']) addEventListener(type, (e) => {
    if (!kit.editing()) return; e.stopImmediatePropagation(); const files = holds(e, 'Files'), typed = kit.typing() && player.state.hold.contains(e.target);
    if (typed && inner && !files) return;      // 치는 글 안에서 끌어 옮기는 것
    e.preventDefault(); if (type !== 'drop') { if (!files && !typed) e.dataTransfer.dropEffect = 'none'; return; }
    if (!files) { if (typed) write(e); return; } if (kit.typing()) { post('dropped', { why: 'typing' }); return; }
    const list = [...e.dataTransfer.files], node = kit.hit(e.clientX, e.clientY), swap = list.length === 1 && !!node && pictured([node]) && !kit.wide(node); if (swap) kit.pick([node]);      // 장을 덮은 바탕 그림 위에 놓은 것은 새로 넣는다
    post('dropped', { files: list, swap, x: e.clientX, y: e.clientY });
  }, true);

  // ---------- '눌러 보기'에서 틀 지키기 ----------
  /** 발표가 먼저 쓰게 맨 뒤에서 받는다. 신호마다 다시 달아야 나중에 단 발표의 것보다 뒤에 선다. */
  const last = (type, job) => { const guard = (e) => { if (!e.defaultPrevented) job(e); }; addEventListener(type, () => { removeEventListener(type, guard); addEventListener(type, guard); }, true); };
  last('click', (e) => {
    const link = e.target.closest?.('a,area'), href = (link?.getAttribute('href') ?? link?.getAttribute('xlink:href'))?.trim(); if (href === undefined || link.hasAttribute('download') || /^(javascript|blob|data):/i.test(href)) return;
    e.preventDefault(); if (href.startsWith('#')) location.hash = href; else post('dropped', { why: 'link' });      // 이 문서에는 주소가 없어 '#이름'도 다른 쪽으로 넘어간다. 그 자리로 직접 내려 준다
  });
  last('submit', (e) => { if ((e.submitter?.formMethod || e.target.method) !== 'dialog') e.preventDefault(); });
  for (const type of ['dragover', 'drop']) last(type, (e) => { if (!holds(e, 'Files') || e.target.closest?.('input[type=file]')) return; e.preventDefault(); if (type === 'drop') post('dropped', { why: 'look' }); });
  addEventListener('pagehide', () => post('left'));      // 그래도 떠나면 바깥(index.js)이 다시 연다

  const jobs = { copy: take, cut, paste: (m) => kit.calm(() => paste(m.id)), given, pictures };
  return {
    key, press, clip: (e) => !!signals[e.type]?.(e),
    // 안에 든 틀(iframe)을 누르면 그 문서가 눌림을 가져가고, 여기에는 초점이 그 틀로 옮겨 간 것만 남는다. 그 틀을 고르고 글쇠를 다시 받는다. 사람이 누르지 않았는데 안쪽 코드가 가져간 초점은 그냥 둔다.
    draw() { const n = document.activeElement; if (n?.localName !== 'iframe' || !kit.editing() || !navigator.userActivation?.isActive) return; kit.finish(); n.blur(); window.focus(); post('focus'); kit.pick([n]); },
    hear: { clip: (m) => { if (kit.editing()) jobs[m.what]?.(m); }, brush: (m) => { if (m.what) style(m.what); else brush(m.on, m.keep); }, mode: () => { if (mine.brush) brush(false); } },
  };
}
