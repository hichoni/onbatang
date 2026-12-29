// 고치는 화면 안: 도형. runtime.js 가 글자로 꺼내 틀 안에 넣는다. 함수 바깥의 것을 쓰지 않는다.
export function htmlEditShape(kit) {
  const HOLD = 'data-oe-hold', TRY = '#010203', FORMS = 'path,rect,circle,ellipse,line,polygon,polyline,use'; let last = null;
  /**
   * 벡터 그림을 통째로 물들이려면 어느 모양을 바꾸어야 하는지: color(조각이 currentColor 를 쓴다), fill 이나 stroke(조각이 그림의 색을 물려받는다),
   * 빈 글(조각마다 색이 정해져 있다). 잠깐 다른 색을 입혀 조각의 색이 따라 바뀌는지 본다.
   */
  function inkOf(svg) {
    const forms = [...svg.querySelectorAll(FORMS)], all = [svg, ...forms].filter((n) => !n.hasAttribute(HOLD)), old = svg.getAttribute('style'), look = (names) => forms.map((n) => { const s = getComputedStyle(n); return names.map((v) => (v === 'fill' && n.localName === 'line' ? '' : s[v])).join(); }).join('|');
    const drawn = (n) => { let from = null; try { from = document.querySelector(n.getAttribute('href') || n.getAttribute('xlink:href')); } catch { /* 다른 파일의 그림 */ } return !!from && /currentcolor/i.test(from.outerHTML); };
    all.forEach((n) => n.setAttribute(HOLD, '')); let by = '';      // 천천히 바뀌는 색(transition)이면 바로 읽을 수 없다
    for (const name of ['color', 'fill', 'stroke']) {
      if (by || getComputedStyle(svg)[name] === 'none') continue; const names = name === 'color' ? ['fill', 'stroke'] : [name], was = look(names); svg.style.setProperty(name, TRY, 'important');
      if (look(names) !== was || (name === 'color' && forms.some((n) => n.localName === 'use' && drawn(n)))) by = name;
      if (old === null) svg.removeAttribute('style'); else svg.setAttribute('style', old);
    }
    look(['fill', 'stroke']); all.forEach((n) => n.removeAttribute(HOLD)); return by;
  }
  /** 이 벡터 그림을 통째로 물들일 때 적을 이름. 모양 복사(in-clip.js)도 쓴다. */
  kit.inkOf = (svg) => (svg.hasAttribute('data-onba-shape') ? 'color' : inkOf(svg));
  /** 작은 벡터 그림을 고르면 그 색을 바꿀 수 있는지 바깥에 알린다. */
  function draw() {
    const node = kit.selected(); if (node === last) return; last = node;
    if (node?.localName !== 'svg' || node.hasAttribute('data-onba-shape') || !kit.unit(node)) return;
    const by = inkOf(node); kit.post('ink', { id: kit.idOf(node), by, color: by ? kit.hex(getComputedStyle(node)[by]) : '' });
  }

  // ---------- 앞뒤 차례 ----------
  const level = (n) => Number(getComputedStyle(n).zIndex) || 0;
  /** 안의 앞뒤 차례가 바깥과 섞이지 않는 칸인지 */
  function apart(n) {
    const s = getComputedStyle(n);
    return (s.zIndex !== 'auto' && (s.position !== 'static' || /flex|grid/.test(getComputedStyle(n.parentElement).display))) || /fixed|sticky/.test(s.position) || Number(s.opacity) < 1 || s.isolation === 'isolate' || s.mixBlendMode !== 'normal' || /paint|layout|strict|content/.test(s.contain) || [s.transform, s.translate, s.rotate, s.scale, s.filter, s.perspective, s.clipPath].some((v) => v !== 'none');
  }
  /** 겹친 것들의 맨 앞이나 맨 뒤로 보낸다. 뒤로 보낸 것이 장의 바탕 뒤로 숨지 않게, 바탕이 있는 가장 가까운 칸 안에서만 뒤로 간다. */
  function layer({ to }) {
    const node = kit.selected(), body = document.body; if (!kit.editing() || !node || kit.isSvg(node) || node === body) return; kit.finish();
    const up = (ok) => { let n = node.parentElement; while (n !== body && !ok(n)) n = n.parentElement; return n; }, front = to === 'front', home = up((n) => apart(n) || (!front && kit.painted(n)));
    const others = [...home.querySelectorAll('*')].filter((n) => !node.contains(n) && !n.contains(node)).map(level), edge = others.reduce((a, b) => (front ? Math.max(a, b) : Math.min(a, b)), 0), now = level(node); if (front ? now > edge : now < edge) return;
    const css = { 'z-index': String(front ? Math.min(edge + 1, 2147483000) : edge - 1), ...(getComputedStyle(node).position === 'static' ? { position: 'relative' } : {}) };
    kit.land([{ id: kit.idOf(node), css }, ...(front || home === body || apart(home) ? [] : [{ id: kit.idOf(home), css: { isolation: 'isolate' } }])]);
  }
  return { draw, hear: { layer } };
}
