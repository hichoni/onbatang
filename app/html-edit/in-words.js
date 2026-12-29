// 고치는 화면 안: 글꼴 바꾸기, 쓰인 글꼴 세기, 찾은 낱말이 있는 자리로 가기. runtime.js 가 글자로 꺼내 틀 안에 넣는다. 함수 바깥의 것을 쓰지 않는다.
// 글꼴을 바꾼 저장본에도 이 함수를 그대로 넣는다(source.js). 거기서는 kit 없이 불러 글꼴 바꾸기만 한다.
export function htmlEditWords(kit) {
  const AS = 'data-onba-html-font-as', bare = (name) => name.trim().replace(/^(["'])(.*)\1$/, '$2').toLowerCase();
  // ---------- 글꼴 바꾸기 ----------
  // 이름이 같은 글꼴이 여럿이면 굵기와 기울임이 글에 꼭 맞는 것을 쓴다. 원본이 굵기마다 따로 정해 두었으면 같은 이름을 하나 더 적는 것만으로는 원래 글꼴이 남는다.
  // 원본에 있는 굵기와 기울임마다 새 글꼴을 하나씩 더한다. 스크립트로 더한 글꼴은 스타일 시트에 적은 글꼴보다 앞선다. 글꼴 자료는 파일에 한 번만 든다.
  const copies = (kit || {}).copies ||= [], like = (a, b) => ['family', 'weight', 'style', 'stretch'].every((k) => bare(a[k]) === bare(b[k]));
  function cover() {
    for (const style of document.querySelectorAll(`style[${AS}]`)) {
      const name = style.getAttribute(AS), rule = [...(style.sheet?.cssRules || [])].find((r) => r instanceof CSSFontFaceRule); if (!rule) continue;
      for (const f of [...document.fonts]) {
        if (bare(f.family) !== bare(name) || copies.some((c) => c === f || like(c, f))) continue;
        const copy = new FontFace(name, rule.style.getPropertyValue('src'), { weight: f.weight, style: f.style, stretch: f.stretch, display: 'swap' });
        copies.push(copy); document.fonts.add(copy);
      }
    }
  }
  cover(); document.addEventListener('DOMContentLoaded', cover); addEventListener('load', cover); document.fonts.addEventListener('loading', cover);      // 나중에 들어온 글꼴도 덮는다
  if (!kit) return {};
  /** 바꾸거나 뺄 때: 그 이름으로 더해 둔 것을 치우고 다시 덮는다. 스타일은 runtime.js 가 넣고 뺀다. */
  function refont({ as }) {
    if (typeof as !== 'string') return;
    for (const c of copies.filter((v) => bare(v.family) === bare(as))) { document.fonts.delete(c); copies.splice(copies.indexOf(c), 1); }
    cover();
  }
  /** 글마다 맨 앞에 적힌 글꼴 이름. 다른 장의 숨은 글까지 센다. */
  function survey({ request }) {
    const found = new Map(), ui = document.querySelector('onba-edit-ui'), plain = ui && getComputedStyle(ui).fontFamily;      // 글꼴을 정하지 않은 글은 기기마다 다른 이름이 나온다
    for (const n of document.body.querySelectorAll('*')) {
      if (![...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim()) || n.closest('script,style,template,noscript,title,[data-oe-off]')) continue;
      const all = getComputedStyle(n).fontFamily, name = all === plain ? 'initial' : /^\s*("[^"]*"|'[^']*'|[^,]*)/.exec(all)[1].trim().replace(/^(["'])(.*)\1$/, '$2').slice(0, 80);
      if (name) found.set(name, (found.get(name) || 0) + 1);
    }
    kit.post('surveyed', { request, fonts: [...found].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([name, count]) => ({ name, count })) });
  }

  // ---------- 찾은 자리로 가기 ----------
  const inView = (n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && kit.seen(n); };
  /** 장마다 칸이 따로 있는 발표면 그 글이 몇 번째 장에 있는지. 모르면 -1 */
  function sceneOf(node) {
    const total = kit.player.deck()?.total; let found = -1; if (!(total > 1)) return found;
    for (let n = node; n.parentElement; n = n.parentElement) { const list = [...n.parentElement.children].filter((c) => c.localName === n.localName && (c.classList[0] || '') === (n.classList[0] || '')); if (list.length === total) found = list.indexOf(n); }
    return found;
  }
  function spot({ id }) {
    const node = typeof id === 'string' ? kit.player.nodeOf(id) : null; if (!node) { kit.post('spotted', { ok: false }); return; }
    let wait = 0;
    if (!inView(node)) {
      const to = sceneOf(node), deck = window.Reveal, slide = node.closest('.slides section');
      if (to >= 0) kit.step(0, to); else if (deck?.getIndices && slide) { const at = deck.getIndices(slide); deck.slide(at.h, at.v || 0); } else if (!kit.player.deck()) { const r = node.getBoundingClientRect(); scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }); }
      wait = 700;
    }
    kit.later(() => {
      const ok = node.isConnected && inView(node), px = (n) => `${n / kit.k()}px`; kit.post('spotted', { ok });
      if (ok) node.animate([{ outline: `${px(4)} solid #2f7bff`, outlineOffset: px(4) }, { outline: `${px(4)} solid #2f7bff`, outlineOffset: px(4), offset: 0.7 }, { outline: `${px(4)} solid #2f7bff00`, outlineOffset: px(10) }], 1600);
    }, wait);
  }
  return { hear: { font: refont, survey, spot }, key: (e, mod, key) => mod && key === 'f' && !e.shiftKey && !e.altKey && (kit.post('find'), true) };
}
