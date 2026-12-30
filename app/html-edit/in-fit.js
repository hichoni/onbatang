// 고치는 화면 안: 고친 글이 길어져 장이나 가리는 칸 밖으로 잘렸는지 보고, 다 보이는 크기로 줄인다. runtime.js 가 글자로 꺼내 틀 안에 넣는다. 함수 바깥의 것을 쓰지 않는다.
// 잘렸으면 고치기 전의 글을 잠깐 놓아 재어 본다. 그때도 밖으로 나가 있던 글(흘러가는 글, 일부러 걸친 큰 글)은 알리지 않는다.
export function htmlEditFit(kit) {
  const { player } = kit, HOLD = 'data-oe-hold', SIDES = ['left', 'top', 'right', 'bottom'], SMALL = 16;      // 1920 너비의 화면에서 이보다 작으면 뒷자리에서 읽기 어렵다
  const last = new Map(player.state.edits.map((e) => [e.id, e])), first = new Map(player.state.edits.filter((e) => e.add).map((e) => [e.id, e.html]));      // 바로 앞의 목록, 넣은 글의 처음 글
  const due = new Map(), over = new Map(); let told = '[]', turn = 0;      // due: 글이 바뀌어 아직 볼 것(번호 → 앞에 잰 자리와 남은 횟수), over: 길어져서 잘린 것(번호 → 고치기 전에 둘레에 남던 틈)
  const soon = (ms = 120) => { const me = ++turn; kit.later(() => { if (me === turn) check(); }, ms); };

  // ---------- 재기 ----------
  /** 이 요소를 가리는 네모: 창과, 넘친 것을 숨기는 바깥 칸들. 밀어서 볼 수 있는 쪽은 가리지 않는 것으로 친다. */
  function sight(node) {
    const out = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity }, open = { x: false, y: false }; let afloat = '';
    const trim = (r, x, y) => { if (x && !open.x) { out.left = Math.max(out.left, r.left); out.right = Math.min(out.right, r.right); } if (y && !open.y) { out.top = Math.max(out.top, r.top); out.bottom = Math.min(out.bottom, r.bottom); } };
    for (let p = node; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p), base = ['transform', 'translate', 'rotate', 'scale', 'filter', 'perspective'].some((k) => s[k] !== 'none') || /paint|layout|strict|content/.test(s.contain);
      if (afloat && !base && !(afloat === 'absolute' && s.position !== 'static')) continue; afloat = /absolute|fixed/.test(s.position) ? s.position : '';      // 떠 있는 것은 자리의 기준이 되는 칸부터 가려진다
      if (/^(inline|contents)$/.test(s.display)) continue; const whole = /paint|strict|content/.test(s.contain);
      trim(p.getBoundingClientRect(), whole || /hidden|clip/.test(s.overflowX), whole || /hidden|clip/.test(s.overflowY)); if (/auto|scroll/.test(s.overflowX)) open.x = true; if (/auto|scroll/.test(s.overflowY)) open.y = true;
    }
    trim({ left: 0, top: 0, right: innerWidth, bottom: innerHeight }, true, !kit.long()); return out;      // 길게 내려가는 쪽의 창은 내려서 본다. 높이를 정해 두고 넘친 것을 숨기는 칸에서는 거기서도 잘린다
  }
  /** 화면에서 이 요소가 몇 배로 보이는지 */
  function zoom(node) { const m = kit.isSvg(node) && node.getScreenCTM?.(), v = m ? Math.hypot(m.a, m.b) : node.getBoundingClientRect().width / node.offsetWidth; return v > 0.05 && v < 20 ? v : 1; }
  /** 이 요소에 적힌 글 조각들. 안에 따로 넣은 것의 글은 뺀다. */
  function runs(node) {
    const out = [], walk = document.createTreeWalker(node, 4), away = (n) => { for (; n && n !== node; n = n.parentElement) if (/^n[^-]+$/.test(n.getAttribute('data-oe') || '') || n.hasAttribute('data-oe-off')) return true; return false; };
    while (walk.nextNode()) if (walk.currentNode.data.trim() && !away(walk.currentNode.parentElement)) out.push(walk.currentNode); return out;
  }
  /** 글과 가리는 네모 사이의 틈(모자라면 음수)과 잘린 쪽(cut). 보이지 않거나 아직 움직이고 있으면 null. 되풀이해 움직이는 글은 움직이는 자리를 모두 본다. */
  function gaps(node) {
    if (!node?.isConnected || !kit.seen(node)) return null;
    const moves = document.getAnimations().filter((a) => a.effect?.target && (a.effect.target.contains(node) || node.contains(a.effect.target)) && typeof a.currentTime === 'number'), endless = (a) => a.effect.getComputedTiming().iterations === Infinity;
    if (moves.some((a) => a.playState === 'running' && !endless(a))) return null;
    const loops = moves.filter(endless).map((a) => [a, a.currentTime, a.effect.getComputedTiming()]), all = runs(node), out = { left: Infinity, top: Infinity, right: Infinity, bottom: Infinity, cut: new Set() }; let shown = false;
    for (const part of loops.length ? [0, 0.25, 0.5, 0.75] : [0]) {
      for (const [a, , t] of loops) a.currentTime = t.delay + t.duration * part;
      const spots = new Map();
      for (const text of all) {
        const at = text.parentElement; if (!spots.has(at)) spots.set(at, sight(at)); const box = spots.get(at), s = getComputedStyle(at), rate = zoom(at), em = parseFloat(s.fontSize) * rate, slack = Math.max(1, em * 0.04), r = document.createRange(); r.selectNodeContents(text);
        for (const v of r.getClientRects()) {
          if (!v.width || !v.height) continue; const lean = Math.max(0, (v.height - em * 1.05) / 2);      // 글자의 위아래에는 빈 자리가 있다
          const gap = { left: v.left - box.left, top: v.top + lean - box.top, right: box.right - v.right + (parseFloat(s.letterSpacing) || 0) * rate, bottom: box.bottom - v.bottom + lean };
          for (const side of SIDES) { out[side] = Math.min(out[side], gap[side]); if (gap[side] < -slack) out.cut.add(side); }
          shown ||= Math.min(v.right, box.right) > Math.max(v.left, box.left) && Math.min(v.bottom, box.bottom) > Math.max(v.top, box.top);
        }
      }
    }
    for (const [a, was] of loops) a.currentTime = was; return shown ? out : null;
  }

  // ---------- 잘렸는지 보기 ----------
  /** 고친 목록이 바뀔 때마다 글이 달라진 것을 적어 둔다. 자리나 크기만 바꾼 것은 일부러 한 것이라 새로 보지 않는다. */
  function changed() {
    const now = new Map(player.state.edits.map((e) => [e.id, e]));
    for (const [id, e] of now) {
      const old = last.get(id); if (!old && e.add) { first.set(id, e.html); continue; } if (old?.html === e.html && old?.text === e.text) continue;
      if ((e.html ?? e.text) === undefined || (e.add && e.html === first.get(id))) { due.delete(id); over.delete(id); } else due.set(id, { at: '', left: 10 });      // 이미 알린 것은 다시 볼 때까지 둔다. 치는 동안 알림이 깜빡이지 않는다
    }
    for (const id of last.keys()) if (!now.has(id)) { due.delete(id); over.delete(id); }
    last.clear(); for (const [id, e] of now) last.set(id, e); soon();
  }
  /** 고치기 전의 글이었다면 둘레에 남았을 틈. 그때도 잘려 있었으면 null */
  function before(id) {
    const list = player.state.edits; player.apply(list.map((e) => { if (e.id !== id) return e; const { html, text, split, ...rest } = e; return e.add ? { ...rest, html: first.get(id) } : rest; }));
    const was = gaps(player.nodeOf(id)); player.apply(list); return was && !was.cut.size ? was : null;
  }
  function check() {
    if (!kit.editing() || !(due.size || over.size || told !== '[]')) return; if (kit.typing() || document.fonts.status === 'loading') { soon(300); return; }
    for (const [id, was] of due) {
      const now = gaps(player.nodeOf(id)); if (!now) continue;
      const spot = SIDES.map((side) => Math.round(now[side])).join(); if (spot !== was.at && was.left) { due.set(id, { at: spot, left: was.left - 1 }); soon(200); continue; }      // 장이 바뀌며 들어오는 글은 자리를 잡은 뒤에 본다
      due.delete(id); over.delete(id); if (spot !== was.at) continue;      // 스크립트가 쉬지 않고 움직이는 글은 알리지 않는다
      const room = now.cut.size && before(id); if (room) over.set(id, room);
    }
    const list = here().map((id) => ({ words: player.say(cutOf(id)[0] || player.nodeOf(id)).replace(/\s+/g, ' ').trim().slice(0, 60), can: plan(id).length > 0 })), key = JSON.stringify(list);
    if (key !== told) { told = key; kit.post('overflow', { list }); }
  }

  /** 길어져서 잘린 것 가운데 지금 보이는 것 */
  const here = () => [...over.keys()].filter((id) => gaps(player.nodeOf(id))?.cut.size);

  // ---------- 줄이기 ----------
  /** 칸째 고친 글이면 그 안에서 잘린 글들 */
  const cutOf = (id) => { const node = player.nodeOf(id), all = kit.hasText(node) ? [node] : [...node.querySelectorAll('*')].filter((n) => kit.hasText(n) && !kit.hasText(n.parentElement)); return all.filter((n) => gaps(n)?.cut.size); };
  /** 모양([요소, css]들)을 잠깐 입혀 보고 잰다. 천천히 바뀌는 모습(transition)이 끼지 않게 붙든다. */
  function trial(list, job) {
    const old = list.map(([n]) => [n, n.getAttribute('style'), n.hasAttribute(HOLD)]); for (const [n, css] of list) { n.setAttribute(HOLD, ''); for (const [k, v] of Object.entries(css)) n.style.setProperty(k, `${v}px`, 'important'); }
    try { return job(); } finally { for (const [n, style] of old) if (style === null) { n.setAttribute('style', ''); n.removeAttribute('style'); } else n.setAttribute('style', style); void document.body.offsetWidth; for (const [n, , held] of old) { getComputedStyle(n).fontSize; if (!held) n.removeAttribute(HOLD); } }
  }
  /** 줄마다 요소가 따로인 제목이면 그 줄들. 같은 칸에 위아래로 붙어 있고 모양과 크기가 같은 글이다. 한 줄만 줄이면 크기가 어긋난다. */
  function mates(node) {
    const look = (n) => { const s = getComputedStyle(n); return [n.localName, n.getAttribute('class'), s.fontSize, s.fontWeight, s.fontFamily].join('|'); }, key = look(node), em = parseFloat(getComputedStyle(node).fontSize) * zoom(node); let at = node, deep = 0;
    while (at.parentElement.childElementCount === 1 && !kit.hasText(at.parentElement) && at.parentElement !== document.body) { at = at.parentElement; deep++; }      // 줄마다 칸으로 한 겹씩 싼 제목
    const all = [...at.parentElement.children].map((n) => { for (let i = 0; n && i < deep; i++) n = n.childElementCount === 1 ? n.firstElementChild : null; return n; }).filter((n) => n && look(n) === key && kit.hasText(n) && kit.seen(n)).map((n) => [n, n.getBoundingClientRect()]);
    const out = [[node, node.getBoundingClientRect()]]; for (const [, a] of out) for (const v of all) { const r = v[1]; if (!out.some(([n]) => n === v[0]) && Math.min(a.right, r.right) > Math.max(a.left, r.left) && Math.abs(a.top - r.top) > em * 0.5 && Math.max(a.top - r.bottom, r.top - a.bottom) < em * 0.6) out.push(v); }
    return out.map(([n]) => n);
  }
  /** 글자와 함께 줄일 것([요소, 지금 값]들): 글자 크기, 그리고 크기를 따라 저절로 줄지 않는 글자 사이와 줄 간격, 안쪽 글의 크기 */
  function measures(nodes) {
    const read = (n) => { const s = getComputedStyle(n); return { 'font-size': parseFloat(s.fontSize), 'letter-spacing': parseFloat(s.letterSpacing) || 0, 'line-height': parseFloat(s.lineHeight) || 0 }; };
    const stiff = (list, was, half) => trial(half, () => list.map((n, i) => { const now = read(n); return [n, Object.fromEntries(Object.entries(was[i]).filter(([k, v]) => v && Math.abs(now[k] - v) < 0.01))]; })), halved = (list) => list.map(([n, css]) => [n, Object.fromEntries(Object.entries(css).map(([k, v]) => [k, v / 2]))]);
    const was = nodes.map(read), own = stiff(nodes, was, nodes.map((n, i) => [n, { 'font-size': was[i]['font-size'] / 2 }])).map(([n, css], i) => [n, { 'font-size': was[i]['font-size'], ...css }]);
    const kids = nodes.flatMap((n) => [...n.querySelectorAll('*')]).filter((n) => n.textContent.trim()); return [...own, ...stiff(kids, kids.map(read), halved(own)).filter(([, css]) => Object.keys(css).length)];
  }
  /** 잘린 글이 다 보이는 가장 큰 크기로 적은 모양([{ id, css }]). 원래 두었던 틈만큼은 끝에서 떼어 둔다. 읽기 어려울 만큼 작아져야 하면 빈 목록이다. */
  function plan(id) {
    const out = new Map();
    for (const node of cutOf(id)) {
      const nodes = mates(node), all = measures(nodes), base = all[0][1]['font-size'], { cut } = gaps(node), box = sight(node), was = over.get(id), room = (side) => Math.max(0, Math.min(was[side], 0.04 * (/left|right/.test(side) ? box.right - box.left : box.bottom - box.top)));
      const sized = (px) => all.map(([n, css]) => [n, Object.fromEntries(Object.entries(css).map(([k, v]) => [k, kit.round(v * px / base)]))]), fits = (px) => trial(sized(px), () => { const g = gaps(node); return !!g && !g.cut.size && [...cut].every((side) => g[side] >= room(side) - 0.5); });
      const step = base < 40 ? 0.5 : 1; let low = Math.ceil(SMALL / zoom(node) / step), high = Math.ceil(base / step); if (low >= high || !fits(low * step)) return [];
      while (high - low > 1) { const mid = (low + high) >> 1; if (fits(mid * step)) low = mid; else high = mid; }
      for (const [n, css] of sized(low * step)) if (!(out.get(n)?.['font-size'] <= css['font-size'])) out.set(n, css);
    }
    return [...out].map(([n, css]) => ({ id: kit.idOf(n), css: Object.fromEntries(Object.entries(css).map(([k, v]) => [k, `${v}px`])) }));
  }
  function shrink() {
    if (!kit.editing()) return; kit.finish(); const all = new Map();
    for (const id of here()) for (const v of plan(id)) if (!(parseFloat(all.get(v.id)?.css['font-size']) <= parseFloat(v.css['font-size']))) all.set(v.id, v);
    if (all.size) kit.land([...all.values()]);
  }
  const moved = () => { for (const ms of [150, 800, 1800]) kit.later(check, ms); };      // 장을 넘긴 뒤. 글이 늦게 나타나는 발표도 있다
  addEventListener('onbatang:change', moved);
  return { hear: { apply: changed, mode: () => soon(), step: moved, shrink, leave: () => { for (const id of here()) over.delete(id); check(); } } };
}
