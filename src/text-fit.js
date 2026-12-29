// 틀에서 온 큰 글(model.js 의 room)을 원래 자리의 줄 수와 높이 안에 들어가게 맞춘다. 짧게 고치면 원래 크기까지 다시 커진다.
// 화면 크기와 상관없이 같은 값이 나오도록 화면 밖의 같은 너비 카드에서 잰다.
import { itemView, paintCard } from './render.js';
import { autoSized, calmSize, cleanItem, smallText, widenSide } from './model.js';

const CARD_W = 960, SIZE_STEP = .97, NEXT_GAP = 6;
const roomFitted = (it) => it.t === 'text' && autoSized(it);
const WRAP_SURE = .99;              // 카드의 크기에 따라 글자 너비가 조금씩 다르게 떨어진다: 이만큼 좁거나 넓어도 맞아야 하고, 같은 곳에서 줄이 바뀌어야 화면과 내려받은 그림이 같다

// 글자가 실제로 놓인 줄들. 글줄의 네모는 글꼴마다 위아래 여백이 달라 글자 높이만큼만 본다.
function inkLines(node, size, from) {
  const range = document.createRange();
  range.selectNodeContents(node);
  return [...range.getClientRects()].filter((r) => r.width > 1).map((r) => {
    const mid = (r.top + r.bottom) / 2 - from.top, half = size * CARD_W / 100 * .46;
    return { l: r.left - from.left, r: r.right - from.left, t: mid - half, b: mid + half };
  });
}

// 원래 자리의 위아래로 똑같이 늘릴 수 있는 높이: 같은 세로줄에 놓인 것과 장의 끝, 글을 담은 상자의 변까지.
function spareTall(it, others, full, H) {
  const l = (it.x - it.w / 2) / 100 * CARD_W, r = l + it.w / 100 * CARD_W, top = it.y / 100 * H - full / 2, end = top + full;
  let left = Math.min(top, H - end);
  for (const b of others) {
    if (b.r <= l || b.l >= r) continue;
    if (b.b <= top + NEXT_GAP) left = Math.min(left, top - b.b);
    else if (b.t >= end - NEXT_GAP) left = Math.min(left, b.t - end);
    else if (b.t <= top && b.b >= end) left = Math.min(left, top - b.t, b.b - end);
  }
  return Math.max(0, left - NEXT_GAP) * 2;
}

const itemBox = (o, H, aspect, inset = 0) => {
  const h = Number.isFinite(o.h) ? o.h : o.w * aspect, k = .5 - inset;
  return { l: (o.x - o.w * k) / 100 * CARD_W, r: (o.x + o.w * k) / 100 * CARD_W, t: (o.y - h * k) / 100 * H, b: (o.y + h * k) / 100 * H };
};
const colorParts = (color) => [1, 3, 5].map((k) => parseInt(color.slice(k, k + 2), 16));
const nearColor = (a, b) => colorParts(a).every((v, k) => Math.abs(v - colorParts(b)[k]) < 60);
const fullPhoto = (o) => o.t === 'image' && o.op > 40 && o.w > 97 && o.h > 97;
const boxesCross = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

function fitRoom(card, items, i, aspect) {
  const { text, font = items[i].font, size: most, w: wide } = items[i].room, it = items[i].w === wide ? items[i] : widenSide(items[i], wide, aspect);
  const H = CARD_W / aspect, stop = Math.min(calmSize(aspect), most * .7), least = stop * .75;
  const flat = Math.abs(it.rot) < 8;          // 세워 놓은 글은 옆의 것이나 장의 끝과 견줄 수 없어 제 상자만 본다
  const node = itemView({ ...it, rot: 0 }), model = itemView({ ...it, rot: 0, runs: null, text, font });
  const words = flat ? items.filter((o, k) => k !== i && o.t === 'text').map((o) => [o, itemView(o)]) : [];
  card.replaceChildren(node, model, ...words.map(([, n]) => n));
  // 글꼴을 받기 전의 넓은 글자로 재도 틀이 정한 줄 수를 넘지 않게 한다
  Object.assign(model.style, { fontSize: `${most}cqw`, whiteSpace: 'pre' });
  const from = card.getBoundingClientRect(), full = model.getBoundingClientRect().height, own = inkLines(model, most, from);
  // 틀의 글이 틀의 글꼴로 차지하던 곳: 여기서 겹치는 것은 틀이 일부러 겹쳐 놓은 것이라 피하지 않는다
  const home = { l: Math.min(...own.map((a) => a.l)), r: Math.max(...own.map((a) => a.r)), t: Math.min(...own.map((a) => a.t)), b: Math.max(...own.map((a) => a.b)) };
  const hits = (a, b) => a.l < b.r + NEXT_GAP && a.r > b.l - NEXT_GAP && a.t < b.b && a.b > b.t
    && !own.some((o) => Math.max(a.l, b.l - NEXT_GAP) >= o.l - 1 && Math.min(a.r, b.r + NEXT_GAP) <= o.r + 1 && Math.max(a.t, b.t) >= o.t - 1 && Math.min(a.b, b.b) <= o.b + 1);
  const inks = words.map(([o, n]) => inkLines(n, o.size, from)).flat();
  // 글을 가리는 것: 글보다 앞에 놓인 그림과 도형(그림은 가장자리가 비어 있기 쉬워 조금 안쪽부터 본다), 뒤에 있어도 글과 색이 비슷한 도형.
  // 틀의 글과 이미 겹친 비슷한 색은 그 위에 다른 바탕이 덮여 보이지 않는 것이다.
  const things = !flat ? [] : items.flatMap((o, k) => {
    if (k === i || o.op <= 40 || o.hollow || fullPhoto(o) || ['text', 'link'].includes(o.t)) return [];
    const box = itemBox(o, H, aspect, .06);
    return k > i || (o.t === 'shape' && nearColor(o.color, it.color) && !own.some((a) => boxesCross(a, box))) ? [box] : [];
  });
  // 장을 덮는 그림은 어디가 비어 있는지 알 수 없다. 틀의 글이 줄마다 쓰던 곳의 바깥을 막아 두고 먼저 찾는다.
  const side = CARD_W * .02, far = { l: -CARD_W, r: CARD_W * 2, t: -H, b: H * 2 }, beyond = flat && items.some(fullPhoto) ? [{ ...far, b: home.t - side }, { ...far, t: home.b + side }, ...own.flatMap((a, n) => {
    const line = { ...far, t: n ? (own[n - 1].b + a.t) / 2 : 0, b: own[n + 1] ? (a.b + own[n + 1].t) / 2 : H };
    return [{ ...line, l: a.r + side }, { ...line, r: a.l - side }];
  })] : [];
  let single = false;                         // 한 줄로만 놓는다
  node.style.whiteSpace = 'pre-line';         // 줄 끝의 빈칸은 세지 않는다
  // 이 너비로 놓으면 높이 tall 안에 들고 제 상자와 장을 벗어나지 않으며 avoid 와 겹치지 않는가. 맞으면 줄마다의 너비, 아니면 null
  const fits = (w, size, tall, avoid) => {
    const l = (it.align === 'l' ? it.x - it.w / 2 : it.align === 'r' ? it.x + it.w / 2 - w : it.x - w / 2) / 100 * CARD_W, r = l + w / 100 * CARD_W + .5;
    Object.assign(node.style, { width: `${w}%`, left: `${l}px`, transform: 'translateY(-50%)', fontSize: `${size}cqw` });
    if (node.getBoundingClientRect().height > tall + 1) return null;
    const mine = inkLines(node, size, from);
    if (single && mine.some((a) => a.t > mine[0].t + 1)) return null;
    const ok = mine.every((a) => a.r <= r && (!flat || (a.r <= Math.max(CARD_W - NEXT_GAP, home.r + 1) && a.t >= Math.min(NEXT_GAP, home.t - 1) && a.b <= Math.max(H - NEXT_GAP, home.b + 1)))) && !mine.some((a) => avoid.some((b) => hits(a, b)));
    return ok ? mine.map((a) => Math.round(a.r - a.l)).join() : null;
  };
  // max 부터 min 까지 가운데 맞는 가장 큰 크기. 없으면 0. cut: 긴 낱말을 나눠도 된다.
  const find = (w, max, min, tall, avoid, cut) => {
    const least = Math.min(w, Math.max(w * WRAP_SURE, w === wide ? (home.r - home.l) / CARD_W * 100 : 0));
    node.style.overflowWrap = cut ? 'anywhere' : 'normal';
    let near = 0;       // 맞지만 카드의 크기에 따라 줄이 달리 바뀔 수 있는 크기: 조금만 더 줄여서 나아지지 않으면 이대로 쓴다
    for (let size = max; size >= near * .9; size = Math.max(min, size * SIZE_STEP)) {
      const tight = fits(least, size, tall, avoid), loose = tight === null ? null : fits(w / WRAP_SURE, size, tall, avoid);
      if (loose !== null && tight === loose) return size;
      if (loose !== null) near ||= size;
      if (size <= min) break;
    }
    return near;
  };
  // 옆의 것이나 장의 끝에 닿으면 그 앞까지만 쓰는 너비도 견준다
  const widths = (avoid) => {
    const l = (it.x - wide / 2) / 100 * CARD_W, r = (it.x + wide / 2) / 100 * CARD_W, mid = it.x / 100 * CARD_W, y = it.y / 100 * H;
    const cuts = [{ l: CARD_W, r: 0, t: 0, b: H }, ...avoid].filter((b) => b.t < y + full / 2 && b.b > y - full / 2)
      .map((b) => (it.align === 'l' ? b.l - NEXT_GAP - l : it.align === 'r' ? r - b.r - NEXT_GAP : 2 * (Math.max(b.l - mid, mid - b.r) - NEXT_GAP)) / CARD_W * 100);
    return [wide, ...new Set(cuts.map((w) => Math.floor(w * 10) / 10).filter((w) => w >= 15 && w < wide))];
  };
  let size = 0, w = wide;
  const search = (max, min, tall, avoid, cut) => {
    // 더 좁은 너비는 글자가 조금이라도 더 커질 때만 쓴다
    for (const next of widths(avoid)) { const got = find(next, max, Math.max(min, size * 1.05), tall, avoid, cut); if (got) { size = got; w = next; } if (size === max) break; }
    return size;
  };
  let tall = 0;
  const place = (avoid) => {
    size = 0; w = wide;
    if (search(most, stop, full, avoid, false)) return true;
    tall ||= full + spareTall(it, [...inks, ...items.filter((o, k) => k !== i && o.t !== 'text' && o.t !== 'link').map((o) => itemBox(o, H, aspect))], full, H);
    return !!search(stop, least, tall, avoid, true);
  };
  // 한 줄이던 자리에 두 줄을 놓으면 앞에 놓인 그림에 아랫줄이 묻힌다
  single = own.length < 2;
  const near = beyond.length && place([...inks, ...things, ...beyond]) ? { size, w } : null;
  single = false;
  if (near?.size !== most) (flat ? [[...inks, ...things], inks, []] : [[]]).some(place);
  // 그림을 비키느라 글자가 너무 작아지면 비키지 않는다. 다만 장을 덮는 그림이 글 앞에 있으면 글자가 가려지므로, 제목으로 읽을 만한 크기만 되어도 비킨다.
  const veiled = items.some((o, k) => k > i && fullPhoto(o));
  if (near && (near.size >= size * .6 || (veiled && near.size >= stop * 1.4))) ({ size, w } = near);
  size ||= least;
  if (size < most) size = Math.floor(size * 1000) / 1000;
  if (size === items[i].size && w === items[i].w) return items[i];
  const next = cleanItem(smallText({ ...(w === wide ? it : widenSide(it, w, aspect)), size }), { keepSpaces: true });
  Object.assign(next.room, { nowSize: next.size, nowW: next.w });
  return next;
}

/** 자리가 적힌 글의 크기를 맞춘 새 목록. 바뀐 것이 없으면 받은 목록 그대로. only: 맞출 글을 고른다. */
export function fitRooms(items, aspect, only = () => true) {
  if (typeof document === 'undefined' || !document.body || !items.some((it) => roomFitted(it) && only(it))) return items;
  const card = paintCard(document.createElement('div'), 'paper');
  card.className = 'fe-card';
  card.style.cssText = `position:fixed;left:-20000px;top:0;width:${CARD_W}px;height:${CARD_W / aspect}px;visibility:hidden;pointer-events:none;`;
  card.style.setProperty('--fe-ratio', String(aspect));
  document.body.append(card);
  let out = items;
  try {
    items.forEach((it, i) => {
      if (!roomFitted(it) || !only(it)) return;
      const next = fitRoom(card, out, i, aspect);
      if (next === it) return;
      if (out === items) out = items.slice();
      out[i] = next;
    });
    return out;
  } finally { card.remove(); }
}
