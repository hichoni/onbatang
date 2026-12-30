// 올린 HTML 을 고칠 수 있게 표시하고, 고친 내용을 원본에 적어 새 HTML 을 만든다. 원본의 스크립트와 짜임은 그대로 둔다.
import { installEdits } from './player.js';
import { HTML_TEXT_FONTS } from '../html-text-fonts.js';
import { htmlEditWords } from './in-words.js';
import { fontAs } from './words.js';

const DATA = 'onba-html-edits-data', SHEET = 'onba-html-edits', PLAYER = 'onba-html-edits-player', ATTR = 'data-oe', NS = 'http://www.w3.org/2000/svg', SHUT = 'onba-html-noscript', LONG = 200000;
const SKIP = new Set(['script', 'style', 'link', 'meta', 'title', 'base', 'template', 'noscript']);
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
/** pre 와 textarea 의 첫 줄바꿈은 다시 읽을 때 하나 사라진다. 빈 줄로 시작하는 것에는 하나를 더 적어 둔다. */
function padded(root) {
  for (const n of root.querySelectorAll('pre,textarea,listing')) if (n.firstChild?.nodeType === 3 && n.firstChild.data.startsWith('\n')) n.firstChild.data = `\n${n.firstChild.data}`;
  for (const t of root.querySelectorAll('template')) padded(t.content);
  return root;
}
/** head 에 든 noscript 는 여기서 읽으면 안의 글과 그림이 body 로 나온다. 읽기 전에 원문을 담은 표시로 바꾸어 두고, 적을 때(write) 되돌린다. */
function sealed(html) {
  const find = /<noscript(?=[\s/>])[^>]*>[\s\S]*?<\/noscript\s*>/gi; let out = '', at = 0;
  for (let m; (m = find.exec(html));) {
    const before = out + html.slice(at, m.index), mark = new DOMParser().parseFromString(`${before}<noscript id="${SHUT}">`, 'text/html').getElementById(SHUT);
    if (!mark) { find.lastIndex = m.index + 9; continue; }      // 주석이나 스크립트에 적힌 글
    if (mark.parentNode.localName !== 'head') break;
    out = `${before}<meta name="${SHUT}" content="${m[0].replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">`; at = find.lastIndex;
  }
  return out + html.slice(at);
}
/** 문서를 글로 적는다. 문서에 손을 대므로 복사본을 준다. */
const write = (doc) => {
  const xml = new XMLSerializer(), shut = [...doc.querySelectorAll(`meta[name="${SHUT}"]`)].map((n, i) => { n.replaceWith(doc.createComment(SHUT + i)); return n.content; }); padded(doc);
  return [...doc.childNodes].map((node) => (node.nodeType === 1 ? node.outerHTML : xml.serializeToString(node))).join('').replace(new RegExp(`<!--${SHUT}(\\d+)-->`, 'g'), (_, i) => shut[i]);
};
/** 보안 문구(CSP)가 적힌 발표에 우리 것(kind: script, style)을 넣을 때 함께 적을 nonce. 적지 않아도 되면 빈 글, 어떻게 넣어도 막히면 null */
function passOf(doc, kind) {
  let pass = '';
  for (const m of doc.querySelectorAll('meta[http-equiv="content-security-policy" i]')) {
    const rules = new Map(m.content.split(';').map((v) => v.trim().split(/\s+/)).reverse().map(([name, ...list]) => [name.toLowerCase(), list]));      // 같은 이름이 또 있으면 앞의 것이 맞다
    const list = rules.get(`${kind}-src-elem`) || rules.get(`${kind}-src`) || rules.get('default-src'); if (!list) continue;
    const nonce = list.map((v) => /^'nonce-(.+)'$/i.exec(v)?.[1]).find(Boolean);
    if (nonce) pass = nonce; else if (!list.some((v) => /^'unsafe-inline'$/i.test(v)) || list.some((v) => /^'(sha\d+-|strict-dynamic')/i.test(v))) return null;
  }
  return pass;
}
// 글자 모음 표시. 우리는 늘 utf-8 로 내보내므로 다른 것(euc-kr 등)이 적혀 있으면 바꾸어야 한글이 깨지지 않는다.
const charsets = (doc) => [...doc.querySelectorAll('meta[charset],meta[http-equiv="content-type" i]')];
const foreign = (doc) => charsets(doc).some((m) => !/utf-?8/i.test(m.getAttribute('charset') || m.getAttribute('content')));
function utf8(out) {
  if (charsets(out).length && !foreign(out)) return out;
  charsets(out).forEach((m) => m.remove()); const meta = out.createElement('meta'); meta.setAttribute('charset', 'utf-8'); out.head.prepend(meta); return out;
}
/** 원본의 칸에 따로 넣은 것. 안쪽 번호(n…-1)는 넣은 것의 일부다. */
const aparts = (root) => [...root.querySelectorAll(`[${ATTR}]`)].filter((n) => /^n[^-]+$/.test(n.getAttribute(ATTR)));
const risky = (name, value) => /^on|^srcdoc$/i.test(name) || /^\s*javascript:/i.test(value);
const bare = (n) => { const c = n.cloneNode(true); for (const v of [c, ...c.querySelectorAll('*')]) for (const a of [...v.attributes]) if (a.name.startsWith(ATTR)) v.removeAttribute(a.name); return c.outerHTML; };
/** 원본에 글자까지 똑같은 코드가 있는지: 태그째(script, iframe 등), 또는 속성 하나(onclick 등) */
const native = (doc, n, a) => [...doc.getElementsByTagName(n.localName)].some((v) => (a ? v.getAttribute(a.name) === a.value : bare(v) === bare(n)));
/** 고친 글에서 돌아가는 코드를 뺀다(글을 고치는 칸으로 들어온 것은 글과 글자 꾸밈뿐이어야 한다). 원본(doc)에 처음부터 있던 코드는 남긴다. tag 는 그 글이 든 요소, svg 는 그 속이 벡터인지. */
function safeHtml(html, doc, kept, tag = '', svg = false) {
  // 벡터의 속을 그냥 읽으면 <image> 가 <img> 로 바뀌고, 저장본을 읽을 때 그 뒤의 벡터가 모두 밖으로 빠진다.
  const box = doc.createElement('template'), read = svg ? doc.createElementNS(NS, 'svg') : box; read.innerHTML = String(html); if (svg) box.content.append(...read.childNodes); aparts(box.content).forEach((n) => n.remove());
  // 복사할 때 밖에서 빌려 온 색과 자르기(runtime.js 의 borrow)는 새 이름을 붙인 것이라 원본으로 되돌리지 않는다.
  for (const n of box.content.querySelectorAll(`[data-onba-lent] [${ATTR}]`)) n.removeAttribute(ATTR);
  // 원본에 있던 요소는 원본의 속성으로 되돌린다. 움직이던 중의 class 와 style 이 저장본에 굳지 않게 한다.
  for (const n of box.content.querySelectorAll(`[${ATTR}]`)) { const id = n.getAttribute(ATTR), was = /^\d+$/.test(id) && nodeAt(doc, id); if (was && was.localName === n.localName) { const first = was.cloneNode(false); first.append(...n.childNodes); n.replaceWith(first); } }
  for (const n of box.content.querySelectorAll('script,iframe,object,embed,link,meta,base,style')) if (!native(doc, n)) n.remove();
  // 문단이나 제목 안에 칸이 들어 있으면 다시 읽을 때 문단 밖으로 빠진다. 줄바꿈으로 바꾼다.
  if (/^(p|h[1-6])$/.test(tag)) for (const n of [...box.content.querySelectorAll('div,p')]) { if (n.previousSibling) n.before(doc.createElement('br')); n.replaceWith(...n.childNodes); }
  for (const n of box.content.querySelectorAll('*')) {
    for (const a of [...n.attributes]) if ((risky(a.name, a.value) || a.name === 'contenteditable') && !native(doc, n, a)) n.removeAttribute(a.name);
    const id = n.getAttribute(ATTR); if (id && !kept.has(id) && !/^n.+-/.test(id)) n.removeAttribute(ATTR);
  }
  return padded(box.content) && box.innerHTML;
}
/** 속에 벡터가 드는 요소인지 */
const vector = (n) => n.namespaceURI === NS && n.localName !== 'foreignObject';
/** 글이 든 요소의 이름. 문단 안에 있는 것이면 'p' (문단 안에는 칸이 들 수 없다) */
const flow = (n) => (!vector(n) && n.closest('p,foreignObject')?.localName === 'p' ? 'p' : n.localName);
/** 넣은 것(node)을 그 칸(home)에 적어도 다시 읽을 때 둘레가 그대로인지. 문단 안의 칸은 문단을 둘로 나누고, 표 밖에 붙인 표 칸과 줄은 껍데기가 사라져 글만 남는다. */
function lasting(home, node) {
  const thin = node.cloneNode(true), tags = []; for (const n of [thin, ...thin.querySelectorAll('[src],[href]')]) for (const a of ['src', 'href']) n.removeAttribute(a);      // 큰 그림까지 읽지 않는다
  for (let n = home; n && n.localName !== 'body'; n = n.parentElement) tags.unshift(n.localName);
  const read = (inside) => new DOMParser().parseFromString(`${home.ownerDocument.compatMode === 'CSS1Compat' ? '<!doctype html>' : ''}${tags.map((v) => `<${v}>`).join('')}${inside}${tags.map((v) => `</${v}>`).reverse().join('')}`, 'text/html');
  const all = read(thin.outerHTML), it = nodeAt(all, node.getAttribute(ATTR)); it?.remove(); return !!it && all.body.innerHTML === read('').body.innerHTML;
}
const nodeAt = (doc, id) => doc.querySelector(`[${ATTR}="${CSS.escape(id)}"]`);
const inkOf = (node) => { const box = node.cloneNode(true); box.querySelectorAll('script,style,template,noscript').forEach((n) => n.remove()); return box.textContent.replace(/\s+/g, '').slice(0, 60); };
/** 원본에 적힌 글이 고칠 때 보던 글과 같은지. 다르면 스크립트가 글을 채우는 요소라 원본에 적지 않고 목록으로만 입힌다. */
const written = (node, e) => !!node && (!e.sig || inkOf(node) === e.sig.slice(e.sig.indexOf('|') + 1));
const ID = /^(root|all-(?:play|notes|fonts)|\d+|[gn][\w-]+)$/, WHOLE = /^(root|all-.+)$/, REFUSED = /^(script|object|embed|link|meta|base|style)$/i;
const words = (v) => typeof v === 'string', TAG = /^[a-z][\w.\u3001-\ud7ff-]*(:[a-z_][\w.-]*)?$/i;
const route = (p) => (p && typeof p === 'object' && words(p.from) && /^(\d+|n[\w-]+)?$/.test(p.from) && Array.isArray(p.steps) && p.steps.every((s) => Array.isArray(s) && words(s[0]) && TAG.test(s[0]) && Number.isInteger(s[1])) ? { from: p.from, steps: p.steps.map(([a, b]) => [a, b]) } : null);
const pairs = (o, name) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => name.test(k) && words(v)));
/** 발표 전체에 하나씩 두는 것: 장 차례와 숨기기(all-play), 발표 메모(all-notes), 글꼴 바꾸기(all-fonts) */
const TOTAL = (n) => Number.isInteger(n) && n >= 1 && n <= 500;
const wholes = {
  'all-play': ({ play: v }) => {
    if (!TOTAL(v?.total) || !Array.isArray(v.order) || v.order.length !== v.total) return null;
    const order = [...v.order], hide = [...new Set(Array.isArray(v.hide) ? v.hide : [])].filter((i) => order.includes(i));
    if (new Set(order).size !== v.total || !order.every((i) => Number.isInteger(i) && i >= 0 && i < v.total) || hide.length >= v.total) return null;
    return { play: { total: v.total, order, hide } };
  },
  'all-notes': ({ notes: v }) => (TOTAL(v?.total) && v.list && typeof v.list === 'object'
    ? { notes: { total: v.total, list: Object.fromEntries(Object.entries(v.list).filter(([k, t]) => /^(0|[1-9]\d*)$/.test(k) && Number(k) < v.total && words(t)).map(([k, t]) => [k, t.slice(0, 4000)])) } } : null),
  'all-fonts': ({ fonts: v }) => {
    const list = Object.entries(v && typeof v === 'object' ? v : {}).filter(([name, id]) => name.trim() && name.length <= 80 && !/["'\\{}<>;\x00-\x1f]/.test(name) && HTML_TEXT_FONTS.some((f) => f.id === id));
    return list.length ? { fonts: Object.fromEntries(list.slice(0, 20)) } : null;
  },
};
/** 고친 것 하나를 알맞은 모양으로 추린다. 파일에 든 목록과 발표 화면에서 온 메시지는 망가졌거나 거짓일 수 있다. 쓸 수 없으면 null */
export function tidy(e) {
  if (!e || typeof e !== 'object' || !words(e.id) || !ID.test(e.id)) return null;
  if (wholes[e.id]) { const rest = wholes[e.id](e); return rest && { id: e.id, css: {}, ...rest }; }
  const out = { id: e.id, css: pairs(e.css, /^(--[\w-]+|[a-z-]+)$/) };
  for (const key of ['html', 'text', 'src', 'orig', 'cls']) if (words(e[key])) out[key] = e[key];
  for (const key of ['split', 'live', 'svg', 'same']) if (e[key] === true) out[key] = true;
  if (words(e.sig) && e.sig.includes('|')) out.sig = e.sig;
  if (Number.isInteger(e.scene)) out.scene = e.scene;
  if (Array.isArray(e.ctx)) out.ctx = e.ctx.filter(words).slice(0, 60);
  if (Array.isArray(e.span) && e.span.length === 2 && e.span.every(Number.isInteger)) out.span = [...e.span];
  if (words(e.name) && e.name) out.name = e.name.slice(0, 80);
  if (/^(w|h|wh)$/.test(e.fit)) out.fit = e.fit;
  const path = route(e.path); if (path) out.path = path;
  if (e.add) { const to = route(e.add.path); if (!to || !words(e.add.tag) || !/^[a-z][\w-]*$/i.test(e.add.tag) || REFUSED.test(e.add.tag)) return null; out.add = { tag: e.add.tag, attrs: pairs(e.add.attrs, /^[a-z][\w:.-]*$/i), path: to }; }
  if ((/^g/.test(out.id) && !(out.path && out.sig)) || (/^n[^-]+$/.test(out.id) && !out.add)) return null;
  return out;
}
/** 고친 목록 전체를 추린다. 번호가 같은 것은 앞의 것만 남긴다. */
export const tidyAll = (list) => (Array.isArray(list) ? list.map(tidy).filter((e, i, all) => e && all.findIndex((v) => v?.id === e.id) === i) : []);
const listOf = (doc) => { try { return tidyAll(JSON.parse(doc.getElementById(DATA)?.textContent || '[]')); } catch { return []; } };
/** 따로 넣은 것을 뺀 복사본 */
const own = (node) => { const box = node.cloneNode(true); aparts(box).forEach((n) => n.remove()); return box; };
/** 저장한 뒤에 본문의 글이 달라졌으면(온바탕의 '글 수정') 지금 글을 고친 글로 삼은 목록. 견줄 때 번호 표시와 그림의 주소는 뺀다. 그림은 따로 바꾼다. */
function follow(doc, edits) {
  const bones = (node) => { const box = own(node); for (const n of box.querySelectorAll('*')) for (const a of [ATTR, ...(/^(img|image)$/.test(n.localName) ? ['src', 'srcset', 'href'] : [])]) n.removeAttribute(a); return box.innerHTML; };
  return edits.map((e) => {
    const node = e.html !== undefined && (e.add || e.orig !== undefined) && nodeAt(doc, e.id); if (!node) return e;
    const was = node.cloneNode(false), style = node.getAttribute('style'); was.innerHTML = e.html;
    const out = bones(was) === bones(node) ? e : { ...e, html: own(node).innerHTML };
    return e.add && style !== null ? { ...out, add: { ...e.add, attrs: { ...e.add.attrs, style } } } : out;
  });
}
/** 본문의 글을 바꾼 문서에서 고친 목록도 함께 맞춘다. 그냥 두면 열 때마다 목록에 있던 옛 글이 다시 나온다. */
export function followEdits(doc) { const list = listOf(doc); if (list.length) doc.getElementById(DATA).textContent = json(follow(doc, list)); }
/** 새로 넣은 그림의 자료가 적히는 속성. 문서에 자리 잡은 그림은 요소에만 자료를 두고 목록에는 담지 않는다. */
const PICTURE = { img: 'src', image: 'href' };

/** 겉에 있는 틀이 화면을 다 채우는지. 스크립트를 막은 빈 틀에 겉만 놓고 재 본다. */
function fills(doc) {
  const room = document.createElement('iframe'), copy = doc.cloneNode(true); copy.querySelectorAll('link').forEach((n) => n.remove()); for (const name of ['src', 'srcdoc']) copy.querySelector('iframe').removeAttribute(name);
  room.setAttribute('sandbox', 'allow-same-origin'); room.style.cssText = 'position:fixed;left:-2000px;top:0;width:1280px;height:720px;border:0;visibility:hidden'; document.body.append(room);
  try { const page = room.contentDocument; page.write((doc.compatMode === 'CSS1Compat' ? '<!doctype html>' : '') + copy.documentElement.outerHTML); page.close(); const r = page.querySelector('iframe').getBoundingClientRect(); return r.width > 1200 && r.height > 680; } finally { room.remove(); }
}
/**
 * 문서 전체를 화면을 채우는 틀 하나(iframe srcdoc)에 담아 둔 HTML 이면 안쪽 문서(html)와, 그 자리에 고친 문서를 넣는 함수(wrap)를 준다. 겉은 글자 하나까지 그대로 둔다. old: 겉에 utf-8 이 아닌 글자 모음이 적혀 있어 그 이름만 바꾸었는지.
 * 겉에 다른 것이 보이거나 돌아가는 코드가 있으면 null. 틀에서 스크립트를 막아 두었으면(sandbox) 고친 모양을 입히지 못하므로 그때도 꺼내지 않는다.
 */
function framed(input) {
  const find = /<iframe(?=[\s/])/gi, part = /[\s/]*([^\s"'>/=][^\s/>=]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|[^\s"'>]+))?/y, MARK = 'onba-html-inside';
  const only = (doc) => {
    const node = doc.querySelector('iframe'), shut = node?.getAttribute('sandbox') ?? null; if (node?.getAttribute('srcdoc') !== MARK || node.parentNode !== doc.body || (shut !== null && !/(^|\s)allow-scripts(\s|$)/i.test(shut))) return false;
    if ([...doc.body.childNodes].some((n) => n !== node && n.nodeType !== 8 && !(n.nodeType === 3 && !n.data.trim())) || [...doc.querySelectorAll('*')].some((n) => [...n.attributes].some((a) => /^on/i.test(a.name)))) return false;
    return [...doc.head.children].every((n) => n.matches('title,meta,style,link') && /^(|content-type|content-language|x-ua-compatible)$/i.test(n.httpEquiv || '')) && fills(doc);
  };
  for (let i = 0, m; i < 3 && (m = find.exec(input)); i++) {      // 주석이나 제목에 적힌 글일 수 있어 다음 것도 본다
    let at = find.lastIndex, spot = null;
    for (let a; part.lastIndex = at, a = part.exec(input); at = part.lastIndex) { const value = a[2] ?? a[3]; if (!spot && value && /^srcdoc$/i.test(a[1])) spot = [part.lastIndex - 1 - value.length, part.lastIndex - 1, value]; }
    find.lastIndex = at; if (!spot) continue;
    const [from, to, value] = spot, quote = input[to], read = (head) => new DOMParser().parseFromString(head + MARK + input.slice(to), 'text/html'); let head = input.slice(0, from), doc = read(head); if (!only(doc)) continue;
    const old = foreign(doc); if (old) { head = head.replace(/(<meta\b[^>]*?charset\s*=\s*["']?\s*)[\w-]+/i, '$1utf-8'); if (foreign(read(head))) continue; }
    const hold = doc.createElement('div'); hold.innerHTML = `<p title=${quote}${value}${quote}>`; const html = hold.firstChild.title; if (!html.trim()) continue;
    return { html, old, wrap: (made) => head + made.replace(/&/g, '&amp;').replace(quote === '"' ? /"/g : /'/g, quote === '"' ? '&quot;' : '&#39;').replace(/\r/g, '&#13;') + input.slice(to) };
  }
  return null;
}
export function openSource(input) {
  const box = framed(input); if (!box) return openWhole(input);
  const source = openSource(box.html);
  return { ...source, build(list, ...more) {
    if (!list.length && !source.edits.length) return box.old ? box.wrap(box.html) : input;
    const inner = source.build(list, ...more), made = box.wrap(inner); if (framed(made)?.html !== inner) throw Error('고친 것이 파일에 다 담기지 않아 저장을 멈췄어요. 마지막에 고친 것을 실행 취소하고 다시 저장해 주세요.');
    return made;
  } };
}
function openWhole(input) {
  const doc = new DOMParser().parseFromString(sealed(input), 'text/html'), long = !!doc.getElementById(DATA)?.dataset.long;
  // 속이 큰 것은 본문에만 적어 두었다(build). 목록에 다시 채운다.
  const edits = follow(doc, listOf(doc).map((e) => { const node = e.add && e.html === undefined && nodeAt(doc, e.id), html = node && padded(own(node)).innerHTML; return html ? { ...e, html } : e; }));
  for (const id of [DATA, SHEET, PLAYER]) doc.getElementById(id)?.remove();
  // 글꼴 바꾸기로 넣은 것도 떼어 내고 저장할 때 목록을 보고 다시 넣는다. 글꼴을 아직 불러오지 못했을 때 쓰게 자료는 들고 있는다.
  const worn = new Map(), swapsOf = (list) => Object.entries(list.find((e) => e.id === 'all-fonts')?.fonts || {});
  for (const n of doc.querySelectorAll('[data-onba-html-font-as]')) { worn.set(n.dataset.onbaHtmlFontAs, n.textContent); n.remove(); }
  // 전에 고쳐 저장한 파일이면 고치기 전 모습으로 되돌려 놓고, 고친 것은 목록으로만 다룬다. 그래야 하나씩 되돌릴 수 있다.
  for (const e of edits) { const name = PICTURE[e.add?.tag], value = name && e.src === undefined && nodeAt(doc, e.id)?.getAttribute(name); if (value) e.src = value; }
  for (const e of [...edits].reverse()) { const node = nodeAt(doc, e.id); if (!node) continue; if (e.add) node.remove(); else if (typeof e.orig === 'string') node.innerHTML = e.orig; }
  // 모양만 고친 것의 글이 그 뒤에 달라졌으면 지금 글로 알아본다. 스크립트가 글을 채우는 것(same 이 없는 것)은 그대로 둔다.
  for (const e of edits) { const node = e.same && nodeAt(doc, e.id); if (node && !written(node, e)) e.sig = `${node.localName}|${inkOf(node)}`; delete e.same; }
  const all = [...doc.body.querySelectorAll('*')].filter((n) => !SKIP.has(n.localName));
  let next = Math.max(0, ...all.map((n) => Number(n.getAttribute(ATTR)) || 0)) + 1;
  for (const n of all) if (!/^\d+$/.test(n.getAttribute(ATTR) || '')) n.setAttribute(ATTR, String(next++));

  /** 고친 글과 그림, 원본의 칸에 넣은 것을 HTML 에 바로 적는다. 발표의 스크립트가 처음부터 고친 글로 시작한다. */
  function bake(out, list, kept = keptOf(list)) {
    // 원본의 글을 먼저 적는다. 넣은 것을 먼저 놓으면 그 칸의 글을 적을 때 지워진다.
    const first = (e) => /^\d+$/.test(e.id);
    for (const e of [...list.filter(first), ...list.filter((v) => !first(v))]) {
      if (WHOLE.test(e.id) || e.path) continue;
      if (e.add) {
        const home = e.add.path.from && !e.add.path.steps.length ? nodeAt(out, e.add.path.from) : null; if (!home) continue;
        const svg = vector(home), node = svg || e.add.tag === 'svg' ? out.createElementNS(NS, e.add.tag) : out.createElement(e.add.tag);
        for (const [name, value] of Object.entries(e.add.attrs || {})) if (!risky(name, value)) node.setAttribute(name, value);
        node.setAttribute(ATTR, e.id); if (e.html !== undefined) node.innerHTML = safeHtml(e.html, doc, kept, e.add.tag, vector(node)); if (e.src !== undefined) node.setAttribute(svg ? 'href' : 'src', e.src);
        if (lasting(home, node)) home.append(node);      // 아니면 목록에만 두고 열 때 넣는다(player.js)
        continue;
      }
      const node = nodeAt(out, e.id); if (!node) continue;
      if (!written(nodeAt(doc, e.id), e)) { /* 스크립트가 채우는 글 */ } else if (e.html !== undefined) node.innerHTML = safeHtml(e.html, doc, kept, flow(node), vector(node)); else if (e.text !== undefined && node.querySelectorAll('tspan').length < 2) node.textContent = e.text;
    }
    // 바꾼 그림은 글을 모두 적은 뒤에 넣는다. 그림이 고친 글 안에 들어 있을 수 있다.
    // 본문에만 적는 큰 칸의 그림은 목록에만 둔다. 여기에도 적으면 다시 열었을 때 바꾸기 전의 그림이 남지 않아 되돌릴 수 없다.
    const big = new Set(list.filter((e) => e.add && e.html?.length > LONG).map((e) => e.id));
    for (const e of list) { const node = e.src !== undefined && !e.add && !e.path && !big.has(e.id.split('-')[0]) && nodeAt(out, e.id); if (node) { node.setAttribute(node.localName === 'image' ? 'href' : 'src', e.src); node.removeAttribute('srcset'); } }
    return out;
  }
  const keptOf = (list) => { const kept = new Set(list.map((e) => e.id)); for (const e of list) for (const p of [e.path, e.add?.path]) if (p?.from) kept.add(p.from); return kept; };
  return {
    edits, long, inside: { doc, bake, at: nodeAt },
    /** 저장한 파일에서 보던 것과 달라지는 것이 있으면 저장할 때 알릴 글 */
    notice(list) {
      const kept = keptOf(list), out = [];
      if ([passOf(doc, 'script'), passOf(doc, 'style')].includes(null) && list.some((e) => e.add || e.path || WHOLE.test(e.id) || Object.keys(e.css || {}).length)) out.push('이 발표에 적힌 보안 설정 때문에 저장한 파일에는 글과 바꾼 그림만 나와요. 색이나 자리처럼 따로 고친 것은 나오지 않아요.');
      if (list.some((e) => { const node = !e.path && !e.add && (e.html !== undefined || e.text !== undefined) && nodeAt(doc, e.id); return node && written(node, e) && safeOrig(node, kept).length > LONG; })) out.push('글이 아주 긴 칸은 고친 대로 저장되지만, 저장한 파일을 다시 열면 처음 글로 되돌릴 수 없어요.');
      return out.join(' ');
    },
    marked: () => write(bake(doc.cloneNode(true), edits)),
    /** 고친 내용을 넣은 HTML. 고친 것이 없으면 넣은 그대로. long: 길게 내려가는 쪽으로 고쳤는지. 고쳐서 짧아져도 다시 열 때 같은 너비로 열게 적어 둔다. */
    build(list, fonts = new Map(), long = false) {
      if (!list.length) return edits.length || foreign(doc) ? strip(doc) : input;
      const kept = keptOf(list), out = bake(doc.cloneNode(true), list, kept);
      for (const n of out.querySelectorAll(`[${ATTR}]`)) { const id = n.getAttribute(ATTR); if (!kept.has(id) && !/^n.+-/.test(id)) n.removeAttribute(ATTR); }
      // 저장한 파일에서 다시 열어 이어 고칠 수 있게 고친 목록과 고치기 전의 글을 함께 둔다. 원본에 바로 적은 그림과 속이 큰 칸은 목록에 두 번 담지 않는다.
      const light = list.map((e) => {
        if (PICTURE[e.add?.tag] && nodeAt(out, e.id)) { const { src, ...rest } = e, { [PICTURE[e.add.tag]]: same, ...attrs } = e.add.attrs; return { ...rest, add: { ...e.add, attrs } }; }
        if (e.add && e.html?.length > LONG && nodeAt(out, e.id)) { const { html, ...rest } = e; return rest; }
        if (e.path || e.add || !/^\d+$/.test(e.id) || ((e.html !== undefined || e.text !== undefined) && !written(nodeAt(doc, e.id), e))) { const tag = e.add?.tag || e.path?.steps.at(-1)?.[0]; return e.html === undefined ? e : { ...e, html: safeHtml(e.html, doc, kept, tag, tag === 'svg' || (!!e.svg && tag !== 'foreignObject')) }; }
        const { html, text, src, orig, ...rest } = e, node = nodeAt(doc, e.id), old = node && (html !== undefined || text !== undefined) ? safeOrig(node, kept) : null;
        // 고친 글 안에 든 그림은 글을 되돌려 놓을 때 함께 사라지므로 목록에도 남긴다.
        if (src !== undefined && list.some((v) => v.html !== undefined && v.id !== e.id && nodeAt(doc, v.id)?.contains(node))) rest.src = src;
        return old === null || old.length > LONG ? { ...rest, ...(written(node, e) ? { same: true } : {}) } : { ...rest, orig: old, ...(html === undefined ? { text } : { html: safeHtml(html, doc, kept, flow(node), vector(node)) }) };
      }).filter((e) => e.path || e.add || !/^\d+$/.test(e.id) || e.src !== undefined || e.orig !== undefined || e.html !== undefined || e.text !== undefined || Object.keys(e.css || {}).length);

      const passes = { script: passOf(doc, 'script'), style: passOf(doc, 'style') }, make = (kind) => { const n = out.createElement(kind); if (passes[kind]) n.setAttribute('nonce', passes[kind]); return n; };
      // 고른 글꼴을 파일에 함께 넣는다. 글꼴이 없는 컴퓨터에서도 같은 글씨로 보인다.
      for (const [id, css] of fonts) if (list.some((e) => (e.css?.['font-family'] || '').includes(`"${id}"`)) && !out.querySelector(`style[data-onba-html-font="${CSS.escape(id)}"]`)) { const face = make('style'); face.dataset.onbaHtmlFont = id; face.textContent = css; out.head.append(face); }
      // 바꾼 글꼴은 원본이 쓰는 이름으로 넣고, 원본이 굵기마다 정해 둔 글꼴까지 덮는 스크립트(in-words.js)를 함께 둔다.
      const swaps = swapsOf(list).map(([name, id]) => { const css = fonts.get(HTML_TEXT_FONTS.find((f) => f.id === id).family); return [name, css ? fontAs(css, name) : swapsOf(edits).some(([n, i]) => n === name && i === id) && worn.get(name)]; }).filter(([, css]) => css);
      for (const [name, css] of swaps) { const face = make('style'); face.dataset.onbaHtmlFontAs = name; face.textContent = css; out.head.append(face); }
      if (swaps.length) { const cover = make('script'); cover.dataset.onbaHtmlFontAs = ''; cover.textContent = `(${htmlEditWords.toString()})();`; out.head.append(cover); }

      // 고친 목록과, 열 때마다 그것을 입히는 스크립트. 목록의 형식은 우리만 쓰는 이름으로 적는다. 자기 자료를 형식(application/json)으로 찾는 발표가 있다.
      const data = out.createElement('script'); data.id = DATA; data.type = 'application/x-onba-edits'; data.textContent = json(light); if (long) data.dataset.long = '1';
      const player = make('script'); player.id = PLAYER; player.textContent = `(${installEdits.toString()})(JSON.parse(document.getElementById(${JSON.stringify(DATA)}).textContent));`;
      out.head.append(data, player);
      const made = write(utf8(out));
      // 내보내기 전에 다시 읽어 본다. 고친 것이나 원본의 스크립트가 빠졌거나 원본의 짜임이 달라졌으면 망가진 파일을 주지 않는다.
      const again = openWhole(made), old = [...doc.scripts], now = [...again.inside.doc.scripts];
      // 처음 글을 담지 못한 긴 칸의 속은 고친 대로 남으므로 견주지 않는다.
      const open = new Set(light.filter((e) => /^\d+$/.test(e.id) && !e.path && e.orig === undefined && list.some((v) => v.id === e.id && (v.html ?? v.text) !== undefined)).map((e) => e.id)), same = (d) => shape(d, open) === shape(again.inside.doc, open);
      // 읽고 적기만 해도 짜임이 달라지는 원본(잘못 겹친 태그)은 그렇게 달라진 모습과 견준다.
      if (!same(doc) && !same(new DOMParser().parseFromString(write(doc.cloneNode(true)), 'text/html'))) throw Error('고친 것을 파일에 적으면 원래 발표의 다른 곳이 망가져서 저장을 멈췄어요. 마지막에 고친 것을 실행 취소하고 다시 저장해 주세요.');
      if (light.map((e) => e.id).join() !== again.edits.map((e) => e.id).join() || old.length !== now.length || old.some((n, i) => n.textContent !== now[i].textContent)) throw Error('고친 것이 파일에 다 담기지 않아 저장을 멈췄어요. 마지막에 고친 것을 실행 취소하고 다시 저장해 주세요.');
      return made;
    },
  };
}
/** 원본 요소들의 이름과 부모를 문서 차례로 적은 것. open 에 든 번호의 속은 뺀다. */
function shape(doc, open) {
  const at = new Map([[doc.body, -1]]), out = [];
  for (const n of doc.body.querySelectorAll('*')) { const up = n.parentElement; if (at.has(up) && !open.has(up.getAttribute(ATTR))) { out.push(`${n.localName} ${at.get(up)}`); at.set(n, at.size); } }
  return out.join();
}
/** 고치기 전의 글. 쓰지 않는 표시는 뺀다. */
function safeOrig(node, kept) { const box = node.cloneNode(true); for (const n of box.querySelectorAll(`[${ATTR}]`)) if (!kept.has(n.getAttribute(ATTR))) n.removeAttribute(ATTR); return padded(box).innerHTML; }
function strip(doc) { const out = doc.cloneNode(true); for (const n of out.querySelectorAll(`[${ATTR}]`)) n.removeAttribute(ATTR); return write(utf8(out)); }
