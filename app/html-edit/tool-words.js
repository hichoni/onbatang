// 낱말과 글꼴 한 번에 바꾸기: 아무것도 고르지 않았을 때 오른쪽 칸에 보인다. 낱말의 셈은 words.js, 틀 안에서 하는 일은 in-words.js 가 맡는다.
import { el } from '../ui.js';
import { HTML_TEXT_FONTS, embeddedHtmlFont } from '../html-text-fonts.js';
import { findWords, fontAs, replaceWords } from './words.js';

const LIST_MAX = 60;
// 컴퓨터가 알아서 고르는 글꼴의 이름. 같은 이름의 글꼴을 넣어도 바뀌지 않거나 기기마다 다르게 보인다.
const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[\w-]+|math|emoji|fangsong|initial|-apple-system|BlinkMacSystemFont)$/i, ODD_NAME = /["'\\{}<>;\x00-\x1f]/;

export function wordsTool(app) {
  const { source, edits, commit, tell, toast, button, field, group } = app;

  // ---------- 낱말 ----------
  let found = null, seenAt = null, told = null, waiting = 0, wanted = false; const off = new Set();
  const input = (label, placeholder, onInput) => el('input', { type: 'text', 'aria-label': label, placeholder, maxlength: 200, autocomplete: 'off', spellcheck: 'false', onInput });
  const word = input('찾을 말', '예: 우리 학교', () => { off.clear(); clearTimeout(waiting); waiting = setTimeout(search, 200); });
  const other = input('바꿀 말', '비워 두면 지워요', () => draw());
  const said = el('p', { role: 'status' }), cannot = el('p', { class: 'muted' }), places = el('ul', { class: 'cv-hx-places' }), go = button('모두 바꾸기', replace);
  const box = group('낱말 바꾸기', field('찾을 말', word), field('바꿀 말', other), said, cannot, go, places); box.classList.add('cv-hx-words');
  const chosen = () => (found?.places || []).filter((p) => !off.has(p.id));
  const stuck = ({ broken, code, long = 0 }) => [broken && `글이 중간에 나뉜 곳 ${broken}`, code && `발표 스크립트 안의 말 ${code}`, long && `글이 너무 긴 곳 ${long}`].filter(Boolean).join(', ');
  function search() { clearTimeout(waiting); found = word.value.trim() ? findWords(source, word.value, edits()) : null; seenAt = edits(); if (found) told = null; draw(true); }
  function row(p) {
    const at = p.words.indexOf(word.value.trim().replace(/\s+/g, ' ')), end = at + word.value.trim().replace(/\s+/g, ' ').length;
    const check = el('input', { type: 'checkbox', checked: !off.has(p.id), 'aria-label': `바꾸기: ${p.words}`, onChange: (e) => { if (e.target.checked) off.delete(p.id); else off.add(p.id); draw(); } });
    return el('li', {}, check, el('button', { type: 'button', title: '이 글이 있는 자리로 가요', onClick: () => tell('spot', { id: p.id }) }, at < 0 ? p.words : [p.words.slice(0, at), el('mark', { text: p.words.slice(at, end) }), p.words.slice(end)], p.count > 1 ? el('small', { text: ` ${p.count}번` }) : null));
  }
  /** list: 찾은 곳 목록까지 새로 그릴지 */
  function draw(list = false) {
    const all = found?.places || [], picked = chosen(), sum = all.reduce((n, p) => n + p.count, 0), left = stuck(found || told || {});
    said.textContent = told ? told.text : !found ? '' : all.length ? `${all.length}곳에서 ${sum > all.length ? `${sum}번 ` : ''}찾았어요. 글을 누르면 그 자리로 가요.` : left ? '화면의 글에서는 찾지 못했어요.' : '찾는 말이 없어요. 띄어쓰기와 대문자, 소문자까지 같게 적어 주세요.';
    cannot.textContent = left && `바꾸지 못하는 것: ${left}`; said.hidden = !said.textContent; cannot.hidden = !left;
    const act = other.value.trim() ? '바꾸기' : '지우기'; go.classList.toggle('btn-primary', act === '바꾸기'); go.textContent = picked.length < all.length ? `고른 ${picked.length}곳 ${act}` : `모두 ${act}`;
    if (go.hidden && all.length && box.contains(document.activeElement)) setTimeout(() => box.scrollIntoView({ block: 'start' }));      // 찾은 곳과 단추가 아래로 숨지 않게
    go.hidden = !all.length; go.disabled = !picked.length || other.value.trim() === word.value.trim();
    if (list) places.replaceChildren(...all.slice(0, LIST_MAX).map(row), ...(all.length > LIST_MAX ? [el('li', { class: 'muted', text: `그 밖에 ${all.length - LIST_MAX}곳도 함께 바꿔요.` })] : []));
  }
  function replace() {
    search(); const picked = chosen(); if (go.hidden || go.disabled) return;
    const gone = !other.value.trim(), r = replaceWords(source, word.value, other.value.trim(), edits(), picked.map((p) => p.id)), done = picked.length - r.skipped.length;
    told = { text: done ? `${done}곳을 ${gone ? '지웠어요' : '바꿨어요'}. 실행 취소를 누르면 한 번에 돌아와요.` : '바꾸지 못했어요.', broken: found.broken, code: found.code, long: r.skipped.length };
    word.value = other.value = ''; found = null; off.clear(); draw(true);
    if (box.contains(document.activeElement)) document.activeElement.blur();      // 칸에 커서가 있으면 Ctrl+Z 가 그 칸의 글을 되돌린다
    seenAt = r.edits; commit(r.edits);
  }
  /** 고른 것을 놓고 찾을 말 칸으로 간다. */
  function open() { if (app.info()) { wanted = true; tell('apply', { edits: edits(), select: null }); return; } wanted = false; word.focus(); word.select(); }
  function keys(e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && app.letter(e) === 'f' && app.editing()) { open(); return true; }
    if (![word, other].includes(e.target) || e.isComposing) return false;
    if (e.key === 'Escape') { e.target.blur(); return true; }
    if (e.key !== 'Enter') return false;
    if (e.target === word) { search(); other.focus(); } else if (other.value.trim()) replace();
    return true;
  }

  // ---------- 글꼴 ----------
  let used = [], askedAt = null, asking = 0, request = ''; const worn = new Map(), faces = el('div', { class: 'cv-hx-group cv-hx-faces' });
  const fontOf = (id) => HTML_TEXT_FONTS.find((f) => f.id === id), swaps = (list = edits()) => list.find((e) => e.id === 'all-fonts')?.fonts || {};
  const ask = () => { clearTimeout(asking); askedAt = edits(); asking = setTimeout(() => { if (!app.closed()) tell('survey', { request: request = crypto.randomUUID() }); }, 300); };
  async function load(font) { if (!app.fonts.has(font.family)) app.fonts.set(font.family, await embeddedHtmlFont(font.id)); return app.fonts.get(font.family); }
  /** 틀 안의 글꼴을 목록과 같게 맞춘다. 실행 취소와 되돌리기, 다시 연 파일에서도 여기를 지난다. */
  function sync() {
    const want = swaps();
    for (const name of [...worn.keys()]) if (!want[name]) { worn.delete(name); tell('font', { id: '', as: name, css: '' }); }
    for (const [name, id] of Object.entries(want)) {
      if (worn.get(name) === id) continue; worn.set(name, id);
      load(fontOf(id)).then((css) => { if (!app.closed() && worn.get(name) === id) tell('font', { id, as: name, css: fontAs(css, name) }); }).catch(() => { worn.delete(name); toast('글꼴을 불러오지 못했어요. 글꼴을 다시 골라 주세요.'); });
    }
  }
  /** 되살리자마자 저장해도 바꾼 글꼴이 파일에 들어가게 마저 불러온다. 연 파일에 들어 있던 글꼴은 불러오지 못해도 그것을 다시 쓴다(source.js). */
  const before = () => Promise.all(Object.entries(swaps()).map(([name, id]) => load(fontOf(id)).catch(() => { if (swaps(source.edits)[name] !== id) throw Error('바꾼 글꼴을 불러오지 못해 저장을 멈췄어요. 인터넷이 되는지 보고 다시 저장해 주세요.'); })));
  async function swap(name, id) {
    const font = fontOf(id); if (font) try { await load(font); } catch { toast('글꼴을 불러오지 못했어요. 다시 골라 주세요.'); app.repaint(); return; }
    const { [name]: old, ...rest } = swaps(), next = font ? { ...rest, [name]: id } : rest;
    commit(Object.keys(next).length ? app.put(edits(), 'all-fonts', null, {}, { fonts: next }) : edits().filter((e) => e.id !== 'all-fonts'));
  }
  function drawFaces() {
    const now = swaps(), names = [...new Set([...used.map((f) => f.name), ...Object.keys(now)])], fixed = (name) => GENERIC.test(name) || ODD_NAME.test(name), count = (name) => used.find((f) => f.name === name)?.count;
    const title = (name) => `${HTML_TEXT_FONTS.find((f) => f.family === name)?.name || (name === 'initial' ? '기기 기본 글꼴' : name)}${count(name) ? ` (글 ${count(name)}곳)` : ''}`, size = Object.values(now).reduce((n, id) => n + (app.fonts.get(fontOf(id).family)?.length || 0), 0) / 1048576;
    const key = JSON.stringify([used, now, size]); if (faces.dataset.key === key) return; faces.dataset.key = key;
    const can = names.filter((name) => !fixed(name)), rest = names.filter(fixed);
    faces.replaceChildren(el('h3', { text: '글꼴 바꾸기' }), can.length ? el('p', { class: 'muted', text: '글꼴을 고르면 그 글꼴로 쓴 글이 모든 장에서 함께 바뀌어요.' }) : '',
      ...can.map((name) => field(title(name), el('select', { 'aria-label': `글꼴 바꾸기: ${title(name)}`, onChange: (e) => swap(name, e.target.value) }, el('option', { value: '', text: '원래 글꼴', selected: !now[name] }), ...HTML_TEXT_FONTS.filter((f) => f.family !== name).map((f) => el('option', { value: f.id, text: f.name, selected: f.id === now[name] }))))),
      size ? el('p', { class: 'muted', text: `바꾼 글꼴이 함께 들어가 저장한 파일이 ${Math.max(0.1, size).toFixed(1)}MB쯤 커져요.` }) : '',
      rest.length ? el('p', { class: 'muted', text: `한 번에 바꿀 수 없는 글꼴: ${rest.map(title).join(', ')}. 이 글은 하나씩 골라 바꿔 주세요.` }) : '');
  }
  app.onChange(sync);

  function overview() {
    if (!app.editing()) return [];
    if (seenAt !== edits()) { if (told) { told = null; draw(); } if (found) search(); }
    if (askedAt !== edits()) ask();
    // 칸을 새로 그려도 누르던 곳에 그대로 있게 한다.
    const active = document.activeElement; if (box.contains(active) || faces.contains(active)) queueMicrotask(() => { if (active.isConnected) active.focus({ preventScroll: true }); });
    drawFaces(); return [box, ...(used.length || Object.keys(swaps()).length ? [faces] : [])];
  }
  draw(true);
  return {
    overview, keys, before, hear: {
      ready: () => { worn.clear(); sync(); ask(); }, deck: ask, find: () => { if (app.editing()) open(); },
      selected: () => { if (wanted && !app.info()) open(); },
      spotted: (m) => { if (m.ok !== true) toast('이 글이 있는 장으로 바로 갈 수 없어요. 장을 넘기며 찾아 주세요.', 4000); },
      surveyed: (m) => {
        if (m.request !== request || !Array.isArray(m.fonts)) return;
        const next = m.fonts.slice(0, 20).filter((f) => typeof f?.name === 'string' && f.name.trim() && Number.isInteger(f.count) && f.count > 0).map((f) => ({ name: f.name.slice(0, 80), count: f.count }));
        if (JSON.stringify(next) !== JSON.stringify(used)) { used = next; app.repaint(); }
      },
    },
  };
}
