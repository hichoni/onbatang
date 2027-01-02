// 표를 장 위에서 고치기: 칸에 커서 넣기 · 여러 칸 고르기 · 줄과 칸 넣고 지우기 · 경계 끌기 · 붙여넣기.
// 셈은 table.js, 끌기와 기록은 편집기(editor.js)가 맡는다. 편집기가 만들 때 host 로 필요한 일을 건네준다.
//
// 상태는 셋이다: 표를 골랐다(편집기의 sel) → 칸을 골랐다(pick: 한 칸 또는 네모) → 칸에 글을 쓰고 있다(live).
// 도구 막대를 누르면 글쓰기(live)는 끝나지만 고른 칸(pick)은 남아서, 색 · 정렬이 그 칸에 들어간다.
import { el } from './dom.js';
import { icon } from './icons.js';
import { nameLeft } from './document.js';
import { autoSized, cleanItem } from './model.js';
import { placeItem } from './render.js';
import { tableInPage, tableLow } from './table-fit.js';
import { TABLE_LIMITS, TABLE_LINE, TABLE_HEAD, BORDER_KINDS, tableDims, tableOwners, cellAt, tableRange, wholeTable, nextCell, insertRows, insertCols, deleteRows, deleteCols,
  mergeCells, splitCells, patchCells, setCellText, tableLength, setBorders, dragCol, dragRow, rowHeights, withHeights, evenRows, evenCols, pastedTable, rangeText, fillCells, rangeLook, styleTable } from './table.js';

const same = (a, b) => !!a && !!b && a.r === b.r && a.c === b.c;
const FULL = `표에는 줄 ${TABLE_LIMITS.rows}개, 칸 ${TABLE_LIMITS.cols}개, 모두 ${TABLE_LIMITS.cells}칸까지 넣을 수 있어요.`;
const TEXT_FULL = `한 칸에는 ${TABLE_LIMITS.text.toLocaleString()}자, 표 하나에는 ${TABLE_LIMITS.total.toLocaleString()}자까지 쓸 수 있어요.`;
export const TABLE_STYLE_KEYS = ['color', 'bgc', 'bold', 'italic', 'under', 'align', 'valign', 'size'];

/**
 * host: { stage, cardEl, cur(고른 조각), node(그 화면 조각), put(next, { rebuild }), remember, forget(방금 남긴 기록을 지운다), stopDrag, onChange, notify, renderUi, renderBar, focusStage,
 *         syncSel, itemAt, undo, redo, find(id → 그 조각을 고른다. 있으면 true), swatches, chip, sizeRange }
 */
export function createTableEditor(host) {
  const { stage, cardEl } = host;
  let pick = null;            // { id, a: { r, c }, b: { r, c } }: 먼저 고른 칸과 끝 칸
  let live = null;            // { td, r, c, text(고치기 전의 글), typed, heights, x, y, h }
  let resume = false;         // 도구 막대를 누르느라 글쓰기가 끝났다: 꾸민 뒤 그 칸으로 돌아간다
  let spread = null;          // 칸 위에서 끌어 여러 칸을 고르는 중: { from, moved, stop }

  const table = () => { const it = host.cur(); return it?.t === 'table' && !it.lock ? it : null; };
  const keyOf = (t) => t.id || 'table';
  const range = () => {
    const t = table();
    if (!t || !pick || (pick.id !== keyOf(t) && pick.id !== 'table')) return null;
    return cellAt(t, pick.a.r, pick.a.c) && cellAt(t, pick.b.r, pick.b.c) ? tableRange(t, pick.a, pick.b) : null;      // 줄 · 칸이 줄어 사라진 자리면 고른 것이 없는 것으로 본다
  };
  const inCells = () => !!range();
  const tdOf = (r, c) => host.node()?.querySelector(`[data-r="${r}"][data-c="${c}"]`) || null;
  const spot = ({ r, c }) => ({ r, c });
  const single = () => { const t = table(), q = range(); if (!q) return null; const own = cellAt(t, q.r1, q.c1); return own.r + own.rs - 1 === q.r2 && own.c + own.cs - 1 === q.c2 ? own : null; };
  function cellFromPoint(x, y) {
    const node = host.node();
    for (const n of document.elementsFromPoint(x, y)) { const td = n.closest?.('td, th'); if (td && node?.contains(td)) return { r: Number(td.dataset.r), c: Number(td.dataset.c) }; }
    return null;
  }

  // ---------- 높이: 글이 많으면 줄이 자란다 ----------
  // 표의 높이가 달라져도 위쪽 변은 그 자리에 둔다(돌린 표도).
  function topFixed(from, next) {
    const rect = stage.getBoundingClientRect(), d = (next.h - from.h) / 100 * rect.height / 2, a = (from.rot || 0) * Math.PI / 180;
    return Math.abs(d) < 0.001 ? next : { ...next, x: next.x - Math.sin(a) * d / rect.width * 100, y: next.y + Math.cos(a) * d / rect.height * 100 };
  }
  // 화면에 놓고 줄마다의 실제 높이를 잰다(장 높이의 %).
  function measured(item, node) {
    placeItem(node, item);
    const tall = stage.getBoundingClientRect().height || 1;
    return [...node.querySelectorAll('tr')].map((tr) => (parseFloat(getComputedStyle(tr).height) || 0) / tall * 100);
  }
  /** 글이 들어가게 줄 높이를 늘린다. hold 가 거짓이면 자리는 옮기지 않는다(크기를 끄는 중: 편집기가 맞은편 변을 맞춘다). */
  function fit(item, node = host.node(), { hold = true } = {}) {
    if (item?.t !== 'table' || !node) return item;
    const want = rowHeights(item), got = measured(item, node);
    if (got.length !== want.length || !got.some((h, i) => h > want[i] + 0.05)) return item;
    const next = withHeights(item, want.map((h, i) => (got[i] > h + 0.05 ? got[i] : h)));
    return hold ? topFixed(item, next) : next;
  }
  const tidy = (item) => cleanItem(item, { keepSpaces: true });
  const OVER = '표가 장 아래로 넘어갔어요. ';

  // ---------- 칸에 글 쓰기 ----------
  const read = (td) => td.innerText.replace(/\u00a0/g, ' ');
  const room = (t) => Math.min(TABLE_LIMITS.text, TABLE_LIMITS.total - tableLength(t) + (cellAt(t, live.r, live.c).cell.text?.length || 0));
  const chosenLength = () => window.getSelection()?.toString().length || 0;
  /** 그 칸에 커서를 넣는다. all: 글을 모두 고른 채로 · point: 누른 자리 · 없으면 글의 끝. */
  function open(r, c, { all = false, point = null } = {}) {
    const t = table(), own = t && cellAt(t, r, c);
    if (!own) return false;
    if (live && same(live, own)) return true;
    close();
    const td = tdOf(own.r, own.c), now = table();
    if (!td) return false;
    pick = { id: keyOf(now), a: spot(own), b: spot(own) };
    resume = false;
    live = { td, r: own.r, c: own.c, text: own.cell.text || '', who: own.cell.who === true, names: [], plain: [], bare: false, typed: false, heights: rowHeights(now), x: now.x, y: now.y, h: now.h };
    try { td.contentEditable = 'plaintext-only'; } catch { /* 아래에서 다시 */ }
    if (td.contentEditable !== 'plaintext-only') td.contentEditable = 'true';
    td.classList.add('fe-cell-on');
    td.spellcheck = false;
    host.stopLinking();
    td.focus({ preventScroll: true });
    placeCaret(td, { all, point });
    host.syncSel();
    host.renderBar();
    return true;
  }
  function placeCaret(td, { all, point }) {
    const picked = window.getSelection();
    let at = null;
    if (point) {
      const p = document.caretPositionFromPoint?.(point.x, point.y);
      if (p && td.contains(p.offsetNode)) { at = document.createRange(); at.setStart(p.offsetNode, p.offset); }
      else { const q = document.caretRangeFromPoint?.(point.x, point.y); if (q && td.contains(q.startContainer)) at = q; }
    }
    if (!at) { at = document.createRange(); at.selectNodeContents(td); if (!all) at.collapse(false); }
    picked.removeAllRanges();
    picked.addRange(at);
  }
  /** 글쓰기를 끝낸다(고른 칸은 남는다). 저장될 모습으로 다시 그린다. 끝의 빈 줄은 빼고, 그 빈 줄 때문에 자란 높이도 되돌린다. */
  function close() {
    if (!live) return;
    const was = live, t = table();
    live = null;
    if (t && host.node()?.contains(was.td)) {
      const own = cellAt(t, was.r, was.c), text = (own.cell.text || '').replace(/\s+$/, '');
      const cut = text !== (own.cell.text || '');
      let next = !cut ? t : tidy(was.typed ? withHeights({ ...setCellText(t, own.r, own.c, text), x: was.x, y: was.y, h: was.h }, was.heights) : setCellText(t, own.r, own.c, text));
      host.put(next, { rebuild: true });
      if (cut) { const grown = fit(next); if (grown !== next) { next = tidy(grown); host.put(next); } }
      if (was.typed && text === was.text) host.forget();         // 쓰다가 처음 글로 돌아왔다: 되돌릴 것이 없다
      if (next !== t) host.onChange();
    }
  }
  function clear() { stopSpread(); close(); if (!pick) return; pick = null; resume = false; }
  /** 장을 통째로 바꿀 때: 쓰던 것을 저장하지 않고 잊는다. */
  function reset() { stopSpread(); live = null; pick = null; resume = false; }

  function write(text) {
    const t = table();
    if (!live.typed) { live.typed = true; host.remember(); }
    // 학생의 글이 든 칸은 지웠다가 되살려도(Ctrl+Z) 표시가 남고, 붙인 이름을 되돌리면 표시도 사라진다
    live.bare ||= !text.trim();
    const who = (live.who && (!live.bare || nameLeft(text, live.text))) || (!live.plain.includes(text.trim()) && live.names.some((name) => nameLeft(text, name)));
    const base = { ...patchCells(setCellText(t, live.r, live.c, text), { r1: live.r, c1: live.c, r2: live.r, c2: live.c }, { who: (who && !!text) || undefined }), x: live.x, y: live.y, h: live.h };
    const next = tidy(fit(withHeights(base, live.heights)));
    const over = next.y + next.h / 2 > 100.5 && t.y + t.h / 2 <= 100.5 && !next.rot;
    host.put(next);
    host.onChange();
    if (over) host.notify(`${OVER}글자를 줄이거나 줄을 나눠 다음 장에 옮겨 주세요.`, 5000);
  }
  cardEl.addEventListener('input', (e) => {
    if (!live || !live.td.contains(e.target)) return;
    const text = read(live.td), limit = room(table());
    if (text.length > limit && e.isComposing) return;            // 한글을 짜 맞추는 중: 끝나면 넘친 만큼 덜어 낸다
    if (text.length > limit) host.notify(TEXT_FULL, 5000);
    write(text.slice(0, Math.max(0, limit)));
  });
  cardEl.addEventListener('beforeinput', (e) => {
    if (!live || e.isComposing || !/^insert/.test(e.inputType || '') || e.inputType === 'insertCompositionText') return;
    if (read(live.td).length - chosenLength() < room(table())) return;
    e.preventDefault();
    host.notify(TEXT_FULL, 5000);
  });
  cardEl.addEventListener('compositionend', () => {
    const at = window.getSelection();
    if (!live || !at?.rangeCount) return;
    const limit = room(table()), { td } = live;
    if (read(td).length <= limit) return;
    at.collapseToEnd();
    let last = -1;
    while (read(td).length - chosenLength() > limit && chosenLength() !== last) { last = chosenLength(); at.modify('extend', 'backward', 'character'); }
    document.execCommand('delete');
    host.notify(TEXT_FULL, 5000);
  });
  cardEl.addEventListener('focusout', (e) => {
    if (!live || e.target !== live.td) return;
    if (document.activeElement === live.td) return;                // 다른 창으로 갔다: 돌아오면 그 칸에서 이어 쓴다
    resume = !stage.contains(e.relatedTarget);
    close();
  });
  cardEl.addEventListener('drop', (e) => { if (live) e.preventDefault(); });
  // 골라 둔 글자를 잡고 끌면 브라우저가 글자를 옮기려 들어 여러 칸을 고를 수 없다.
  cardEl.addEventListener('dragstart', (e) => { if (inCells()) e.preventDefault(); });

  // ---------- 누르기 ----------
  /** 꾸미기 판을 눌렀을 때 먼저 부른다. 칸을 고르는 중에 그 표를 눌렀으면 맡고 true. */
  function pointerdown(e) {
    resume = false;
    if (!inCells() || e.target.closest?.('.fe-h') || host.itemAt(e.clientX, e.clientY) !== host.at()) return false;
    const at = cellFromPoint(e.clientX, e.clientY);
    if (!at) return false;
    if (e.shiftKey) {
      e.preventDefault();
      reach(pick.a, at);
      host.focusStage();
      host.renderBar();
      return true;
    }
    // 다른 칸의 글쓰기를 끝내면 표를 다시 그려, 이어지는 mousedown 이 사라진 칸 대신 카드로 간다. 커서를 직접 놓고 그 mousedown 은 막는다.
    if (!live || !same(live, at)) open(at.r, at.c, { point: { x: e.clientX, y: e.clientY } });
    placed = true;
    startSpread(e, at);
    return true;
  }
  let placed = false;
  stage.addEventListener('mousedown', (e) => {
    if (placed && live && !live.td.contains(e.target)) e.preventDefault();
    placed = false;
  });
  // 고른 네모의 끝을 옮긴다(글쓰기는 끝난다).
  function reach(a, b) {
    close();
    pick = { id: keyOf(table()), a: spot(a), b: spot(b) };
    window.getSelection()?.removeAllRanges();
    host.syncSel();
  }
  // 칸에서 끌어 다른 칸으로 가면 여러 칸을 고른다. 편집기의 끌기(drag)와 따로 듣는다: 바뀌는 것이 없어 되돌리기 기록과 상관이 없다.
  function startSpread(e, from) {
    stopSpread();
    const id = e.pointerId;
    const move = (m) => {
      if (m.pointerId !== id || !table()) return;
      const at = cellFromPoint(m.clientX, m.clientY);
      if (!at || (!spread.moved && same(at, from)) || same(at, spread.last)) return;
      m.preventDefault();
      spread.moved = true;
      spread.last = at;
      reach(from, at);
    };
    const up = (m) => { if (m.pointerId !== id) return; const { moved } = spread || {}; stopSpread(); if (moved && table()) { window.getSelection()?.removeAllRanges(); host.focusStage(); host.renderBar(); } };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    spread = { moved: false, last: null, stop: () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); } };
  }
  function stopSpread() { spread?.stop(); spread = null; }
  // 여러 칸을 끌어 고르는 동안 브라우저가 글자를 고르지 않게
  document.addEventListener('selectstart', onSelectStart);
  function onSelectStart(e) { if (spread?.moved) e.preventDefault(); }
  /** 고른 표를 한 번 더 누르거나 두 번 눌렀다: 그 자리의 칸에 커서를 넣는다. */
  function openAt(x, y) {
    const at = table() && cellFromPoint(x, y);
    return at ? open(at.r, at.c, { point: { x, y } }) : false;
  }

  // ---------- 글쇠 ----------
  // 커서가 칸의 글 끝(dir 쪽)에 있는지. 위아래는 첫 줄 · 마지막 줄인지를 화면의 자리로 본다.
  function atEdge(key) {
    const picked = window.getSelection();
    if (!picked?.isCollapsed || !picked.rangeCount) return false;
    const here = picked.getRangeAt(0), { td } = live, before = document.createRange();
    before.selectNodeContents(td);
    before.setEnd(here.startContainer, here.startOffset);
    const at = before.toString().length, text = td.textContent;
    if (key === 'ArrowLeft') return at === 0;
    if (key === 'ArrowRight') return at >= text.replace(/\n$/, '').length;
    const up = key === 'ArrowUp';
    if (up ? text.slice(0, at).includes('\n') : text.replace(/\n$/, '').slice(at).includes('\n')) return false;
    const caret = here.getClientRects()[0] || here.getBoundingClientRect(), all = document.createRange();
    all.selectNodeContents(td);
    const lines = [...all.getClientRects()].filter((r) => r.height);
    if (!caret?.height || !lines.length || host.cur().rot) return true;
    return up ? caret.top < Math.min(...lines.map((r) => r.top)) + caret.height * 0.6 : caret.bottom > Math.max(...lines.map((r) => r.bottom)) - caret.height * 0.6;
  }
  function step(from, key) {
    const t = table(), own = cellAt(t, from.r, from.c);
    const to = { ArrowLeft: [own.r, own.c - 1], ArrowRight: [own.r, own.c + own.cs], ArrowUp: [own.r - 1, own.c], ArrowDown: [own.r + own.rs, own.c] }[key];
    const next = cellAt(t, ...to);
    return next && spot(next);
  }
  function tab(back) {
    const t = table(), from = live || pick.b, to = nextCell(t, from.r, from.c, back ? -1 : 1);
    if (to) { open(to.r, to.c, { all: true }); return; }
    if (back) return;
    const R = t.rows.length;
    if (run((x) => insertRows(x, R), { note: FULL, stay: true })) open(R, 0);
  }
  // 되돌리기는 표를 다시 그리고 고르기를 푼다: 같은 표 · 같은 칸으로 돌아온다.
  function history(again) {
    const t = table(), at = live ? spot(live) : null, was = pick;
    close();
    if (again) host.redo(); else host.undo();
    if (!host.find(t.id)) return;
    const now = table();
    if (!now) return;
    if (at && cellAt(now, at.r, at.c)) open(at.r, at.c); else { pick = was; host.syncSel(); host.renderBar(); host.focusStage(); }
  }
  /** 글쇠를 맡았으면 true. 글을 쓰는 중이면 false 여도 편집기는 아무것도 하지 않는다(글자판이 글로 간다). */
  function key(e) {
    const t = table(), q = range();
    if (!t || !q || (!live && ['Enter', ' ', 'Tab'].includes(e.key) && e.target.closest?.('button'))) return false;
    if (e.isComposing || e.keyCode === 229) { if (!live && /^Key/.test(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey) open(pick.a.r, pick.a.c, { all: true }); return true; }
    const mod = e.ctrlKey || e.metaKey, take = () => { e.preventDefault(); return true; };
    if (e.key === 'Escape') { take(); close(); pick = null; host.syncSel(); host.renderBar(); host.focusStage(); return true; }
    if (e.key === 'Tab') { take(); tab(e.shiftKey); return true; }
    if (mod && !e.altKey && ['KeyB', 'KeyI', 'KeyU'].includes(e.code)) {
      take();
      const name = { KeyB: 'bold', KeyI: 'italic', KeyU: 'under' }[e.code];
      style({ [name]: !rangeLook(t, q)[name] });
      return true;
    }
    if (mod && (e.code === 'KeyZ' || e.code === 'KeyY')) {
      const again = e.code === 'KeyY' || e.shiftKey;
      if (live?.typed) {
        // 이 칸에서 쓴 글: 브라우저가 조금씩 되돌린다. 더 되돌릴 것이 없으면 편집기의 기록으로
        const { td } = live, before = read(td);
        setTimeout(() => { if (!again && live?.td === td && read(td) === before) history(false); });
        return true;
      }
      take(); history(again);
      return true;
    }
    const arrow = /^Arrow(Left|Right|Up|Down)$/.test(e.key);
    if (live) {
      if (arrow && !mod && !e.altKey && !e.shiftKey && atEdge(e.key)) { const to = step(live, e.key); if (to) { take(); open(to.r, to.c); } return true; }
      if (mod && e.code === 'KeyA' && chosenLength() >= live.td.textContent.length) { take(); const w = wholeTable(t); reach({ r: w.r1, c: w.c1 }, { r: w.r2, c: w.c2 }); host.focusStage(); host.renderBar(); }
      return true;
    }
    if (arrow) {
      take();
      // Ctrl 을 누르면 그 줄(칸)의 끝까지
      let to = step(e.shiftKey ? pick.b : pick.a, e.key);
      if (mod) for (let far = to; far; far = step(far, e.key)) to = far;
      if (to) { reach(e.shiftKey ? pick.a : to, to); host.renderBar(); }
      return true;
    }
    if (mod && e.code === 'KeyA') { take(); const w = wholeTable(t); reach({ r: w.r1, c: w.c1 }, { r: w.r2, c: w.c2 }); host.renderBar(); return true; }
    if (mod && (e.code === 'KeyC' || e.code === 'KeyX')) { take(); copyCells(e.code === 'KeyX'); return true; }
    if (mod && e.code === 'KeyV') return true;                    // 브라우저의 paste 로 받는다
    if (e.key === 'Delete' || e.key === 'Backspace') { take(); emptyCells(); return true; }
    if (e.key === 'Enter' || e.key === 'F2') { take(); open(pick.a.r, pick.a.c); return true; }
    // 칸을 고른 채 글자를 치면 그 칸에 새로 쓴다(글자는 방금 커서를 넣은 칸으로 간다)
    if (!mod && !e.altKey && e.key.length === 1) { open(pick.a.r, pick.a.c, { all: true }); return true; }
    return false;
  }

  // ---------- 복사 · 붙여넣기 ----------
  const emptyCells = () => run((t, q) => patchCells(t, q, { text: undefined, runs: undefined }));
  async function copyCells(cut = false) {
    const t = table(), q = range();
    if (!q) return;
    const { text, html } = rangeText(t, q);
    try {
      if (typeof ClipboardItem === 'function' && navigator.clipboard?.write) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
      else await navigator.clipboard.writeText(text);
    } catch (error) { console.warn(error); host.notify('이 창에서는 칸을 복사하지 못했어요. 칸의 글을 직접 골라 복사해 주세요.', 4000); return; }
    host.copied(text);
    if (cut && table() === t) emptyCells();
  }
  /** 칸을 고른 채 붙여넣기: 표는 그 칸부터 채우고, 글은 칸에 넣는다. 맡았으면 true. */
  function paste({ text = '', html = '' } = {}) {
    const q = range();
    if (!q || (!text && !html)) return false;
    if (host.isPieces(text)) { host.notify('복사한 조각은 칸 안에 넣을 수 없어요. Esc 를 누르고 장에 붙여 주세요.', 4500); return true; }
    const { grid, text: plain, who } = pastedTable({ text, html });
    if (grid?.over) { host.notify(FULL, 5000); return true; }
    if (!host.mayInsert(grid ? [{ t: 'table', cells: grid.cells }] : [{ t: 'text', text: plain, who }])) return true;
    if (grid && grid.R * grid.C > 1) {
      const at = live ? spot(live) : { r: q.r1, c: q.c1 };
      if (run((t) => fillCells(t, at.r, at.c, grid), { note: '붙일 자리에 합친 칸이 걸려 있거나 표가 너무 커져요. 합친 칸을 나누거나 새 표로 붙여 주세요.', stay: true })) {
        reach(at, { r: at.r + grid.R - 1, c: at.c + grid.C - 1 });
        host.renderBar();
        host.focusStage();
      }
      return true;
    }
    const value = plain.replace(/\n+$/, '');
    if (!value) return true;
    if (live) {
      if (value.length > room(table()) - read(live.td).length + chosenLength()) host.notify(`${TEXT_FULL} 복사한 글은 그대로 있어요.`, 5000);
      else { if (who) { const now = cellAt(table(), live.r, live.c)?.cell; if (now?.who !== true) live.plain.push((now?.text || '').trim()); live.names.push(value); } document.execCommand('insertText', false, value); }
      return true;
    }
    const t = table(), own = cellAt(t, q.r1, q.c1);
    if (value.length > TABLE_LIMITS.text || tableLength(t) - (own.cell.text?.length || 0) + value.length > TABLE_LIMITS.total) host.notify(`${TEXT_FULL} 복사한 글은 그대로 있어요.`, 5000);
    else run((x) => { const next = setCellText(x, q.r1, q.c1, value); return who ? patchCells(next, { r1: own.r, c1: own.c, r2: own.r, c2: own.c }, { who }) : next; });
    return true;
  }
  /** 커서가 든 칸에 학생의 글이 있는가(글자를 골라 복사할 때 본다) */
  const naming = () => { const c = live && table() && cellAt(table(), live.r, live.c)?.cell; return !!c && !!(c.who || c.seat); };
  async function pasteFromMenu() {
    try {
      const got = { text: '', html: '' };
      for (const entry of await navigator.clipboard.read()) for (const type of entry.types) if (type === 'text/plain' || type === 'text/html') got[type === 'text/plain' ? 'text' : 'html'] = await (await entry.getType(type)).text();
      if (got.text || got.html) { paste(got); return; }
    } catch (error) { console.warn(error); }
    host.notify('Ctrl+V 로 붙여 넣어요.', 3000);
  }

  // ---------- 바꾸기 ----------
  /** 표를 바꾼다: make(표, 고른 네모 | null) → 새 표(못 하면 null). 기록 하나. stay: 쓰던 칸으로 돌아가지 않는다. */
  function run(make, { note = '', stay = false } = {}) {
    const back = !stay && (live || resume) ? spot(live || pick.a) : null, was = live && spot(live);
    close();
    host.stopDrag();
    const t = table();
    if (!t) return false;
    const made = make(t, range());
    if (!made) {
      if (note) host.notify(note, 4500);
      if (back || was) open((back || was).r, (back || was).c); else if (!document.activeElement || document.activeElement === document.body || stage.contains(document.activeElement)) host.focusStage();
      return false;
    }
    const next = tidy(made.h === t.h ? made : topFixed(t, made));
    if (!next) return false;
    host.remember();
    host.put(next, { rebuild: true });
    const grown = fit(next);
    if (grown !== next) host.put(tidy(grown));
    const more = next.rows.length > t.rows.length || next.cols.length > t.cols.length;
    if (!next.rot && (more || (autoSized(table()) && (next.rows.length < t.rows.length || next.cols.length < t.cols.length)))) {
      host.put(tableInPage(table(), Math.max(97, Math.min(100, tableLow(t))), fit));
      if (more && tableLow(table()) > 100.5) host.notify(`${OVER}더 줄이면 글자를 읽기 어려워요. 줄을 나눠 다음 장에 옮겨 주세요.`, 5000);
    }
    host.renderUi();
    host.onChange();
    // 색 고르는 창처럼 값을 적는 칸에 있으면 그 자리를 뺏지 않는다
    const at = document.activeElement;
    if (back && cellAt(table(), back.r, back.c) && !/^(INPUT|SELECT|TEXTAREA)$/.test(at?.tagName || '')) open(back.r, back.c);
    else if (!at || at === document.body || !at.isConnected) host.focusStage();
    return true;
  }
  /** 고른 칸(없으면 표 전체)의 꾸밈을 바꾼다. */
  const style = (patch) => run((t, q) => styleTable(t, q, patch));
  // 크기 − +: 칸마다 크기가 다르면 저마다 그만큼. 표 전체면 바탕 크기를 바꿔 모두 함께.
  function sizeBy(d) {
    const { min, max } = host.sizeRange(table()), inside = (size) => { const to = d(size); return to < size ? Math.min(size, Math.max(min, to)) : Math.max(size, Math.min(max, to)); };
    run((t, q) => (q ? patchCells(t, q, (c) => ({ z: inside((c.z || 1) * t.size) / t.size })) : { ...t, size: inside(t.size) }));
  }
  const at = () => range() || (table() ? wholeTable(table()) : null);
  const addRow = (below = true) => { const q = at(); if (!q) return; const to = below ? q.r2 + 1 : q.r1; if (run((t) => insertRows(t, to, 1, below ? q.r2 : q.r1), { note: FULL, stay: true })) open(to, q.c1); };
  const addCol = (right = true) => { const q = at(); if (!q) return; const to = right ? q.c2 + 1 : q.c1; if (run((t) => insertCols(t, to, 1, right ? q.c2 : q.c1), { note: FULL, stay: true })) open(q.r1, to); };
  const dropRow = () => { const q = range(); if (q && run((t) => deleteRows(t, q.r1, q.r2), { note: '표에는 줄이 하나는 있어야 해요. 표를 지우려면 Esc 를 누르고 Delete 를 눌러요.', stay: true })) land(q); };
  const dropCol = () => { const q = range(); if (q && run((t) => deleteCols(t, q.c1, q.c2), { note: '표에는 칸이 하나는 있어야 해요. 표를 지우려면 Esc 를 누르고 Delete 를 눌러요.', stay: true })) land(q); };
  function land(q) { const { R, C } = tableDims(table()), to = { r: Math.min(q.r1, R - 1), c: Math.min(q.c1, C - 1) }; reach(to, to); host.renderBar(); host.focusStage(); }
  const canSplit = () => { const t = table(), q = range(); return !!q && !!splitCells(t, q); };
  const canMerge = () => !!range() && !single();
  const merge = () => run((t, q) => q && mergeCells(t, q), { note: `합칠 칸을 두 개 넘게 골라요. 합친 글은 ${TABLE_LIMITS.text.toLocaleString()}자까지예요.` });
  const split = () => run((t, q) => q && splitCells(t, q));
  const even = (what) => run((t) => { const q = range() || wholeTable(t); return what === 'row' ? evenRows(t, q.r1, q.r2) : evenCols(t, q.c1, q.c2); });
  // 줄 높이를 글에 맞게 줄인다: 아주 낮게 놓아 보고 잰 높이를 쓴다.
  const shrink = () => run((t) => { const list = measured(withHeights(t, t.rows.map(() => 0.01)), host.node()); placeItem(host.node(), t); return list.length === t.rows.length && list.every((h) => h > 0) ? withHeights(t, list) : null; });

  // ---------- 경계 끌기(편집기의 끌기에서 부른다) ----------
  /** from: 끌기 전의 표 · at: 경계의 번호 · dx, dy: 끈 거리(px). 새 표를 돌려준다. */
  function dragEdge(mode, from, at, dx, dy) {
    const rect = stage.getBoundingClientRect(), a = (from.rot || 0) * Math.PI / 180;
    const x = dx * Math.cos(a) + dy * Math.sin(a), y = -dx * Math.sin(a) + dy * Math.cos(a);
    if (mode === 'col') return dragCol(from, at, x / (from.w / 100 * rect.width));
    return topFixed(from, dragRow(from, at - 1, y / rect.height * 100));
  }

  // ---------- 고른 칸과 손잡이 그리기 ----------
  const chosen = el('div', { class: 'fe-tpick', hidden: true });
  const edges = el('div', { class: 'fe-tedges' });
  const grip = el('span', { class: 'fe-h fe-tgrip', dataset: { h: 'move' }, title: '표 옮기기' }, icon('grip'));
  const plus = (dir, name, run_) => el('button', { class: `fe-grow ${dir === 'down' ? 'below' : 'beside'}`, type: 'button', dataset: { tableAdd: dir }, title: name, 'aria-label': name, onClick: (e) => { e.stopPropagation(); run_(); } }, icon('plus'));
  const addLast = (what) => { const t = table(); if (!t) return; const n = what === 'row' ? t.rows.length : t.cols.length; if (run((x) => (what === 'row' ? insertRows(x, n) : insertCols(x, n)), { note: FULL, stay: true })) { if (what === 'row') open(n, 0); else open(0, n); } };
  const box = el('div', { class: 'fe-tbox', hidden: true }, edges, chosen, grip, plus('right', '오른쪽에 칸 더하기', () => addLast('col')), plus('down', '아래에 줄 더하기', () => addLast('row')));
  // 칸을 고치는 동안 표 가까이에 뜨는 작은 막대. 눌러도 쓰던 칸의 커서가 남는다.
  const quick = el('div', { class: 'fe-tbar', role: 'toolbar', 'aria-label': '표의 줄과 칸', hidden: true, onPointerdown: (e) => { e.preventDefault(); e.stopPropagation(); }, onMousedown: (e) => e.preventDefault() });
  const quickButton = (label, name, onClick, data) => el('button', { type: 'button', title: name, 'aria-label': name, dataset: { tableQuick: data }, onClick: (e) => { e.stopPropagation(); onClick(e); } }, label);
  let quickKind = '';
  function paintQuick() {
    const kind = canMerge() ? 'merge' : canSplit() ? 'split' : 'one';
    if (kind === quickKind) return;
    quickKind = kind;
    quick.replaceChildren(...[
      quickButton('줄 +', '아래에 줄 넣기', () => addRow(true), 'row'),
      quickButton('칸 +', '오른쪽에 칸 넣기', () => addCol(true), 'col'),
      kind === 'merge' ? quickButton('합치기', '고른 칸 합치기', merge, 'merge') : kind === 'split' ? quickButton('나누기', '합친 칸 나누기', split, 'split') : null,
      quickButton('더 보기', '표 메뉴: 줄과 칸 넣기, 지우기, 합치기', (e) => { const b = e.currentTarget.getBoundingClientRect(); host.menu(b.left, b.bottom + 4); }, 'more')].filter(Boolean));
  }
  let drawn = '';
  // 작은 막대는 표의 위(자리가 없으면 아래)에 둔다. 크게 보면 표가 화면보다 커서, 보이는 자리 안으로 당겨 온다.
  function placeQuick() {
    const node = host.node();
    if (quick.hidden || !node) return;
    const s = stage.getBoundingClientRect(), n = node.getBoundingClientRect(), W = quick.offsetWidth || 230, H = quick.offsetHeight || 40;
    let view = { left: s.left, top: s.top, right: s.right, bottom: s.bottom + H + 40 }, zoomed = false;
    for (let p = stage.parentElement; p; p = p.parentElement) {
      if (getComputedStyle(p).overflow === 'visible') continue;
      const r = p.getBoundingClientRect();
      if (r.left > s.left || r.right < s.right || r.top > s.top || r.bottom < s.bottom) zoomed = true;
      view = { left: Math.max(view.left, r.left), top: Math.max(view.top, r.top), right: Math.min(view.right, r.right), bottom: Math.min(view.bottom, r.bottom) };
      break;
    }
    let top = n.top - view.top > H + 6 ? n.top - H - 6 : n.bottom + 34;
    if (zoomed && top + H > view.bottom - 4) top = Math.max(view.top + 4, view.bottom - H - 14);
    const left = Math.min(Math.max(view.left + (zoomed ? 4 : 0), n.left), Math.max(view.left, view.right - W - 4));
    Object.assign(quick.style, { left: `${left - s.left}px`, top: `${top - s.top}px` });
  }
  document.addEventListener('scroll', placeQuick, true);
  /** 고른 테두리(syncSel)를 맞출 때마다 부른다. on: 표를 골랐고 손잡이를 보일 때. */
  function draw(on) {
    const t = on ? table() : null, node = host.node(), q = t && range();
    box.hidden = !t;
    quick.hidden = !q;
    stage.classList.toggle('fe-in-cells', !!q);
    if (!t) { drawn = ''; return; }
    const { R, C } = tableDims(t), w = node.offsetWidth, h = node.offsetHeight;
    Object.assign(box.style, { left: `${t.x}%`, top: `${t.y}%`, width: `${w}px`, height: `${h}px`, transform: `translate(-50%, -50%) rotate(${t.rot}deg)` });
    const total = t.cols.reduce((a, b) => a + b, 0), xs = [0], trs = [...node.querySelectorAll('tr')], ys = [0];
    for (const v of t.cols) xs.push(xs.at(-1) + v / total * w);
    for (const tr of trs) ys.push(tr.offsetTop + tr.offsetHeight);
    chosen.hidden = !q || (!!live && !!single());
    if (q) Object.assign(chosen.style, { left: `${xs[q.c1]}px`, top: `${ys[q.r1]}px`, width: `${xs[q.c2 + 1] - xs[q.c1]}px`, height: `${ys[q.r2 + 1] - ys[q.r1]}px` });
    if (q) {
      paintQuick();
      placeQuick();
    }
    // 끄는 손잡이: 실제로 칸이 나뉜 곳에만(합친 칸의 속에는 없다). 바뀐 것이 있을 때만 다시 만든다(끄는 도중에 잡은 손잡이가 사라지지 않게).
    const sign = JSON.stringify([xs, ys, t.cells.map((c) => [c.cs, c.rs])]);
    if (sign === drawn) return;
    drawn = sign;
    const owners = tableOwners(t), list = [];
    const strip = (mode, i, a, b) => { const s = el('span', { class: `fe-h fe-tedge ${mode}`, dataset: { h: mode, corner: String(i) }, title: mode === 'col' ? '칸 너비 바꾸기' : '줄 높이 바꾸기' });
      Object.assign(s.style, mode === 'col' ? { left: `${xs[i]}px`, top: `${ys[a]}px`, height: `${ys[b] - ys[a]}px` } : { top: `${ys[i]}px`, left: `${xs[a]}px`, width: `${xs[b] - xs[a]}px` }); list.push(s); };
    const runs = (n, open_, each) => { let from = -1; for (let k = 0; k <= n; k++) { const on_ = k < n && open_(k); if (on_ && from < 0) from = k; if (!on_ && from >= 0) { each(from, k); from = -1; } } };
    for (let c = 1; c < C; c++) runs(R, (r) => owners[r * C + c] !== owners[r * C + c - 1], (a, b) => strip('col', c, a, b));
    for (let r = 1; r <= R; r++) runs(C, (c) => r === R || owners[r * C + c] !== owners[(r - 1) * C + c], (a, b) => strip('row', r, a, b));
    edges.replaceChildren(...list);
  }

  // ---------- 도구: 메뉴와 속성 칸 ----------
  /** 오른쪽 누르기 메뉴의 줄 묶음. */
  function menuGroups(row) {
    const q = range(), rows = q ? q.r2 - q.r1 + 1 : 0, cols = q ? q.c2 - q.c1 + 1 : 0;
    if (!q) return [];
    return [
      [row('pencil', '글 고치기', 'Enter', () => open(pick.a.r, pick.a.c)), row('copy', '칸 복사', '', () => copyCells()), row('paste', '칸에 붙여넣기', '', pasteFromMenu, { disabled: !navigator.clipboard?.read })],
      [row('plus', '위에 줄 넣기', '', () => addRow(false)), row('plus', '아래에 줄 넣기', 'Tab', () => addRow(true)), row('plus', '왼쪽에 칸 넣기', '', () => addCol(false)), row('plus', '오른쪽에 칸 넣기', '', () => addCol(true))],
      [canMerge() ? row('table', '칸 합치기', '', merge) : row('table', '칸 나누기', '', split, { disabled: !canSplit() })],
      [row('trash', rows > 1 ? `줄 ${rows}개 지우기` : '줄 지우기', '', dropRow, { danger: true }), row('trash', cols > 1 ? `칸 ${cols}개 지우기` : '칸 지우기', '', dropCol, { danger: true })],
    ];
  }
  /** 오른쪽 누르기: 누른 칸을 고른다(이미 고른 네모 안이면 그대로). */
  function pickAt(x, y) {
    const c = table() && cellFromPoint(x, y), q = range();
    if (!c || (q && c.r >= q.r1 && c.r <= q.r2 && c.c >= q.c1 && c.c <= q.c2)) return;
    reach(c, c);
  }
  const look = () => rangeLook(table(), range());
  const head = (text) => el('div', { class: 'fe-poshead', text });
  const note = (text) => el('p', { class: 'fe-note', text });
  const button = (label, onClick, extra = {}) => el('button', { class: 'fe-btn', type: 'button', onClick, ...extra }, label);
  const who = () => { const q = range(); return !q ? '표 전체' : single() ? '고른 칸' : `고른 ${(q.r2 - q.r1 + 1) * (q.c2 - q.c1 + 1)}칸`; };
  let borderKind = 'all', borderBold = 1;
  /** 펼친 칸의 속: 'tbg'(칸 바탕색) · 'tline'(선) · 'tgrid'(줄 · 칸). */
  function popBody(name, t) {
    const inside = range();
    if (name === 'tbg') return [head(`칸 바탕색 (${who()})`), host.swatches(look().bgc || '', (hex) => style({ bgc: hex }), { none: true, label: '칸 바탕색' }),
      note(inside ? '고른 칸에만 칠해요. 표 전체를 칠하려면 Esc 를 누른 뒤 골라요.' : '칸을 누르거나 끌어 고르면 그 칸에만 칠해요.')];
    if (name === 'tline') return [
      head(`선 (${who()})`),
      el('div', { class: 'fe-row' }, ...BORDER_KINDS.map(([id, label]) => host.chip(label, false, () => { borderKind = id; run((x, q) => setBorders(x, q || wholeTable(x), id, borderBold)); }, { tableLine: id }))),
      head('새로 그리는 선의 굵기'),
      el('div', { class: 'fe-row' }, ...[[0.5, '가늘게'], [1, '보통'], [2.5, '굵게'], [4, '아주 굵게']].map(([k, label]) => host.chip(label, borderBold === k, () => { borderBold = k; if (borderKind !== 'none') run((x, q) => setBorders(x, q || wholeTable(x), borderKind, k)); else host.renderBar(); }, { tableBold: String(k) }))),
      head('선 색 (표 전체)'), host.swatches(t.lc, (hex) => run((x) => ({ ...x, lc: hex })), { label: '선 색' }),
      head('선 굵기 (표 전체)'),
      el('div', { class: 'fe-row' }, ...[[0.08, '가늘게'], [TABLE_LINE.base, '보통'], [0.3, '굵게']].map(([v, label]) => host.chip(label, Math.abs(t.line - v) < 0.01, () => run((x) => ({ ...x, line: v })), { tableWidth: String(v) })))];
    if (name === 'tgrid') {
      const q = range(), off = { disabled: !q };
      return [
        head('제목'),
        el('div', { class: 'fe-row' }, host.chip('첫 줄이 제목', t.hr === true, () => run((x) => ({ ...x, hr: !x.hr })), { tableHead: 'row' }), host.chip('첫 칸이 제목', t.hc === true, () => run((x) => ({ ...x, hc: !x.hc })), { tableHead: 'col' })),
        ...(t.hr || t.hc ? [head('제목의 바탕색'), host.swatches(t.hbg || TABLE_HEAD, (hex) => run((x) => ({ ...x, hbg: hex })), { label: '제목의 바탕색' })] : []),
        head('넣기'),
        el('div', { class: 'fe-grid two' }, button('위에 줄', () => addRow(false), off), button('아래에 줄', () => addRow(true)), button('왼쪽에 칸', () => addCol(false), off), button('오른쪽에 칸', () => addCol(true))),
        head('지우기'),
        el('div', { class: 'fe-grid two' }, button('줄 지우기', dropRow, off), button('칸 지우기', dropCol, off)),
        head('칸'),
        el('div', { class: 'fe-grid two' }, button('합치기', merge, { disabled: !canMerge() }), button('나누기', split, { disabled: !canSplit() })),
        head('크기'),
        el('div', { class: 'fe-grid two' }, button('줄 높이 고르게', () => even('row')), button('칸 너비 고르게', () => even('col')), button('글에 맞게 줄이기', shrink)),
        note(q ? '경계를 끌어도 줄 높이와 칸 너비가 바뀌어요.' : '표의 칸을 누르면 그 자리에 줄과 칸을 넣고 지울 수 있어요.')];
    }
    return null;
  }

  return {
    naming,
    box, quick, draw, open, openAt, close, clear, reset, pointerdown, key, paste, run, style, sizeBy, fit, dragEdge, menuGroups, pickAt, popBody, look, stopSpread, inCells,
    live: () => !!live, spreading: () => !!spread?.moved, who,
    /** 첫 칸에 커서(글 고치기 단추 · Enter). */
    begin: () => { const t = table(); if (t) { const from = pick && range() ? pick.a : { r: 0, c: 0 }; open(from.r, from.c, { all: true }); } },
    destroy: () => { stopSpread(); document.removeEventListener('scroll', placeQuick, true); document.removeEventListener('selectstart', onSelectStart); },
  };
}
