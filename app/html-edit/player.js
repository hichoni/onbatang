// 고친 내용을 HTML 위에 다시 입히는 부분. 고치는 화면(runtime.js)과 저장한 파일이 같은 함수를 쓴다: 고칠 때 본 모습이 그대로 저장된다.
// 문서 안에 글자로 넣어 돌리므로(toString) 바깥 것을 쓰지 않는다.
//
// 고친 것 하나: { id, css, html, text, src, split, sig, scene, ctx, name, span, cls, live, path, add, orig, svg, fit }
// - id: 원본에 있던 요소는 숫자(원본에 data-oe 로 적어 둔다), 스크립트가 만든 요소는 'g…'(path 와 sig 로 찾는다),
//   새로 넣은 요소는 'n…'(add), 그 안의 요소는 'n…-1' 꼴, 문서 전체의 색은 'root'. 'all-…'(장 차례, 메모, 글꼴)는 요소가 아니라서 자리와 모양을 입힐 때 건너뛴다
// - sig · scene · ctx: 고칠 때의 글, 장 번호, 그 장에 있던 다른 글들. 한 요소를 장마다 다시 쓰는 발표에서 다른 장에 번지지 않게 한다.
//   장 하나를 여러 조각으로 나누어 보이는 발표는 조각마다 번호가 다르다. 번호가 달라도 같은 장의 조각이면 입힌다(akin)
// - name · span: 발표가 그 장에 붙여 둔 이름(getState().scene, data-scene)과, 고치는 화면에서 그 요소가 그대로 남아 있던 조각의 처음과 끝. 둘레의 글이 조각마다 바뀌는 장을 알아보는 데 쓴다
// - fit: 창 크기에 맞춰 커지고 작아지는 발표(w 너비, h 높이, wh 둘 가운데 작은 쪽). 고칠 때의 화면(1920x1080)에서 잰 px 를 지금 화면에 맞춰 늘이고 줄인다.
// - css 는 스타일 시트의 !important 규칙으로 입힌다. 발표의 스크립트가 요소의 style 을 다시 써도 남는다. 움직임(transform)은 건드리지 않고 translate · rotate · scale 만 쓴다.
// - 글은 요소를 새로 만들지 않고 글자만 바꾼다. 발표의 스크립트가 쥐고 있는 조각이 떨어져 나가면 다음 장에서 오류가 난다.
export function installEdits(first) {
  const ATTR = 'data-oe', AWAY = 'data-oe-away', OFF = 'data-oe-off', NS = 'http://www.w3.org/2000/svg';
  const state = { show: true, edits: [], nodes: new Map(), before: new WeakMap(), hold: null }, inert = document.implementation.createHTMLDocument(''), rate = new WeakMap(), gone = new Map();
  const wait = setTimeout.bind(window), clock = performance.now.bind(performance);     // 고치는 화면이 발표의 시계를 멈춰도 여기 것은 돌아야 한다
  let sheet = null, observer = null, queued = false, resting = 0, page = null, texts = new Map();
  // 저장할 때 본문에 적어 둔 '넣은 것'의 번호(late). 발표의 스크립트가 원래 있던 카드나 장으로 세지 않게, 발표가 준비를 마칠 때까지(release) 문서에서 빼 둔다(aside).
  let late = new Set(first.filter((e) => e.add).map((e) => e.id)); const aside = new Map();
  // 우리가 입힌 뒤에 발표가 손댄 자리(stirred)와 새로 붙인 것(joined)
  const stirred = new Set(), joined = new Set();

  // ---------- 장 차례와 메모 ----------
  // 원본에서 장을 빼거나 옮기지 않는다. 발표의 연결(window.onbatangPresentation)을 감싸 번호와 메모를 바꿔 보이고, 발표가 스스로 넘긴 장은 정한 차례의 장으로 고쳐 보낸다.
  let real = null, shown = null, linked = false, own = false, seat = null, again = 0, jump = 0;
  const ours = () => linked && window.onbatangPresentation === shown;
  /** 감싸기 전의 번호와 메모. 고친 것의 장 번호(scene)는 언제나 원래 번호다. */
  const deck = () => { try { return (ours() ? real : window.onbatangPresentation)?.getState?.() || null; } catch { return null; } };
  const scene = () => { const n = deck()?.index; return Number.isInteger(n) ? n : null; };
  const whole = (id) => state.edits.find((e) => e.id === id);
  /** 넘기는 차례(원래 장 번호들). 정한 것이 없거나, 고치는 동안이거나, 장 수가 달라졌으면 null */
  function order(total) { const v = state.show && whole('all-play')?.play; if (!v || v.total !== total) return null; const out = v.order.filter((i) => !v.hide.includes(i)); return out.length ? out : null; }
  const clamp = (l, n) => l[Math.max(0, Math.min(l.length - 1, n))];
  /** 넘어가는 움직임이 끝날 때까지 go 를 받지 않는 발표가 있다. 닿지 못했으면 조금 뒤에 다시 보낸다. */
  function goTo(to, left = 8) {
    own = true; try { real.go(to); } finally { own = false; } seat = to; clearTimeout(again); again = 0;
    if (left && scene() !== to) again = wait(() => { again = 0; if (seat === to && ours() && state.show) goTo(to, left - 1); }, 250);
  }
  function wrap(api) {
    if (!api || typeof api !== 'object') return api;
    const put = (value) => ({ value, writable: true, configurable: true });
    return Object.create(api, {
      getState: put(() => {
        const s = api.getState?.(); if (!s || !Number.isInteger(s.index) || !Number.isInteger(s.total)) return s;
        const memo = whole('all-notes')?.notes, note = memo?.total === s.total ? memo.list : {}, l = order(s.total), full = Array.isArray(s.cues) && s.cues.length === s.total;
        const cues = full ? s.cues.map((c, i) => (note[i] === undefined ? c : { ...c, notes: note[i] })) : s.cues, out = { ...s, notes: note[s.index] ?? s.notes, cues };
        return l ? { ...out, index: Math.max(0, l.indexOf(s.index)), total: l.length, cues: full ? l.map((i) => cues[i]) : [] } : out;
      }),
      go: put((n) => { const s = api.getState?.(), l = s && order(s.total); if (l) goTo(clamp(l, Math.trunc(Number(n)) || 0)); else api.go(n); }),
    });
  }
  /** 차례나 메모를 고쳤을 때만 발표의 연결을 감싼다. 발표가 나중에 넣어도 받아서 감싼다. */
  function link() {
    if (linked || !(whole('all-play') || whole('all-notes'))) return;
    const put = (api) => { real = api; shown = wrap(api); }; put(window.onbatangPresentation);
    try { Object.defineProperty(window, 'onbatangPresentation', { configurable: true, enumerable: true, get: () => shown, set: (api) => { put(api); if (document.readyState !== 'loading') routed(); } }); linked = true; } catch { window.onbatangPresentation = shown; linked = !!shown && window.onbatangPresentation === shown; /* var 로 적어 둔 연결은 새 값을 넣기만 할 수 있다 */ }
  }
  /** 발표가 자기 글쇠나 단추로 장을 넘긴 뒤: 정한 차례에서 가야 할 장이 다르면 그 장으로 보낸다. */
  function route() {
    const s = ours() && state.show ? deck() : null, l = s && order(s.total); if (!l) return;
    const now = s.index, by = now - seat, at = l.indexOf(seat), last = now === s.total - 1; let to = now;
    if (again) { if (by) return; clearTimeout(again); again = 0; }      // 보낸 장으로 가는 길에 지나는 장(부드럽게 밀려 가는 발표)은 넘긴 것으로 치지 않는다
    if (seat === null) to = l[0];
    else if (by) {
      if (last && (jump > 0 || by > 1)) to = l.at(-1); else if (!now && (jump < 0 || by < -1)) to = l[0];
      else if (Math.abs(by) === 1 && at >= 0) to = clamp(l, at + by);
      else if (!l.includes(now)) to = by > 0 ? l.at(-1) : l[0];
    }
    if (to !== now) goTo(to); else seat = now;
  }
  const routed = () => { if (!own) queueMicrotask(route); };
  /** 발표는 자기 끝 장에서 더 넘기지 않는다. 그 장이 정한 차례의 가운데에 있을 때만 글쇠를 대신 받아 이웃한 장으로 보낸다. */
  function edge(e) {
    const by = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, End: Infinity, ArrowLeft: -1, ArrowUp: -1, PageUp: -1, Home: -Infinity }[e.key];
    if (!by || !ours() || !state.show || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.(`input,textarea,select,[contenteditable]:not([contenteditable="false"])${e.key === ' ' ? ',button,summary' : ''}`)) return;
    const s = deck(), l = s && order(s.total); if (!l) return;
    if (!Number.isFinite(by)) { jump = by; wait(() => { jump = 0; }); }
    const at = l.indexOf(s.index), to = clamp(l, at + by); if (at < 0 || to === s.index || s.index !== (by > 0 ? s.total - 1 : 0)) return;
    e.preventDefault(); e.stopImmediatePropagation(); goTo(to);
  }

  // ---------- 글과 지문 ----------
  const added = (n) => /^n/.test(n.getAttribute?.(ATTR) || ''), apart = (n) => /^n[^-]+$/.test(n.getAttribute?.(ATTR) || '');
  const skip = (n) => n.nodeType !== 1 || n.hasAttribute(OFF) || ['script', 'style', 'template', 'noscript'].includes(n.localName);
  /** 보이는 글. 그 안에 따로 넣은 것(apart)은 제 글이 따로 있어 늘 뺀다. orig 이면 고치기 전의 글로 읽는다. */
  function say(node, orig = false) {
    const was = orig && state.before.get(node); if (was?.touched) return was.say;
    let out = '';
    for (const c of node.childNodes) if (c.nodeType === 3) out += c.data; else if (c.localName === 'br') out += '\n'; else if (!skip(c) && !(orig ? added(c) : apart(c))) out += say(c, orig);
    return out;
  }
  const flat = (text) => text.replace(/\s+/g, '');
  const signature = (node) => node.localName + '|' + (flat(say(node, true)).slice(0, 60) || (node.getAttribute('src') || node.getAttribute('href') || '').slice(-60));
  /** 시계나 쪽 번호처럼 숫자가 거의 전부인 글은 숫자가 달라도 같은 것으로 본다. */
  const soft = (sig = '') => ((sig.slice(sig.indexOf('|') + 1).match(/\p{L}/gu) || []).length <= 3 ? sig.replace(/\d+/g, '#') : sig);
  /** 그 자리에 있는 글 조각들. 장 번호를 알려 주지 않는 발표에서 같은 장인지 가린다. 번호를 알려 주면 그림까지 적는다(marks). */
  function chunks(root) {
    const out = []; if (scene() !== null) { for (const c of root.children) marks(c, out); return out; }
    for (const n of root.querySelectorAll('*')) {
      if (out.length >= 60) break;
      if (skip(n) || added(n) || n.closest(`[${OFF}]`) || ![...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim())) continue;
      const words = flat(say(n, true)).slice(0, 24); if (words.length > 1) out.push(words);
    }
    return out;
  }
  const here = (list, root, exact = false) => { if (!list?.length) return true; const as = exact ? (v) => v.trim() : (v) => soft('|' + v), now = new Set(chunks(root).map(as)); const kept = list.filter((v) => now.has(as(v))).length; return exact ? kept === list.length : kept * 2 >= list.length; };

  // ---------- 자리 ----------
  const idAt = (n) => { for (const id of [n.getAttribute(ATTR), n.getAttribute(AWAY)]) if (id && /^(\d+|n.+)$/.test(id)) return id; return ''; };
  const byId = (id) => document.querySelector(`[${ATTR}="${id}"]`) || document.querySelector(`[${AWAY}="${id}"]`);
  const same = (node, tag) => [...(node?.children || [])].filter((c) => c.localName === tag && !added(c));
  /** 스크립트가 만든 요소의 자리: 원본에 있던 가장 가까운 조상(없으면 body)에서 몇 번째 무엇인지 차례로. self 이면 자기 번호도 쓴다. */
  function pathOf(node, self = false) {
    const steps = [];
    for (let n = node; n && n !== document.body; n = n.parentElement) {
      const id = (n !== node || self) && idAt(n); if (id) return { from: id, steps };
      steps.unshift([n.localName, Math.max(1, same(n.parentElement, n.localName).indexOf(n) + 1)]);
    }
    return { from: '', steps };
  }
  const anchor = (path) => (path.from ? byId(path.from) : document.body);
  /** 적어 둔 자리에서 ok 인 요소. 장이 겹쳐 넘어가는 동안에는 한 칸 옆(뒤에 붙은 새 장)도 찾아본다. */
  function find(path, ok, node = anchor(path), at = 0, bent = false) {
    if (!node) return null; if (at === path.steps.length) return ok(node) ? node : null;
    const [tag, nth] = path.steps[at], list = same(node, tag), want = list[nth - 1], got = want && find(path, ok, want, at + 1, bent);
    if (got || bent) return got || null;
    for (const other of list.reverse()) if (other !== want) { const found = find(path, ok, other, at + 1, true); if (found) return found; }
    return null;
  }
  const walk = (path, node = anchor(path)) => { for (const [tag, nth] of path.steps) if (!(node = same(node, tag)[nth - 1])) return null; return node || null; };
  /** 앞 장이 밀려 나가는 동안, 뒤에 붙은 새 장의 같은 자리에서 ok 인 요소. 화면을 채우는 칸만 장으로 본다. 카드처럼 나란한 칸의 같은 글을 고르지 않는다. */
  function beside(path, ok) {
    const wide = (n) => { const r = n.getBoundingClientRect(); return r.width * 2 > innerWidth && r.height * 2 > innerHeight && !tucked(n); };
    for (let node = anchor(path), at = 0; node && at < path.steps.length - 1; at++) {
      const [tag, nth] = path.steps[at], list = same(node, tag), rest = { steps: path.steps.slice(at + 1) }; node = list[nth - 1];
      for (const other of list.reverse()) { const got = other !== node && wide(other) && walk(rest, other); if (got && ok(got)) return got; }
    }
    return null;
  }

  // ---------- 조각이 여럿인 장 ----------
  const PEERS = 60, seen = new Map(), proven = new Set();      // seen: 지나온 조각의 번호 → 그때 화면에 있던 것. proven: 같은 장으로 본 것(고친 것과 두 조각의 번호)
  const faint = (n) => !n.closest('h1,h2,h3,h4,h5,h6') && !!n.closest('button,nav,header,footer');
  const told = (n) => ([...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim()) ? flat(say(n, true)).slice(0, 24) : '');
  /** 요소와 그 안에 있는 글과 그림을 차례로 적는다. 고치기 전의 것으로 적는다. 앞에 빈칸이 있는 것(그림, 단추, 머리글과 꼬리글)은 장마다 되풀이되기 쉬워 다른 장을 가려낼 때만 쓴다. */
  function marks(node, out = [], dim = faint(node)) {
    if (out.length >= 300 || skip(node) || apart(node)) return out;
    const was = state.before.get(node), inner = was?.touched ? (was.inner ||= parsed(node, was.html)) : node, name = node.localName, text = told(inner), back = /url\(([^)]+)/.exec(node.getAttribute('style'))?.[1];
    const low = !/^h[1-6]$/.test(name) && (dim || /^(button|nav|header|footer)$/.test(name)); if (text) out.push(low ? ` ${text}` : text);
    if (back || /^(img|image|video|canvas|svg|iframe)$/.test(name)) out.push(` ${name}|${(back || (was?.swapped ? was.src ?? was.href : node.getAttribute('src') ?? node.getAttribute('href')) || node.querySelector('source')?.getAttribute('src') || `${node.id}${node.getAttribute('viewBox')}${node.querySelector('[d]')?.getAttribute('d')}`).slice(-60)}`);
    for (const c of inner.children) marks(c, out, low); return out;
  }
  /** 보이지 않게 치워 둔 칸. 발표자가 보는 메모처럼 조각마다 글이 달라 장을 가리는 데 방해가 된다. */
  const tucked = (n) => { const s = getComputedStyle(n), r = n.getBoundingClientRect(); return s.display === 'none' || s.visibility === 'hidden' || (r.width > 0 && r.height > 0 && (r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight)); };
  /** 요소의 둘레에 있는 것을 가까운 것부터 적는다. 자기 글은 뺀다. 발표가 그리는 무대(stage) 밖에 치워 둔 칸도 뺀다. 맨 앞(빈칸 둘)은 요소가 든 칸들의 class 다. */
  function around(node, stage) {
    const out = ['  ']; let wide = false;
    for (let n = node, up; (up = n.parentElement) && n !== document.body; n = up) { wide ||= n === stage || up === document.body; out[0] += up === document.body ? '' : `${up.getAttribute('class') || ''} `; const words = told(up); if (words) out.push(words); for (const c of up.children) if (c !== n && !(wide && tucked(c))) marks(c, out); }
    return out;
  }
  const inside = (a, b) => [...a].every((v) => b.has(v)), rough = (list) => new Set(list.filter((v) => /\p{L}/u.test(v)).map((v) => (v.includes('|') ? v.trim() : v.trim().replace(/\d+/g, '#'))));
  // 발표가 장에 붙인 이름. known: 지금까지 본 이름들, called: 조각마다 그 장의 이름, roots: 이름이 적힌 칸 → 처음 본 이름(다른 이름으로 바뀌면 null. 장을 통째로 담은 칸이 아니다)
  // loose: 그 이름이 장이 아니라 장의 종류(content 등)로 보이는지. 서로 다른 이름을 셋 이상 보는 동안 그런 일이 없어야 장의 이름으로 믿는다(sure).
  const known = new Set(), called = new Map(), roots = new WeakMap(); let loose = false, last = null; const sure = () => !loose && known.size > 2;
  const titled = (n) => { const v = deck()?.scene; if (/^(string|number)$/.test(typeof v)) return String(v).slice(0, 80); for (let at = n; at; at = at.parentElement) if (at.dataset?.scene && roots.get(at) !== null) return at.dataset.scene.slice(0, 80); return ''; };
  /** 첫 조각을 떠난 뒤로 발표가 새로 만들거나 다시 쓴 것(born). 거기에 들지 않는 요소는 처음부터 만들어 두고 켜고 끄는 장의 것이다. */
  const born = new WeakSet(), lasting = (n) => { for (let at = n; at; at = at.parentElement) if (born.has(at)) return false; return true; };
  function remember(now) {
    if (seen.size > 1 || (seen.size && !seen.has(now))) for (const n of [...joined, ...stirred]) born.add(n);
    const all = rough([...document.body.children].filter((n) => !tucked(n)).flatMap((n) => marks(n))); seen.set(now, [...seen.values()].find((v) => v.size === all.size && inside(v, all)) || all);
    for (const n of document.querySelectorAll('[data-scene]')) roots.set(n, roots.has(n) && roots.get(n) !== n.dataset.scene ? null : n.dataset.scene);
    const root = [...document.querySelectorAll('[data-scene]')].filter((n) => roots.get(n)).at(-1), name = titled(root || document.body), core = root && roots.get(root) === name ? pin(root) : 0; if (name) { known.add(name); called.set(now, name); }
    // 바로 옆 조각과 이름은 같은데 칸이 새로 만들어졌거나, 다른 이름을 사이에 두고 같은 이름이 또 나오면 종류로 본다.
    if (name && ((last && Math.abs(last.now - now) === 1 && last.word === name && last.core !== core) || [...called].some(([k, v]) => v === name && [...called].some(([j, w]) => w !== name && (j - k) * (j - now) < 0)))) loose = true; last = { now, word: name, core };
  }
  const pins = new WeakMap(); let count = 0;
  const pin = (n) => { if (!pins.has(n)) pins.set(n, ++count); return pins.get(n); };
  /** 그 조각에서 요소가 든 장의 이름. 넣은 것(add)의 칸이 장들을 담는 무대면 지금 보이는 장의 이름이다. */
  const nameOf = (n, now, add = false) => { const name = titled(n) || (add && called.get(now)) || ''; return called.get(now) === name ? name : ''; };
  /** 이것이 모두 들어 있는 화면 가운데 서로 다른 장이 있는지(머리글과 꼬리글만 남은 화면) */
  const common = (list) => { const it = rough(list), all = [...new Set(seen.values())].filter((v) => inside(it, v)); return all.some((a) => all.some((b) => !inside(a, b) && !inside(b, a))); };
  /**
   * 고칠 때의 조각(edit.scene)과 지금 조각(now)이 같은 장인지. n 은 고친 요소나, 넣은 것(add)이 든 칸이다.
   * 고치는 화면에서 그대로 남아 있던 조각이거나 발표가 붙인 이름이 같으면 같은 장이다. 그것으로 알 수 없으면 둘레의 글을 견준다.
   * 조각은 차례로 늘어나므로 앞 조각에 있던 것은 뒤 조각에 모두 있어야 한다. 함께 있는 것이 장마다 되풀이되는 것뿐이어도 같은 장으로 보지 않는다.
   */
  function akin(edit, now, n) {
    if (!edit.ctx) return false;      // 둘레를 적지 않던 옛 저장본은 고친 조각에서만 입힌다
    const from = edit.scene, a = Math.min(from, now), b = Math.max(from, now), name = edit.name && !loose ? titled(n) || (edit.add && called.get(now)) || '' : '', trip = [...seen.keys()].filter((k) => k >= a && k <= b).sort((x, y) => x - y);
    if (name && name !== edit.name && name !== String(now) && name !== String(now + 1)) return false;
    if (edit.span && now >= edit.span[0] && now <= edit.span[1]) return true;
    // 사이에 보지 못한 조각이 있으면 이름만으로는 믿지 않는다. 종류의 이름일 수 있다.
    if (name && name === edit.name && (b - a > 1 || sure()) && Array.from({ length: b - a - 1 }, (_, i) => called.get(a + 1 + i)).every((v) => v === name)) return true;
    const key = `${edit.id} ${from} ${now}`; if (proven.has(key)) return true;
    const list = edit.add ? chunks(n) : around(n, anchor(edit.path)).slice(1), own = edit.add || faint(n) ? '' : flat(say(n, true)).slice(0, 24), ctx = edit.ctx.filter((v) => !v.startsWith('  '));
    // 쪽 번호처럼 조각의 번호를 따라가는 숫자는 그만큼 옮겨서 견준다.
    const moved = (v, a, b) => v.trim().replace(/\d+/g, (x) => (x - a === 0 || x - a === 1 ? String(x - a + b).padStart(x.length, '0') : x));
    const set = (l) => new Set(l.map((v) => v.trim())), was = set(ctx), is = set(list), both = list.filter((v) => was.has(v.trim()) || was.has(moved(v, now, from))), fresh = list.filter((v) => !both.includes(v)), lost = ctx.filter((v) => !is.has(v.trim()) && !is.has(moved(v, from, now)));
    // 적어 둔 것이 많아 뒤를 자른 목록이면, 적어 둔 데까지만 견준다.
    const end = edit.ctx.length >= (edit.add ? 12 : PEERS) && both.length * 2 >= was.size ? list.lastIndexOf(both.at(-1)) : list.length;
    if (now > from ? lost.length : list.slice(0, end).some((v) => fresh.includes(v))) return false;
    const more = set(now > from ? fresh : lost).size, clue = (v) => !v.startsWith(' ') && (v.match(/\p{L}/gu) || []).length > 1, clues = set(both.filter(clue)).size;
    if (!(clues || (more && clue(own))) || common([...both, own])) return false;
    // 제목 하나만 같을 때는 그것이 든 칸의 class 도 본다. 저마다 다른 이름(cover 와 content)이 있으면 제목이 같은 다른 장이다.
    if (!clues) { const [x, y] = [edit.ctx[0] || '', around(n, anchor(edit.path))[0]].map((v) => new Set(v.replace(/\d+/g, '').split(' '))); if (!inside(x, y) && !inside(y, x)) return false; }
    // 두 조각 사이는 지나오면서 본 대로 하나씩 늘어났어야 한다. 보지 못한 데가 있으면 달라진 개수보다 멀리 떨어진 것은 받지 않는다. 장을 한꺼번에 만들어 두고 켜고 끄는 발표(지나온 조각이 모두 똑같다)에서는 멀어도 된다.
    const far = more || (!edit.add && seen.size > 1 && new Set(seen.values()).size < 2 && lasting(n) ? Infinity : 1);
    if (trip.some((k, i) => i && !inside(seen.get(trip[i - 1]), seen.get(k)))) return false;
    for (let k = a; k < b; k++) if (!(seen.has(k) && seen.has(k + 1)) && b - a > far) return false;
    proven.add(key); return true;
  }
  // 고치는 화면에서만 쓴다(grown). alive: 1초 넘게 머문 조각의 번호 → 그때 있던 요소들. 발표가 글을 다시 쓴 요소는 같은 글이라도 다른 것으로 친다(core).
  let hear = null, stay = 0, at = null; const alive = new Map(), tags = new Map(), core = (n) => [...n.childNodes].find((c) => c.nodeType === 3) || n;
  const still = (n, [from, to]) => { const on = (k) => alive.get(k)?.has(core(n)); while (on(from - 1)) from--; while (on(to + 1)) to++; return [from, to]; };
  /** 고친 요소가 그대로 남아 있던 조각과 장의 이름을 목록에 적고 바깥에 알린다. */
  function grow(now = scene()) {
    const list = []; if (!hear || now === null) return;
    for (const edit of state.edits) {
      if (!edit.ctx || !Number.isInteger(edit.scene) || !(edit.path || edit.add)) continue; const node = state.nodes.get(edit.id), on = !!node?.isConnected;
      if (on && now === edit.scene) tags.set(edit.id, nameOf(edit.add ? node.parentElement : node, now, !!edit.add));
      const old = edit.span || [edit.scene, edit.scene], span = on && edit.path ? still(node, old) : old, name = loose ? '' : (sure() && tags.get(edit.id)) || edit.name || '';
      if (`${span}` !== `${old}` || name !== (edit.name || '')) { if (edit.path) edit.span = span; edit.name = name; list.push({ id: edit.id, name, span: edit.span }); }
    }
    if (list.length) hear(list);
  }
  /** 새 조각에 머물면 무엇이 있는지 적어 둔다. 앞 장이 밀려 나가는 동안에는 두 장이 함께 있어 조금 기다린다. */
  function linger(now) { if (!hear || at === now) return; at = now; clearTimeout(stay); stay = wait(() => { if (scene() !== now) return; alive.set(now, new WeakSet([...document.body.querySelectorAll('*')].map(core))); grow(now); }, 1000); }
  /** 칸이 지금 화면에 보이지 않는 것이 분명한지. 속이 모두 절대 위치라 높이가 0 인 칸이나 상자를 만들지 않는 칸은 보이는 것으로 친다. */
  const unseen = (n) => { const r = n.getBoundingClientRect(); return getComputedStyle(n).display !== 'contents' && (n.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false || (r.width > 0 && r.height > 0 && (r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight))); };
  /** 넣은 것을 놓을 때 둘레에 있던 글과 그림(seats)이 아직 그 칸에 있는지. 발표가 칸의 속을 새로 그렸으면 글이 같아도 다른 장일 수 있다. */
  const seats = new Map(), settled = (id, home) => { const all = seats.get(id) || []; return all.filter((n) => home.contains(n)).length * 2 > all.length; };
  const off = (edit, now) => Number.isInteger(edit.scene) && now !== null && edit.scene !== now;
  function fits(edit, now) {
    if (Number.isInteger(edit.scene) && now !== null) return edit.scene === now;
    const root = anchor(edit.path || edit.add.path); return !!root && here(edit.ctx, root);
  }
  /** 스크립트가 만든 요소를 다시 찾는다. */
  function locate(edit, now = scene()) {
    if (!edit.path) return null;
    const free = (n) => { const id = n.getAttribute(ATTR); return !id || id === edit.id || !state.edits.some((e) => e.id === id); };
    if (off(edit, now)) {      // 다른 조각에서는 자리와 글이 꼭 같은 것만 찾는다. 이 조각에서 따로 고친 것이 있으면 그것에 내준다.
      const ok = (n) => free(n) && signature(n) === edit.sig && !state.edits.some((e) => e.path && e.scene === now && e.sig === edit.sig && walk(e.path) === n) && akin(edit, now, n), n = walk(edit.path);
      return n && ok(n) ? n : beside(edit.path, ok);
    }
    if (!fits(edit, now)) return null;
    return find(edit.path, (n) => free(n) && signature(n) === edit.sig) || find(edit.path, (n) => free(n) && soft(signature(n)) === soft(edit.sig))
      || ((edit.live || (Number.isInteger(edit.scene) && now !== null)) && ((n) => (n && free(n) && n.localName === edit.path.steps.at(-1)?.[0] && (n.getAttribute('class') || '') === (edit.cls || '') ? n : null))(walk(edit.path))) || null;
  }

  // ---------- 글 바꾸기 ----------
  // 바꾼 것을 적어 둔다. 스크립트가 다른 글을 쓰면 그대로 남은 조각만 원래대로 돌려놓는다(떼어 낸 조각도 다음 장에서 다시 붙을 수 있다).
  let log = [];
  const write = (t, data) => { const old = t.data; if (old === data) return; t.data = data; log.push(() => { if (t.data === data) t.data = old; }); };
  const vacate = (n) => { if (n.nodeType === 3) write(n, ''); else if (n.nodeType === 1 && !n.hasAttribute(OFF)) { n.setAttribute(OFF, ''); log.push(() => n.removeAttribute(OFF)); } };
  const piece = (n) => n.nodeType === 1 || n.nodeType === 3, kin = (h, w) => h.nodeType === w.nodeType && h.localName === w.localName;
  const numbers = (n) => [ATTR, AWAY].map((a) => n.getAttribute?.(a)).filter(Boolean), twin = (h, w) => numbers(w).some((id) => numbers(h).includes(id)), like = (...names) => (h, w) => names.every((a) => (h.getAttribute?.(a) || '') === (w.getAttribute?.(a) || ''));
  /** 새 글의 조각(w)마다 지금 있는 조각에서 짝을 찾는 차례: 번호, class 와 style, class, 태그. 앞의 것이 지워졌을 때 뒤의 것이 그 자리에 들어가 색이 바뀌지 않게 한다. */
  const WAYS = [twin, like('class', 'style'), like('class'), () => true];
  /** 짜임이 같은 곳은 글자만 바꾸고, 남는 조각은 지우지 않고 비우거나 숨긴다. 속성은 발표가 스스로 바꾸는 것이라, 따로 넣은 것은 목록에 따로 있어 건드리지 않는다. */
  function morph(node, want) {
    const have = [...node.childNodes].filter((n) => !apart(n)), end = have.length ? have.at(-1).nextSibling : node.firstChild, wants = [...want.childNodes].filter(piece), now = have.filter(piece); let at = 0;
    const even = now.length === wants.length && now.every((h, i) => kin(h, wants[i]) && (twin(h, wants[i]) || !numbers(h).length || !numbers(wants[i]).length));      // 지워진 것이 없으면 차례대로 짝짓는다
    for (const [i, w] of wants.entries()) {
      // 뒤에 올 것에 더 잘 맞는 조각은 차지하거나 건너뛰지 않는다. 그럴 때는 짝이 없는 것으로 보고 그 앞에 새로 넣는다.
      const taken = (h, way) => !even && wants.slice(i + 1).some((v) => kin(h, v) && WAYS.slice(0, way).some((ok) => ok(h, v)));
      let j = -1; for (let way = even || w.nodeType === 3 ? 3 : 0; j < 0 && way < 4; way++) for (let n = at; j < 0 && n < have.length && !taken(have[n], way); n++) if (kin(have[n], w) && WAYS[way](have[n], w)) j = n;
      if (j < 0) { const n = document.importNode(w, true); node.insertBefore(n, have[at] || end); log.push(() => n.remove()); continue; }
      while (at < j) vacate(have[at++]);
      const h = have[at++];
      if (w.nodeType === 3) write(h, w.data); else { if (h.hasAttribute(OFF)) h.removeAttribute(OFF); morph(h, w); }
    }
    while (at < have.length) vacate(have[at++]);
  }
  const parsed = (node, html) => { const box = inert.importNode(node, false); box.innerHTML = html; for (const n of [...box.querySelectorAll(`[${ATTR}]`)].filter(apart)) n.remove(); return box; };
  /** 글자나 낱말마다 쪼개 놓은 글: 쪼갠 조각에 새 글자를 나누어 담는다. 모자라면 마지막 조각에 몰아 담는다. */
  function spread(node, text) {
    const all = [], walker = document.createTreeWalker(node, 5, (n) => (n.nodeType === 3 ? 1 : apart(n) ? 2 : 3)); while (walker.nextNode()) all.push(walker.currentNode);
    const full = all.filter((t) => t.data.trim()), letters = full.every((t) => [...t.data.trim()].length <= 2);
    const slots = letters ? all.filter((t) => t.data.trim() || (t.data && t.parentElement !== node && t.parentElement.childNodes.length === 1)) : full;
    if (slots.length < 2) return false;
    if (letters) for (const t of all) if (!slots.includes(t)) write(t, '');
    const units = letters ? [...text].map((c) => (/\s/.test(c) ? '\u00a0' : c)) : text.trim().split(/\s+/);
    slots.forEach((t, i) => { const data = i === slots.length - 1 ? units.slice(i).join(letters ? '' : ' ') : units[i] || ''; write(t, data); });
    return true;
  }
  /** 여러 줄 벡터 글(tspan): 줄마다 그 줄의 글만 바꾼다. */
  function lines(node, text) {
    const rows = [...node.children].filter((c) => c.localName === 'tspan'), list = text.split('\n');
    if (node.localName !== 'text' || rows.length < 2) { if (node.textContent !== text) node.textContent = text; return; }
    while (rows.length < list.length) {
      const last = rows.at(-1), next = last.cloneNode(false), y = (n) => parseFloat(n.getAttribute('y')); next.removeAttribute(ATTR);
      if (last.hasAttribute('y') && !last.hasAttribute('dy')) next.setAttribute('y', String(y(last) + (y(last) - y(rows.at(-2)) || 40)));
      last.after(next); rows.push(next);
    }
    rows.forEach((r, i) => { if (r.textContent !== (list[i] ?? '')) r.textContent = list[i] ?? ''; });
  }
  const keep = (node, edit) => {
    if (!state.before.has(node)) {
      const html = edit?.orig ?? node.innerHTML, box = edit?.orig === undefined ? node : parsed(node, html);
      state.before.set(node, { html, say: say(box), src: node.getAttribute('src'), srcset: node.getAttribute('srcset'), href: node.getAttribute('href') });
    }
    return state.before.get(node);
  };
  /** 발표의 스크립트가 자꾸 다시 쓰는 글이면 1초 쉰다. 새 글(key)을 잇달아 친 것은 세지 않는다. 세면 빨리 친 글이 화면에 늦게 나오고, 고치는 칸에는 덜 친 글이 남는다. */
  function busy(node, key) {
    const t = clock(), r = rate.get(node) || { t, n: 0 }; if (t - r.t > 1000 || r.key !== key) { r.t = t; r.n = 0; r.key = key; } r.n++; rate.set(node, r);
    if (r.n <= 20) return false; if (!resting) resting = wait(() => { resting = 0; later(); }, 1000); return true;
  }
  const note = (list) => { for (const { target, addedNodes } of list) { stirred.add(target); for (const n of addedNodes) joined.add(n); } };
  const handled = (node) => { for (const n of stirred) if (node.contains(n)) return true; for (const n of joined) if (n.contains(node)) return true; return false; };
  /** 발표의 스크립트가 그 글을 다시 썼는지 살핀다. 다른 글로 바꾸었으면 우리가 고친 글은 물러난다. */
  function check(node) {
    const was = state.before.get(node); if (!was?.touched || !handled(node)) return;      // 손대지 않은 것은 읽지 않는다. 큰 그림이 든 칸을 고칠 때마다 글로 적으면 끌기가 무거워진다
    const html = node.innerHTML; if (html === was.done) return;
    if (flat(say(node)) === was.want) { was.done = html; return; }
    for (const undo of (was.log || []).reverse()) undo();
    state.before.delete(node);
  }
  function content(node, edit, mine = true) {
    let was = state.before.get(node); const key = edit.html ?? edit.text;
    if (key !== undefined) {
      if (mine && !(was?.touched && was.last === key) && !busy(node, key)) {
        // 쪼갠 글을 이어서 고치면 앞에 나누어 담은 것을 먼저 거둔다. 그 위에 또 나누면 비운 조각이 빠져 빈칸이 사라진다.
        was = keep(node, edit); if (edit.split) for (const undo of (was.log || []).splice(0).reverse()) undo(); log = was.log ||= [];
        if (edit.text !== undefined) { lines(node, edit.text); was.want = flat(edit.text); } else {
          const box = parsed(node, edit.html), text = say(box), whole = edit.split && [...node.children].some((c) => c.localName !== 'br' && !c.hasAttribute(OFF) && !apart(c));
          was.want = flat(text);
          if (flat(say(node)) !== was.want || !whole) if (!(whole && !text.trim().includes('\n') && spread(node, text.trim()))) morph(node, box);
        }
        was.touched = true; was.last = key; was.done = node.innerHTML;
      }
    } else if (was?.touched) { log = []; morph(node, parsed(node, was.html)); was.log = []; was.touched = false; }
    if (edit.src !== undefined || was?.swapped) {
      was = keep(node, edit); const name = node.namespaceURI === NS ? 'href' : 'src', value = edit.src ?? was[name];
      if (value === null) node.removeAttribute(name); else if (node.getAttribute(name) !== value) node.setAttribute(name, value);
      if (node.localName === 'img') { if (edit.src !== undefined) node.removeAttribute('srcset'); else if (was.srcset !== null) node.setAttribute('srcset', was.srcset); }
      was.swapped = edit.src !== undefined;
    }
  }

  // ---------- 입히기 ----------
  function made(edit, home) {
    const node = (home.namespaceURI === NS && home.localName !== 'foreignObject') || edit.add.tag === 'svg' ? document.createElementNS(NS, edit.add.tag) : document.createElement(edit.add.tag);
    for (const [name, value] of Object.entries(edit.add.attrs || {})) if (!/^on|^srcdoc$/i.test(name) && !/^\s*javascript:/i.test(value)) node.setAttribute(name, value);
    node.setAttribute(ATTR, edit.id);
    return node;
  }
  const held = (node) => !!state.hold && (node.contains(state.hold) || state.hold.contains(node));
  function bind(node, edit) {
    const id = node.getAttribute(ATTR); if (id && id !== edit.id && /^\d+$/.test(id)) node.setAttribute(AWAY, id);
    if (node.getAttribute(AWAY) === edit.id) node.removeAttribute(AWAY);
    if (id !== edit.id) node.setAttribute(ATTR, edit.id);
    state.nodes.set(edit.id, node);
  }
  /** 이 칸에서 바로 위에 놓일 것: 고친 목록에서 뒤에 있는 것 가운데 맨 앞의 것. 빼 두었거나 지웠던 것이 다시 들어올 때 뒤에 넣은 것 위로 올라오면 저장본과 앞뒤가 달라진다. */
  function above(edit, home) { const next = new Set(state.edits.slice(state.edits.indexOf(edit) + 1).filter((e) => e.add).map((e) => e.id)); return [...home.children].find((n) => next.has(n.getAttribute(ATTR))) || null; }
  function place() {
    note(observer.takeRecords()); const now = scene(), parsing = document.readyState === 'loading', mine = new Map(), todo = [], doubt = [];
    const quit = (node, edit) => { node.removeAttribute(ATTR); if (/^\d+$/.test(edit.id)) { node.setAttribute(AWAY, edit.id); gone.set(edit.id, node); } state.nodes.delete(edit.id); state.before.delete(node); };
    // 1. 스크립트가 다른 글로 바꾼 요소에서 물러난다. 같은 요소를 장마다 다시 쓰는 발표에서 고친 것이 다른 장에 남지 않게 한다.
    for (const edit of state.edits) {
      if (/^(root|all-.+)$/.test(edit.id)) continue;
      const node = state.nodes.get(edit.id);
      if (edit.add) { todo.push(edit); continue; }
      if (!node?.isConnected) { todo.push(edit); continue; }
      if (held(node)) continue;
      // 다른 조각에서 발표가 이 요소에 글을 다시 썼으면, 글이 같아도 다른 장일 수 있다. 화면을 다 적은 뒤에(remember) 가린다.
      const again = off(edit, now) && edit.ctx && handled(node); check(node);
      // 스크립트가 만든 그림은 바꾸고 나면 지문(주소)이 달라진다. 우리가 바꾼 주소면 같은 것으로 본다.
      const sig = signature(node), strict = !edit.sig || sig === edit.sig || (edit.src !== undefined && node.getAttribute(node.namespaceURI === NS ? 'href' : 'src') === edit.src), other = Number.isInteger(edit.scene) && now !== null ? now !== edit.scene : !!edit.path && !edit.live;
      if (!strict && soft(sig) !== soft(edit.sig) && other) quit(node, edit); else if (again) doubt.push([edit, node, strict]); else mine.set(edit, strict);
    }
    if (now !== null && (hear || state.edits.some((e) => e.ctx && e.scene !== undefined)) && (!seen.has(now) || stirred.size || joined.size)) remember(now);
    if (now !== null) linger(now);
    for (const [edit, node, strict] of doubt) if (akin(edit, now, node)) mine.set(edit, strict); else quit(node, edit);
    // 2. 아직 자리를 못 찾은 것을 찾는다.
    for (const edit of todo) {
      if (edit.add) {
        let node = state.nodes.get(edit.id); if (node && held(node)) continue;
        if (late.has(edit.id)) { node = !aside.has(edit.id) && document.querySelector(`[${ATTR}="${edit.id}"]`); if (node) { node.remove(); aside.set(edit.id, node); } continue; }
        const home = anchor(edit.add.path) && walk(edit.add.path); if (!node && home) node = document.querySelector(`[${ATTR}="${edit.id}"]`);
        // 그 장의 글이 그대로 남아 있으면(장마다 칸이 따로 있는 발표) 넘어가는 동안에도 둔다. 아직 가지 않아 보이지 않는 장에도 미리 놓는다. 모든 장을 한꺼번에 인쇄하는 발표가 있다.
        const away = off(edit, now), rests = node?.isConnected && node.parentElement === home && settled(edit.id, home);
        const stays = home && (away ? (!!edit.ctx?.length && here(edit.ctx, home, true) && (rests || unseen(home))) || akin(edit, now, home) : now !== null || !edit.ctx?.length || here(edit.ctx, home));
        if (!stays) { if (node?.isConnected && home) node.remove(); if (node) state.nodes.set(edit.id, node); continue; }
        if (!rests) seats.set(edit.id, [...home.querySelectorAll('*')].filter((n) => !skip(n) && !added(n) && (told(n) || n.localName === 'img')));
        // 문서를 아직 읽는 중이면 뒤에 올 형제들보다 앞에 놓인다. 다 읽은 뒤에 넣는다.
        if (!node && parsing) continue;
        // 빼 두었던 것은 새로 만들어 넣는다. 문서에서 한 번 빠진 영상은 저절로 돌지 않는다.
        const fresh = !node && !aside.has(edit.id); node ||= aside.get(edit.id)?.cloneNode(true) || made(edit, home); aside.delete(edit.id); state.nodes.set(edit.id, node); if (node.parentElement !== home) home.insertBefore(node, above(edit, home));
        if (fresh) content(node, edit);      // 속을 먼저 채워야, 그 안에서 바꾼 그림(번호에 하이픈이 있는 것)이 이번에 제자리를 찾는다
        if (!parsing) check(node); mine.set(edit, true); continue;
      }
      if (edit.path) { const node = locate(edit, now); if (node && !held(node)) { bind(node, edit); mine.set(edit, signature(node) === edit.sig); } continue; }
      let node = document.querySelector(`[${ATTR}="${edit.id}"]`);
      if (!node) { node = gone.get(edit.id); if (!node?.isConnected || node.hasAttribute(ATTR) || !(soft(signature(node)) === soft(edit.sig) || (now !== null && now === edit.scene))) continue; }
      if (parsing) continue;
      bind(node, edit);
      // 저장할 때 이미 고친 글로 적어 두었다. 그대로면 고치기 전의 글만 기억해 둔다.
      const key = edit.html ?? edit.text;
      if (key !== undefined && edit.orig !== undefined && !state.before.has(node) && flat(say(node)) === flat(edit.text ?? say(parsed(node, key)))) { const was = keep(node, edit); was.touched = true; was.last = key; was.done = node.innerHTML; was.want = flat(say(node)); }
      const sig = signature(node), other = Number.isInteger(edit.scene) && now !== null && now !== edit.scene;
      if (edit.sig && soft(sig) !== soft(edit.sig) && other) { node.removeAttribute(ATTR); node.setAttribute(AWAY, edit.id); gone.set(edit.id, node); state.nodes.delete(edit.id); state.before.delete(node); continue; }
      mine.set(edit, !edit.sig || sig === edit.sig);
    }
    // 3. 글과 그림을 입힌다.
    for (const edit of state.edits) if (mine.has(edit)) { const node = state.nodes.get(edit.id); if (!held(node)) content(node, edit, mine.get(edit)); }
    for (const [id, node] of state.nodes) if (!state.edits.some((e) => e.id === id)) { if (/^n[^-]+$/.test(id)) node.remove(); else content(node, {}); state.nodes.delete(id); }
    if (!state.hold) { stirred.clear(); joined.clear(); }
  }
  /** 빼 둔 것을 제자리에 넣는다. */
  function release() { if (late.size) { late = new Set(); settle(); } }
  const scaled = (value, fit) => (/^(w|h|wh)$/.test(fit || '') && !value.includes('url(') ? value.replace(/-?\d*\.?\d+px\b/g, (n) => `calc(${n}*var(--oe-${fit}))`) : value);
  /** 길게 내려가는 쪽에 넣은 것(left 와 right 가 모두 0)은 옮기거나 넓히거나 배율(scale)로 키웠어도 좁은 화면에서 너비 안에 머물게 한다. */
  function within(e, k, v) {
    if (!e.add || e.css.left !== '0px' || e.css.right !== '0px') return v; const big = Math.max(1, parseFloat(e.css.scale) || 1), half = `${50 * big}%`;
    if (k === 'width' && /^[\d.]+px$/.test(v)) return `min(${v},100%/${big})`;      // WebKit 은 표에 max-width 를 쓰지 않는다
    return k === 'max-width' ? `calc(100%/${big})` : k === 'translate' ? v.replace(/^-?[\d.]+px/, (x) => `clamp(min(0px,${half} - 50vw + 12px),${x},max(0px,50vw - ${half} - 12px))`) : v;
  }
  function rules(edits) {
    const w = innerWidth / 1920, h = innerHeight / 1080, sizes = edits.some((e) => e.fit) ? `:root{--oe-w:${w};--oe-h:${h};--oe-wh:${Math.min(w, h)}}\n` : '';
    return `${sizes}[${OFF}]{display:none!important}\n` + edits.filter((e) => !/^all-/.test(e.id)).map((e) => {
      const css = Object.entries(e.css || {}).filter(([k, v]) => /^(--[\w-]+|[a-z-]+)$/.test(k) && typeof v === 'string' && !/[{}<;]/.test(v)).map(([k, v]) => `${k}:${within(e, k, scaled(v, e.fit))}!important`).join(';');
      // 발표가 #id 로 적은 모양보다 앞서게 한다(없는 id 를 뺀다는 조건은 늘 맞고, 우선순위만 올린다)
      return css ? `${e.id === 'root' ? ':root' : `[${ATTR}="${e.id}"]`}:not(#_oe#_oe#_oe){${css}}` : '';
    }).join('\n');
  }
  function settle() { if (!document.body) return; observer.disconnect(); try { if (page !== document.documentElement) renew(); if (sheet && !sheet.isConnected) dress(); place(); } finally { watch(); } }
  function dress() {
    if (!sheet?.isConnected) { sheet = document.getElementById('onba-html-edits') || document.createElement('style'); sheet.id = 'onba-html-edits'; (document.head || document.documentElement).append(sheet); }
    // 보안 문구(CSP)가 적힌 발표는 그 발표의 nonce 가 있어야 스타일을 받아들인다.
    const css = rules(state.edits), pass = (document.querySelector('style[nonce]') || document.querySelector('[nonce]'))?.nonce; if (pass) sheet.nonce = pass; if (sheet.textContent !== css) sheet.textContent = css;
  }
  /** 발표가 화면을 통째로 새로 쓰면(document.open) 창에 걸어 둔 것이 모두 떨어진다. 새 문서에 다시 건다. */
  function renew() {
    // load 때에 카드를 세는 발표도 있어 그 뒤에 넣는다. 바깥 그림이 오지 않으면 5초만 기다리고, 그 전에 인쇄하면 바로 넣는다.
    window.addEventListener('load', () => wait(release, 50)); document.addEventListener('DOMContentLoaded', () => wait(release, 5000)); window.addEventListener('beforeprint', release);
    page = document.documentElement; window.addEventListener('onbatang:change', routed); window.addEventListener('onbatang:change', later); window.addEventListener('resize', dress); document.addEventListener('DOMContentLoaded', later);
    window.addEventListener('keydown', edge, true); document.addEventListener('DOMContentLoaded', routed); routed();
  }
  function apply(edits) {
    // 바깥(index.js)은 긴 글을 처음 한 번만 번호와 함께({ n, text }) 보내고 그 뒤로는 번호만 보낸다. 바로 앞에 받은 목록에 있던 글만 들고 있는다.
    const now = new Map(); for (const e of edits) for (const k of ['html', 'src', 'orig']) if (typeof e[k] === 'object') { const { n, text = now.get(n) ?? texts.get(n) } = e[k]; e[k] = text; now.set(n, text); }
    if (now.size) texts = now;
    state.edits = [...edits].sort((a, b) => (a.path?.steps.length || 0) - (b.path?.steps.length || 0));
    link(); dress(); settle(); grow();
  }
  function later() { if (queued) return; queued = true; queueMicrotask(() => { queued = false; settle(); }); }
  const watch = () => observer.observe(document, { subtree: true, childList: true, characterData: true });
  observer = new MutationObserver((list) => { note(list); later(); });
  renew(); apply(first); watch();
  /** 고른 요소를 다시 찾는 데 쓰는 것들. 스크립트가 만든 요소만 자리(path)를 적는다. */
  function describe(node, id) {
    const now = scene(), meta = { sig: signature(node), cls: node.getAttribute('class') || '' };
    if (node.namespaceURI === NS && node.localName !== 'svg') meta.svg = true;
    if (/^g/.test(id)) meta.path = pathOf(node);
    if (now !== null) { const old = state.edits.find((e) => e.id === id); meta.scene = now; if (meta.path && !(old && old.scene !== now)) { meta.ctx = around(node, anchor(meta.path)).slice(0, PEERS); meta.span = still(node, [now, now]); const name = sure() && nameOf(node, now); if (name) meta.name = name; } } else if (meta.path) { const me = new Set([node, ...node.querySelectorAll('*')].map((n) => flat(say(n, true)).slice(0, 24))); meta.ctx = chunks(anchor(meta.path)).filter((v) => !me.has(v)).slice(0, 12); }
    return meta;
  }
  /** 정한 장 차례와 숨기기를 넘길 때도 쓸지. 고치는 동안에는 숨긴 장도 볼 수 있게 끈다. 켜도 지금 장에 그대로 있는다. */
  const show = (on) => { state.show = on; if (on) seat = scene(); };
  /** 고치는 화면에서 부른다. 그 뒤로 알게 되는 장의 이름과 조각을 fn 에 알린다. */
  const grown = (fn) => { hear = fn; later(); };
  return { apply, deck, show, grown, pathOf, signature, scene, keep, place, state, say, chunks, locate, bind, describe, scaled, nodeOf: (id) => state.nodes.get(id) || document.querySelector(`[${ATTR}="${id}"]`) };
}
