// 내 틀 창: 저장해 둔 틀을 고르고, 이름을 바꾸고, 지운다. 담고 꺼내는 일은 my-shelf.js 가 맡고, 여기는 화면만 맡는다.
// 처음에는 틀마다 표지 하나씩 보이는 목록이고, 틀을 누르면 그 틀의 장들이 크게 보인다. 거기서 쓸 장만 골라 넣을 수 있다.
// 작은 그림은 화면에 보일 때 하나씩 읽어 그리고, 멀리 밀려나면 지운다(사진이 든 장을 모두 들고 있으면 아이폰이 죽는다).
import { el, openModal, closeModal } from './ui.js';
import { icon } from '../src/index.js';
import { ratioOf, ratioName, MAX_NAME } from './designs.js';
import { MAX_TEMPLATES, MAX_TEMPLATE_PAGES, listTemplates, readTemplate, readTemplatePage, renameTemplate, removeTemplate, freshSlides } from './my-shelf.js';

const COVER_BOX = 4 / 3;       // 목록에서 표지가 놓이는 칸의 모양
const TROUBLE = {
  TEMPLATE_LIMIT: `내 틀은 ${MAX_TEMPLATES}개까지 저장할 수 있어요. 안 쓰는 틀을 지운 뒤 저장해 주세요.`,
  PAGE_LIMIT: `틀 하나에 ${MAX_TEMPLATE_PAGES}장까지 담을 수 있어요. 장을 나누어 저장해 주세요.`,
  SHELF_FULL: '이 기기의 저장 공간이 모자라요. 안 쓰는 틀이나 그림을 지운 뒤 다시 해 주세요.',
  SHELF_CLOSED: '이 브라우저에서는 내 틀을 쓸 수 없어요. 사생활 보호 창이면 보통 창에서 열어 주세요.',
  TEMPLATE_MISSING: '이미 지운 틀이에요. 목록을 새로 불러왔어요.',
};
const dayText = (at) => { const d = new Date(at); return `${d.getFullYear() === new Date().getFullYear() ? '' : `${d.getFullYear()}년 `}${d.getMonth() + 1}월 ${d.getDate()}일 저장`; };

/**
 * 창을 연다. 돌려주는 것: 닫는 함수.
 * - view(slide, ratio): 장 하나를 그린 요소
 * - onUse(row, slides, { pages, all }): 고른 장을 쓴다. slides 는 새 이름표를 붙인 장들, pages 는 고른 장의 번호(0부터), all 은 모든 장을 골랐는지.
 *   끝나면 창을 닫는다. false 를 돌려주면 창을 그대로 둔다(약속이어도 된다).
 * - applyText: 쓰기 단추의 글 · allText: 자료 전체를 저장하는 단추의 글 · onSave('page' | 'deck'): 지금 장이나 자료 전체를 저장하고 그 줄을 돌려준다(주지 않으면 저장 단추가 없다)
 */
export function openMyTemplates({ view, onUse, applyText = '이 틀 쓰기', allText = '자료 전체를 내 틀로', onSave = null }) {
  const opener = document.activeElement;
  let rows = null, at = null, picked = new Set(), mode = '', busy = false, fresh = '', failed = '', watch = null, lane = Promise.resolve();
  const title = el('h2', { id: 'cv-mt-title', tabindex: '-1' });
  const top = el('header', { class: 'cv-mt-top' });
  const status = el('p', { class: 'cv-mt-status', role: 'status', 'aria-live': 'polite' });
  const body = el('div', { class: 'cv-mt-body' });
  const foot = el('footer', { class: 'cv-mt-foot' });
  const box = el('section', { class: 'cv-mt', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cv-mt-title' }, top, status, body, foot);
  const open = () => box.isConnected;
  const panel = () => box.closest('.modal-panel');
  const say = (text = '', bad = false) => { status.textContent = text; status.classList.toggle('bad', bad); };
  const button = (text, attrs = {}, pic = '') => el('button', { class: 'btn', type: 'button', disabled: busy, ...attrs }, pic ? icon(pic, 'cv-ic') : null, el('span', { text }));

  // ---------- 작은 그림 ----------
  // 종이 한 장(sheet)에 장을 그린다. 보일 때 차례로 하나씩 읽고, 멀어지면 비운다.
  const jobs = new WeakMap();
  async function draw(sheet) {
    const job = jobs.get(sheet);
    if (!job?.near || job.done || !sheet.isConnected) return;
    try {
      const slide = await readTemplatePage(job.row.id, job.page);
      if (!job.near || !sheet.isConnected) return;
      if (!slide) throw new Error('missing');
      const card = view(slide, job.row.ratio);
      card.inert = true;
      sheet.replaceChildren(card);
      job.done = true;
    } catch (error) { console.warn(error); if (sheet.isConnected) sheet.replaceChildren(el('small', { text: '그림을 불러오지 못했어요' })); }
  }
  const soon = (sheet) => { lane = lane.then(() => draw(sheet)); };
  function sheetOf(row, page) {
    const aspect = ratioOf(row.ratio).aspect;
    const sheet = el('span', { class: `cv-mt-sheet${aspect >= COVER_BOX ? ' is-wide' : ''}`, 'aria-hidden': 'true' });
    sheet.style.setProperty('--fe-ratio', String(aspect));
    jobs.set(sheet, { row, page, near: false, done: false });
    return sheet;
  }
  function watchSheets() {
    watch?.disconnect();
    const sheets = [...body.querySelectorAll('.cv-mt-sheet')];
    if (!('IntersectionObserver' in window)) { for (const s of sheets) { jobs.get(s).near = true; soon(s); } return; }
    watch = new IntersectionObserver((seen) => {
      for (const { target, isIntersecting } of seen) {
        const job = jobs.get(target);
        job.near = isIntersecting;
        if (isIntersecting) soon(target);
        else if (job.done) { job.done = false; target.replaceChildren(); }
      }
    }, { root: panel(), rootMargin: '240px 0px' });
    for (const s of sheets) watch.observe(s);
  }
  const facts = (row, more = []) => el('span', { class: 'cv-item-when' }, ...[ratioName({ ratio: row.ratio }), `${row.pages}장`, ...more].map((text) => el('span', { text })));

  // ---------- 목록 ----------
  function paintList() {
    title.textContent = '내 틀';
    const full = !!rows && rows.length >= MAX_TEMPLATES;
    top.replaceChildren(...[
      el('div', { class: 'cv-mt-name' }, title, rows?.length ? el('span', { class: 'cv-mt-count', text: `${rows.length}개` }) : null),
      el('p', { class: 'muted', text: '꾸민 장을 저장해 두고 다른 자료에서 다시 써요. 이 기기에만 저장돼요.' }),
      onSave && !failed ? el('div', { class: 'cv-mt-save' },
        ...[['page', '지금 장을 내 틀로', 'template'], ['deck', allText, 'duplicate']].map(([what, text, pic]) => button(text, { disabled: busy || !rows || full, dataset: { mtSave: what }, onClick: () => save(what) }, pic)),
        full ? el('small', { text: `${MAX_TEMPLATES}개를 모두 채웠어요. 안 쓰는 틀을 지우면 새로 저장할 수 있어요.` }) : null) : null,
    ].filter(Boolean));
    foot.replaceChildren();
    if (failed || !rows) body.replaceChildren(el('p', { class: 'cv-mt-wait muted', text: failed || '내 틀을 불러오고 있어요.' }));
    else if (!rows.length) {
      body.replaceChildren(el('div', { class: 'cv-mt-none' }, el('span', { class: 'cv-mt-blank', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')),
        el('b', { text: '아직 저장한 틀이 없어요' }),
        el('p', { class: 'muted', text: onSave ? '위의 단추를 누르면 지금 꾸민 장이 여기에 들어와요. 다음 자료에서는 고르기만 하면 돼요.' : '꾸미는 화면의 틀 칸에서 내 틀을 누르면 지금 장이나 자료 전체를 저장할 수 있어요.' })));
    } else {
      body.replaceChildren(el('ul', { class: 'cv-mt-list' }, ...rows.map((row) => el('li', {}, el('button', {
        class: `cv-mt-card${row.id === fresh ? ' fresh' : ''}`, type: 'button', disabled: busy, dataset: { template: row.id }, onClick: () => enter(row),
      }, el('span', { class: `cv-mt-mat${row.pages > 1 ? ' many' : ''}` }, sheetOf(row, 0)), el('b', { text: row.name, title: row.name }), facts(row))))));
    }
    watchSheets();
  }
  const cardOf = (id) => [...body.querySelectorAll('.cv-mt-card')].find((card) => card.dataset.template === id);
  async function load() {
    try { rows = await listTemplates(); failed = ''; } catch (error) { console.warn(error); rows = []; failed = TROUBLE[error?.code] || '내 틀을 불러오지 못했어요. 창을 닫고 다시 열어 주세요.'; }
  }
  // 하던 일이 끝나면 목록으로 돌아온다. 초점은 그 틀(없으면 그 자리에 온 틀)에 둔다.
  function leave(id = at?.id, place = 0) {
    at = null; mode = '';
    paintList();
    const card = cardOf(id) || body.querySelectorAll('.cv-mt-card')[Math.min(place, (rows?.length || 1) - 1)];
    (card || panel()?.querySelector('.modal-close'))?.focus();
    card?.scrollIntoView?.({ block: 'nearest' });
  }
  async function save(what) {
    if (busy) return;
    busy = true; fresh = ''; say('내 틀로 저장하는 중이에요.'); paintList();
    const had = new Set(rows.map((r) => r.id));
    let error = null, made = null;
    try { made = await onSave(what); } catch (ex) { console.warn(ex); error = ex; }
    if (!open()) return;
    await load();
    if (!open()) return;
    busy = false;
    const row = !error && rows.find((r) => (made?.id ? r.id === made.id : !had.has(r.id)));
    fresh = row ? row.id : '';
    say(error ? TROUBLE[error.code] || '저장하지 못했어요. 잠시 뒤 다시 해 주세요.' : row ? `'${row.name}' 틀을 저장했어요.${made?.dropped ? ' 퀴즈나 한바탕은 모습만 담고 활동은 담지 않았어요.' : ''}` : '', !!error);
    if (row) leave(row.id); else { paintList(); box.querySelector(`[data-mt-save="${what}"]`)?.focus(); }
  }

  // ---------- 틀 하나 ----------
  function enter(row) {
    at = row; mode = ''; fresh = '';
    picked = new Set(Array.from({ length: row.pages }, (_, i) => i));
    say();
    paintOne();
    panel().scrollTop = 0;
    title.focus({ preventScroll: true });
  }
  function paintOne() {
    const row = at, many = row.pages > 1;
    paintName();
    const pageCard = (i) => {
      const tick = el('input', { type: 'checkbox', checked: picked.has(i), 'aria-label': `${i + 1}번째 장`, dataset: { mtPage: String(i) }, onChange: () => { if (tick.checked) picked.add(i); else picked.delete(i); paintPicked(); } });
      // 고르는 칸은 장 아래에 둔다(장 위에 얹으면 제목을 가린다)
      return el('li', {}, el('label', { class: 'cv-mt-page' }, sheetOf(row, i), el('span', { class: 'cv-mt-tick' }, tick, el('span', { 'aria-hidden': 'true', text: `${i + 1}번째 장` }))));
    };
    body.replaceChildren(many ? el('ul', { class: `cv-mt-pages${ratioOf(row.ratio).aspect < 1 ? ' tall' : ''}` }, ...Array.from({ length: row.pages }, (_, i) => pageCard(i)))
      : el('div', { class: 'cv-mt-single' }, sheetOf(row, 0)));
    paintPicked();
    watchSheets();
  }
  // 고른 것을 장마다의 칸과 아래 줄에 함께 보인다
  function paintPicked() {
    for (const tick of body.querySelectorAll('input[data-mt-page]')) {
      tick.checked = picked.has(Number(tick.dataset.mtPage));
      tick.closest('.cv-mt-page').classList.toggle('on', tick.checked);
    }
    paintFoot();
  }
  function paintName() {
    const row = at;
    title.textContent = row.name;
    const back = button('내 틀 목록', { class: 'cv-mt-back', dataset: { mtBack: '' }, onClick: () => { if (busy) return; say(); leave(); } }, 'left');
    if (mode !== 'rename') {
      top.replaceChildren(back, el('div', { class: 'cv-mt-name' }, title,
        el('button', { class: 'cv-mt-pen', type: 'button', title: '이름 바꾸기', 'aria-label': '이름 바꾸기', disabled: busy, dataset: { mtRename: '' }, onClick: () => { mode = 'rename'; say(); paintName(); const input = top.querySelector('input'); input.focus(); input.select(); } }, icon('pencil', 'cv-ic'))),
        facts(row, [dayText(row.createdAt)]));
      return;
    }
    const input = el('input', { class: 'cv-find-input', type: 'text', value: row.name, maxlength: String(MAX_NAME), 'aria-label': '틀 이름', autocomplete: 'off', enterkeyhint: 'done' });
    top.replaceChildren(back, el('form', { class: 'cv-mt-rename', onSubmit: (e) => { e.preventDefault(); void rename(input); } }, input,
      button('저장', { class: 'btn btn-primary', type: 'submit', dataset: { mtRenameSave: '' } }), button('그만두기', { dataset: { mtRenameStop: '' }, onClick: stopRename })), facts(row, [dayText(row.createdAt)]));
  }
  const stopRename = () => { mode = ''; paintName(); top.querySelector('[data-mt-rename]')?.focus(); };
  async function rename(input) {
    if (busy) return;
    const name = input.value.replace(/\s+/g, ' ').trim();
    if (!name) { say('이름을 적어 주세요.', true); input.focus(); return; }
    if (name === at.name) { say(); stopRename(); return; }
    busy = true;
    try {
      const row = await renameTemplate(at.id, name);
      busy = false;
      if (!open()) return;
      rows = rows.map((r) => (r.id === row.id ? row : r)); at = row;
      say('이름을 바꿨어요.');
      stopRename();
    } catch (error) { busy = false; await trouble(error, '이름을 바꾸지 못했어요. 다시 해 주세요.'); }
  }
  function paintFoot() {
    if (!at) return;
    const row = at, n = picked.size, many = row.pages > 1;
    if (mode === 'ask') {
      foot.replaceChildren(el('div', { class: 'cv-mt-ask', role: 'group', 'aria-label': '이 틀 지우기' },
        el('p', {}, el('b', { text: '이 틀을 지울까요? ' }), '되살릴 수 없어요. 이미 만든 자료는 그대로 남아요.'),
        button('지우기', { class: 'btn cv-mt-yes', dataset: { mtYes: '' }, onClick: remove }), button('그만두기', { dataset: { mtNo: '' }, onClick: stopAsk })));
      return;
    }
    const all = n === row.pages;
    foot.replaceChildren(...[
      button('틀 지우기', { class: 'btn btn-ghost cv-mt-del', dataset: { mtDelete: '' }, onClick: () => { mode = 'ask'; say(); paintFoot(); foot.querySelector('[data-mt-no]').focus(); } }, 'trash'),
      many ? el('div', { class: 'cv-mt-picked' }, el('span', { text: all ? `${n}장 모두 골랐어요` : n ? `${row.pages}장 가운데 ${n}장` : '쓸 장을 골라 주세요' }),
        button(all ? '모두 빼기' : '모두 고르기', { class: 'cv-mt-all', dataset: { mtAll: '' }, onClick: () => {
          picked = new Set(all ? [] : Array.from({ length: row.pages }, (_, i) => i));
          paintPicked(); foot.querySelector('[data-mt-all]').focus();
        } })) : null,
      button(applyText, { class: 'btn btn-primary cv-mt-use', disabled: busy || !n, dataset: { mtUse: '' }, onClick: use }),
    ].filter(Boolean));
  }
  const stopAsk = () => { mode = ''; paintFoot(); foot.querySelector('[data-mt-delete]')?.focus(); };
  // 일이 안 되었을 때: 까닭을 알리고, 다른 창에서 이미 지운 틀이면 목록으로 돌아간다.
  async function trouble(error, text) {
    console.warn(error);
    if (!open()) return;
    if (error?.code === 'TEMPLATE_MISSING') { await load(); if (!open()) return; leave(); }
    else paintFoot();
    say(TROUBLE[error?.code] || text, true);
  }
  async function remove() {
    if (busy) return;
    const row = at, place = rows.findIndex((r) => r.id === row.id);
    busy = true; paintFoot();
    try { await removeTemplate(row.id); await load(); busy = false; if (!open()) return; leave('', place); say(`'${row.name}' 틀을 지웠어요.`); }
    catch (error) { busy = false; mode = ''; await trouble(error, '지우지 못했어요. 다시 해 주세요.'); foot.querySelector('[data-mt-delete]')?.focus(); }
  }
  async function use() {
    if (busy || !picked.size) return;
    const row = at, pages = [...picked].sort((a, b) => a - b);
    busy = true; say('장을 가져오는 중이에요.'); paintName(); paintFoot();
    try {
      const slides = await readTemplate(row.id, pages);
      if (!open()) return;
      if (!slides?.length) throw Object.assign(new Error('missing'), { code: 'TEMPLATE_MISSING' });
      const done = await onUse(row, freshSlides(slides), { pages, all: pages.length === row.pages });
      busy = false;
      if (!open()) return;
      if (done === false) { say(); paintName(); paintFoot(); } else closeModal();
    } catch (error) { busy = false; if (open()) paintName(); await trouble(error, '틀을 넣지 못했어요. 다시 해 주세요.'); }
  }

  // ---------- 열고 닫기 ----------
  // Esc 는 하던 이름 바꾸기나 물음을 먼저 그만두고, 아니면 창을 닫는다. Tab 은 창 안에서만 돈다.
  const keys = (e) => {
    if (e.key === 'Escape' && !e.isComposing) {
      e.preventDefault(); e.stopPropagation();
      if (mode && !busy) { if (mode === 'ask') stopAsk(); else stopRename(); } else closeModal();
    } else if (e.key === 'Tab') {
      const stops = [...panel().querySelectorAll('button, input, a[href]')].filter((n) => !n.disabled && !n.closest('[inert]') && n.getClientRects().length);
      const first = stops[0], last = stops.at(-1), here = document.activeElement;
      if (!panel().contains(here) || here === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); }
    }
  };
  document.addEventListener('keydown', keys, true);
  openModal(box, { onClose: () => {
    document.removeEventListener('keydown', keys, true);
    watch?.disconnect();
    if (opener?.isConnected) opener.focus?.({ preventScroll: true });
  } });
  panel().classList.add('cv-mt-panel');
  paintList();
  title.focus({ preventScroll: true });
  void load().then(() => { if (open() && !at) paintList(); });
  return () => { if (open()) closeModal(); };
}
