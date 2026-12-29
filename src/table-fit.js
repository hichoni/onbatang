// 화면에 열려 있지 않은 장의 표도 글에 맞춰 키운다: 화면 밖의 카드에 놓고 줄마다의 높이를 잰다(찾아 바꾸기 뒤).
import { calmSize, cleanItem, sizeRange, unfitted } from './model.js';
import { itemView, paintCard } from './render.js';
import { rowHeights, withHeights } from './table.js';

const W = 960;
/** 글이 줄보다 길어진 표의 높이를 늘린 새 목록(위쪽 변은 그 자리). 바뀐 것이 없으면 받은 목록 그대로. only: 잴 표를 고른다. */
export function growTables(items, aspect, only = () => true) {
  if (typeof document === 'undefined' || !document.body || !items.some((it) => it?.t === 'table' && only(it))) return items;
  const card = paintCard(document.createElement('div'), 'paper');
  card.className = 'fe-card';
  card.style.cssText = `position:fixed;left:-20000px;top:0;width:${W}px;height:${W / aspect}px;visibility:hidden;pointer-events:none;`;
  card.style.setProperty('--fe-ratio', String(aspect));
  document.body.append(card);
  let changed = false;
  try {
    const out = items.map((it) => {
      if (it?.t !== 'table' || !only(it)) return it;
      const node = itemView({ ...it, rot: 0 });
      card.replaceChildren(node);
      const want = rowHeights(it), got = [...node.querySelectorAll('tr')].map((tr) => tr.getBoundingClientRect().height / (W / aspect) * 100);
      if (got.length !== want.length || !got.some((h, i) => h > want[i] + 0.05)) return it;
      changed = true;
      const next = withHeights(it, want.map((h, i) => Math.max(h, got[i]))), d = (next.h - it.h) / 2, a = (it.rot || 0) * Math.PI / 180;
      return { ...next, x: it.x - Math.sin(a) * d / aspect, y: it.y + Math.cos(a) * d };
    });
    return changed ? out : items;
  } finally { card.remove(); }
}
/** 표의 아래쪽 변(장 높이의 %) */
export const tableLow = (item) => item.y + item.h / 2;
/**
 * 줄이나 칸의 수를 바꾼 표: 장을 넘치면 글자와 줄 높이를 함께 줄이고, 다시 자리가 나면 처음 크기까지 키운다. 위쪽 변은 그 자리다.
 * end: 여기까지 내려와도 된다(장 높이의 %). grow(표): 글이 들어가게 줄 높이를 늘리는 함수.
 */
export function tableInPage(item, end, grow) {
  const { room, ...own } = unfitted(item), most = own.size, least = Math.min(most, Math.max(sizeRange(item).min, calmSize() * .4));
  if (most === item.size && tableLow(item) <= end) return own;
  for (let size = most; ; size = Math.max(least, size * .97)) {
    const h = own.h * size / most, next = cleanItem(grow(cleanItem({ ...own, size, h, y: own.y + (h - own.h) / 2 }, { keepSpaces: true })), { keepSpaces: true });
    if (tableLow(next) <= end || size <= least) return size < most ? { ...next, room: { size: most, w: next.w, nowSize: next.size, nowW: next.w } } : next;
  }
}
/** 고친 표를 다른 모양의 장에 놓았을 때: 글이 들어가게 줄을 늘리고, 장을 넘치면 장 안에 들게 줄인다. */
export function fitTables(items, aspect, only) {
  const grow = (it) => growTables([it], aspect)[0];
  return items.map((it) => (it.t !== 'table' || !only(it) ? it : it.rot ? grow(it) : tableInPage(grow(it), Math.max(97, Math.min(100, tableLow(it))), grow)));
}
/** 표 조각이 실제로 차지하는 높이(px): 줄이 테두리보다 길면 넘친 만큼. 가운데를 기준으로 놓이는 곳에 맞춰 위아래로 같게 잡는다. */
export function tableNodeHeight(node) {
  const inside = node.firstElementChild?.offsetHeight || 0;
  return Math.max(node.offsetHeight, 2 * inside - node.offsetHeight);
}
