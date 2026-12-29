// 고치는 화면 안: 정렬. runtime.js 가 글자로 꺼내 틀 안에 넣는다. 함수 바깥의 것을 쓰지 않는다.
// 맞추고 펼치는 셈은 온바탕 편집기(src/model.js 의 alignBoxes, distributeBoxes)와 같다. tests/html-edit-arrange.test.mjs 가 둘을 견준다.
export function htmlEditArrange(kit) {
  /** 저마다 옮길 만큼. rects: 고른 것들의 네모, frame: 맞출 네모(하나만 골랐으면 놓인 장, 여럿이면 고른 것을 모두 감싼 네모) */
  const align = (rects, frame, kind) => rects.map((r) => [
    kind === 'left' ? frame.left - r.left : kind === 'right' ? frame.right - r.right : kind === 'center' ? (frame.left + frame.right - r.left - r.right) / 2 : 0,
    kind === 'top' ? frame.top - r.top : kind === 'bottom' ? frame.bottom - r.bottom : kind === 'middle' ? (frame.top + frame.bottom - r.top - r.bottom) / 2 : 0]);
  /** 가운데가 맨 앞과 맨 뒤인 것은 그대로 두고 사이의 빈칸을 같게 한다. */
  function spread(rects, across) {
    const [from, to] = across ? ['left', 'right'] : ['top', 'bottom'], out = rects.map(() => [0, 0]); if (rects.length < 3) return out;
    const order = rects.map((_, i) => i).sort((a, b) => rects[a][from] + rects[a][to] - rects[b][from] - rects[b][to]), size = (r) => r[to] - r[from];
    let at = rects[order[0]][from]; const gap = (rects[order.at(-1)][to] - at - rects.reduce((sum, r) => sum + size(r), 0)) / (rects.length - 1);
    for (const i of order) { out[i][across ? 0 : 1] = at - rects[i][from]; at += size(rects[i]) + gap; }
    return out;
  }
  const around = (rects) => ({ left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)), top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)) });
  /** 고른 글의 글자를 저마다의 크기에서 한 걸음 키우거나 줄인다. */
  const letters = (rate) => kit.land(kit.picked().filter(kit.hasText).map((n) => ({ id: kit.idOf(n), css: { 'font-size': `${Math.max(4, kit.round(parseFloat(getComputedStyle(n).fontSize) * rate))}px` } })));
  function arrange({ kind }) {
    if (!kit.editing()) return; kit.finish(); const nodes = kit.movers(); if (!nodes.length) return;
    if (kind === 'bigger') letters(1.1); else if (kind === 'smaller') letters(1 / 1.1);
    else if (kind === 'gap-x' || kind === 'gap-y') kit.carry(nodes, (rects) => spread(rects, kind === 'gap-x'));
    else kit.carry(nodes, (rects) => align(rects, nodes.length > 1 ? around(rects) : kit.room(nodes[0]), kind));
  }
  /** 하나를 적은 배율(%)로 키우거나 줄인다. 가운데가 움직였으면 제자리로 옮긴다. */
  function resize({ to }) {
    const node = kit.selected(); if (!kit.editing() || !node || !(to > 0)) return; kit.finish();
    const middle = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2], was = middle(node.getBoundingClientRect()), back = (r) => middle(r).map((v, i) => was[i] - v), more = { merge: `size${to}` };
    kit.land([{ id: kit.idOf(node), css: { ...kit.loose(node), scale: String(to / 100) } }], more);
    if (back(node.getBoundingClientRect()).some((v) => Math.abs(v) > 0.1)) kit.carry([node], ([r]) => [back(r)], more);
  }
  return { hear: { arrange, resize } };
}
