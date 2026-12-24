// 영상에 담는 "증발과 응결"(water-phase.js). 발표 화면의 움직임을 보이지 않는 카드에서 한 번 틀어 걸음마다 읽어 두고,
// 영상의 프레임은 읽어 둔 값으로 그린다. 움직임은 water-phase.js 한 곳에만 적혀 있어 발표와 영상이 어긋나지 않는다.
import { waterParts, playWaterPhase, WATER_TIME } from './water-phase.js';

const STEPS = 192;               // 물 알갱이의 키프레임(48걸음)마다 네 번: 그 사이는 곧게 이어진다
const lerp = (a, b, k) => a + (b - a) * k;

/**
 * card: 그 디자인을 그린 카드(문서에 붙어 있고 크기가 정해진 것) · items: 그 디자인의 요소들
 * 돌려주는 것: { views: Map(요소 번호 → 물빛을 입힌 그 요소의 DOM. 칸 그림을 그릴 때 쓴다),
 *   draw: Map(요소 번호 → (ctx, L(칸), ms(움직임이 시작된 뒤 지난 시간)) => void) }. 움직일 것이 없으면 null.
 */
export function filmWater(card, items) {
  const parts = waterParts(items), nodes = [...card.children];
  const run = parts && playWaterPhase(card, nodes, items, parts, 0);
  if (!run) return null;
  try {
    const gas = items.indexOf(parts.gas), views = new Map(), draw = new Map(), tracks = [];
    nodes.forEach((node, i) => {
      const targets = node.querySelectorAll('svg, svg *');
      const anims = [...targets].flatMap((target) => target.getAnimations().map((anim) => ({ target, anim, rows: [] })));
      if (!anims.length) return;
      tracks.push(...anims);
      if (i !== gas) views.set(i, node.cloneNode(true));
      draw.set(i, i === gas ? dots(node, items[i], anims) : piece(node, anims[0]));
    });
    for (const { anim } of tracks) anim.pause();
    for (let step = 0; step <= STEPS; step++) {
      for (const { anim } of tracks) anim.currentTime = (WATER_TIME * step) / STEPS;
      for (const { target, rows } of tracks) {
        const now = getComputedStyle(target), m = new DOMMatrixReadOnly(now.transform);
        const ink = now.fill.match(/[\d.]+/g)?.map(Number) || [];
        rows.push([m.a, m.d, m.e, m.f, Number(now.opacity), ink[0] || 0, ink[1] || 0, ink[2] || 0]);
      }
    }
    return { views, draw };
  } finally {
    run.stop(false);
  }
}
// 그 순간의 값: [가로 배율, 세로 배율, 옮긴 가로, 옮긴 세로, 진하기, 빨강, 초록, 파랑]
function at(rows, ms) {
  const f = Math.min(1, Math.max(0, ms / WATER_TIME)) * STEPS, k = Math.min(STEPS - 1, Math.floor(f));
  return rows[k].map((v, n) => lerp(v, rows[k + 1][n], f - k));
}
// 요소의 제 방향(기울기 · 뒤집기)으로 좌표를 돌려 놓는다. 가운데 점이 0, 0 이다.
function turn(ctx, L) {
  ctx.translate(L.cx, L.cy);
  ctx.rotate((L.rot * Math.PI) / 180);
  ctx.scale(L.fx ? -1 : 1, L.fy ? -1 : 1);
}
// 웅덩이 · 물방울 · 구름 · 화살표: 그려 둔 칸을 그 요소 안의 붙드는 점(transform-origin)에서 늘이고 줄인다.
function piece(node, { target, rows }) {
  const style = getComputedStyle(target), [ox, oy] = style.transformOrigin.split(' ').map(parseFloat);
  const x = ox - parseFloat(style.width) / 2, y = oy - parseFloat(style.height) / 2;
  return (ctx, L, ms) => {
    const [kx, ky, , , o] = at(rows, ms);
    if (o <= 0.001 || kx < 0.001 || ky < 0.001) return;
    ctx.save();
    ctx.globalAlpha *= o;
    turn(ctx, L);
    ctx.translate(x, y); ctx.scale(kx, ky); ctx.translate(-x, -y);
    ctx.scale(L.fx ? -1 : 1, L.fy ? -1 : 1);
    ctx.rotate((-L.rot * Math.PI) / 180);
    ctx.translate(-L.cx, -L.cy);
    ctx.drawImage(L.img, L.sx, L.sy, L.w, L.h, L.ox, L.oy, L.w, L.h);
    ctx.restore();
  };
}
// 물 알갱이(점무늬의 동그라미들): 칸 그림 대신 프레임마다 동그라미를 그린다(점무늬에는 테두리를 두르지 않는다).
function dots(node, item, anims) {
  const svg = node.querySelector('svg'), box = svg.viewBox.baseVal, size = getComputedStyle(svg);
  const sx = parseFloat(size.width) / box.width, sy = parseFloat(size.height) / box.height;
  const marks = anims.map(({ target, rows }) => ({ x: target.cx.baseVal.value, y: target.cy.baseVal.value, r: target.r.baseVal.value, rows }));
  return (ctx, L, ms) => {
    ctx.save();
    ctx.globalAlpha *= (item.op ?? 100) / 100;
    turn(ctx, L);
    const alpha = ctx.globalAlpha;
    for (const { x, y, r, rows } of marks) {
      const [k, , dx, dy, o, red, green, blue] = at(rows, ms);
      if (o <= 0.001) continue;
      ctx.globalAlpha = alpha * o;
      ctx.beginPath();
      ctx.ellipse((x + dx - box.width / 2) * sx, (y + dy - box.height / 2) * sy, r * k * sx, r * k * sy, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
      ctx.fill();
    }
    ctx.restore();
  };
}
