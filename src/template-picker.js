// 틀 크게 보기: 옆으로 미는 작은 틀 줄 대신, 큰 창에서 종류별로 훑어보고 고른다.
// 왼쪽은 종류와 묶음, 가운데는 큰 미리보기 격자, 오른쪽은 고른 틀에 내 제목이 들어간 모습과 "이 틀로 바꾸기".
// 한 벌로 이어 쓰는 틀(주제 테마의 표지 · 내용, 디자인 세트의 다섯 장)은 격자에 표지 하나로 보이고, 오른쪽에서 그 벌의 장을 고른다.
// 틀의 종류(kind) · 한 벌(set)은 틀 목록에 적혀 있을 때만 쓴다: 적히지 않은 목록은 묶음(group)별로만 보여 준다.
import { el } from './dom.js';

const KEEP = 12;   // 오른쪽에 함께 보여 주는 같은 벌의 장 수

/**
 * 창을 연다.
 * - groups: [{ name, list: [틀] }](편집기의 layoutGroups — 지금 장과 어울리는 묶음이 맨 앞이다)
 * - view(틀, mine): 미리보기 그림. mine 이 참이면 이미 쓴 제목을 넣은 모습
 * - note(틀): 바꾸면 무엇이 남는지 알려 주는 글
 * - onPick(틀): "이 틀로 바꾸기"
 * - order: 틀 목록 전체(종류를 이 차례로 놓는다)
 * - elsewhere(낱말): 장의 모양이 달라 목록에 없는 틀이면 어디에서 시작하는지 알려 주는 글
 * - query: 틀 줄에서 찾던 낱말(낱말이 있으면 모든 종류에서 찾는다)
 * 돌려주는 것: 닫는 함수.
 */
export function openTemplatePicker({ groups, view, note, onPick, query = '', order = [], elsewhere = null, applyText = '이 틀로 바꾸기' }) {
  const opener = document.activeElement;
  const all = groups.flatMap((g) => g.list);
  const kindOf = (l) => (typeof l?.kind === 'string' ? l.kind : '');
  // 지금 쓰는 묶음이 맨 앞에 와도 종류의 차례는 틀 목록 그대로다
  const kinds = [...new Set([...order, ...all].map(kindOf).filter(Boolean))].filter((kind) => all.some((l) => kindOf(l) === kind));
  const groupOf = (l) => groups.find((g) => g.list.includes(l));
  const isSet = (g) => g.list.length > 1 && g.list.every((l) => l.set === true);
  // 묶음의 짧은 이름: "디자인 세트 · 현장 노트" → "현장 노트"
  const short = (g) => { const kind = kindOf(g.list[0]); return kind && g.name.startsWith(`${kind} · `) ? g.name.slice(kind.length + 3) : g.name; };
  const pageName = (l, g = groupOf(l)) => (l.name.startsWith(`${short(g)} · `) ? l.name.slice(short(g).length + 3) : l.name);
  const fullName = (l) => { const g = groupOf(l); return g?.name ? `${short(g)} · ${pageName(l, g)}` : l.name; };
  const cover = (g) => g.list.find((l) => l.cover === true) || g.list[0];

  let kind = kindOf(groups[0]?.list[0]), group = '', chosen = groups[0] ? cover(groups[0]) : null, words = query;
  // 찾기는 모든 종류에서 한다. 찾는 동안에도 왼쪽에서 종류를 눌러 좁힐 수 있고, 낱말을 지우면 찾기 전에 보던 종류로 돌아온다.
  let before = null;
  const seek = (next) => {
    words = next;
    if (words.trim() && !before) { before = { kind, group }; kind = ''; group = ''; }
    else if (!words.trim() && before) { if (!kind && !group) ({ kind, group } = before); before = null; }
  };
  seek(query);

  const dialog = el('dialog', { class: 'fe-template-picker', 'aria-label': '틀 고르기' });
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    dialog.close();
    dialog.remove();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  };
  const pick = () => { if (!chosen) return; const layout = chosen; close(); onPick(layout); };

  // 미리보기 그림은 한 번만 그린다(틀이 백 개가 넘는다)
  const thumbs = new Map();
  const thumb = (l) => { if (!thumbs.has(l.id)) thumbs.set(l.id, el('span', { class: 'fe-layout-view', 'aria-hidden': 'true' }, view(l, false))); return thumbs.get(l.id); };

  const matches = (l, g) => {
    const list = words.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const text = [l.name, g.name, kindOf(l), ...(l.tags || [])].join(' ').toLocaleLowerCase();
    return list.every((word) => text.includes(word));
  };
  // 격자에 놓을 것: 한 벌은 표지 하나(묶음을 골랐을 때는 그 벌의 장을 모두), 그 밖의 틀은 하나씩
  function sections() {
    const out = [];
    for (const name of kinds.length ? kinds.filter((k) => !kind || k === kind) : ['']) {
      const mine = groups.filter((g) => kindOf(g.list[0]) === name && (!group || g.name === group));
      const sets = mine.filter((g) => isSet(g) && !group);
      const tiles = sets.filter((g) => g.list.some((l) => matches(l, g))).map((g) => ({ layout: g.list.includes(chosen) ? chosen : cover(g), label: short(g), set: g }));
      if (tiles.length) out.push({ title: name, hint: '한 벌로 이어 쓰는 틀이에요', tiles });
      for (const g of mine.filter((k) => !sets.includes(k))) {
        const found = g.list.filter((l) => matches(l, g)).map((l) => ({ layout: l, label: pageName(l, g) }));
        if (found.length) out.push({ title: g.name || name, hint: '', tiles: found });
      }
    }
    return out;
  }

  const search = el('input', { class: 'fe-template-search', type: 'search', value: words, placeholder: '연수, 식순, 체육대회…', 'aria-label': '틀 찾기', onInput: (e) => { seek(e.target.value); paintNav(); paintGrid(); } });
  const count = el('small', { class: 'fe-picker-count', role: 'status', 'aria-live': 'polite' });
  const nav = el('nav', { class: 'fe-picker-kinds', 'aria-label': '틀 종류' });
  const grid = el('div', { class: 'fe-picker-grid' });
  const side = el('aside', { class: 'fe-picker-side', 'aria-label': '고른 틀' });

  function paintNav() {
    const item = (text, n, on, onClick, attrs = {}) => el('button', { class: `fe-picker-kind${on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(on), onClick, ...attrs }, el('span', { text }), n == null ? null : el('small', { text: String(n) }));
    const parts = [];
    if (kinds.length) {
      parts.push(el('b', { text: '종류' }), item('전체', all.length, !kind, () => { kind = ''; group = ''; paintNav(); paintGrid(); }, { 'data-kind': '' }),
        ...kinds.map((k) => item(k, all.filter((l) => kindOf(l) === k).length, kind === k, () => { kind = k; group = ''; paintNav(); paintGrid(); }, { 'data-kind': k })));
    }
    const mine = groups.filter((g) => g.name && (!kinds.length || kindOf(g.list[0]) === kind));
    if (mine.length > 1 && (kind || !kinds.length)) {
      parts.push(el('b', { text: '묶음' }), ...mine.map((g) => item(short(g), null, group === g.name, () => { group = group === g.name ? '' : g.name; paintNav(); paintGrid(); }, { 'data-group': g.name })));
    }
    nav.replaceChildren(...parts);
  }

  function paintGrid() {
    const list = sections();
    const total = list.reduce((n, s) => n + s.tiles.length, 0);
    count.textContent = total ? `${all.length}개 가운데 ${total}개` : '';
    if (!total) { grid.replaceChildren(el('p', { class: 'fe-note', text: kind || group ? '여기에는 맞는 틀이 없어요. 왼쪽에서 전체를 눌러 보세요.' : elsewhere?.(words) || '맞는 틀이 없어요. 다른 낱말로 찾아보세요.' })); return; }
    grid.replaceChildren(...list.map((s) => el('section', { class: 'fe-picker-section' },
      s.title ? el('h3', {}, s.title, s.hint ? el('small', { text: ` · ${s.hint}` }) : null) : null,
      el('div', { class: 'fe-picker-tiles', role: 'group', 'aria-label': s.title ? `${s.title} 틀` : '틀' }, ...s.tiles.map((t) => {
        const on = t.set ? t.set.list.includes(chosen) : t.layout === chosen;
        return el('button', {
          class: `fe-picker-tile${on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(on), dataset: { layout: t.layout.id },
          title: '한 번 누르면 크게 보고, 두 번 누르면 바로 바꿔요',
          onClick: () => { chosen = t.layout; paintSide(); for (const n of grid.querySelectorAll('.fe-picker-tile')) { const now = n.dataset.layout === t.layout.id; n.classList.toggle('on', now); n.setAttribute('aria-pressed', String(now)); } },
          onDblclick: () => { chosen = t.layout; pick(); },
        }, thumb(t.layout), el('small', { text: t.label }));
      })))));
  }

  function paintSide() {
    if (!chosen) { side.replaceChildren(); return; }
    const g = groupOf(chosen);
    const pages = g && isSet(g) ? g.list.slice(0, KEEP) : [];
    side.replaceChildren(...[
      el('span', { class: 'fe-layout-view fe-picker-big', 'aria-hidden': 'true' }, view(chosen, true)),
      el('h3', { text: fullName(chosen) }),
      pages.length ? el('div', { class: 'fe-picker-pages', role: 'group', 'aria-label': `${short(g)}의 장` }, ...pages.map((l) => el('button', {
        class: `fe-picker-page${l === chosen ? ' on' : ''}`, type: 'button', 'aria-pressed': String(l === chosen), dataset: { page: l.id },
        onClick: () => { chosen = l; paintSide(); paintGrid(); },
      }, el('span', { class: 'fe-layout-view', 'aria-hidden': 'true' }, view(l, true)), el('small', { text: pageName(l, g) })))) : null,
      el('p', { class: 'fe-picker-keep', text: note(chosen) }),
      el('div', { class: 'fe-picker-go' },
        el('button', { class: 'fe-picker-apply', type: 'button', onClick: pick }, applyText),
        el('button', { class: 'fe-picker-close', type: 'button', onClick: close }, '닫기')),
    ].filter(Boolean));
  }

  dialog.append(
    el('header', { class: 'fe-picker-top' }, el('h2', { text: '틀 고르기' }), count, search, el('button', { class: 'fe-picker-x', type: 'button', 'aria-label': '틀 고르기 닫기', onClick: close }, '×')),
    el('div', { class: 'fe-picker-body' }, nav, grid, side));
  // 편집기의 글쇠(지우기 · 방향키 · 실행 취소)가 창 안의 글쇠를 가져가지 않게
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  // 창 바깥(어두운 곳)을 누르면 닫는다
  dialog.addEventListener('pointerdown', (e) => { if (e.target === dialog) close(); });
  paintNav(); paintGrid(); paintSide();
  document.body.append(dialog);
  dialog.showModal();
  grid.querySelector('.fe-picker-tile.on')?.scrollIntoView?.({ block: 'nearest' });
  // 넓은 화면에서는 바로 찾을 수 있게 찾기 칸에, 휴대폰에서는 글자판이 화면을 가리지 않게 고른 틀에 초점을 둔다
  (matchMedia?.('(max-width: 700px)').matches ? grid.querySelector('.fe-picker-tile.on') || search : search).focus({ preventScroll: true });
  return close;
}
