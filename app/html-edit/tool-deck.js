// 장 목록(무대 아래 한 줄), 발표자 노트, '고친 곳' 목록.
// 장 차례와 숨기기는 원본을 옮기지 않고 목록에 all-play 하나로 적는다. 노트는 all-notes 하나다. 넘길 때 입히는 것은 player.js 가 한다.
import { el, hideToast } from '../ui.js';
import { shapeOf } from './tool-shape.js';

const WHOLE = { root: '전체 색', 'all-play': '장 차례와 숨기기', 'all-notes': '발표자 노트', 'all-fonts': '글꼴 바꾸기' };
const drawn = (e) => /^(img|image)\|/.test(e.sig || '');      // 그림의 sig 는 글이 아니라 주소의 끝이라 보여 주지 않는다
const inside = (html) => { const text = new DOMParser().parseFromString(html, 'text/html').body.textContent.trim().slice(0, 18); return text && `: ${text}`; };
const describe = (e) => WHOLE[e.id] || (e.add ? (shapeOf(e) ? `넣은 ${shapeOf(e).name}` : e.add.tag === 'img' ? '넣은 그림' : e.add.tag === 'svg' ? '넣은 벡터 그림' : '넣은 글이나 칸') : e.css?.display === 'none' ? '지운 것' : (e.html ?? e.text) !== undefined ? '글' : e.src !== undefined || drawn(e) ? '그림' : '모양') + (e.html ? inside(e.html) : e.text ? `: ${e.text.replace(/\s+/g, ' ').trim().slice(0, 18)}` : e.sig && !drawn(e) ? `: ${e.sig.slice(e.sig.indexOf('|') + 1).slice(0, 18)}` : '');

const NO_SLIDES = { kind: 'none', at: 0, note: '', list: [] };
/** 틀이 알려 준 장 목록. 발표의 스크립트가 흉내 냈을 수 있으니 쓰는 것만 추린다. */
function cleanSlides(v) {
  if (!['linked', 'reveal', 'sections', 'scroll'].includes(v?.kind) || !Array.isArray(v.list)) return NO_SLIDES;
  const text = (t, max) => (typeof t === 'string' ? t.slice(0, max) : ''), ids = new Set();
  const list = v.list.slice(0, 500).map((s, i) => ({ key: v.kind === 'scroll' ? s?.key : i, title: text(s?.title, 160), meta: s?.meta && typeof s.meta === 'object' ? s.meta : null }))
    .filter(({ key }) => v.kind !== 'scroll' || (typeof key === 'string' && /^(\d+|[gn][\w-]+)$/.test(key) && !ids.has(key) && ids.add(key)));
  return list.length < 2 ? NO_SLIDES : { kind: v.kind, at: Number.isInteger(v.at) && v.at >= 0 && v.at < list.length ? v.at : 0, note: text(v.note, 4000), list };
}

export function deckTool(app) {
  const { tell, edits, commit, put, patch, toast, button, group, foot, editing } = app;
  let slides = NO_SLIDES, folded = false, menu = null, drag = null, painted = '', numbered = false, warned = false;
  const linked = () => slides.kind === 'linked', find = (id) => edits().find((e) => e.id === id), without = (id) => edits().filter((e) => e.id !== id);
  /** 정한 차례. 없거나 장 수가 달라졌으면 null */
  const play = () => { const v = linked() ? find('all-play')?.play : null; return v?.total === slides.list.length ? v : null; };
  const order = () => play()?.order || slides.list.map((s) => s.key), hide = () => play()?.hide || [], open = () => order().filter((i) => !hide().includes(i));
  const hidden = (s) => (linked() ? hide().includes(s.key) : slides.kind === 'scroll' && find(s.key)?.css.display === 'none');
  const titleOf = (s) => s.title || `${play() ? '원래 ' : ''}${slides.list.indexOf(s) + 1}번째 ${slides.kind === 'scroll' ? '칸' : '장'}`;

  // ---------- 차례와 숨기기 ----------
  function arrange(next, off, note) {
    if (next.every((v, i) => v === i) && !off.length) { commit(without('all-play')); return; }
    patch('all-play', null, {}, { play: { total: next.length, order: next, hide: off } });
    if (!numbered) { numbered = true; toast(`${note} 발표 화면에 쪽 번호가 적혀 있으면 원래 번호로 보여요.`, 5000); }
  }
  /** 그 장을 slot 번째 자리로 옮긴다. */
  function move(key, slot) { const next = order().filter((i) => i !== key); next.splice(slot, 0, key); if (next.join() !== order().join()) arrange(next, hide(), '차례를 바꿨어요.'); }
  const nudge = (key, by) => move(key, Math.max(0, order().indexOf(key) + by));
  function toggle(s) {
    const was = hidden(s); if (!was && slides.list.filter((v) => !hidden(v)).length < 2) { toast('마지막 남은 하나는 숨길 수 없어요.'); return; }
    if (linked()) { arrange(order(), was ? hide().filter((i) => i !== s.key) : [...hide(), s.key], was ? '다시 보여요.' : '발표할 때 이 장은 건너뛰어요.'); return; }
    // 숨기기만 했던 칸이면 다시 보일 때 '고친 곳'에서도 뺀다.
    const next = put(edits(), s.key, s.meta, { display: was ? '' : 'none' });
    commit(next.filter((e) => e.id !== s.key || e.add || Object.keys(e.css).length || [e.html, e.text, e.src].some((v) => v !== undefined)), was ? {} : { select: null });      // 숨긴 칸 안의 것이 고른 채로 남지 않게
  }
  const go = (s) => { if (linked()) tell('step', { to: editing() ? s.key : open().indexOf(s.key) }); else tell('goto', { key: s.key }); };
  function step(by) {
    const v = play(); if (!v || !editing()) return undefined;
    for (let i = v.order.indexOf(slides.at) + by; i in v.order; i += by) if (!v.hide.includes(v.order[i])) return v.order[i];
    return slides.at;
  }

  // ---------- 무대 아래 한 줄 ----------
  const list = el('ol', { class: 'cv-hx-chips', onScroll: () => shut(), onPointerdown: grab, onPointermove: pull, onPointerup: () => drop(true), onPointercancel: () => drop(false) });
  const fold = el('button', { type: 'button', class: 'cv-hx-fold', onClick: () => { folded = !folded; shut(); paint(); } });
  const bar = el('div', { class: 'cv-hx-deck', role: 'group', 'aria-label': '장 목록' }, fold, list);
  list.addEventListener('wheel', (e) => { if (!e.deltaX && e.deltaY) { e.preventDefault(); list.scrollLeft += e.deltaY; } }, { passive: false });
  const tile = (key) => [...list.children].find((n) => n.dataset.key === String(key)), itemOf = (node) => slides.list.find((s) => String(s.key) === node?.closest('li')?.dataset.key);
  const shut = (focus = false) => { if (!menu) return; const at = tile(menu.key)?.querySelector('.cv-hx-more'); menu.box.remove(); menu = null; at?.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', away, true); if (focus) at?.focus(); };
  const away = (e) => { if (!menu?.box.contains(e.target) && !e.target.closest?.('.cv-hx-more')) shut(); };
  function choose(s) {
    const again = menu?.key === s.key; shut(); if (again) return; hideToast();      // 알림이 메뉴를 가리지 않게
    const row = order(), at = row.indexOf(s.key), item = (text, job, more) => button(text, () => { shut(true); job(); }, { class: 'btn btn-ghost', ...more });
    const box = el('div', { class: 'cv-hx-menu', role: 'group', 'aria-label': titleOf(s) },
      ...(linked() ? [item('앞으로 옮기기', () => nudge(s.key, -1), { disabled: at === 0 }), item('뒤로 옮기기', () => nudge(s.key, 1), { disabled: at === row.length - 1 })] : []),
      item(hidden(s) ? '다시 보이기' : linked() ? '발표에서 숨기기' : '숨기기', () => toggle(s)));
    const more = tile(s.key).querySelector('.cv-hx-more'); more.setAttribute('aria-expanded', 'true'); menu = { key: s.key, box }; bar.append(box); addEventListener('pointerdown', away, true);
    const b = bar.getBoundingClientRect(), r = more.getBoundingClientRect(); box.style.left = `${Math.max(8, Math.min(b.width - box.offsetWidth - 8, r.right - b.left - box.offsetWidth))}px`;
    box.querySelector('button:enabled').focus();
  }
  function paint() {
    if (drag?.live) return;
    const key = JSON.stringify([slides.kind, slides.at, slides.list.map((s) => [s.key, s.title, hidden(s)]), order(), editing(), folded]); if (key === painted) return; painted = key;
    if (slides.kind === 'none') { shut(); foot.replaceChildren(); return; }
    if (!bar.isConnected) foot.replaceChildren(bar);
    bar.classList.toggle('folded', folded); fold.textContent = folded ? `${slides.kind === 'scroll' ? '칸' : '장'} 목록 펴기` : '접기'; fold.title = folded ? '' : '이 목록을 접어 화면을 넓게 써요'; fold.setAttribute('aria-expanded', String(!folded));
    const held = document.activeElement?.closest?.('.cv-hx-chips li')?.dataset.key, more = document.activeElement?.matches?.('.cv-hx-more'), left = list.scrollLeft; let n = 0;
    list.replaceChildren(...order().map((k) => slides.list.find((s) => s.key === k)).map((s) => {
      const off = hidden(s), on = slides.list[slides.at] === s, title = titleOf(s), mine = editing() && (linked() || slides.kind === 'scroll');
      return el('li', { class: `${on ? 'on' : ''}${off ? ' off' : ''}`, dataset: { key: s.key } },
        el('button', { type: 'button', class: 'cv-hx-chip', title: `${title}${linked() && editing() ? '\n끌면 차례가 바뀌어요' : ''}`, 'aria-current': on ? 'true' : null, disabled: off && (!editing() || !linked()), onClick: () => go(s) }, el('b', { text: off ? '숨김' : String(++n) }), el('span', { text: title })),
        mine && (on || off) ? el('button', { type: 'button', class: 'cv-hx-more', title: linked() ? '이 장을 옮기거나 숨겨요' : '이 칸을 숨기거나 다시 보여요', 'aria-label': `${title} ${linked() ? '옮기기와 숨기기' : off ? '다시 보이기' : '숨기기'}`, 'aria-expanded': String(menu?.key === s.key), onClick: () => choose(s), text: '⋯' }) : null);
    }));
    if (menu && !tile(menu.key)?.querySelector('.cv-hx-more')) shut();
    list.scrollLeft = left; if (held) { const at = tile(held); (more && at?.querySelector('.cv-hx-more') || at?.querySelector('.cv-hx-chip'))?.focus({ preventScroll: true }); }
    // 지금 장이 보이게 민다.
    const box = list.getBoundingClientRect(), r = list.querySelector('.on')?.getBoundingClientRect(); if (r) list.scrollLeft += r.left < box.left + 8 ? r.left - box.left - 8 : r.right > box.right - 8 ? r.right - box.right + 8 : 0;
  }

  // ---------- 끌어서 차례 바꾸기 ----------
  // 손가락으로 밀 때는 목록이 움직여야 하므로 마우스와 펜만 끈다. 손가락은 메뉴의 앞으로, 뒤로를 쓴다.
  function grab(e) { const s = itemOf(e.target); if (s && !e.button && e.pointerType !== 'touch' && linked() && editing()) drag = { key: s.key, x: e.clientX, slot: 0, live: false }; }
  function pull(e) {
    if (drag && !e.buttons) drop(false); if (!drag || (!drag.live && Math.abs(e.clientX - drag.x) < 6)) return;
    if (!drag.live) { drag.live = true; shut(); list.setPointerCapture(e.pointerId); tile(drag.key).classList.add('moving'); roll(); }
    drag.x = e.clientX; mark();
  }
  function mark() {
    const rest = [...list.children].filter((n) => n.dataset.key !== String(drag.key)); drag.slot = rest.filter((n) => { const r = n.getBoundingClientRect(); return r.left + r.width / 2 < drag.x; }).length;
    for (const n of list.children) n.classList.remove('before', 'after'); if (rest[drag.slot]) rest[drag.slot].classList.add('before'); else rest.at(-1).classList.add('after');
  }
  /** 끝으로 끌고 가면 목록이 따라 움직인다. */
  function roll() { if (!drag?.live || app.closed()) return; const r = list.getBoundingClientRect(), by = drag.x < r.left + 30 ? -8 : drag.x > r.right - 30 ? 8 : 0; if (by) { list.scrollLeft += by; mark(); } requestAnimationFrame(roll); }
  function drop(done) { const d = drag; drag = null; if (!d?.live) return; painted = ''; if (done) move(d.key, d.slot); paint(); }

  // ---------- 발표자 노트 ----------
  function memo() {
    if (!linked() || !editing()) return [];
    const { at, note, list: all } = slides, total = all.length, mine = () => { const v = find('all-notes')?.notes; return v?.total === total ? v.list : {}; };
    const write = (text) => { const next = { ...mine() }, merge = { merge: `notes:${at}` }; if (text === note) delete next[at]; else next[at] = text; if (Object.keys(next).length) patch('all-notes', null, {}, { notes: { total, list: next } }, merge); else commit(without('all-notes'), merge); };
    return [group('발표자 노트', el('p', { class: 'muted', text: titleOf(all[at]) }), el('textarea', { rows: 4, maxlength: 4000, value: mine()[at] ?? note, 'aria-label': `발표자 노트: ${titleOf(all[at])}`, placeholder: '이 장에서 할 말을 적어 두세요. 온바탕으로 발표할 때 발표자 화면에 보여요. 파일이나 링크를 받은 사람도 볼 수 있어요.', onInput: (e) => write(e.target.value) }))];
  }

  /** 숨긴 장은 파일에서 빠지지 않는다. 한 번 알리되, 저장이 어떻게 되었는지 먼저 읽을 수 있게 조금 뒤에 띄운다. */
  const remind = (what) => () => { if (warned || !hide().length) return; warned = true; setTimeout(() => toast(`방금 ${what} 파일 안에는 숨긴 장도 그대로 남아 있어요.`, 5000), 3000); };
  app.hides = () => linked() || slides.kind === 'scroll';      // 장이나 칸을 숨길 수 있는 목록인지
  app.onSaved(remind('저장한')); app.onDown(remind('내려받은')); app.onChange(paint);
  return {
    step, overview: memo,
    page() { if (/^(reveal|sections)$/.test(slides.kind)) return `${slides.at + 1} / ${slides.list.length}`; if (!play() || !editing()) return undefined; const at = open().indexOf(slides.at); return at < 0 ? '숨긴 장' : `${at + 1} / ${open().length}`; },
    hear: {
      deck: (m) => { if (m.slides === undefined) return; slides = cleanSlides(m.slides); paint(); app.repaint(); },
      missed: (m) => toast(m.what === 'slide' ? '그 장까지 넘어가지 못했어요. 눌러 보기에서 발표의 단추로 넘겨 주세요.' : '고친 곳을 화면에서 찾지 못했어요.', 4000),
      key: (m) => { const by = { next: 1, prev: -1 }[m.key], to = by && step(by); if (by) tell('step', to === undefined ? { by } : { to }); },
      focus: () => shut(),
    },
    keys(e) {
      if (e.key === 'Escape' && (menu || drag?.live)) { shut(true); drop(false); return true; }
      const s = itemOf(document.activeElement), by = { ArrowLeft: 'previousElementSibling', ArrowRight: 'nextElementSibling' }[e.key]; if (s && by && !e.altKey && !e.ctrlKey && !e.metaKey) { let at = tile(s.key)[by]; while (at?.querySelector('.cv-hx-chip:disabled')) at = at[by]; const near = at?.querySelector('.cv-hx-chip'); near?.focus(); near?.click(); return true; }
      if (!s || !e.altKey || !/^Arrow(Left|Right)$/.test(e.key) || !linked() || !editing()) return false;
      nudge(s.key, e.key === 'ArrowLeft' ? -1 : 1); return true;
    },
    /** 숨긴 장을 보다가 눌러 보기로 바꾸면 그다음에 보일 장으로 간다. */
    shown(on) { const row = order(), at = row.indexOf(slides.at); shut(); paint(); if (!on && hide().includes(slides.at)) tell('step', { to: open().indexOf(row.slice(at).find((i) => !hide().includes(i)) ?? open().at(-1)) }); },
  };
}
/** 아무것도 고르지 않았을 때 오른쪽 칸 끝에 보이는 '고친 곳'. 누르면 그 장으로 가서 고른다. */
export function editedList({ edits, commit, button, group, tell, editing }) {
  const all = edits(); if (!all.length) return [];
  const name = (e) => (WHOLE[e.id] || !editing() ? el('span', { text: describe(e) }) : el('button', { type: 'button', class: 'cv-hx-go', title: '이 자리로 가서 골라요', onClick: () => tell('goto', { key: e.id, scene: e.scene, pick: true }) }, el('span', { text: describe(e) })));
  return [group(`고친 곳 ${all.length}개`, editing() && all.some((e) => !WHOLE[e.id]) ? el('p', { class: 'muted', text: '글을 누르면 고친 자리로 가요.' }) : null, el('ul', { class: 'cv-hx-list' }, ...all.slice(-60).reverse().map((e) => el('li', {}, name(e), button('되돌리기', () => commit(edits().filter((v) => v !== e)), { class: 'btn btn-ghost' })))))];
}
