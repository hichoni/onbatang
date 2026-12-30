// 고치는 화면 안: 장 목록. runtime.js 가 글자로 꺼내 틀 안에 넣는다. 함수 바깥의 것을 쓰지 않는다.
// 발표가 장을 어떻게 나누어 두었는지 알아내 바깥(tool-deck.js)에 알리고, 목록에서 누른 장으로 간다.
// - linked: 발표 연결(window.onbatangPresentation)이 있다. 차례, 숨기기, 메모를 모두 쓴다. key 는 원래 장 번호
// - reveal, sections: 연결은 없지만 한 장씩 보인다. 눌러 가기만 한다. key 는 몇 번째인지
// - scroll: 아래로 내려가는 쪽. 큰 칸마다 하나. key 는 그 칸의 요소 번호이고, 숨길 때 쓸 meta 를 함께 준다
export function htmlEditDeck(kit) {
  const { player, post, step } = kit;
  let family = null, aimed = null, last = '', count = 0, trip = 0, seat = 0;
  const line = (text) => (text || '').replace(/\s+/g, ' ').trim();
  const HEAD = 'h1,h2,h3,h4,h5,h6';
  /** 글을 고친 요소마다 [요소, 고치기 전의 글(빈칸을 뺀 것), 고친 글이 든 칸]. 다른 장에 가 있으면 발표의 글은 원래대로 돌아가 있으므로 고친 목록에서 읽는다. */
  const retold = () => player.state.edits.filter((e) => (e.html ?? e.text) !== undefined && e.sig).map((e) => {
    const box = new DOMParser().parseFromString(e.html ?? '', 'text/html').body; if (e.html === undefined) box.textContent = e.text;
    return [player.nodeOf(e.id), e.sig.slice(e.sig.indexOf('|') + 1), box];
  });
  /** 장의 이름: 발표가 적어 둔 이름(given), 제목, 앞부분 글의 차례로 쓴다. 그 이름의 글을 고쳤으면 고친 글로 바꾼다. */
  function nameOf(n, news, given = '') {
    const head = n.querySelector(HEAD); let name = given || line(n.dataset.title) || line(n.getAttribute('aria-label')) || line(head && player.say(head, true)) || line(player.say(n, true)).slice(0, 40);
    for (const [at, was, box] of news) {
      if (!at || !n.contains(at)) continue;
      const now = line(player.say(box)), next = was.length < (head?.contains(at) ? 1 : 2) ? name : name.replace(new RegExp([...was].map((c) => (/[\p{L}\d]/u.test(c) ? c : `\\${c}`)).join('\\s*')), () => now);
      name = next !== name ? next : at === head ? now : head && at.contains(head) ? line(player.say(box.querySelector(HEAD) || box)) : name;
    }
    return name.slice(0, 160);
  }
  const laid = (n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  /** 화면을 얼마나 채우고 보이는지(0 부터 1) */
  function shown(n) {
    const r = n.getBoundingClientRect(), w = Math.min(r.right, innerWidth) - Math.max(r.left, 0), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return w > 0 && h > 0 && kit.seen(n) ? w * h / (innerWidth * innerHeight) * Number(getComputedStyle(n).opacity) : 0;
  }
  /** 지금 보이는 것이 몇 번째인지. 넘어가는 사이라 아무것도 보이지 않으면 -1 */
  const most = (list) => { const all = list.map(shown), top = Math.max(...all); return top ? all.indexOf(top) : -1; };

  // ---------- 발표의 짜임 ----------
  /** 같은 칸에 나란히 든 장들 */
  function families() {
    const by = new Map();
    for (const n of document.querySelectorAll('.slide,.scene,section')) if (!/^n/.test(n.getAttribute('data-oe') || '')) { const g = by.get(n.parentElement); if (g) g.push(n); else by.set(n.parentElement, [n]); }
    return [...by.values()];
  }
  const rolls = (n) => { const s = getComputedStyle(n); return (/auto|scroll/.test(s.overflowY) && n.scrollHeight > n.clientHeight * 1.2) || (/auto|scroll/.test(s.overflowX) && n.scrollWidth > n.clientWidth * 1.2); };
  const inRoll = (n) => { for (let p = n.parentElement; p && p !== document.body; p = p.parentElement) if (rolls(p)) return true; return false; };
  const long = () => document.documentElement.scrollHeight > innerHeight * 1.2 && ![document.documentElement, document.body].some((n) => /hidden|clip/.test(getComputedStyle(n).overflowY));
  /** 길게 내려가는 쪽의 큰 칸들. 여기서 숨긴 칸도 다시 보일 수 있게 남긴다. */
  function blocks() {
    const kids = (n) => [...n.children].filter((c) => { const r = c.getBoundingClientRect(); return kit.cssOf(c.getAttribute('data-oe')).display === 'none' || (r.height >= 60 && r.width >= innerWidth * 0.3 && getComputedStyle(c).position !== 'fixed'); });
    let list = kids(document.body); for (let i = 0; i < 5 && list.length === 1 && kids(list[0]).length; i++) list = kids(list[0]);
    return list.flatMap((n) => (n.localName === 'main' && kids(n).length ? kids(n) : [n]));
  }
  function read() {
    const s = player.deck();
    if (Number.isInteger(s?.index) && s.total > 1 && s.total <= 500) {
      const marked = [...document.querySelectorAll('[data-title]')], rows = marked.length === s.total ? marked : families().find((g) => g.length === s.total) || [], news = retold();
      return { kind: 'linked', at: s.index, note: String(s.notes ?? '').slice(0, 4000), titles: Array.from({ length: s.total }, (_, i) => { const given = line(s.cues?.[i]?.title); return rows[i] ? nameOf(rows[i], news, given) : given.slice(0, 160); }) };
    }
    if (window.Reveal?.getIndices && window.Reveal.getCurrentSlide) { const list = [...document.querySelectorAll('.reveal .slides section')].filter((n) => !n.querySelector('section')); if (list.length > 1) return { kind: 'reveal', at: Math.max(0, list.indexOf(window.Reveal.getCurrentSlide())), nodes: list }; }
    if (!family?.every((n) => n.isConnected)) {
      const all = families().filter((g) => g.length > 2), roll = all.find((g) => g.every(laid) && inRoll(g[0])); if (roll) return { kind: 'scroll', nodes: roll };
      const page = long(); family = all.find((g) => { const on = g.filter((n) => shown(n) > 0.02); return on.length === 1 && shown(on[0]) >= 0.5 && (!page || g.every((n) => n === on[0] || !laid(n) || !kit.seen(n))); }) || null;
    }
    if (family) { const at = most(family); if (at >= 0) seat = at; return { kind: 'sections', at: seat, nodes: family }; }
    const list = long() ? blocks() : []; return list.length > 1 ? { kind: 'scroll', nodes: list } : { kind: 'none' };
  }
  function slides() {
    const { kind, at, note, titles, nodes = [] } = read();
    if (kind === 'linked') return { kind, at, note, list: titles.map((title, key) => ({ key, title })) };
    const news = retold();
    if (kind !== 'scroll') return { kind, at, list: nodes.slice(0, 500).map((n, key) => ({ key, title: nameOf(n, news) })) };
    // 눌러서 간 짧은 칸은 화면을 가장 많이 채우지 않아도, 더 내려가기 전까지 그 칸으로 본다.
    const on = nodes.indexOf(aimed?.node), stays = on >= 0 && laid(aimed.node) && Math.abs(aimed.node.getBoundingClientRect().top - aimed.top) < 2;
    return { kind, at: stays ? on : Math.max(0, most(nodes)), list: nodes.slice(0, 500).map((n) => { const key = kit.idOf(n); return { key, title: nameOf(n, news), meta: kit.metaOf(key) }; }) };
  }
  /** 바뀐 것이 있을 때만 알린다. */
  function tell() {
    const s = (() => { try { return window.onbatangPresentation?.getState?.(); } catch { return null; } })(), data = { deck: Number.isInteger(s?.index) && Number.isInteger(s.total) ? { index: s.index, total: s.total } : null, slides: slides() }, text = JSON.stringify(data);
    if (text !== last) { last = text; post('deck', data); }
  }

  // ---------- 눌러 가기 ----------
  const pause = () => new Promise((done) => kit.later(done, 60));
  const bring = (node, block) => { node.scrollIntoView({ block, behavior: 'instant' }); aimed = { node, top: node.getBoundingClientRect().top }; };
  /** 연결이 없는 발표: 화살표를 하나씩 보내며 보이는 장이 바뀌는지 본다. 두 번 이어서 그대로면 멈춘다. */
  async function walk(list, to, mine) {
    let at = most(list), still = 0; for (let i = 0; i < 12 && at < 0; i++) { await pause(); at = most(list); }
    while (mine() && at !== to && still < 2) {
      let next = at; step(to > at ? 1 : -1); for (let i = 0; i < 12 && mine() && (next === at || next < 0); i++) { await pause(); next = most(list); }
      if (next === at || next < 0) still++; else { at = next; still = 0; }
    }
    if (still === 2 && mine()) post('missed', { what: 'slide' });
  }
  /** key: 목록이 준 것. pick 이면 key 는 고친 요소의 번호이고, 그 요소가 있는 장(scene)으로 가서 고른다. */
  async function goto({ key, scene, pick }) {
    const turn = ++trip, mine = () => turn === trip, find = () => { const n = player.nodeOf(String(key)); return n?.isConnected ? n : null; }, { kind, nodes } = read();
    if (!pick && kit.selected()) kit.pick([]);      // 보이지 않게 된 것이 고른 채로 남지 않게
    if (kind === 'scroll') { const n = find(); if (n) bring(n, pick ? 'center' : 'start'); }
    else if (kind === 'linked') { if (pick && Number.isInteger(scene) && scene !== player.scene()) step(0, scene); }
    else if (nodes) {
      const to = pick ? nodes.findIndex((n) => n.contains(find())) : key;
      if (nodes[to] && kind === 'reveal') { const { h, v } = window.Reveal.getIndices(nodes[to]); window.Reveal.slide(h, v); } else if (nodes[to]) await walk(nodes, to, mine);
    }
    tell(); if (!pick) return;
    // 장이 다 넘어와 그 요소가 보일 때까지 기다린다. 지운 것은 보이지 않아도 고른다.
    const there = () => kind !== 'linked' || !Number.isInteger(scene) || player.scene() === scene, ready = () => { const n = find(); return n && there() && (kit.cssOf(String(key)).display === 'none' || (laid(n) && kit.seen(n))); };
    for (let i = 0; i < 20 && mine() && !ready(); i++) await pause();
    if (!mine()) return; const n = there() && find(); if (!n) { post('missed', { what: 'piece' }); return; }
    // 저절로 넘어가는 발표에서 고른 것이 사라지지 않게 멈춘다. 처음 나타나는 움직임은 마저 보인 뒤에 멈춘다.
    kit.pick([n]); kit.later(() => { if (mine() && kit.selected() === n) kit.hold(true); }, 1500);
  }

  addEventListener('onbatang:change', tell); tell(); player.grown((list) => post('grown', { list }));
  return {
    hear: { goto, mode: tell, apply: tell },
    /** 차례를 바꾼 발표에서 아무것도 고르지 않고 화살표를 누르면 정한 차례로 간다. 어디로 갈지는 바깥이 정한다. */
    key(e, mod) { const by = { ArrowRight: 'next', PageDown: 'next', ArrowLeft: 'prev', PageUp: 'prev' }[e.key]; if (!by || mod || kit.selected() || !kit.editOf('all-play')) return false; post('key', { key: by }); return true; },
    press() { trip++; return false; },
    draw() { if (++count % 30 === 0) tell(); },
  };
}
