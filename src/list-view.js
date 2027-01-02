// 목록 그리기(브라우저)와, 고치는 중인 목록에서 글과 커서를 오가는 일. 글 계산은 lists.js.
import { el } from './dom.js';
import { autoList, backList, cutList, enterList, indentList, listLines, markWidth, pasteList, tidyList } from './lists.js';

/**
 * 줄마다 한 덩어리로 그린다: 머리표는 들여 쓴 자리에 걸리고 둘째 줄은 글의 첫 자리에 맞는다.
 * 보통은 머리표까지 진짜 글자라 textContent 가 글(text)과 같다(글자 자리를 재는 곳들이 그대로 맞는다).
 * open(고치는 중): 머리표는 글자 대신 그림(::before)이라 커서가 그 안에 들어가지 않는다.
 * words(from, to): 그 구간의 글을 부분 서식까지 입혀 그린 노드들.
 */
export function listFlow(item, words, { open = false } = {}) {
  const rows = listLines(item.text), wide = markWidth(rows), last = rows.length - 1;
  return el('span', { class: `fi-runs fi-list${open ? ' open' : ''}` }, ...rows.map(({ line, at, item: li }, k) => {
    const head = li ? line.slice(0, li.head) : '', row = el(open ? 'div' : 'span', { class: li ? 'fi-li' : 'fi-ln' });
    if (li) {
      row.style.paddingLeft = `${Math.round(wide * (li.level + 1) * 1000) / 1000}em`;
      row.style.setProperty('--fe-mk', `${wide}em`);
      if (open) Object.assign(row.dataset, { mark: li.mark, head });
      else row.append(el('span', { class: 'fi-mk' }, head.startsWith(li.mark) ? null : el('span', { class: 'fi-gap', text: head.slice(0, head.indexOf(li.mark)) }), head.slice(head.indexOf(li.mark))));
    }
    const body = line.length > head.length ? words(at + head.length, at + line.length) : [];
    // 머리표는 그 줄 첫 글자의 색과 굵기를 따른다(한 줄을 골라 색을 바꾸면 머리표도 함께)
    if (li && body[0]?.nodeType === 1) {
      const { color, fontWeight } = body[0].style;
      if (open) { if (color) row.style.setProperty('--fe-mk-color', color); if (fontWeight) row.style.setProperty('--fe-mk-weight', fontWeight); }
      else Object.assign(row.firstChild.style, { color, fontWeight });
    }
    row.append(...body);
    if (open) { if (!body.length) row.append(document.createElement('br')); }
    else if (k < last) row.append('\n');
    else if (line.length === head.length && !li) row.append(document.createElement('br'));      // 마지막 빈 줄도 한 줄 높이를 차지한다
    return row;
  }));
}

const rowOf = (node, root) => { let n = node?.nodeType === 1 ? node : node?.parentElement; while (n && n !== root && !/^(DIV|P)$/.test(n.tagName)) n = n.parentElement; return n && n !== root ? n : null; };
const plain = (s) => s.replace(/\u00a0/g, ' ');
// 고치는 중인 칸의 줄들 [{ node(줄 덩어리 또는 덩어리 밖의 노드), head, body }]
function openRows(root) {
  const rows = [];
  const walk = (parent) => {
    for (const n of parent.childNodes) {
      if (n.nodeType === 3) { if (n.data) { const loose = rows.at(-1)?.loose ? rows.at(-1) : (rows.push({ node: n, head: '', body: '', loose: true }), rows.at(-1)); loose.body += plain(n.data); } }
      else if (/^(DIV|P)$/.test(n.tagName)) rows.push({ node: n, head: n.dataset.head || '', body: plain(n.textContent) });
      else if (n.classList?.contains('fi-list')) walk(n);
      else if (n.tagName !== 'BR') { if (!rows.at(-1)?.loose) rows.push({ node: n, head: '', body: '', loose: true }); rows.at(-1).body += plain(n.textContent); }
    }
  };
  walk(root);
  return rows;
}
/** 고치는 중인 목록의 글. */
export const readList = (root) => openRows(root).map((r) => r.head + r.body).join('\n');
/** 그려 둔 줄들이 글과 맞는가(줄 수와 줄마다의 머리). 어긋나면 다시 그려야 한다. */
export function listInStep(root, text) {
  const rows = openRows(root), want = listLines(text);
  return rows.length === want.length && rows.every((r, k) => !r.loose && r.head === (want[k].item ? want[k].line.slice(0, want[k].item.head) : ''));
}
/** 고치는 중인 목록에서 고른 자리 { s, e }(글에서의 자리). 밖이면 null. */
export function listCaret(root, pick = globalThis.getSelection?.()) {
  if (!pick?.rangeCount) return null;
  const range = pick.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
  const rows = openRows(root), starts = [];
  let at = 0;
  for (const r of rows) { starts.push(at); at += r.head.length + r.body.length + 1; }
  const spot = (node, offset) => {
    const row = rowOf(node, root);
    if (!row) {                            // 줄 덩어리 사이의 자리: 그 다음 줄의 처음(없으면 글의 끝)
      const next = node.childNodes[offset], k = rows.findIndex((r) => r.node === next || (next && (r.node.contains(next) || next.contains?.(r.node))));
      return k >= 0 ? starts[k] + rows[k].head.length : Math.max(0, at - 1);
    }
    const k = rows.findIndex((r) => r.node === row), before = document.createRange();
    before.setStart(row, 0);
    before.setEnd(node, offset);
    return starts[k] + rows[k].head.length + Math.min(rows[k].body.length, before.toString().length);
  };
  const s = spot(range.startContainer, range.startOffset), e = range.collapsed ? s : spot(range.endContainer, range.endOffset);
  return { s: Math.min(s, e), e: Math.max(s, e) };
}
/** 고치는 중인 목록에서 글의 s ~ e 를 고른다(같으면 커서만). */
export function placeListCaret(root, text, s, e = s) {
  const rows = openRows(root), lines = listLines(text);
  const spot = (v) => {
    const k = Math.min(rows.length - 1, Math.max(0, lines.findLastIndex((l) => l.at <= v)));
    if (!rows[k]) return [root, 0];
    let d = Math.max(0, v - lines[k].at - rows[k].head.length);
    const walk = document.createTreeWalker(rows[k].node, 4);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) { if (d <= t.data.length) return [t, d]; d -= t.data.length; }
    return [rows[k].node, rows[k].node.querySelector?.('br') ? 0 : rows[k].node.childNodes.length];
  };
  const range = document.createRange(), pick = globalThis.getSelection();
  range.setStart(...spot(s));
  range.setEnd(...spot(e));
  pick.removeAllRanges();
  pick.addRange(range);
}

/**
 * 목록을 고치는 동안의 글쇠와 되돌리기. 글 칸(host)에는 listFlow({ open: true }) 로 그린 줄들이 있다.
 * 줄을 나누고 잇고 들이는 일은 브라우저에 맡기지 않고 lists.js 로 셈해 다시 그린다. 글자를 치고 한글을 짜 맞추는 일만 브라우저가 한다.
 *   item(): 지금 글상자 · save(text, segs, was): 글을 저장한다(segs: 글이 어디로 옮겨 갔는가. 없으면 글자를 친 것. was: 되돌리기로 돌아갈 부분 서식)
 *   paint(): 글 칸을 지금 글로 다시 그린다
 */
export function listTyping({ host, item, save, paint }) {
  const undo = [], redo = [];
  let typing = 0, before = null;                // 이어 친 글자는 한 번에 되돌린다(1초 넘게 쉬거나 줄을 바꾸면 끊긴다)
  const text = () => item().text;
  const caret = () => listCaret(host) || { s: text().length, e: text().length };
  const state = () => ({ text: text(), runs: item().runs, ...caret() });
  const keep = (was) => { undo.push(was); if (undo.length > 200) undo.shift(); redo.length = 0; };
  function show(s, e = s) { paint(); placeListCaret(host, text(), s, e); }
  function apply(made, was = state()) {
    if (!made) return false;
    keep(was);
    typing = 0;
    save(made.text, made.segs);
    show(made.s, made.e);
    return true;
  }
  function step(from, to) {
    const was = from.pop();
    if (!was) return;
    to.push(state());
    typing = 0;
    save(was.text, null, was.runs || []);
    show(was.s, was.e);
  }
  // 줄의 첫 자리에서 지우기: 들인 만큼 내어 쓰거나 머리표를 지우고, 목록이 아닌 줄이면 앞의 줄에 붙인다
  function eraseHead(s) {
    const made = backList(text(), s);
    if (made) return apply(made);
    const row = listLines(text()).find((r) => !r.item && s >= r.at && s <= r.at + r.skip);
    return !!row?.at && apply(cutList(text(), row.at - 1, s));
  }
  const rowsAcross = ({ s, e }) => e > s && text().slice(s, e).includes('\n');
  return {
    apply, caret,
    /** beforeinput: 브라우저 대신 했으면 true. */
    before(e) {
      if (e.isComposing || e.inputType === 'insertCompositionText') return false;
      before = state();
      const at = caret(), kind = e.inputType || '';
      if (kind === 'historyUndo') { step(undo, redo); return true; }
      if (kind === 'historyRedo') { step(redo, undo); return true; }
      if (kind === 'insertParagraph' || kind === 'insertLineBreak') return apply(enterList(text(), at.s, at.e));
      if (/^delete/.test(kind)) {
        if (rowsAcross(at)) return apply(cutList(text(), at.s, at.e));
        if (at.s !== at.e) return false;
        if (/Backward$/.test(kind)) return eraseHead(at.s);
        if (/Forward$/.test(kind) && text()[at.s] === '\n') return apply(cutList(text(), at.s, at.s + 1));
        return false;
      }
      if (kind === 'insertText' && rowsAcross(at)) return apply(pasteList(text(), at.s, at.e, e.data || ''));
      return false;
    },
    start() { before = state(); },               // 한글을 짜 맞추기 시작했다
    /** 글자가 들어온 뒤. 머리표가 어긋났거나 '- ' 처럼 목록을 시작했으면 다시 그린다. */
    after(e) {
      const now = readList(host), was = before || state(), rest = performance.now() - typing > 1000;
      if (now === text() && listInStep(host, now)) return;
      if (rest || !typing) keep(was);
      typing = performance.now();
      save(now, null);
      if (e?.isComposing) return;
      const { s, e: end } = caret(), auto = /^insert/.test(e?.inputType || '') && s === end ? autoList(now, s) : null;
      if (auto) { apply(auto); return; }
      const tidy = tidyList(now, s, end, { typed: /^insert/.test(e?.inputType || '') });
      if (tidy.text !== now || !listInStep(host, now)) { save(tidy.text, tidy.segs); show(tidy.s, tidy.e); }
      before = null;
    },
    /** 글쇠(keydown): 들여쓰기와 되돌리기. 했으면 true. */
    key(e) {
      if (e.isComposing) return false;
      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) { const at = caret(); apply(indentList(text(), at.s, at.e, e.shiftKey ? -1 : 1)); return true; }
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return false;
      if (e.code === 'KeyZ') { if (e.shiftKey) step(redo, undo); else step(undo, redo); return true; }
      if (e.code === 'KeyY') { step(redo, undo); return true; }
      return false;
    },
    paste(added) { const at = caret(); return apply(pasteList(text(), at.s, at.e, added)); },
    cut() { const at = caret(); return apply(cutList(text(), at.s, at.e)); },
    select: (s, e) => placeListCaret(host, text(), s, e),
  };
}
