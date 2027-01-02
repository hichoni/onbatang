// 발표와 공유 화면에서 링크(go)가 눌리게 한다. 규칙은 go.js 에 있고, 이 파일은 화면의 일만 한다.
// 꾸미는 화면과 작은 그림에서는 부르지 않는다: 그곳에서는 링크가 눌리지 않는다.
import { goesToPage, goIndex, goName } from './go.js';

/**
 * 카드 안의 조각 가운데 지금 갈 수 있는 링크만 눌리게 한다(글쇠로는 Tab 으로 고르고 Enter).
 * place: { ids(보여 주는 장들의 이름표), at(지금 장), back(방금 보던 장의 차례, 없으면 -1), names([{ id, name }] 읽어 줄 이름) }
 */
export function liveLinks(card, place) {
  for (const node of card.querySelectorAll('.fi[data-go]')) {
    const go = node.dataset.go, page = goesToPage(go);
    if (page && goIndex(go, place.ids, place.at, place.back) < 0) continue;      // 지워졌거나 숨긴 장, 마지막 장의 '다음 장'
    const words = node.textContent.trim().slice(0, 60), where = goName(go, place.names);
    node.classList.add('go-live');
    node.tabIndex = 0;
    node.setAttribute('role', 'link');
    node.setAttribute('aria-label', words && words !== where ? `${words}, ${where}` : where);
    if (!page) node.title = where;
    for (const img of node.querySelectorAll('img')) img.draggable = false;
  }
  return card;
}
/** 누른 것이 눌리는 링크이면 그 조각, 아니면 null. 눌러서 여는 효과가 걸린 조각은 효과의 몫이다. e: 누른 일(자리를 안다) */
export const goNode = (target, e) => {
  const node = target?.closest?.('.fi.go-live');
  return node && !node.matches('[data-effect-trigger]') && !buried(node, e?.type === 'click' && e.detail ? e : null) ? node : null;
};

// ---------- 가려진 링크 ----------
const clear = new Map();                          // 그림의 주소 → 비치는 곳이 있는가
// 비치는 곳이 없는 그림인가. 다른 곳의 그림이라 속을 볼 수 없으면 이름으로 짐작한다(jpg 에는 비치는 곳이 없다).
function opaque(img) {
  if (!img?.complete || !img.naturalWidth) return false;
  const key = img.currentSrc || img.src;
  if (!clear.has(key)) {
    let see;
    try {
      const c = document.createElement('canvas'); c.width = c.height = 24;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 24, 24);
      see = g.getImageData(0, 0, 24, 24).data.some((v, i) => i % 4 === 3 && v < 250);
    } catch { see = !/\.jpe?g(?:[?#]|$)/i.test(key); }
    if (clear.size > 200) clear.clear();
    clear.set(key, see);
  }
  return !clear.get(key);
}
// 그 자리(화면의 x, y)가 이 조각의 색이나 그림으로 차 있는가
function solidAt(node, x, y) {
  if (node.style.visibility === 'hidden' || (node.style.opacity !== '' && Number(node.style.opacity) < 0.8)) return false;
  const skin = node.classList.contains('fi-shape') ? node : node.querySelector(':scope > .fi-back');
  if (skin) {
    if (skin.classList.contains('hollow')) return false;
    const parts = [...skin.querySelectorAll('path,circle,ellipse,rect,polygon')];
    return !skin.querySelector('svg') || parts.some((p) => { try { return p.isPointInFill(new DOMPoint(x, y).matrixTransform(p.getScreenCTM().inverse())); } catch { return false; } });
  }
  if (node.classList.contains('boxed')) return true;
  return node.classList.contains('fi-image') && opaque(node.matches('img') ? node : node.querySelector('img'));
}
/**
 * 위에 놓인 도형이나 그림이 이 조각을 통째로 가렸는가(가림판 아래의 링크). 가려져 보이지 않는 링크는 눌리지 않는다.
 * 조금이라도 드러나 있으면 눌린다: 링크를 건 카드 위에 사진이나 글을 얹은 것일 수 있다. at: 누른 자리({ clientX, clientY }, 없으면 가운데)
 */
export function buried(node, at) {
  const box = node.getBoundingClientRect(), x = at ? at.clientX : box.left + box.width / 2, y = at ? at.clientY : box.top + box.height / 2;
  for (let over = node.nextElementSibling; over; over = over.nextElementSibling) {
    if (!over.classList.contains('fi')) continue;
    const r = over.getBoundingClientRect();
    if (r.left <= box.left + 1 && r.right >= box.right - 1 && r.top <= box.top + 1 && r.bottom >= box.bottom - 1 && solidAt(over, x, y)) return true;
  }
  return false;
}

// ---------- 누른 뒤 ----------
/**
 * 링크를 누른 뒤를 살핀다.
 * - moved(e): 링크를 따라갔다 · again(e): 두 번 누르기의 둘째 누름인가(같은 자리를 바로 이어 누름. 그 누름은 버린다: 옮겨 간 장에서 한 번 더 눌린 것이 된다)
 * - left(): 주소를 새 창으로 열었다 · away(): 그 때문에 전체 화면이 풀린 것인가(한 번만 그렇다고 한다). 새 창이 뜨면 브라우저는 전체 화면을 바로 풀지만,
 *   그 사실은 이 화면으로 돌아와서야 알려 준다. 그래서 이 화면이 보이고 움직이는 동안만 3초를 센다: 가려져 있거나 컴퓨터가 바빠 멈춘 동안은 세지 않는다.
 */
export function watchGo() {
  let moved = -1e9, spot = null, left = 0, timer = 0;
  const now = () => performance.now();
  const tick = () => { if (!document.hidden) left--; if (left > 0) timer = setTimeout(tick, 250); };
  return {
    moved: (e) => { moved = now(); spot = e?.type === 'click' && e.detail ? [e.clientX, e.clientY] : null; },
    again: (e) => !!spot && now() - moved < 450 && Math.hypot(e.clientX - spot[0], e.clientY - spot[1]) < 40,
    left: () => { clearTimeout(timer); left = 12; timer = setTimeout(tick, 250); }, away: () => { const on = left > 0; left = 0; return on; },
    close: () => clearTimeout(timer),
  };
}
/** 주소를 연다: 웹 주소는 새 창으로, 메일과 전화는 그 앱으로. */
export function openAddress(go) {
  const a = document.createElement('a');
  a.href = go;
  if (/^https?:/i.test(go)) a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.append(a);
  try { a.click(); } finally { a.remove(); }
}
