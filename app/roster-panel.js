// 명단으로 여러 장 창: 엑셀에서 복사한 명단을 붙이고, 장에서 이름이 들어갈 글을 이어 학생마다 한 장씩 만들거나 표의 칸을 채운다.
// 이 창은 장을 직접 고치지 않는다. 새 장들을 만들어 onMake 로 돌려주고, 넣고 되돌리는 일은 app.js 가 한다.
// 명단은 아래 변수(kept)에만 둔다. 새로 고치면 사라지고, 브라우저의 저장소나 서버에는 적지 않는다.
import { el, openModal, closeModal } from './ui.js';
import { fitCells, fitWords, loadFonts } from './deck-fit.js';
import { addPupil, dropPupil, kindOf } from './roster-read.js';
import { ROSTER_LIMITS, bare, bodyWords, copyPage, crosses, fillTable, guessSpots, looksName, makeSlide, nameColumn, readRoster, sameWords, seatsOf, spotsOf } from './roster.js';
export { alike } from './roster.js';
import { nameTexts } from '../src/document.js';
import { autoSized, cleanItem, shaped } from '../src/model.js';
import { growTables, tableLow } from '../src/table-fit.js';
import { fitRooms } from '../src/text-fit.js';

// 상장을 만든 뒤 이름표를 만들 때 다시 붙이지 않게 온바탕을 닫기 전까지만 기억한다: { text, read(읽기까지 마쳤는지), headed, way, roster(손으로 더하거나 뺀 명단), added(더한 글), dropped(뺀 줄 { text, row, nth(같은 이름 가운데 몇 번째) }) }
let kept = { text: '', read: false };
const COLORS = ['#c2410c', '#1d4ed8', '#15803d', '#9333ea', '#b4235a', '#0e7490', '#7a5b00', '#475569'];
const WAYS = [['', '저절로 고르기'], ['lines', '한 줄에 한 명씩'], ['names', '사람 이름만 골라서']];
const LEAST = 0.4, LONG_LEAST = 0.7, BATCH = 8, HEAVY = 20000000;
const wait = () => new Promise((done) => setTimeout(done));
const short = (text, max = 18) => { const s = text.replace(/\s+/g, ' ').trim(), list = Array.from(s); return list.length > max ? `${list.slice(0, max).join('')}…` : s; };

/**
 * 글이 바뀐 장(page)의 글 크기를 본(slide)의 줄 수에 맞춘다: { page, over(끝내 줄이 늘거나 표가 장을 넘었는지) }.
 * 이름처럼 짧은 글은 본의 40%까지, 여러 줄이거나 긴 글은 70%까지만 줄인다(너무 작으면 읽을 수 없다). 두 장의 조각은 차례가 같다.
 */
export function fitPage(page, slide, aspect, view) {
  const mine = new Set(page.items.filter((it, i) => JSON.stringify(it.text ?? it.cells) !== JSON.stringify(slide.items[i].text ?? slide.items[i].cells)));
  if (!mine.size) return { page, over: false };
  const rows = page.items.map((it, i) => ({ i, it, old: slide.items[i] })).filter(({ it }) => mine.has(it) && it.t === 'text' && it.text && !autoSized(it) && !shaped(it))
    .map((r) => { const long = r.it.text.length > 40 || (r.old.text.includes('\n') && r.it.text.length > 20); return { ...r, long, least: long ? LONG_LEAST : LEAST }; });
  const sizes = rows.length ? fitWords(rows, view) : [], items = page.items.slice();
  rows.forEach(({ i, it }, k) => {
    const { size, grow } = sizes[k];
    if (size === it.size && !grow) return;
    // 글상자의 자리는 가운데를 적어 두어서 글이 늘면 위아래로 함께 자란다. 위의 글을 덮지 않게 윗줄의 자리를 지킨다
    items[i] = cleanItem({ ...it, size, ...(grow && !Number.isFinite(it.h) && !it.rot ? { y: it.y + grow * aspect / 2 } : {}) }, { keepSpaces: true }) || it; mine.add(items[i]);
  });
  // 표의 칸은 이름이 두 줄로 꺾이지 않게 그 칸의 글자만 줄인다
  items.forEach((it, i) => { if (it.t !== 'table' || !mine.has(it)) return; const next = fitCells(it, slide.items[i], view); if (next !== it) { items[i] = cleanItem(next, { keepSpaces: true }) || it; mine.add(items[i]); } });
  // 틀의 큰 글은 원래 자리에, 도형 안의 글은 그 도형에 들어가게 맞추고, 표는 줄의 높이를 늘린다(style-panel.js 와 같다)
  const only = (it) => mine.has(it), grown = growTables(items, aspect, only);
  grown.forEach((it, i) => { if (it !== items[i]) mine.add(it); });
  const next = fitRooms(grown, aspect, only).map((it, i) => (it === page.items[i] ? it : cleanItem(it, { keepSpaces: true }) || it));
  const spilt = next.some((it, i) => it.t === 'table' && tableLow(it) > 100.5 && tableLow(slide.items[i]) <= 100.5);
  return { page: { ...page, items: next }, over: sizes.some((s) => s.over) || spilt };
}

// 글자 위치(start ~ end)가 놓인 곳. 부분 서식이나 줄 끝 문장부호로 조각난 글도 이어서 센다.
function rangeOf(node, start, end) {
  const range = document.createRange(), walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  let at = 0, open = false;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const size = n.data.length;
    if (!open && start < at + size) { range.setStart(n, start - at); open = true; }
    if (open && end <= at + size) { range.setEnd(n, end - at); return range; }
    at += size;
  }
  return null;
}

/**
 * 창을 연다.
 * - slide: 본으로 쓸 장, aspect: 장의 가로 ÷ 세로, view(slide): 장 하나를 그리는 함수
 * - room: 이 자료에 더 만들 수 있는 장 수(본으로 쓴 장을 그대로 둘 때), account: 계정에도 저장되는 자료인지
 * - keep: 본으로 쓴 장을 남길지의 처음 값, note: 맨 위에 덧붙일 안내, live(): 만들면 다른 사람의 화면에 바로 보이는지(같이 고치는 중)
 * - onMake({ slides, keep, over, table }): 만든 장들을 넣는다. over 는 글이 아래로 늘어난 장의 차례(0부터), table 은 표를 채운 것인지.
 *   넣었으면 true, 넣지 못한 까닭이 있으면 그 글을 돌려준다(약속이어도 된다).
 */
export function openRosterPanel({ slide, aspect, view, room, account = false, keep = false, note = '', live = () => false, onMake, onClose }) {
  const spots = spotsOf(slide), opener = document.activeElement;
  const tables = slide.items.map((it, index) => ({ index, ...seatsOf(slide, index) })).filter((t) => t.cells.length);
  const main = tables.find((t) => t.named) || tables[0];
  const state = { roster: null, links: [], active: 0, at: 0, from: 0, mode: main?.named ? 'table' : 'each', table: main?.index ?? -1, col: 0, shuffle: false, keep };
  // 지금 장이 이미 만든 학생의 장이면 그 학생을 덮지 않게, 학생마다 만들 때는 남기는 쪽을 처음 값으로 둔다
  const filled = nameTexts(slide), keepFirst = () => keep || (state.mode === 'each' && filled.length > 0);
  let chosen = false;
  state.keep = keepFirst();
  const weight = JSON.stringify(slide).length;
  let closed = false, busy = false, editing = null, stuck = false, all = false, turn = 0, seated = null, before = null, told = '', sure = false, picked = false, shown = { page: slide, marks: [] };
  // 학생마다의 장은 지금 보는 것만 만들고, 다시 볼 때를 위해 기억해 둔다
  let made = new Map();
  const places = new Map();      // 같은 글을 다른 방법으로 읽었다가 돌아올 때 되살릴 자리: 칸 이름들 → links

  const repaint = (root, fill) => {
    // 다시 그리면 줄과 단추의 수가 달라지므로 같은 일을 하는 것끼리 센다
    const old = document.activeElement, name = root.contains(old) ? [...old.attributes].find((a) => a.name.startsWith('data-roster'))?.name : '', stops = () => [...root.querySelectorAll(name ? `[${name}]` : 'button, input, select, textarea')], here = stops().indexOf(old), open = (n) => !n.disabled && !n.hidden;
    fill();
    if (here < 0) return;
    const list = stops(), all = list.filter(open);
    // 남은 것이 없으면 읽은 명단으로 간다. '지우기' 처럼 되돌릴 수 없는 단추에는 저절로 가지 않는다.
    (list[here] && open(list[here]) ? list[here] : all.at(-1) || root.querySelector('[tabindex="0"]') || box).focus({ preventScroll: true });
  };
  const people = () => state.roster?.rows.length || 0;
  const linked = () => state.links.some((refs) => refs.length);
  // 명단에 이름 칸이 있는데 장에는 아직 넣을 자리를 고르지 않았다
  const nameless = () => { if (!state.roster || state.mode !== 'each') return false; const c = nameColumn(state.roster); return kindOf(state.roster, c) === 'name' && !state.links[c]?.length; };
  const most = () => Math.max(0, room + (state.keep ? 0 : 1));
  // 이번에 만들 줄들: 한도를 넘으면 고른 줄부터 들어가는 만큼만
  const batch = () => { const n = people(), from = n > most() ? Math.min(state.from, n - 1) : 0; return { from, count: Math.min(n - from, most()) }; };
  const color = (c) => COLORS[c % COLORS.length];
  const nameAt = (r) => short((state.roster?.rows[r]?.[nameColumn(state.roster)] || state.roster?.rows[r]?.find(Boolean) || '').replace(/\n/g, ' '), 14);
  const names = () => state.roster.rows.map((row) => row[state.col]).filter(Boolean);

  // ---------- 오른쪽: 크게 보기 ----------
  const stage = el('div', { class: 'cv-roster-stage', onClick: (e) => press(e) }), marks = el('div', { class: 'cv-roster-marks', 'aria-hidden': 'true' });
  const count = el('p', { class: 'cv-roster-count', role: 'status', 'aria-live': 'polite' }), say = el('p', { class: 'cv-roster-say', role: 'status', 'aria-live': 'polite' });
  const prev = el('button', { class: 'btn small', type: 'button', onClick: () => look(state.at - 1) }, '이전'), next = el('button', { class: 'btn small', type: 'button', onClick: () => look(state.at + 1) }, '다음');
  const steps = el('div', { class: 'cv-roster-step' }, prev, count, next);
  const look = (r) => { state.at = Math.min(people() - 1, Math.max(0, r)); void draw(); };
  const fonts = () => [...new Set(slide.items.flatMap((it) => (it.t === 'text' || it.t === 'table' ? [it.font] : [])))];
  // 명단의 글자가 든 글꼴 조각까지 받은 뒤에 재야 너비가 맞다
  const ready = (rows) => loadFonts(fonts(), [...new Set(rows.flat().join(''))].slice(0, 2000).join('') || '가');
  async function pageAt(r) {
    if (made.has(r)) return made.get(r);
    const job = made, { page, marks: list } = makeSlide(slide, state.roster, r, state.links);
    await ready([state.roster.rows[r]]);
    const out = { ...fitPage(page, slide, aspect, view), marks: list };
    job.set(r, out);
    return out;
  }
  async function draw() {
    const mine = ++turn, each = state.mode === 'each';
    let out = { page: slide, marks: [], over: false };
    try {
      if (state.roster && each) out = linked() ? await pageAt(state.at) : out;
      else if (state.roster) { seated ||= fillTable(slide, state.table, names(), { shuffle: state.shuffle }); await ready([names()]); out = { ...fitPage(seated.slide, slide, aspect, view), marks: [] }; }
    } catch (error) { console.warn(error); }
    if (mine !== turn || closed) return;
    shown = out;
    stage.replaceChildren(view(out.page), marks);
    paintMarks();
    steps.hidden = !each || !linked();
    stage.classList.toggle('pick', !!state.roster && each); box.classList.toggle('ready', !!state.roster);
    count.textContent = linked() && each ? `${state.at + 1} / ${people()} ${nameAt(state.at)}` : '';
    // 끝까지 넘겨 단추가 꺼지면 초점을 반대쪽 단추로 옮긴다
    const here = document.activeElement;
    prev.disabled = state.at < 1; next.disabled = state.at > people() - 2;
    if (here === next && next.disabled) prev.focus(); else if (here === prev && prev.disabled) next.focus();
    // 장에 적힌 번호('7번')에 이은 칸이 없으면 장마다 그 번호가 찍힌다. 이미 만든 학생의 장이면 앞 학생의 번호라서 더 눈에 띄게 알린다
    const number = each && state.roster && linked() && !nameless() ? spots.flatMap((s) => [...s.text.matchAll(/(?<!\d)\d{1,2}\s*번(?!째|호|길)/g)].map((m) => ({ key: s.key, start: m.index, end: m.index + m[0].length, text: m[0], alone: s.text.length < 30 }))).find((n) => n.alone && !state.links.flat().some((o) => crosses(o, n)))?.text : '';
    say.classList.toggle('warn', out.over || (!each && !!seated?.left) || (linked() && nameless()) || (!!number && filled.length > 0));
    const read = told; told = '';      // 막 읽었으면 몇 명인지 먼저 알린다(화면을 읽어 주는 프로그램도 듣게 여기에 적는다)
    say.textContent = read + (!state.roster ? '명단을 붙이면 학생의 장이 여기에 보여요.'
      : !each ? seatText()
      : !spots.some((s) => s.text.trim()) ? '이 장에는 바꿀 글이 없어요. 창을 닫고 이름이 들어갈 글을 먼저 적어 주세요.'
      : !linked() ? '칸을 하나 고르고, 그림에서 바꿀 글을 눌러 주세요.'
      : nameless() ? `이름이 아직 들어가지 않아요. ${state.active === nameColumn(state.roster) ? '그림에서' : '“넣을 자리”에서 이름 칸을 고른 뒤, 그림에서'} 이름이 들어갈 글을 눌러 주세요.`
      : out.over ? '이 학생의 글은 길어서 아래로 늘어나요. 겹치는 글이 없는지 봐 주세요.' : `테두리가 있는 글이 학생마다 바뀌어요.${number ? ` “${number}”은 모든 장에 똑같이 들어가요.` : ''}`);
  }
  const seatText = () => {
    if (!seated) return '';
    const n = seated.filled + seated.left;
    return `이름이 ${n}개, 칸이 ${seated.filled + seated.empty}개예요.${seated.left ? ` 칸이 모자라 ${seated.left}명은 들어가지 않아요. 표의 맨 아래에 줄을 더하면 모두 넣을 수 있어요.` : seated.empty ? ` 남는 칸 ${seated.empty}개는 비워 둬요.` : ' 꼭 맞아요.'}${shown.over ? ' 표가 길어져 장을 넘어요.' : ''}`;
  };
  const nodeOf = (key) => {
    const [i, r, c] = key.split(':'), node = stage.querySelectorAll('.fe-card > .fi')[i];
    return r === undefined ? node : node?.querySelector(`[data-r="${r}"][data-c="${c}"]`);
  };
  // 빈 글로 바뀐 글상자는 높이가 없어서 한 줄만큼의 자리를 보여 준다
  const boxOf = (node, { height }) => { const r = node.getBoundingClientRect(), tall = Math.max(r.height, height * 0.03), top = r.top + (r.height - tall) / 2; return { left: r.left, right: r.right, top, bottom: top + tall, height: tall }; };
  // 이어진 글마다 칸의 색으로 테두리를 두른다
  function paintMarks() {
    if (closed) return;
    const from = stage.getBoundingClientRect();
    marks.replaceChildren(...(state.mode === 'each' ? shown.marks : []).flatMap((m) => {
      const node = nodeOf(m.key), range = node && m.end > m.start ? rangeOf(node, m.start, m.end) : null;
      const rects = range ? [...range.getClientRects()].filter((r) => r.width > 1) : node ? [boxOf(node, from)] : [];
      const lines = [];
      // 한 줄의 조각은 하나로 잇는다
      for (const r of rects) { const last = lines.at(-1); if (last && Math.abs(last.top - r.top) < r.height / 2) { last.right = Math.max(last.right, r.right); last.left = Math.min(last.left, r.left); } else lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom }); }
      return lines.map((r, k) => el('i', { class: `cv-roster-mark${m.col === state.active ? ' on' : ''}${range ? '' : ' empty'}`, ...(k ? {} : { dataset: { name: state.roster.head[m.col] } }),
        style: { left: `${r.left - from.left - 3}px`, top: `${r.top - from.top - 2}px`, width: `${r.right - r.left + 6}px`, height: `${r.bottom - r.top + 4}px`, color: color(m.col) } }));
    }));
  }
  // 보이는 글의 자리를 본의 글의 자리로 되돌린다. 이미 넣은 글에 걸치면 그 자리 전체다.
  const toSource = (key, start, end) => {
    let shift = 0;
    for (const m of shown.marks.filter((v) => v.key === key).sort((a, b) => a.start - b.start)) {
      if (start < m.end && end > m.start) return { key, start: m.from, end: m.to };
      if (start >= m.end) shift = m.to - m.end;
    }
    return { key, start: start + shift, end: end + shift };
  };
  // 누른 곳의 글: 낱말 위면 그 낱말, 글상자의 빈 곳이면 글상자 전체. 큰 글의 상자는 위아래로 넓어 옆 글을 덮는 일이 잦아서,
  // 맨 위의 것을 그냥 쓰지 않고 누른 곳에 글자가 실제로 놓인 글을 먼저 찾는다.
  function press(e) {
    if (!state.roster || state.mode !== 'each' || busy) return;
    const card = stage.querySelector('.fe-card'), all = [...(card?.querySelectorAll(':scope > .fi') || [])], { clientX: x, clientY: y } = e;
    const over = (range, pad) => !!range && [...range.getClientRects()].some((r) => x >= r.left - pad && x <= r.right + pad && y >= r.top && y <= r.bottom);
    const here = [...new Set(document.elementsFromPoint(x, y).map((n) => n.closest?.('.fe-card > .fi-text, .fe-card > .fi-table td, .fe-card > .fi-table th')))].filter((n) => n && card.contains(n)).map((node) => {
      const key = node.dataset.r === undefined ? String(all.indexOf(node)) : `${all.indexOf(node.closest('.fi-table'))}:${node.dataset.r}:${node.dataset.c}`, full = node.textContent, box = node.getBoundingClientRect();
      const word = bodyWords(full, slide.items[all.indexOf(node)]?.list).find((m) => over(rangeOf(node, m.start, m.end), 2));
      return { key, word, near: word ? -2 : full && over(rangeOf(node, 0, full.length), 2) ? -1 : Math.abs(y - (box.top + box.bottom) / 2) };
    }).filter((v) => spots.some((s) => s.key === v.key)).sort((a, b) => a.near - b.near)[0];
    if (!here) return;
    before = null;
    const ref = here.word ? trim(toSource(here.key, here.word.start, here.word.end)) : wholeOf(spots.find((s) => s.key === here.key));
    // 이미 다른 칸이 들어가는 글이면 빼앗지 않고 그 칸을 고른다. 칸을 손으로 고른 뒤에 누르면 그 칸으로 바꾼다
    const owner = state.links.findIndex((refs) => refs.some((o) => crosses(o, ref)));
    if (owner >= 0 && owner !== state.active && !picked) { state.active = owner; told = `여기에는 “${short(state.roster.head[owner], 14)}” 칸이 들어가요. 바꾸려면 “넣을 자리”에서 칸을 먼저 골라 주세요. `; paintLinks(); void draw(); return; }
    picked = false;
    link(state.active, ref);
  }
  // 글 전체. 목록이면 첫 줄의 머리표는 남긴다
  const wholeOf = (spot) => ({ key: spot.key, start: spot.from || 0, end: spot.text.length });
  // 이름을 이을 때는 누른 낱말에서 이름만: '김나래의 자리' 의 '의' 와 '이름:' 은 남긴다
  const trim = (ref) => { const text = spots.find((s) => s.key === ref.key)?.text.slice(ref.start, ref.end) || ''; if (state.active !== nameColumn(state.roster) || !text || /\s/.test(text.trim())) return ref; const b = bare({ text, start: ref.start, end: ref.end }, true); return b.end > b.start ? { key: ref.key, start: b.start, end: b.end } : ref; };
  stage.style.setProperty('--roster-ratio', String(aspect));
  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(() => paintMarks()) : null;
  watch?.observe(stage);

  // ---------- 명단 ----------
  const rosterBox = el('div', { class: 'cv-roster-list' });
  const input = el('textarea', { class: 'cv-roster-input', rows: '7', spellcheck: 'false', autocomplete: 'off', 'aria-label': '명단 붙이기', dataset: { rosterInput: '' },
    placeholder: '엑셀에서 이름과 번호 칸을 골라 복사한 뒤 여기에 붙여요.\n\n번호\t이름\n1\t김나래\n2\t강하늘',
    onInput: () => { Object.assign(kept, { text: input.value, read: false, roster: undefined, added: [], dropped: [] }); readBtn.disabled = !input.value.trim(); }, onPaste: () => setTimeout(() => { if (!closed && input.value.trim()) read(); }) });
  const readBtn = el('button', { class: 'btn btn-primary small', type: 'button', disabled: true, dataset: { rosterRead: '' }, onClick: () => read() }, '이 명단 읽기');
  const rosterSay = el('p', { class: 'cv-down-note warn', role: 'alert', hidden: true });
  const warn = (text) => { rosterSay.textContent = text; rosterSay.hidden = !text; };
  const keepNote = () => el('p', { class: 'cv-down-note', text: '붙인 명단은 저장하지 않아요. 온바탕을 닫거나 새로 고치면 사라져요.' });
  function read({ headed, way, focus = true, again } = {}) {
    const mine = !again && !editing && state.source === kept.text && state.roster ? redo(readRoster(kept.text, { headed, way })) : null, roster = again || mine || readRoster(kept.text, { headed, way });
    if (!roster.rows.length) { stuck = true; if (!state.roster || editing) paintRoster(); warn(way === 'names' ? '사람 이름으로 보이는 글이 없어요. 다른 방법으로 읽어 주세요.' : headed ? '첫 줄밖에 없어서 만들 학생이 없어요.' : '읽을 이름을 찾지 못했어요. 이름이 든 칸을 복사해 붙여 주세요.'); return false; }
    warn('');
    stuck = false; all = false;
    Object.assign(kept, { read: true, headed, way, roster: again || mine || undefined, ...(again || mine ? {} : { added: [], dropped: [] }) });
    // 칸 이름이 그대로면(빠뜨린 학생을 더해 다시 읽은 것) 이어 둔 자리를 지킨다. 첫 줄이 칸 이름인지만 바꿨으면 비어 있는 칸만 다시 짐작한다
    // 칸 이름이 같아도 든 것이 달라졌으면('1번 칸' 이 반에서 번호로) 그 칸의 자리는 새로 찾는다. 한 명만 적어 무엇인지 알 수 없는 칸은 그대로 둔다
    const old = state.roster, ours = state.source === kept.text, whole = old && JSON.stringify(old.head) === JSON.stringify(roster.head), same = linked() && (whole || (ours && old.head.length === roster.head.length));
    const held = same ? state.links.map((refs, c) => (ours || !kindOf(old, c) || !kindOf(roster, c) || kindOf(old, c) === kindOf(roster, c) ? refs : null)) : [], open = (ref) => !held.some((refs) => refs?.some((o) => crosses(o, ref))), guess = guessSpots(slide, roster);
    if (old && ours && linked()) places.set(JSON.stringify(old.head), state.links); else if (!ours) places.clear();
    const links = (!same && places.get(JSON.stringify(roster.head))) || (!same ? guess : held.map((refs, c) => (refs && (refs.length || whole) ? refs : guess[c].filter(open))));
    Object.assign(state, { roster, source: kept.text, at: 0, from: 0, links, col: whole ? state.col : nameColumn(roster) });
    before = null; picked = false; told = `명단에서 ${roster.rows.length}명을 읽었어요. `;
    // 이름을 넣을 자리를 찾지 못했으면 이름부터, 찾았으면 아직 이어지지 않은 칸부터 잇게 한다
    const name = nameColumn(roster), rest = state.links.findIndex((refs) => !refs.length);
    state.active = !state.links[name].length || rest < 0 ? name : rest;
    editing = null; fresh(); paintAll();
    if (focus) (rosterBox.querySelector('[data-roster-head]') || box).focus({ preventScroll: true });
    return true;
  }
  const fresh = () => { made = new Map(); seated = null; };
  // 읽은 명단에서 한 줄을 빼거나, 빼고 읽은 글을 학생으로 더한다
  function change(roster, at, r, text, add, item) {
    let dropped = (kept.dropped || []).filter((v) => v !== item?.out);
    if (!add) {
      // 같은 이름이 둘이면 몇 번째였는지도 적어 둔다
      const col = nameColumn(state.roster), row = state.roster.rows[r];
      let nth = state.roster.rows.slice(0, r).filter((v) => v[col] === text).length;
      for (const v of dropped.filter((d) => d.text === text).sort((a, b) => a.nth - b.nth)) if (v.nth <= nth) nth++;
      const out = { text, row, nth };
      dropped = [...dropped, out]; roster.left.find((v) => v.row === row).out = out;
    }
    const scroll = () => rosterBox.querySelector('.cv-roster-scroll'), { scrollTop: y = 0, scrollLeft: x = 0 } = scroll() || {}, from = r < state.from ? state.from + (add ? 1 : -1) : state.from;
    Object.assign(state, { roster, from, at: Math.min(Math.max(0, at), roster.rows.length - 1) });
    Object.assign(kept, { roster, dropped, added: add ? [...(kept.added || []), text] : (kept.added || []).filter((v) => v !== text) });
    fresh(); paintRoster(); paintFoot(); void draw();
    // 줄을 이어서 뺄 수 있게 보던 곳을 지키고, 더한 학생은 보이게 한다
    const now = scroll(), row = add && now?.querySelectorAll('tbody tr')[r];
    now?.scrollTo(x, row && (row.offsetTop < y + row.offsetHeight || row.offsetTop + row.offsetHeight > y + now.clientHeight) ? row.offsetTop - now.clientHeight / 2 : y);
  }
  // 같은 글을 다른 방법으로 다시 읽어도, 손으로 빼고 더한 것은 지킨다
  function redo(roster) {
    const col = roster.rows.length ? nameColumn(roster) : 0, flat = (row) => row.join('').replace(/\s+/g, ''), gone = new Map();
    for (const out of kept.dropped || []) {
      const free = roster.rows.map((_, r) => r).filter((r) => !gone.has(r)), named = roster.rows.map((_, r) => r).filter((r) => roster.rows[r][col] === out.text);
      const r = free.find((v) => flat(roster.rows[v]) === flat(out.row)) ?? [named[out.nth], ...named].find((v) => v !== undefined && !gone.has(v));
      if (r !== undefined) gone.set(r, out);
    }
    for (const [r, out] of [...gone].sort((a, b) => b[0] - a[0])) if (roster.rows.length > 1) { const row = roster.rows[r]; roster = dropPupil(roster, r); roster.left.find((v) => v.row === row).out = out; }
    for (const text of kept.added || []) { const item = roster.left?.find((v) => v.text === text && !v.row); if (item) roster = addPupil(roster, item); }
    return roster;
  }
  /** 명단에 있지만 학생으로 읽지 않은 글. 학생이 조용히 빠지지 않게 그대로 보여 주고, 누르면 학생이 된다. */
  function skipped(roster) {
    const list = roster.left || [], rank = (v) => (v.name ? 0 : 1), some = list.slice().sort((a, b) => rank(a) - rank(b)), names = list.filter((v) => v.name).length;
    if (!list.length) return '';
    return el('div', { class: 'cv-roster-skipped', dataset: { rosterLeft: '' } },
      el('p', { class: `cv-down-note${names ? ' warn' : ''}`, text: names ? `사람 이름 같은 글 ${names}개를 빼고 읽었어요. 학생이면 눌러서 더해 주세요.` : '이 글은 빼고 읽었어요. 학생이면 눌러서 더할 수 있어요.' }),
      el('div', { class: 'cv-roster-skips' }, ...some.slice(0, all ? some.length : 12).map((v) => el('button', { class: `cv-roster-skip${v.name ? ' name' : ''}`, type: 'button', title: v.text, 'aria-label': `${short(v.text, 40)} 학생으로 더하기`, dataset: { rosterAdd: '' }, onClick: () => change(addPupil(state.roster, v), v.at, v.at, v.text, true, v) }, short(v.text, 24))),
        !all && some.length > 12 ? el('button', { class: 'btn btn-ghost small', type: 'button', onClick: () => { all = true; paintRoster(); } }, `${some.length - 12}개 더 보기`) : ''));
  }
  function wayField() {
    const way = el('select', { dataset: { rosterWay: '' }, onChange: () => { if (!read({ way: way.value || undefined, focus: false }) && state.roster && !editing) way.value = kept.way || ''; } }, ...WAYS.map(([value, text]) => el('option', { value }, text)));
    way.value = (state.roster && !editing && kept.way) || '';
    return el('label', { class: 'cv-roster-field' }, el('span', { text: '읽는 방법' }), way);
  }
  function fillRoster() {
    const { roster } = state;
    if (!roster || editing) {
      input.value = kept.text; readBtn.disabled = !kept.text.trim();
      rosterBox.replaceChildren(input, el('div', { class: 'cv-roster-do' }, readBtn, roster ? el('button', { class: 'btn btn-ghost small', type: 'button', onClick: () => { Object.assign(kept, editing, { text: state.source, read: true, roster: state.roster }); editing = null; warn(''); paintRoster(); rosterBox.querySelector('[data-roster-again]')?.focus({ preventScroll: true }); } }, '그만두기') : null), rosterSay, ...(stuck ? [wayField()] : []), keepNote());
      return;
    }
    const head = el('input', { type: 'checkbox', checked: roster.headed, dataset: { rosterHead: '' }, onChange: () => { const on = head.checked; if (!read({ headed: on, way: kept.way, focus: false })) head.checked = !on; else if (state.roster.headed !== on) warn('이 명단은 모둠이나 반마다 나눠 읽어서, 칸 이름 줄이 따로 없어요.'); } });
    rosterBox.replaceChildren(
      el('div', { class: 'cv-roster-scroll', role: 'region', tabindex: '0', 'aria-label': '읽은 명단' }, el('table', { class: 'cv-roster-table' },
        el('thead', {}, el('tr', {}, ...roster.head.map((h) => el('th', { scope: 'col', text: short(h, 14) })), el('th', { scope: 'col', 'aria-label': '빼기' }))),
        el('tbody', {}, ...roster.rows.map((row, r) => el('tr', {}, ...row.map((v) => el('td', { text: short(v, 20) })), el('td', {}, people() > 1 ? el('button', { class: 'cv-roster-drop', type: 'button', title: '명단에서 빼기', 'aria-label': `${nameAt(r) || `${r + 1}번째 줄`} 빼기`, dataset: { rosterDrop: '' }, onClick: () => change(dropPupil(state.roster, r), state.at > r ? state.at - 1 : state.at, r, row[nameColumn(state.roster)]) }, '×') : '')))))),
      el('p', { class: 'cv-roster-total', dataset: { rosterTotal: '' } }, el('b', { text: `모두 ${people()}명` }), `이에요. 빠진 사람이 없는지 위에서 봐 주세요.${roster.cut ? ` ${ROSTER_LIMITS.rows}명까지만 읽어서 뒤의 ${roster.cut}명은 빠졌어요.` : ''}`),
      skipped(roster), ...(roster.aside || []).map((v) => ({ ...v, names: v.names.filter((n) => v.torn || v.head === '첫 줄' || roster.rows.some((row) => row.some((w) => w.includes(n)))) })).filter((v) => v.names.length).map((v) => el('p', { class: 'cv-down-note warn', dataset: { rosterAside: '' }, text: v.torn ? `“${short(v.names[0], 16)}”처럼 이름이 두 칸으로 나뉜 학생이 ${v.names.length}명 있어요. 앞의 말만 이름으로 들어가니, 모두 이름이면 붙여 적어서 다시 붙여 주세요.` : `“${short(v.head, 14)}”에도 이름처럼 보이는 글이 ${v.names.length}개 있어요(${v.names.slice(0, 3).map((n) => short(n, 8)).join(', ')}${v.names.length > 3 ? ' 등' : ''}). 이 사람들도 학생이면 읽는 방법을 “사람 이름만 골라서”로 바꿔 주세요.` })),
      wayField(),
      kept.way === 'names' ? '' : el('label', { class: 'cv-roster-check' }, head, ' 첫 줄은 칸 이름이에요'),
      el('div', { class: 'cv-roster-do' },
        el('button', { class: 'btn small', type: 'button', dataset: { rosterAgain: '' }, onClick: () => { editing = { added: kept.added, dropped: kept.dropped }; warn(''); paintRoster(); input.focus(); input.select(); } }, '다시 붙이기'),
        el('button', { class: 'btn btn-ghost small', type: 'button', dataset: { rosterClear: '' }, onClick: () => { kept = { text: '', read: false }; Object.assign(state, { roster: null, links: [], at: 0, from: 0 }); stuck = false; warn(''); fresh(); paintAll(); input.focus(); } }, '지우기')),
      rosterSay, keepNote());
  }

  // ---------- 넣을 자리 ----------
  const linkBox = el('div', { class: 'cv-roster-links' });
  const wordOf = (ref) => spots.find((s) => s.key === ref.key)?.text.slice(ref.start, ref.end) || '';
  const placeOf = (key) => { const [i, r, c] = key.split(':').map(Number), n = slide.items.slice(0, i).filter((it) => it.t === 'table').length, many = slide.items.filter((it) => it.t === 'table').length > 1; return `${many ? `${n + 1}번째 표 ` : '표 '}${r + 1}줄 ${c + 1}칸`; };
  const linkText = (refs) => { if (!refs.length) return '넣지 않음'; const word = short(wordOf(refs[0]), 16); return `${word ? `“${word}” 자리` : refs[0].key.includes(':') ? `${placeOf(refs[0].key)} 빈칸` : '빈 글상자'}${refs.length > 1 ? ` ${refs.length}곳` : ''}`; };
  const valueOf = (ref) => `${ref.key}|${ref.start}|${ref.end}`;
  /** c 칸을 그 자리에 잇는다(ref 가 없으면 넣지 않음). 같은 낱말은 함께 바뀌고, 다른 칸이 쓰던 자리면 그 칸에서 뗀다. from: 바꾸기 전의 자리들. */
  function link(c, ref, from = state.links) {
    const refs = ref ? sameWords(slide, ref, spots) : [];
    state.links = from.map((old, k) => (k === c ? refs : old.filter((o) => !refs.some((r) => crosses(o, r)))));
    // 이름이 들어갈 자리가 아직 없으면 다음에 누르는 글은 이름의 자리다
    state.active = nameless() ? nameColumn(state.roster) : c;
    fresh(); paintLinks(); paintFoot(); void draw();
  }
  function fillLinks() {
    const { roster } = state;
    if (!roster) { linkBox.replaceChildren(); return; }
    if (state.mode === 'table') {
      const table = el('select', { 'aria-label': '채울 표', onChange: () => { state.table = Number(table.value); fresh(); paintLinks(); paintFoot(); void draw(); } }, ...tables.map((t, i) => el('option', { value: String(t.index) }, `${i + 1}번째 표 (칸 ${t.cells.length}개)`)));
      table.value = String(state.table);
      const col = el('select', { 'aria-label': '표에 넣을 칸', dataset: { rosterCol: '' }, onChange: () => { state.col = Number(col.value); fresh(); paintFoot(); void draw(); } }, ...roster.head.map((h, c) => el('option', { value: String(c) }, h)));
      col.value = String(state.col);
      const mix = el('input', { type: 'checkbox', checked: state.shuffle, dataset: { rosterMix: '' }, onChange: () => { state.shuffle = mix.checked; fresh(); paintLinks(); void draw(); } });
      linkBox.replaceChildren(
        el('p', { class: 'cv-down-note', text: tables.find((t) => t.index === state.table)?.named ? '이름이 적힌 칸에 왼쪽 위부터 차례로 넣어요.' : '표의 빈칸에 왼쪽 위부터 차례로 넣어요.' }),
        tables.length > 1 ? el('label', { class: 'cv-roster-field' }, el('span', { text: '채울 표' }), table) : '',
        el('label', { class: 'cv-roster-field' }, el('span', { text: '명단에서 쓸 칸' }), col),
        el('div', { class: 'cv-roster-do' }, el('label', { class: 'cv-roster-check' }, mix, ' 순서 섞기'), state.shuffle ? el('button', { class: 'btn small', type: 'button', dataset: { rosterRemix: '' }, onClick: () => { seated = null; void draw(); } }, '다시 섞기') : ''));
      return;
    }
    linkBox.replaceChildren(el('p', { class: 'cv-down-note', text: '칸을 고른 뒤 그림에서 글을 누르면 그 글이 학생마다 바뀌어요. 목록에서 골라도 돼요.' }),
      ...roster.head.map((h, c) => {
        const refs = state.links[c], on = state.active === c;
        const pick = el('select', { 'aria-label': `${h} 칸을 넣을 자리`, dataset: { rosterPlace: String(c) }, 
          // 화살표로 목록을 훑으면 지나가는 자리마다 불린다: 훑기 전의 자리에서 다시 셈해, 지나간 자리를 쓰던 칸이 끊기지 않게 한다
          onChange: () => { const [key, start, end] = pick.value.split('|'); if (before?.c !== c) before = { c, links: state.links }; picked = false; link(c, pick.value ? { key, start: Number(start), end: Number(end) } : null, before.links); } },
          el('option', { value: '' }, '넣지 않음'), ...choices(refs[0]));
        pick.value = refs[0] ? valueOf(refs[0]) : '';
        return el('div', { class: `cv-roster-link${on ? ' on' : ''}${refs.length ? '' : ' off'}` },
          el('button', { class: 'cv-roster-pick', type: 'button', 'aria-pressed': String(on), dataset: { rosterLink: String(c) }, onClick: () => { before = null; picked = true; state.active = c; paintLinks(); void draw(); } },
            el('i', { class: 'cv-roster-dot', 'aria-hidden': 'true', style: { background: color(c) } }), el('b', { text: short(h, 14) }), el('small', { text: linkText(refs) })), pick);
      }));
  }
  // 고를 수 있는 자리: 글상자마다 전체와 낱말, 표는 칸마다. 지금 이어진 자리가 낱말 단위가 아니면('3학년 2반') 그것도 넣는다.
  const nodes = spots.map((s) => {
    const text = short(s.text, 22), whole = wholeOf(s);
    if (s.cell) return { s, label: '', list: [[whole, `${placeOf(s.key)}: ${text || '빈칸'}`]] };
    return { s, label: text, list: s.words.length > 1 ? [[whole, `전체: ${text}`], ...s.words.flatMap((w) => { const b = bare(w, true), all = [{ key: s.key, start: w.start, end: w.end }, short(w.text)]; return b.text && b.text !== w.text && looksName(b.text, true) ? [[{ key: s.key, start: b.start, end: b.end }, short(b.text)], all] : [all]; })] : [[whole, text]] };
  }).filter((n) => n.s.cell || n.s.text.trim());
  function choices(now) {
    const option = ([ref, text]) => el('option', { value: valueOf(ref) }, text), extra = now && !nodes.some((n) => n.list.some(([ref]) => valueOf(ref) === valueOf(now)));
    return [extra ? option([now, short(wordOf(now)) || '빈 글상자']) : null, ...nodes.map((n) => (n.list.length > 1 ? el('optgroup', { label: n.label }, ...n.list.map(option)) : option(n.list[0])))].filter(Boolean);
  }

  // ---------- 방식 고르기 ----------
  const modes = el('div', { class: 'cv-roster-modes', role: 'group', 'aria-label': '넣는 방식' });
  const fillModes = () => modes.replaceChildren(...(tables.length ? [['each', '학생마다 한 장', '이름을 바꿔 가며 장을 여러 개 만들어요'], ['table', '표 칸에 차례로', '이 장의 표에 이름을 죽 적어요']] : []).map(([id, name, desc]) => el('button', { class: `cv-roster-mode${state.mode === id ? ' on' : ''}`, type: 'button', 'aria-pressed': String(state.mode === id), dataset: { rosterMode: id },
    onClick: () => { if (state.mode === id) return; state.mode = id; if (!chosen) state.keep = keepFirst(); fresh(); paintModes(); paintLinks(); paintFoot(); void draw(); } }, el('b', { text: name }), el('small', { text: desc }))));

  // ---------- 만들기 ----------
  const more = el('div', { class: 'cv-roster-more' }), footSay = el('p', { class: 'cv-down-note cv-roster-names', role: 'status', 'aria-live': 'polite' });
  const make = el('button', { class: 'btn btn-primary', type: 'button', disabled: true, dataset: { rosterMake: '' }, onClick: () => go() });
  const privacy = `만든 장에는 학생 이름이 들어가요. 링크로 나누기 전에 한 번 더 알려 드려요.${account ? ' 이 자료는 내 계정에도 저장돼요.' : ''}`;
  function fillMore() {
    if (!state.roster) { more.replaceChildren(); return; }
    const each = state.mode === 'each', { from, count: n } = batch(), cut = each && people() > most();
    const hold = el('input', { type: 'checkbox', checked: state.keep, dataset: { rosterKeep: '' }, onChange: () => { state.keep = hold.checked; chosen = true; paintFoot(); } });
    const start = el('input', { type: 'number', min: '1', max: String(people()), step: '1', value: String(from + 1), inputmode: 'numeric', 'aria-label': '몇 번째 줄부터 만들지', dataset: { rosterFrom: '' }, onChange: () => { state.from = Math.min(people(), Math.max(1, Math.round(Number(start.value)) || 1)) - 1; paintFoot(); if (linked()) look(state.from); } });
    const size = weight * n;
    more.replaceChildren(
      el('label', { class: 'cv-roster-check' }, hold, each ? ' 본으로 쓴 장도 남기기' : ' 지금 장은 그대로 두고 새 장으로 만들기'),
      el('p', { class: `cv-down-note${each && filled.length && !state.keep ? ' warn' : ''}`, dataset: { rosterPlaceNote: '' }, text: state.keep ? (each && filled.length ? '지금 장은 이미 만든 학생의 장이라 남겨 두고, 새로 만든 장은 그 뒤에 이어서 들어가요.' : '만든 장은 지금 장 바로 뒤에 들어가요.') : each ? (filled.length ? `지금 장(“${short(filled[0], 16)}”)이 없어지고 첫 학생의 장으로 바뀌어요.` : '지금 장은 첫 학생의 장으로 바뀌어요.') : '지금 장의 표에 이름이 들어가요.' }),
      cut ? el('div', { class: 'cv-down-note warn cv-roster-part', dataset: { rosterCut: '' } },
        el('p', { text: most() ? `한 자료는 200장까지라 여기에는 ${most()}명까지 만들 수 있어요. 나눠서 만들고, 남은 학생은 새 자료에서 이어서 만들어 주세요.` : '이 자료는 200장이 꽉 찼어요. 장을 지우거나 새 자료에서 만들어 주세요.' }),
        most() ? el('label', {}, start, ` 번째 학생부터 ${from + n}번째 학생까지 만들어요.`) : '') : '',
      each && size > HEAVY && !cut ? el('p', { class: 'cv-down-note warn', text: `사진이 든 장이라 만들면 자료가 약 ${Math.round(size / 1e6)}MB 커져요.` }) : '');
  }
  function paintFoot() {
    repaint(more, fillMore);
    sure = false;
    const each = state.mode === 'each', n = batch().count;
    make.textContent = !each ? '표에 이름 넣기' : state.roster && n ? `${n}장 만들기` : '장 만들기';
    make.disabled = busy || !state.roster || (each ? !linked() || n < 1 : !names().length || (state.keep && room < 1));
    footSay.classList.toggle('warn', live());
    if (!busy) footSay.textContent = !each && state.keep && room < 1 ? '이 자료는 200장이 꽉 차서 새 장으로 만들 수 없어요.' : live() ? '지금 같이 고치는 중이에요. 만들면 들어온 사람에게 학생 이름이 바로 보여요.' : privacy;
  }
  const paintRoster = () => repaint(rosterBox, fillRoster), paintLinks = () => repaint(linkBox, fillLinks), paintModes = () => repaint(modes, fillModes);
  function paintAll() { paintModes(); paintRoster(); paintLinks(); paintFoot(); linkPart.hidden = !state.roster; void draw(); }
  async function go() {
    if (busy || make.disabled) return;
    // 적어 둔 글을 아직 읽지 않았으면 그것부터 읽는다: 더 적은 학생이 말없이 빠지지 않게
    if (editing && kept.text !== state.source) { if (read({ focus: false })) footSay.textContent = '새로 적은 명단을 읽었어요. 확인하고 한 번 더 눌러 주세요.'; return; }
    // 모든 장의 이름이 같아지거나, 같이 고치는 사람에게 이름이 바로 가면 한 번 더 누르게 한다
    const bare = nameless();
    if ((bare || live()) && !sure) { if (bare && state.active !== nameColumn(state.roster)) { state.active = nameColumn(state.roster); picked = false; paintLinks(); void draw(); } paintFoot(); sure = true; make.textContent = bare ? '이름 없이 만들기' : '이름을 보여 주고 만들기'; if (bare) { footSay.classList.add('warn'); footSay.textContent = '학생 이름이 들어갈 자리를 고르지 않아서, 만든 장마다 이름이 똑같아요. 그림에서 이름이 들어갈 글을 눌러 주세요.'; } return; }
    busy = true; make.disabled = true; left.inert = true;      // 만드는 사이에 이은 자리가 바뀌지 않게
    const each = state.mode === 'each', { from, count: n } = batch(), slides = [], over = [];
    let ok = false;
    try {
      if (each) {
        footSay.textContent = `${n}장을 만들고 있어요.`;
        await ready(state.roster.rows);
        for (let k = 0; k < n; k++) {
          // 200장도 화면이 멈추지 않게 몇 장마다 쉰다
          if (k && k % BATCH === 0) { footSay.textContent = `장을 만들고 있어요. ${k} / ${n}`; await wait(); if (closed) return; }
          const out = made.get(from + k) || fitPage(makeSlide(slide, state.roster, from + k, state.links).page, slide, aspect, view);
          if (out.over) over.push(k);
          // 주제는 첫 장에만 둔다(본을 남기면 본에 있다)
          const { topic, ...page } = out.page;
          slides.push(topic && !k && !state.keep ? out.page : page);
        }
      } else {
        seated ||= fillTable(slide, state.table, names(), { shuffle: state.shuffle });
        const out = fitPage(seated.slide, slide, aspect, view);
        if (out.over) over.push(0);
        slides.push(state.keep ? copyPage(out.page) : out.page);
      }
      ok = closed ? false : await onMake({ slides, keep: state.keep, over, table: !each });
    } catch (error) { console.warn(error); }
    busy = false; left.inert = false;
    if (closed) return;
    if (ok === true) { closeModal(); return; }
    paintFoot();
    footSay.textContent = typeof ok === 'string' ? ok : '만들지 못했어요. 창을 닫고 다시 해 주세요.';
  }

  const part = (heading, ...children) => el('section', { class: 'cv-roster-part' }, el('h3', { text: heading }), ...children);
  const linkPart = part('넣을 자리', linkBox), left = el('div', { class: 'cv-roster-left' }, part('명단', rosterBox), linkPart, more);
  const box = el('section', { class: 'cv-roster-box', role: 'dialog', 'aria-modal': 'true', tabindex: '-1', 'aria-labelledby': 'cv-roster-title' },
    el('header', {}, el('h2', { id: 'cv-roster-title', text: '명단으로 여러 장' }), el('p', { class: 'cv-down-note', text: `지금 장을 본으로 삼아 상장이나 이름표를 학생마다 한 장씩 만들어요.${note ? ` ${note}` : ''}` }), modes),
    el('div', { class: 'cv-roster-cols' }, left, el('div', { class: 'cv-roster-right' }, stage, steps, say)),
    el('footer', { class: 'cv-roster-foot' }, footSay, el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '닫기'), make));
  // Esc 는 창을 닫고, Tab 은 창 안에서만 돈다
  const keys = (e) => {
    const panel = box.closest('.modal-panel') || box;
    if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); closeModal(); return; }
    if (e.key !== 'Tab') return;
    const stops = [...panel.querySelectorAll('button, input, select, textarea, [tabindex="0"]')].filter((n) => !n.disabled && n.getClientRects().length), first = stops[0], end = stops.at(-1), here = document.activeElement;
    if (!panel.contains(here) || here === (e.shiftKey ? first : end) || (e.shiftKey && here === box)) { e.preventDefault(); (e.shiftKey ? end : first)?.focus(); }
  };
  document.addEventListener('keydown', keys, true);
  openModal(box, { onClose: () => { closed = true; turn++; watch?.disconnect(); document.removeEventListener('keydown', keys, true); onClose?.(); if (opener?.isConnected) opener.focus?.({ preventScroll: true }); } });
  if (!(kept.read && read({ headed: kept.headed, way: kept.way, focus: false, again: kept.roster }))) paintAll();
  requestAnimationFrame(() => (!state.roster && !matchMedia('(pointer: coarse)').matches ? input : box).focus({ preventScroll: true }));
  return closeModal;
}
