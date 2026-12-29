// 여러 개 고르기와 정렬. 바깥 화면(위 막대, 오른쪽 칸)에 초점이 있을 때 누른 글쇠도 고른 것에 쓴다.
import { el } from '../ui.js';
import { icon } from '../../src/icons.js';

const ALIGN = [['left', '왼쪽', 'pageL', '왼쪽 맞춤'], ['center', '가운데', 'pageC', '가로 가운데 맞춤'], ['right', '오른쪽', 'pageR', '오른쪽 맞춤'], ['top', '위', 'pageT', '위쪽 맞춤'], ['middle', '중간', 'pageM', '세로 중간 맞춤'], ['bottom', '아래', 'pageB', '아래쪽 맞춤']];
const GAPS = [['gap-x', '가로 간격', 'distH', '가로 간격 같게'], ['gap-y', '세로 간격', 'distV', '세로 간격 같게']];
const KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Backspace', 'Escape', 'Enter']);

/** 오른쪽 칸의 맞춤 단추들. 하나만 골랐으면 놓인 장에, 여럿이면 서로에게 맞춘다. */
export function arrangeGroup({ tell, group }, many) {
  const all = many.length > 1, few = many.length < 3;
  const tile = ([kind, text, pic, title], disabled = false) => el('button', { type: 'button', class: 'btn', title, 'aria-label': title, disabled, onClick: () => tell('arrange', { kind }) }, icon(pic), text);
  return group(all ? '서로 맞추기' : '자리 맞추기', el('div', { class: 'cv-hx-tiles' }, ...ALIGN.map((v) => tile(v))),
    all ? el('div', { class: 'cv-hx-tiles two' }, ...GAPS.map((v) => tile(v, few))) : null, all && few ? el('p', { class: 'muted', text: '간격을 같게 하려면 셋 이상 골라 주세요.' }) : null);
}

export function arrangeTool(app) {
  function keys(e) {
    const at = e.target, mod = e.ctrlKey || e.metaKey, key = mod ? app.letter(e) : e.key;
    if (!app.editing() || app.typing() || e.altKey || e.isComposing || (at !== document.body && !at.closest?.('.cv-hx')) || (!mod && (app.foot.contains(at) || at.closest?.('.cv-hx-shapes,[aria-expanded=true]'))) || at.closest?.('input:not([type=color]),textarea,select')) return false;
    if (mod ? e.shiftKey || (key !== 'a' && key !== 'd') : !KEYS.has(key)) return false;
    if (key === 'Enter' && at.closest?.('button,a,summary,input')) return false;
    // 고른 것이 없을 때는 모두 고르기와, 옆 화살표로 장 넘기기만 한다.
    if (!app.info() && !mod && !(app.deck() && /^Arrow(Left|Right)$/.test(key))) return false;
    app.tell('key', { key, shift: e.shiftKey, mod }); if (key === 'Enter') app.focus();
    return true;
  }
  const overview = () => (app.editing() ? [app.group('여러 개를 함께 고치기', el('p', { text: 'Shift를 누른 채 하나씩 누르거나, 빈 곳에서 끌어 네모로 감싸 보세요.' }), el('div', { class: 'cv-hx-row' }, app.button('보이는 것 모두 고르기', () => app.tell('all'))))] : []);
  return { keys, overview, hear: {
    'too-many': () => app.toast('한 번에 100개까지 복제할 수 있어요.'),
    whole: () => app.toast('장은 통째로 복사하거나 복제할 수 없어요. 장 안의 글이나 그림을 골라 주세요.', 4000),
    copied: () => app.toast('맨 끝에 하나 더 넣고 그 자리로 옮겨 왔어요.', 4000),
  } };
}
