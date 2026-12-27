// 고친 내용을 HTML 위에 다시 입히는 부분. 고치는 화면(runtime.js)과 저장한 파일이 같은 함수를 쓴다: 고칠 때 본 모습이 그대로 저장된다.
// 문서 안에 글자로 넣어 돌리므로(toString) 바깥 것을 쓰지 않는다.
//
// 고친 것 하나: { id, css, html, text, src, sig, scene, path, add }
// - id: 원본에 있던 요소는 숫자(원본에 data-oe 로 적어 둔다), 스크립트가 만든 요소는 'g…'(path 와 sig 로 찾는다), 새로 넣은 요소는 'n…'(add), 문서 전체의 색은 'root'
// - css 는 스타일 시트의 !important 규칙으로 입힌다. 발표의 스크립트가 요소의 style 을 다시 써도 남는다. 움직임(transform)은 건드리지 않고 translate · rotate · scale 만 쓴다.
export function installEdits(first, live) {
  const ATTR = 'data-oe', NS = 'http://www.w3.org/2000/svg', state = { edits: [], nodes: new Map(), before: new WeakMap() };
  let sheet = null, observer = null, queued = false;
  const scene = () => { try { const n = window.onbatangPresentation?.getState?.()?.index; return Number.isInteger(n) ? n : null; } catch { return null; } };
  const words = (node) => (node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const signature = (node) => node.localName + '|' + (words(node) || (node.getAttribute('src') || node.getAttribute('href') || '').slice(-60));
  /** 스크립트가 만든 요소의 자리: 원본에 있던 가장 가까운 조상(없으면 body)에서 몇 번째 무엇인지 차례로 */
  function pathOf(node) {
    const steps = [];
    for (let n = node; n && n !== document.body; n = n.parentElement) {
      const id = n.getAttribute(ATTR);
      if (n !== node && id && /^\d+$/.test(id)) return { from: id, steps };
      let at = 1; for (let s = n.previousElementSibling; s; s = s.previousElementSibling) if (s.localName === n.localName && !/^n/.test(s.getAttribute(ATTR) || '')) at++;
      steps.unshift([n.localName, at]);
    }
    return { from: '', steps };
  }
  function walk(path) {
    let node = path.from ? document.querySelector(`[${ATTR}="${path.from}"]`) : document.body;
    for (const [tag, at] of path.steps) {
      let left = at, next = null;
      for (const child of node?.children || []) if (child.localName === tag && !/^n/.test(child.getAttribute(ATTR) || '') && --left === 0) { next = child; break; }
      if (!(node = next)) return null;
    }
    return node;
  }
  const keep = (node) => { if (!state.before.has(node)) state.before.set(node, { html: node.innerHTML, src: node.getAttribute('src'), srcset: node.getAttribute('srcset'), href: node.getAttribute('href') }); return state.before.get(node); };
  function content(node, edit) {
    const old = state.before.get(node);
    if (edit.html === undefined && edit.text === undefined && edit.src === undefined && !old) return;
    const was = keep(node), html = edit.html ?? (edit.text !== undefined ? null : was.html);
    if (edit.html !== undefined || edit.text !== undefined || was.touched) {
      if (html === null) { if (node.textContent !== edit.text) node.textContent = edit.text; } else if (node.innerHTML !== html) node.innerHTML = html;
      was.touched = edit.html !== undefined || edit.text !== undefined;
    }
    if (edit.src !== undefined || was.swapped) {
      const name = node.namespaceURI === NS ? 'href' : 'src', value = edit.src ?? was[name];
      if (value === null) node.removeAttribute(name); else if (node.getAttribute(name) !== value) node.setAttribute(name, value);
      if (node.localName === 'img') { if (edit.src !== undefined) node.removeAttribute('srcset'); else if (was.srcset !== null) node.setAttribute('srcset', was.srcset); }
      was.swapped = edit.src !== undefined;
    }
  }
  function made(edit, home) {
    const node = home.namespaceURI === NS ? document.createElementNS(NS, edit.add.tag) : document.createElement(edit.add.tag);
    for (const [name, value] of Object.entries(edit.add.attrs || {})) if (!/^on|^srcdoc$/i.test(name) && !/^\s*javascript:/i.test(value)) node.setAttribute(name, value);
    node.setAttribute(ATTR, edit.id);
    return node;
  }
  function place() {
    const now = scene();
    for (const edit of state.edits) {
      if (edit.id === 'root') continue;
      let node = state.nodes.get(edit.id);
      if (edit.add) {
        const off = Number.isInteger(edit.scene) && now !== null && edit.scene !== now;
        const home = off ? null : walk(edit.add.path);
        if (!home) { if (node?.isConnected && off) node.remove(); continue; }
        if (!node) { node = made(edit, home); state.nodes.set(edit.id, node); }
        if (node.parentElement !== home) home.append(node);
        if (!node.isContentEditable) content(node, edit);
        continue;
      }
      if (node?.isConnected) { if (!node.isContentEditable) content(node, edit); continue; }
      if (edit.path) {
        if (Number.isInteger(edit.scene) && now !== null && edit.scene !== now) continue;
        node = walk(edit.path);
        if (!node || signature(node) !== edit.sig) continue;
        node.setAttribute(ATTR, edit.id);
      } else node = document.querySelector(`[${ATTR}="${edit.id}"]`);
      if (!node) continue;
      state.nodes.set(edit.id, node);
      if (live || edit.path) content(node, edit);
    }
    for (const [id, node] of state.nodes) if (!state.edits.some((e) => e.id === id)) { if (/^n/.test(id)) node.remove(); else content(node, {}); state.nodes.delete(id); }
  }
  function rules(edits) {
    return edits.map((e) => {
      const css = Object.entries(e.css || {}).filter(([k, v]) => /^(--[\w-]+|[a-z-]+)$/.test(k) && typeof v === 'string' && !/[{}<;]/.test(v)).map(([k, v]) => `${k}:${v}!important`).join(';');
      // 발표가 #id 로 적은 모양보다 앞서게 한다(없는 id 를 뺀다는 조건은 늘 맞고, 우선순위만 올린다)
      return css ? `${e.id === 'root' ? ':root' : `[${ATTR}="${e.id}"]`}:not(#_oe#_oe#_oe){${css}}` : '';
    }).join('\n');
  }
  function apply(edits) {
    state.edits = [...edits].sort((a, b) => (a.path?.steps.length || 0) - (b.path?.steps.length || 0));
    if (!sheet?.isConnected) { sheet = document.getElementById('onba-html-edits') || document.createElement('style'); sheet.id = 'onba-html-edits'; (document.head || document.documentElement).append(sheet); }
    const css = rules(state.edits); if (sheet.textContent !== css) sheet.textContent = css;
    if (document.body) place();
  }
  const later = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; if (document.body) { observer.disconnect(); place(); watch(); } }); };
  const watch = () => observer.observe(document.documentElement, { subtree: true, childList: true });
  observer = new MutationObserver(later);
  apply(first); watch();
  window.addEventListener('onbatang:change', later); document.addEventListener('DOMContentLoaded', later);
  return { apply, pathOf, signature, scene, keep, place, state, nodeOf: (id) => state.nodes.get(id) || document.querySelector(`[${ATTR}="${id}"]`) };
}
