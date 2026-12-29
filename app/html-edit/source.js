// 올린 HTML 을 고칠 수 있게 표시하고, 고친 내용을 원본에 적어 새 HTML 을 만든다. 원본의 스크립트와 짜임은 그대로 둔다.
import { installEdits } from './player.js';
import { HTML_TEXT_FONTS } from '../html-text-fonts.js';
import { htmlEditWords } from './in-words.js';
import { fontAs } from './words.js';

const DATA = 'onba-html-edits-data', SHEET = 'onba-html-edits', PLAYER = 'onba-html-edits-player', ATTR = 'data-oe';
const SKIP = new Set(['script', 'style', 'link', 'meta', 'title', 'base', 'template', 'noscript']);
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const write = (doc) => {
  const xml = new XMLSerializer();
  return [...doc.childNodes].map((node) => (node.nodeType === 1 ? node.outerHTML : xml.serializeToString(node))).join('');
};
/** 고친 글에서 돌아가는 코드를 뺀다(글을 고치는 칸으로 들어온 것은 글과 글자 꾸밈뿐이어야 한다). tag 는 그 글이 든 요소. */
function safeHtml(html, doc, kept, tag = '') {
  const box = doc.createElement('template'); box.innerHTML = String(html);
  box.content.querySelectorAll('script,iframe,object,embed,link,meta,base,style').forEach((n) => n.remove());
  // 문단이나 제목 안에 칸이 들어 있으면 다시 읽을 때 문단 밖으로 빠진다. 줄바꿈으로 바꾼다.
  if (/^(p|h[1-6])$/.test(tag)) for (const n of [...box.content.querySelectorAll('div,p')]) { if (n.previousSibling) n.before(doc.createElement('br')); n.replaceWith(...n.childNodes); }
  for (const n of box.content.querySelectorAll('*')) {
    for (const a of [...n.attributes]) if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value) || a.name === 'contenteditable') n.removeAttribute(a.name);
    const id = n.getAttribute(ATTR); if (id && !kept.has(id) && !/^n.+-/.test(id)) n.removeAttribute(ATTR);
  }
  return box.innerHTML;
}
const nodeAt = (doc, id) => doc.querySelector(`[${ATTR}="${CSS.escape(id)}"]`);
/** 원본에 적힌 글이 고칠 때 보던 글과 같은지. 다르면 스크립트가 글을 채우는 요소라 원본에 적지 않고 목록으로만 입힌다. */
function written(node, e) {
  if (!node || !e.sig) return !!node; const box = node.cloneNode(true); box.querySelectorAll('script,style,template,noscript').forEach((n) => n.remove());
  return box.textContent.replace(/\s+/g, '').slice(0, 60) === e.sig.slice(e.sig.indexOf('|') + 1);
}
const ID = /^(root|all-(?:play|notes|fonts)|\d+|[gn][\w-]+)$/, WHOLE = /^(root|all-.+)$/, REFUSED = /^(script|object|embed|link|meta|base|style)$/i;
const words = (v) => typeof v === 'string';
const route = (p) => (p && typeof p === 'object' && words(p.from) && /^(\d+|n[\w-]+)?$/.test(p.from) && Array.isArray(p.steps) && p.steps.every((s) => Array.isArray(s) && words(s[0]) && Number.isInteger(s[1])) ? { from: p.from, steps: p.steps.map(([a, b]) => [a, b]) } : null);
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
  for (const key of ['split', 'live', 'svg']) if (e[key] === true) out[key] = true;
  if (words(e.sig) && e.sig.includes('|')) out.sig = e.sig;
  if (Number.isInteger(e.scene)) out.scene = e.scene;
  if (Array.isArray(e.ctx)) out.ctx = e.ctx.filter(words).slice(0, 12);
  if (/^(w|h|wh)$/.test(e.fit)) out.fit = e.fit;
  const path = route(e.path); if (path) out.path = path;
  if (e.add) { const to = route(e.add.path); if (!to || !words(e.add.tag) || !/^[a-z][\w-]*$/i.test(e.add.tag) || REFUSED.test(e.add.tag)) return null; out.add = { tag: e.add.tag, attrs: pairs(e.add.attrs, /^[a-z][\w:.-]*$/i), path: to }; }
  if ((/^g/.test(out.id) && !(out.path && out.sig)) || (/^n[^-]+$/.test(out.id) && !out.add)) return null;
  return out;
}
/** 고친 목록 전체를 추린다. 번호가 같은 것은 앞의 것만 남긴다. */
export const tidyAll = (list) => (Array.isArray(list) ? list.map(tidy).filter((e, i, all) => e && all.findIndex((v) => v?.id === e.id) === i) : []);
const SAFE = (name, value) => !/^on|^srcdoc$/i.test(name) && !/^\s*javascript:/i.test(value);

export function openSource(input) {
  const doc = new DOMParser().parseFromString(input, 'text/html');
  let edits = [];
  try { edits = JSON.parse(doc.getElementById(DATA)?.textContent || '[]'); } catch { edits = []; }
  edits = tidyAll(edits);
  for (const id of [DATA, SHEET, PLAYER]) doc.getElementById(id)?.remove();
  // 글꼴 바꾸기로 넣은 것도 떼어 내고 저장할 때 목록을 보고 다시 넣는다. 글꼴을 아직 불러오지 못했을 때 쓰게 자료는 들고 있는다.
  const worn = new Map(), swapsOf = (list) => Object.entries(list.find((e) => e.id === 'all-fonts')?.fonts || {});
  for (const n of doc.querySelectorAll('[data-onba-html-font-as]')) { worn.set(n.dataset.onbaHtmlFontAs, n.textContent); n.remove(); }
  // 전에 고쳐 저장한 파일이면 고치기 전 모습으로 되돌려 놓고, 고친 것은 목록으로만 다룬다. 그래야 하나씩 되돌릴 수 있다.
  for (const e of [...edits].reverse()) { const node = nodeAt(doc, e.id); if (!node) continue; if (e.add) node.remove(); else if (typeof e.orig === 'string') node.innerHTML = e.orig; }
  const all = [...doc.body.querySelectorAll('*')].filter((n) => !SKIP.has(n.localName));
  let next = Math.max(0, ...all.map((n) => Number(n.getAttribute(ATTR)) || 0)) + 1;
  for (const n of all) if (!/^\d+$/.test(n.getAttribute(ATTR) || '')) n.setAttribute(ATTR, String(next++));

  /** 고친 글과 그림, 원본의 칸에 넣은 것을 HTML 에 바로 적는다. 발표의 스크립트가 처음부터 고친 글로 시작한다. */
  function bake(out, list, kept = keptOf(list)) {
    for (const e of list) {
      if (WHOLE.test(e.id) || e.path) continue;
      if (e.add) {
        const home = e.add.path.from && !e.add.path.steps.length ? nodeAt(out, e.add.path.from) : null; if (!home) continue;
        const svg = home.closest('svg') && home.localName !== 'foreignObject', node = svg ? out.createElementNS('http://www.w3.org/2000/svg', e.add.tag) : out.createElement(e.add.tag);
        for (const [name, value] of Object.entries(e.add.attrs || {})) if (SAFE(name, value)) node.setAttribute(name, value);
        node.setAttribute(ATTR, e.id); if (e.html !== undefined) node.innerHTML = safeHtml(e.html, out, kept, e.add.tag); if (e.src !== undefined) node.setAttribute(svg ? 'href' : 'src', e.src);
        home.append(node); continue;
      }
      const node = nodeAt(out, e.id); if (!node) continue;
      if (!written(nodeAt(doc, e.id), e)) { /* 스크립트가 채우는 글 */ } else if (e.html !== undefined) node.innerHTML = safeHtml(e.html, out, kept, node.localName); else if (e.text !== undefined && node.querySelectorAll('tspan').length < 2) node.textContent = e.text;
      if (e.src !== undefined) { node.setAttribute(node.localName === 'image' ? 'href' : 'src', e.src); node.removeAttribute('srcset'); }
    }
    return out;
  }
  const keptOf = (list) => { const kept = new Set(list.map((e) => e.id)); for (const e of list) for (const p of [e.path, e.add?.path]) if (p?.from) kept.add(p.from); return kept; };
  return {
    edits, inside: { doc, bake, at: nodeAt },
    marked: () => write(edits.length ? bake(doc.cloneNode(true), edits, keptOf(edits)) : doc),
    /** 고친 내용을 넣은 HTML. 고친 것이 없으면 넣은 그대로 */
    build(list, fonts = new Map()) {
      if (!list.length) return edits.length ? strip(doc) : input;
      const kept = keptOf(list), out = bake(doc.cloneNode(true), list, kept);
      for (const n of out.querySelectorAll(`[${ATTR}]`)) { const id = n.getAttribute(ATTR); if (!kept.has(id) && !/^n.+-/.test(id)) n.removeAttribute(ATTR); }
      // 저장한 파일에서 다시 열어 이어 고칠 수 있게 고친 목록과 고치기 전의 글을 함께 둔다. 원본에 바로 적은 그림은 목록에 두 번 담지 않는다.
      const light = list.map((e) => {
        if (e.path || e.add || !/^\d+$/.test(e.id) || ((e.html !== undefined || e.text !== undefined) && !written(nodeAt(doc, e.id), e))) return e.html === undefined ? e : { ...e, html: safeHtml(e.html, out, kept, e.add?.tag || e.path?.steps.at(-1)?.[0]) };
        const { html, text, src, orig, ...rest } = e, node = nodeAt(doc, e.id), old = node && (html !== undefined || text !== undefined) ? safeOrig(node, kept) : null;
        return old === null || old.length > 200000 ? rest : { ...rest, orig: old, ...(html === undefined ? { text } : { html: safeHtml(html, out, kept, node.localName) }) };
      }).filter((e) => e.path || e.add || !/^\d+$/.test(e.id) || e.orig !== undefined || e.html !== undefined || e.text !== undefined || Object.keys(e.css || {}).length);

      // 고른 글꼴을 파일에 함께 넣는다. 글꼴이 없는 컴퓨터에서도 같은 글씨로 보인다.
      for (const [id, css] of fonts) if (list.some((e) => (e.css?.['font-family'] || '').includes(`"${id}"`)) && !out.querySelector(`style[data-onba-html-font="${CSS.escape(id)}"]`)) { const face = out.createElement('style'); face.dataset.onbaHtmlFont = id; face.textContent = css; out.head.append(face); }
      // 바꾼 글꼴은 원본이 쓰는 이름으로 넣고, 원본이 굵기마다 정해 둔 글꼴까지 덮는 스크립트(in-words.js)를 함께 둔다.
      const swaps = swapsOf(list).map(([name, id]) => { const css = fonts.get(HTML_TEXT_FONTS.find((f) => f.id === id).family); return [name, css ? fontAs(css, name) : swapsOf(edits).some(([n, i]) => n === name && i === id) && worn.get(name)]; }).filter(([, css]) => css);
      for (const [name, css] of swaps) { const face = out.createElement('style'); face.dataset.onbaHtmlFontAs = name; face.textContent = css; out.head.append(face); }
      if (swaps.length) { const cover = out.createElement('script'); cover.dataset.onbaHtmlFontAs = ''; cover.textContent = `(${htmlEditWords.toString()})();`; out.head.append(cover); }

      // 고친 목록과, 열 때마다 그것을 입히는 스크립트
      const data = out.createElement('script'); data.id = DATA; data.type = 'application/json'; data.textContent = json(light);
      const player = out.createElement('script'); player.id = PLAYER; player.textContent = `(${installEdits.toString()})(JSON.parse(document.getElementById(${JSON.stringify(DATA)}).textContent));`;
      out.head.append(data, player);
      return write(out);
    },
  };
}
/** 고치기 전의 글. 쓰지 않는 표시는 뺀다. */
function safeOrig(node, kept) { const box = node.cloneNode(true); for (const n of box.querySelectorAll(`[${ATTR}]`)) if (!kept.has(n.getAttribute(ATTR))) n.removeAttribute(ATTR); return box.innerHTML; }
function strip(doc) { const out = doc.cloneNode(true); for (const n of out.querySelectorAll(`[${ATTR}]`)) n.removeAttribute(ATTR); return write(out); }
