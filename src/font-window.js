// 글꼴 고르는 창: 글꼴마다 이름을 그 글꼴의 모양으로 보여 주고, 종류로 가르고, 이름과 느낌으로 찾는다.
// 고르기 칸(select)은 그대로 둔다. 글자판과 화면 읽기 프로그램은 그 칸을 쓰고, 누르면 이 창이 뜬다.
// 고르면 칸의 값을 바꾸고 change 를 알리므로, 칸을 쓰던 곳은 고칠 것이 없다.
import { el } from './dom.js';
import { icon } from './icons.js';
import { fontFamilyOf } from './model.js';
import { fontReady } from './fonts.js';

const RECENT_KEY = 'onbatang-recent-fonts', RECENT = 6;
const readRecent = () => { try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? v.filter((id) => typeof id === 'string').slice(0, RECENT) : []; } catch { return []; } };
const keepRecent = (id) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...readRecent().filter((v) => v !== id)].slice(0, RECENT))); } catch { /* 기억하지 못해도 고르는 데에는 지장이 없다 */ } };

const plain = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/[\s·,()_-]+/g, '');
/** 찾는 말의 낱말이 모두 들어 있는가. 띄어쓰기와 큰 글자, 작은 글자는 가리지 않는다. */
export const fontMatches = (font, words) => {
  const all = plain([font.name, font.desc, font.exportFamily, font.kind, font.tags].filter(Boolean).join(' '));
  return String(words || '').split(/\s+/).map(plain).filter(Boolean).every((w) => all.includes(w));
};

// 이름의 모양 { 주소: Promise<{ 글꼴 id: [너비, 위, 높이, 그림 길] }> }. 창을 처음 열 때 한 번만 받는다.
const looks = new Map();
const looksAt = (url) => {
  if (!looks.has(url)) looks.set(url, fetch(url).then((r) => { if (!r.ok) throw Error(String(r.status)); return r.json(); }).catch(() => { looks.delete(url); return {}; }));
  return looks.get(url);
};
const lookSvg = ([width, top, height, d]) => {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', `0 ${top} ${width} ${height}`); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  svg.style.aspectRatio = `${width} / ${height}`; path.setAttribute('d', d); svg.append(path);
  return svg;
};

let showing = false;
const waiting = new Set();
/** 글꼴 창이 떠 있는가. 떠 있는 동안 칸을 다시 그리면 창을 연 칸이 없어지므로, 다시 그릴 일은 afterFontWindow 로 미룬다. */
export const fontWindowOpen = () => showing;
/** 글꼴 창이 닫힌 뒤에 한 번 부를 일. 같은 일을 여러 번 맡겨도 한 번만 부른다. */
export const afterFontWindow = (job) => { waiting.add(job); };

/**
 * 창을 연다. select: 값을 바꿀 고르기 칸 · fonts: 글꼴 목록 [{ id, name, desc?, kind?, tags?, looks? }].
 * 창에는 칸에 있는 것만 나온다. 이름이 같은 글꼴이 둘 있어 하나를 거두어들일 때는 그 글꼴에 hidden 을 적는다(이미 쓴 자료에서는 그대로 보이고, 지금 고른 것이면 창에도 나온다). looks 는 이름의 모양이 든 JSON 의 주소다(없으면 받아 둔 글꼴은 그 글꼴로, 아니면 보통 글씨로).
 */
export function openFontWindow(select, fonts = []) {
  const known = new Map(fonts.map((f) => [f.id, f]));
  const entries = [...select.options].filter((o) => !o.disabled && !o.hidden && (!known.get(o.value)?.hidden || o.value === select.value)).map((o) => ({ value: o.value, font: known.get(o.value) || null, text: o.textContent }));
  const choices = entries.filter((e) => e.font), plainOnes = entries.filter((e) => !e.font);
  const kinds = [...new Set(choices.map((e) => e.font.kind).filter(Boolean))], recent = readRecent().filter((id) => choices.some((e) => e.value === id));
  let kind = '', done = false, soon = 0, off = false;

  const list = el('div', { class: 'fe-fontlist', role: 'listbox', 'aria-label': '글꼴' });
  const find = el('input', { type: 'search', class: 'fe-fontfind', placeholder: '이름이나 느낌으로 찾기', 'aria-label': '글꼴 찾기', autocomplete: 'off', maxlength: '40', onInput: (e) => draw(e.isComposing), onCompositionend: () => draw() });
  const chip = (value, text) => el('button', { type: 'button', class: 'fe-fontkind', dataset: { kind: value }, 'aria-pressed': String(kind === value), text, onClick: () => { kind = value; draw(); } });
  const chips = el('div', { class: 'fe-fontkinds', role: 'group', 'aria-label': '글꼴 종류' }, chip('', '모두'), recent.length ? chip('최근', '최근에 쓴 것') : null, ...kinds.map((k) => chip(k, k)));
  const count = el('p', { class: 'fe-fontcount', role: 'status' });
  const win = el('dialog', { class: 'fe-fontwin', 'aria-label': '글꼴 고르기' },
    el('div', { class: 'fe-fonthead' }, find, el('button', { type: 'button', class: 'fe-fontclose', 'aria-label': '닫기', title: '닫기', onClick: () => win.close() }, icon('close'))),
    kinds.length > 1 ? chips : null, list, count);

  const choose = (value) => {
    if (done) return;
    done = true; showing = false; win.close();
    if (known.has(value)) keepRecent(value);
    if (select.value === value && select.selectedOptions[0]?.value === value) return;
    select.focus({ preventScroll: true });                 // 도구 막대는 다시 그려도 머물던 칸을 기억한다
    select.value = value; select.dispatchEvent(new Event('input', { bubbles: true })); select.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const row = (e) => {
    const f = e.font, on = select.value === e.value, name = el('span', { class: 'fe-fontname', text: f ? f.name : e.text });
    if (f) {
      const family = fontFamilyOf(f.id);
      if (f.looks) looksAt(f.looks).then((all) => { const look = all[f.id]; if (Array.isArray(look)) name.replaceChildren(lookSvg(look)); });
      else if (family && fontReady(f.id)) name.style.fontFamily = `"${family}", sans-serif`;
    }
    return el('button', { type: 'button', role: 'option', class: `fe-fontrow${f ? '' : ' plain'}`, 'aria-selected': String(on), 'aria-label': f ? [f.name, f.desc].filter(Boolean).join(', ') : e.text, tabindex: '-1', dataset: { font: e.value }, onClick: () => choose(e.value) },
      name, f ? el('small', {}, el('b', { text: f.name }), f.desc ? ` ${f.desc}` : '') : null, on ? icon('check') : null);
  };
  /** typing: 한글을 맞추는 중. 'ㄴ', '나누'처럼 덜 맞춘 글자에는 맞는 것이 없으니, 잠깐 기다렸다가도 없을 때 비운다. */
  function draw(typing = false) {
    clearTimeout(soon);
    const words = find.value.trim();
    for (const b of chips.children) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
    const pool = kind === '최근' ? recent.map((id) => choices.find((e) => e.value === id)) : kind ? choices.filter((e) => e.font.kind === kind) : choices;
    const shown = words ? pool.filter((e) => fontMatches(e.font, words)) : pool;
    if (typing && !shown.length) { soon = setTimeout(draw, 500); return; }
    list.replaceChildren(...(words || kind ? [] : plainOnes).map(row), ...shown.map(row));
    const first = list.querySelector('[aria-selected=true]') || list.firstElementChild;
    if (first) first.tabIndex = 0;
    list.scrollTop = 0;
    count.textContent = shown.length ? `글꼴 ${shown.length}가지` : '찾는 글꼴이 없어요. 다른 말로 찾아보세요.';
  }
  const rows = () => [...list.children];
  const go = (node) => { if (!node) return; for (const r of rows()) r.tabIndex = -1; node.tabIndex = 0; node.focus(); node.scrollIntoView({ block: 'nearest' }); };
  win.addEventListener('keydown', (e) => {
    e.stopPropagation();                                  // 창 안에서 누른 글쇠(지우기, 화살표)가 편집기의 조각에 닿지 않게
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); win.close(); return; }       // 찾는 칸에 글이 있어도 한 번에 닫힌다
    const all = rows(), at = all.indexOf(document.activeElement), step = { ArrowDown: 1, ArrowUp: -1, PageDown: 6, PageUp: -6 }[e.key];
    if (step) { e.preventDefault(); if (at < 0) go(step > 0 ? all.find((r) => r.tabIndex === 0) || all[0] : null); else if (at + step < 0 && step === -1) find.focus(); else go(all[Math.max(0, Math.min(all.length - 1, at + step))]); }
    else if (at >= 0 && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); go(e.key === 'Home' ? all[0] : all.at(-1)); }
    else if (e.key === 'Enter' && document.activeElement === find) { e.preventDefault(); if (find.value.trim() && all.length) choose(all[0].dataset.font); }
  });
  for (const type of ['keyup', 'keypress', 'paste', 'copy', 'cut']) win.addEventListener(type, (e) => e.stopPropagation());
  // 창 바깥을 누르면 닫는다. 누르자마자 닫으면 손가락으로 톡 칠 때 뒤이어 오는 click 이 밑에 있던 단추에 가므로, click 까지 받고 닫는다.
  const outside = (e) => { const r = win.getBoundingClientRect(); return e.target === win && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  win.addEventListener('pointerdown', (e) => { off = outside(e); });
  win.addEventListener('click', (e) => { if (off && outside(e)) win.close(); });
  win.addEventListener('close', () => { clearTimeout(soon); removeEventListener('resize', place); win.remove(); showing = false; if (select.isConnected) select.focus({ preventScroll: true }); const jobs = [...waiting]; waiting.clear(); for (const job of jobs) job(); });

  // 넓은 화면에서는 누른 칸 옆에, 좁은 화면에서는 아래에서 올라온 것처럼 놓는다(editor.css 의 .fe-fontwin.low).
  function place() {
    const low = innerWidth < 600;
    win.classList.toggle('low', low);
    if (low || !select.isConnected) { win.style.left = win.style.top = ''; return; }
    const r = select.getBoundingClientRect(), w = win.offsetWidth, h = win.offsetHeight, fit = (v, size, room) => Math.max(8, Math.min(v, room - size - 8));
    const below = r.bottom + 6 + h <= innerHeight - 8, above = r.top - 6 - h >= 8;
    win.style.left = `${fit(below || above ? r.left : r.right + 8 + w <= innerWidth - 8 ? r.right + 8 : r.left - w - 8, w, innerWidth)}px`;
    win.style.top = `${below ? r.bottom + 6 : above ? r.top - 6 - h : fit(r.top, h, innerHeight)}px`;
  }
  draw();
  document.body.append(win);
  win.showModal(); showing = true;
  place(); addEventListener('resize', place);
  const now = list.querySelector('[aria-selected=true]');
  if (now) { now.focus({ preventScroll: true }); list.scrollTop = Math.max(0, now.offsetTop - list.clientHeight / 2 + now.offsetHeight / 2); } else if (matchMedia('(pointer: fine)').matches) find.focus();
  return win;
}

/** 고르기 칸을 감싼다. 누르면 창이 뜨고, 글자판에서는 Enter, 빈칸, F4, Alt+아래쪽 화살표로 연다. 화살표만 누르면 전처럼 하나씩 바뀐다. */
export function fontBox(select, fonts = []) {
  const list = () => (typeof fonts === 'function' ? fonts() : fonts), open = () => { if (!select.disabled) openFontWindow(select, list()); };
  select.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'F4' || (e.altKey && e.key === 'ArrowDown')) { e.preventDefault(); e.stopPropagation(); open(); }
  });
  return el('span', { class: 'fe-fontbox' }, select, el('button', { type: 'button', class: 'fe-fontopen', tabindex: '-1', 'aria-hidden': 'true', title: '글꼴 모양을 보고 골라요', onClick: (e) => { e.preventDefault(); e.stopPropagation(); open(); } }));
}
