// 휴지통 창: 지운 그림을 되살리거나 완전히 지운다. 담고 꺼내는 일은 trash.js 와 app.js 가 맡고, 여기는 화면만 맡는다.
// 작은 그림은 화면에 보이는 줄만, 한 번에 하나씩 읽는다(그림 원본을 여럿 함께 메모리에 올리지 않게).
import { el, openModal, closeModal } from './ui.js';
import { icon } from '../src/index.js';
import { TRASH_DAYS, daysLeft } from './trash.js';

const goneText = (at, now = Date.now()) => {
  const day = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const n = Math.round((day(now) - day(at)) / 864e5);
  return n <= 0 ? '오늘 지움' : n === 1 ? '어제 지움' : `${n}일 전에 지움`;
};
// Esc 로 닫는 창(닫으면 onClose).
function openWithEsc(box, onClose) {
  const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeModal(); } };
  document.addEventListener('keydown', esc, true);
  return openModal(box, { onClose: () => { document.removeEventListener('keydown', esc, true); onClose(); } });
}
/**
 * - load(): 휴지통의 줄들 · cover(row): 작은 그림(요소) 약속
 * - restore(row): 되살린다. 안 되면 까닭을 적은 오류 · purge(rows): 완전히 지운다
 */
export function openTrashPanel({ load, cover, restore, purge, account = false }) {
  const list = el('div', { class: 'cv-trash-list', role: 'list' });
  const head = el('div', { class: 'cv-trash-head' });
  const status = el('p', { class: 'cv-trash-status', role: 'status' });
  const box = el('div', { class: 'cv-trash', role: 'dialog', 'aria-label': '휴지통' },
    el('h2', { text: '휴지통' }),
    el('p', { class: 'muted cv-trash-about', text: `지운 그림을 이 기기에 ${TRASH_DAYS}일 동안 두었다가 완전히 지워요.${account ? ' 계정에서는 이미 지웠기 때문에 다른 기기에서는 보이지 않아요. 되살리면 계정에도 다시 저장돼요.' : ''}` }),
    head, status, list);
  let rows = [], busy = false, asking = '', watch = null, lane = Promise.resolve();
  const covers = new Map();
  const open = () => box.isConnected;
  const drawCover = (row, spot) => {
    const known = covers.get(row.key);
    if (known) { spot.replaceChildren(known); return; }
    lane = lane.then(async () => {
      if (!open() || !spot.isConnected || covers.has(row.key)) return;
      const view = await cover(row);
      if (view) { covers.set(row.key, view); if (spot.isConnected) spot.replaceChildren(view); }
    }).catch((error) => console.warn(error));
  };
  // 물어보는 줄: 되돌릴 수 없는 일은 같은 자리에서 한 번 더 묻는다. 초점은 '그만두기'에 둔다(잘못 눌러 지워지지 않게).
  const ask = (text, yes) => el('div', { class: 'cv-trash-ask', role: 'group', 'aria-label': text },
    el('b', { text }),
    el('button', { class: 'btn small cv-trash-yes', type: 'button', disabled: busy, dataset: { trashYes: '' }, onClick: yes }, '완전히 지우기'),
    el('button', { class: 'btn small', type: 'button', disabled: busy, dataset: { trashNo: '' }, onClick: () => { const was = asking; asking = ''; paint(); box.querySelector(was === 'all' ? '[data-trash-empty]' : `[data-trash-key="${was}"] [data-trash-purge]`)?.focus(); } }, '그만두기'));
  const question = (key) => { asking = key; paint(); box.querySelector('[data-trash-no]')?.focus(); };
  async function act(message, work, done, key = '') {
    if (busy) return;
    const at = rows.findIndex((r) => r.key === key);
    busy = true; status.textContent = message; paint();
    try { await work(); status.textContent = done; }
    catch (error) { console.warn(error); status.textContent = error?.userMessage || '하지 못했어요. 휴지통의 그림은 그대로 있어요. 잠시 뒤 다시 해 주세요.'; }
    busy = false; asking = '';
    try { rows = await load(); } catch (error) { console.warn(error); }
    if (!open()) return;
    paint();
    // 초점은 하던 줄(없어졌으면 그 자리에 온 줄)에 둔다. 단추가 아니라 줄에 두어, Enter 를 한 번 더 눌러도 다른 그림에 손대지 않는다.
    (list.children[Math.min(Math.max(0, at), rows.length - 1)] || document.querySelector('.modal-close')).focus();
  }
  function paint() {
    watch?.disconnect();
    watch = 'IntersectionObserver' in window ? new IntersectionObserver((seen) => {
      for (const e of seen) if (e.isIntersecting) { watch.unobserve(e.target); drawCover(rows.find((r) => r.key === e.target.dataset.cover), e.target); }
    }, { rootMargin: '80px' }) : null;
    head.replaceChildren(...(!rows.length ? [] : asking === 'all'
      ? [ask(`${rows.length}개를 완전히 지울까요? 되살릴 수 없어요.`, () => act('완전히 지우는 중이에요…', () => purge(rows), '휴지통을 비웠어요.'))]
      : [el('b', { text: `지운 그림 ${rows.length}개` }), el('button', { class: 'btn small', type: 'button', disabled: busy, dataset: { trashEmpty: '' }, onClick: () => question('all') }, '지금 비우기')]));
    list.replaceChildren(...rows.map((row) => {
      const spot = el('span', { class: 'cv-trash-cover', 'aria-hidden': 'true', dataset: { cover: row.key } }, row.name.slice(0, 1));
      return el('div', { class: 'cv-trash-item', role: 'listitem', tabindex: '-1', dataset: { trashKey: row.key } }, spot,
        el('div', { class: 'cv-trash-info' }, el('b', { text: row.name, title: row.name }),
          el('span', { class: 'cv-item-when' }, row.kind ? el('span', { text: row.kind }) : null, el('span', { text: `${row.pages}장` }), el('span', { text: goneText(row.deletedAt) }), el('span', { class: 'cv-trash-left', text: `${daysLeft(row)}일 남음` }))),
        asking === row.key
          ? ask('완전히 지울까요? 되살릴 수 없어요.', () => act('완전히 지우는 중이에요…', () => purge([row]), '완전히 지웠어요.', row.key))
          : el('div', { class: 'cv-trash-row' },
            el('button', { class: 'btn btn-primary small', type: 'button', disabled: busy, dataset: { trashRestore: '' }, 'aria-label': `${row.name} 되살리기`,
              onClick: () => act('되살리는 중이에요…', () => restore(row), `'${row.name}' 그림을 되살렸어요.`, row.key) }, '되살리기'),
            el('button', { class: 'btn small cv-trash-purge', type: 'button', disabled: busy, dataset: { trashPurge: '' }, 'aria-label': `${row.name} 완전히 지우기`, onClick: () => question(row.key) }, icon('trash', 'cv-ic'), el('span', { text: '완전히 지우기' }))));
    }));
    if (!rows.length) list.append(el('p', { class: 'cv-trash-none muted', text: '휴지통이 비어 있어요.' }));
    for (const spot of list.querySelectorAll('[data-cover]')) if (watch && !covers.has(spot.dataset.cover)) watch.observe(spot); else drawCover(rows.find((r) => r.key === spot.dataset.cover), spot);
  }
  openWithEsc(box, () => { watch?.disconnect(); document.querySelector('.cv-trash-open')?.focus({ preventScroll: true }); });
  document.querySelector('.modal-close')?.focus({ preventScroll: true });
  void (async () => {
    try { rows = await load(); } catch (error) { console.warn(error); status.textContent = '휴지통을 열지 못했어요. 새로 고침하고 다시 열어 주세요.'; return; }
    if (open()) paint();
  })();
}
/** 휴지통에 담지 못했을 때(저장 공간 부족 등) 바로 완전히 지울지 묻는다. */
export function askWithoutTrash(count) {
  return new Promise((resolve) => {
    let yes = false, close = () => {};
    const no = el('button', { class: 'btn', type: 'button', dataset: { trashNo: '' }, onClick: () => close() }, '그만두기');
    close = openWithEsc(el('div', { class: 'cv-trash', role: 'alertdialog', 'aria-label': '휴지통에 담지 못했어요' },
      el('h2', { text: '휴지통에 담지 못했어요' }),
      el('p', { text: `이 기기의 저장 공간이 모자란 것 같아요. ${count > 1 ? `파트 ${count}개를` : '그림을'} 휴지통에 두지 않고 바로 완전히 지울까요? 되살릴 수 없어요.` }),
      el('div', { class: 'cv-trash-row' }, el('button', { class: 'btn cv-trash-yes', type: 'button', dataset: { trashYes: '' }, onClick: () => { yes = true; close(); } }, '완전히 지우기'), no)),
    () => resolve(yes));
    no.focus();
  });
}
