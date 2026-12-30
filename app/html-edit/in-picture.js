// 고치는 화면 안: 그림 맞추기. runtime.js 가 글자로 꺼내 틀 안에 넣는다. 함수 바깥의 것을 쓰지 않는다.
// 여기서 그림 틀은 그림이 놓인 네모다. 모서리로 키운 배율(scale)은 따로 적혀 있어, 틀의 크기는 늘 배율을 뺀 값으로 적는다.
export function htmlEditPicture(kit) {
  let told = '';
  const size = (node) => { const s = getComputedStyle(node); return [parseFloat(s.width), parseFloat(s.height)]; };
  const zoom = (node) => { const [x, y = x] = getComputedStyle(node).scale.split(' ').map(Number); return [x || 1, y || 1]; };
  /** 그림이 그려지는 네모. 테두리와 안쪽 여백을 뺀다. */
  function inner(node) {
    const s = getComputedStyle(node), cut = (a, b) => (s.boxSizing === 'border-box' ? [`border${a}Width`, `border${b}Width`, `padding${a}`, `padding${b}`].reduce((sum, name) => sum + parseFloat(s[name]), 0) : 0), [w, h] = size(node);
    return [w - cut('Left', 'Right'), h - cut('Top', 'Bottom')];
  }
  /** 그림이 틀보다 몇 배 납작한지. 1 이면 모양이 같다(크기를 모르는 그림도 1 로 본다). */
  const flat = (node) => { const [w, h] = inner(node); return node.naturalWidth / node.naturalHeight / (w / h) || 1; }, even = (node) => Math.abs(flat(node) - 1) < 0.02;
  /** 정해 둔 맞춤. 없으면 빈 글. fill 은 브라우저가 처음부터 쓰는 값이라, 사람이 고른 것인지 목록을 본다. */
  const chosen = (node) => { const now = getComputedStyle(node).objectFit; return now === 'fill' ? kit.cssOf(kit.idOf(node))['object-fit'] || '' : now; };

  /** 모양을 잠깐 입혀 보고 그때의 크기를 잰다. */
  function trial(node, css) {
    const old = node.getAttribute('style'); for (const [name, value] of Object.entries({ ...css, transition: 'none' })) node.style.setProperty(name, value, 'important');
    const now = size(node); if (old === null) { node.setAttribute('style', ''); node.removeAttribute('style'); } else node.setAttribute('style', old);
    return now;
  }
  const same = (a, b, gap) => a.every((v, i) => Math.abs(v - b[i]) <= gap);
  /** 틀을 그 크기로 붙드는 모양. 맞춤을 정해 두지 않은 그림은 눌리지 않게 남는 쪽을 자른다. 옆 손잡이(runtime.js 의 moveDrag)도 쓴다. */
  kit.framed = (node, w, h) => {
    const css = { width: `${kit.round(w)}px`, height: `${kit.round(h)}px`, 'max-width': 'none', 'min-width': '0', 'max-height': 'none', 'min-height': '0', 'object-fit': chosen(node) || 'cover' };
    if (/flex/.test(getComputedStyle(node.parentElement).display)) Object.assign(css, { 'flex-grow': '0', 'flex-shrink': '0', 'flex-basis': 'auto' });
    if (kit.player.deck() || document.documentElement.scrollHeight <= innerHeight * 1.2 || w > innerWidth) return css;
    // 아래로 긴 쪽은 좁은 화면으로도 본다. 바깥 칸을 넘지 않는 그림은 칸이 좁아지면 너비와 높이가 함께 줄게 한다. 글과 나란히 놓여 처음부터 눌리는 그림은 줄지 않게 하되 칸은 넘지 않게 한다.
    const soft = { ...css, height: `min(${css.height},${kit.round(h / w * 100)}vw)`, 'max-width': '100%' };
    return [...(css['flex-shrink'] ? [{ ...soft, 'flex-shrink': '1' }] : []), soft].find((v) => same(trial(node, v), [w, h], 1)) || css;
  };
  /** 오른쪽 칸에서 바꾼 것. 너비와 높이는 화면에 보이는 크기로 온다. */
  function change({ fit, width, height }) {
    const node = kit.selected(); if (!kit.editing() || kit.picked().length !== 1 || node.localName !== 'img') return;
    const [w, h] = size(node), [x, y] = zoom(node); if (!(w > 0 && h > 0)) return;
    kit.land([{ id: kit.idOf(node), css: { ...kit.framed(node, width > 0 ? width / x : w, height > 0 ? height / y : h), ...(['cover', 'contain', 'fill'].includes(fit) ? { 'object-fit': fit } : {}) } }]);
  }
  /**
   * 그림을 바꾸면 틀의 크기나 그림의 비율이 달라지는지 미리 입혀 보고, 함께 적을 모양(css)을 알린다. 달라지지 않으면 빈 모양이다.
   * 원본에 있던 그림은 새 주소로 만든 지문(sig)도 알린다. 옛 지문으로는 장을 넘길 때 다른 그림으로 보여 고친 모양이 벗겨진다.
   */
  async function swap({ request, id, src }) {
    const shot = new Image(); shot.src = src; try { await shot.decode(); } catch { /* 크기를 모르는 그림 */ }
    const node = kit.player.nodeOf(id), css = {}; let sig;
    if (node?.localName === 'img') {
      const was = size(node), known = node.naturalWidth > 0, plain = even(node), list = kit.player.state.edits, old = kit.editOf(id);
      kit.player.apply(old ? list.map((e) => (e === old ? { ...e, src } : e)) : [...list, { id, ...kit.metaOf(id), css: {}, src }]);
      if (/^\d+$/.test(id)) sig = kit.player.signature(node);
      if (known && !same(size(node), was, 2)) Object.assign(css, kit.framed(node, ...was)); else if (known && plain && !even(node) && !chosen(node)) css['object-fit'] = 'cover';
      kit.player.apply(list);
    }
    kit.post('swapped', { request, css, sig });
  }
  /** 고른 그림의 지금 모습을 알린다. 끌거나 옮기는 동안에는 놓을 때까지 기다린다. */
  function draw() {
    const node = kit.selected(); if (!kit.editing() || kit.picked().length !== 1 || node.localName !== 'img') { told = ''; return; }
    const [w, h] = size(node); if (node.hasAttribute('data-oe-hold') || !(w > 0 && h > 0)) return;
    const [x, y] = zoom(node), [iw, ih] = inner(node), rate = flat(node), fit = chosen(node) || (even(node) ? '' : 'fill'), spot = /^(-?[\d.]+)% (-?[\d.]+)%$/.exec(getComputedStyle(node).objectPosition) || [];
    const now = { id: kit.idOf(node), fit, cut: fit !== 'cover' ? '' : iw * (rate - 1) > 1 ? 'x' : ih * (1 / rate - 1) > 1 ? 'y' : '', x: Number(spot[1] ?? 50), y: Number(spot[2] ?? 50), width: Math.round(w * x), height: Math.round(h * y) }, key = JSON.stringify(now);
    if (key !== told) { told = key; kit.post('picture', now); }
  }
  return { hear: { picture: change, swap }, draw };
}
