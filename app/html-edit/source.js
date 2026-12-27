// 올린 HTML 을 고칠 수 있게 표시하고, 고친 내용을 원본에 적어 새 HTML 을 만든다. 원본의 스크립트와 짜임은 그대로 둔다.
import { installEdits } from './player.js';

const DATA = 'onba-html-edits-data', SHEET = 'onba-html-edits', PLAYER = 'onba-html-edits-player', ATTR = 'data-oe';
const SKIP = new Set(['script', 'style', 'link', 'meta', 'title', 'base', 'template', 'noscript']);
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const write = (doc) => {
  const xml = new XMLSerializer();
  return [...doc.childNodes].map((node) => (node.nodeType === 1 ? node.outerHTML : xml.serializeToString(node))).join('');
};
/** 고친 글에서 돌아가는 코드를 뺀다(글을 고치는 칸으로 들어온 것은 글과 글자 꾸밈뿐이어야 한다). */
function safeHtml(html, doc, kept) {
  const box = doc.createElement('template'); box.innerHTML = String(html);
  box.content.querySelectorAll('script,iframe,object,embed,link,meta,base,style').forEach((n) => n.remove());
  for (const n of box.content.querySelectorAll('*')) {
    for (const a of [...n.attributes]) if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value) || a.name === 'contenteditable') n.removeAttribute(a.name);
    if (n.hasAttribute(ATTR) && !kept.has(n.getAttribute(ATTR))) n.removeAttribute(ATTR);
  }
  return box.innerHTML;
}

export function openSource(input) {
  const doc = new DOMParser().parseFromString(input, 'text/html');
  const broken = (e) => !e || typeof e !== 'object' || !/^(root|\d+|[gn][\w-]+)$/.test(e.id);
  let edits = [];
  try { edits = JSON.parse(doc.getElementById(DATA)?.textContent || '[]'); } catch { edits = []; }
  edits = Array.isArray(edits) ? edits.filter((e) => !broken(e)) : [];
  for (const id of [DATA, SHEET, PLAYER]) doc.getElementById(id)?.remove();
  const all = [...doc.body.querySelectorAll('*')].filter((n) => !SKIP.has(n.localName));
  let next = Math.max(0, ...all.map((n) => Number(n.getAttribute(ATTR)) || 0)) + 1;
  for (const n of all) if (!/^\d+$/.test(n.getAttribute(ATTR) || '')) n.setAttribute(ATTR, String(next++));
  const inner = (id) => doc.querySelector(`[${ATTR}="${CSS.escape(id)}"]`)?.innerHTML ?? null;
  return {
    edits,
    /** 스크립트가 그 요소의 안을 바꾸었는지(바꾸었으면 글만 저장한다. 글자를 쪼갠 조각까지 저장하면 다음에 두 번 쪼개진다) */
    untouched: (id, html) => inner(id) === html,
    marked: () => write(doc),
    /** 고친 내용을 넣은 HTML. 고친 것이 없으면 넣은 그대로 */
    build(list, fonts = new Map()) {
      if (!list.length) return edits.length ? strip(doc) : input;
      const out = doc.cloneNode(true), kept = new Set(list.map((e) => e.id));
      for (const e of list) for (const p of [e.path, e.add?.path]) if (p?.from) kept.add(p.from);
      for (const e of list) {
        if (e.path || e.add || e.id === 'root') continue;
        const node = out.querySelector(`[${ATTR}="${CSS.escape(e.id)}"]`);
        if (!node) continue;
        if (e.html !== undefined) node.innerHTML = safeHtml(e.html, out, kept); else if (e.text !== undefined) node.textContent = e.text;
        if (e.src !== undefined) { node.setAttribute(node.localName === 'image' ? 'href' : 'src', e.src); node.removeAttribute('srcset'); }
      }
      for (const n of out.querySelectorAll(`[${ATTR}]`)) if (!kept.has(n.getAttribute(ATTR))) n.removeAttribute(ATTR);
      // 저장한 파일에서 다시 열어 이어 고칠 수 있게 고친 목록을 함께 둔다. 원본에 바로 적은 글과 그림은 목록에 두 번 담지 않는다.
      const light = list.map((e) => { if (e.path || e.add) return e.html === undefined ? e : { ...e, html: safeHtml(e.html, out, kept) }; const { html, text, src, ...rest } = e; return rest; }).filter((e) => e.path || e.add || Object.keys(e.css || {}).length);
      for (const [id, css] of fonts) if (list.some((e) => (e.css?.['font-family'] || '').includes(`"${id}"`)) && !out.querySelector(`style[data-onba-html-font="${CSS.escape(id)}"]`)) { const face = out.createElement('style'); face.dataset.onbaHtmlFont = id; face.textContent = css; out.head.append(face); }
      const data = out.createElement('script'); data.id = DATA; data.type = 'application/json'; data.textContent = json(light);
      const player = out.createElement('script'); player.id = PLAYER; player.textContent = `(${installEdits.toString()})(JSON.parse(document.getElementById(${JSON.stringify(DATA)}).textContent));`;
      out.head.append(data, player);
      return write(out);
    },
  };
}
function strip(doc) { const out = doc.cloneNode(true); for (const n of out.querySelectorAll(`[${ATTR}]`)) n.removeAttribute(ATTR); return write(out); }
