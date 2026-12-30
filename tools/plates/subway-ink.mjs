// '우리 학교 노선도' 벌의 평면 그림: 표지에서 모였다 흩어지는 다섯 선, 한 해 노선도, 빈 노선(우리 반선).
// 선은 가로, 세로, 45도로만 가고 꺾이는 곳은 둥글다. 나란히 꺾이는 선은 가운데가 같은 원을 따라 돌아서 사이가 늘 같다.
export const C = { blue: '#0B5FA5', purple: '#7B4FA3', green: '#12823B', orange: '#F47A20', ink: '#1B1F24', water: '#DCEBF3', white: '#FFFFFF' };
const TURN = Math.tan(Math.PI / 8);

/** 점들을 둥근 모서리로 잇는 길. r 은 수 하나 또는 꺾이는 곳마다의 반지름 */
function way(ctx, pts, r) {
  ctx.beginPath(); ctx.moveTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++) ctx.arcTo(...pts[i], ...pts[i + 1], Array.isArray(r) ? r[i - 1] : r);
  ctx.lineTo(...pts.at(-1));
}
/** 노선 하나. 줄무늬 선(stripe)은 먹색 위에 흰 토막을 놓는다 */
function line(ctx, pts, r, width, color, { stripe = false, shift = 0 } = {}) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.setLineDash([]);
  way(ctx, pts, r); ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
  if (!stripe) return;
  ctx.setLineDash([width * 1.15, width * 1.15]); ctx.lineDashOffset = shift; way(ctx, pts, r); ctx.lineWidth = width * 0.6; ctx.strokeStyle = C.white; ctx.stroke(); ctx.setLineDash([]);
}
/** 역: 흰 동그라미에 먹색 테두리 */
function stop(ctx, x, y, d, edge = d * 0.2) { ctx.beginPath(); ctx.arc(x, y, (d - edge) / 2, 0, 7); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = edge; ctx.strokeStyle = C.ink; ctx.stroke(); }
/** 환승역: 여러 선에 걸친 둥근 네모 */
function change(ctx, x, y, w, h, edge) { ctx.beginPath(); ctx.roundRect(x + edge / 2, y + edge / 2, w - edge, h - edge, (Math.min(w, h) - edge) / 2); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = edge; ctx.strokeStyle = C.ink; ctx.stroke(); }

// ---------- 표지: 아래쪽 56.25 가 가로 화면의 그림이고, 긴 화면에서는 선이 위로 곧게 이어진다 ----------
const ORDER = [C.blue, C.purple, C.green, C.orange, C.ink];
function cover(ctx, w, h) {
  const k = w / 100, H = h / k; ctx.scale(k, k);
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, 100, H); ctx.translate(0, H - 56.25);
  const T = 4.3, p = 5, x0 = 72.5, R0 = 7, yS = 14, top = -H;
  line(ctx, [[-10, 45.6], [44, 45.6], [74, 75.6]], 14, 12, C.water);
  const bend = (i) => { const r = R0 + p * i, x = x0 + p * i, y = yS + r * TURN; return { r, x, y }; };
  const down = (i, X) => { const b = bend(i); return [[[b.x, top], [b.x, b.y], [X, b.y + b.x - X], [X, 70]], [b.r, 8]]; };
  const left = (i, Y) => { const b = bend(i); return [[[b.x, top], [b.x, b.y], [b.x - (Y - b.y), Y], [-5, Y]], [b.r, 8]]; };
  line(ctx, ...left(0, 37.5), T, ORDER[0]);
  line(ctx, ...left(1, 52.4), T, ORDER[1]);
  line(ctx, ...down(2, 50), T, ORDER[2]);
  line(ctx, ...down(3, 72), T, ORDER[3]);
  line(ctx, [[x0 + p * 4, top], [x0 + p * 4, 40], [110, 40 + 17.5]], [8], T, ORDER[4], { stripe: true, shift: (H - 56.25) % 9.89 });
  change(ctx, x0 - T / 2 - 0.9, 6.4, p * 4 + T + 1.8, 5.6, 1.05);
  stop(ctx, 7.8, 37.5, 5.6);
}

// ---------- 한 해 노선도: 역의 자리는 app/decks/subway.js 의 MAP 과 같다 ----------
function map(ctx, w, h) {
  const k = w / 100; ctx.scale(k, k); const T = 2.7, p = 3.3, B = 30.1, r = 5, R = r + p;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 100, 54.2); ctx.clip(); line(ctx, [[-10, 49.5], [38, 49.5], [64, 75.5]], 10, 8, C.water); ctx.restore();   // 물은 줄무늬 선까지만
  line(ctx, [[6, B + p], [8, B + p], [28.8, 54.2], [110, 54.2]], [2, 6], T, C.ink, { stripe: true });
  line(ctx, [[42, 48.7], [46.07, 48.7], [58.07, B + 2 * p], [66.13, B + 2 * p], [78.13, 48.7], [82, 48.7]], [R, r, r, R], T, C.orange);
  line(ctx, [[24, 41.2], [48.9, 41.2], [56.7, B + p], [67.5, B + p], [75.3, 41.2], [82, 41.2]], [r, R, R, r], T, C.green);
  line(ctx, [[27.5, 18.8], [48, 18.8], [56, B - p], [67.5, B - p], [77.3, 17], [82, 17]], r, T, C.purple);
  line(ctx, [[6, B], [82, B]], 5, T, C.blue);
  change(ctx, 6 - 2, B - 2, 4, p + 4, 0.8);
  change(ctx, 62 - 2.4, B - p - 2.4, 4.8, p * 3 + 4.8, 0.95);
}

// ---------- 휴대폰 모양의 한 해 노선도: 시간이 위에서 아래로 흐른다 ----------
function mapTall(ctx, w) {
  const k = w / 100; ctx.scale(k, k); const T = 4.6, p = 5.6, r = 6, R = r + p, X = 12, Q = p * Math.SQRT2;
  line(ctx, [[110, 62], [84, 62], [40, 106], [-10, 106]], 16, 13, C.water);
  line(ctx, [[5.4, 6], [5.4, 160]], 5, T, C.ink, { stripe: true });
  const P = X + p, G = X + 2 * p, O = X + 3 * p, sum = 44 + 47.6;            // 비스듬한 부분에서 x + y 가 같은 값
  line(ctx, [[60, sum + 2 * Q - 60], [O, sum + 2 * Q - O], [O, 101], [60, 101]], [r, 9], T, C.orange);
  line(ctx, [[62, 28], [62, sum + Q - 62], [G, sum + Q - G], [G, 109], [60, 109]], [R, R, 9], T, C.green);
  line(ctx, [[44, 6], [44, sum - 44], [P, sum - P], [P, 117], [60, 117]], [r, R + p, 9], T, C.purple);
  line(ctx, [[X, 6], [X, 125]], 5, T, C.blue);
  change(ctx, 5.4 - 3.4, 6 - 3.4, X - 5.4 + 6.8, 6.8, 1.35);
  change(ctx, X - 4, 88 - 4, 3 * p + 8, 8, 1.6);
}

// ---------- 빈 노선: 곧은 길 하나와 되돌아가는 굽이 하나. 이어 붙이면 몇 줄이든 된다. 줄무늬 한 마디(P)씩 자르면 무늬가 끊기지 않는다 ----------
export const HAIR = { T: 4.2, r: 6.8, P: 10.68, runs: 10, w: 116, h: 18 };
function hair(ctx, w) {
  const k = w / HAIR.w; ctx.scale(k, k); const { T, r, P, runs } = HAIR, x = P * runs, y = 0.2 + T / 2;
  const road = () => { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(x, y); ctx.arc(x, y + r, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x - 0.4, y + 2 * r); };
  road(); ctx.lineWidth = T; ctx.strokeStyle = C.ink; ctx.stroke();
  ctx.setLineDash([P / 2, P / 2]); ctx.lineDashOffset = -P / 4; road(); ctx.lineWidth = T * 0.6; ctx.strokeStyle = C.white; ctx.stroke(); ctx.setLineDash([]);
}
export default {
  'subway-cover': { w: 1600, h: 900, quality: 0.9, draw: cover },
  'subway-tall-cover': { w: 1200, h: 2136, quality: 0.88, draw: cover },
  'subway-map': { w: 1600, h: 900, quality: 0.9, cut: true, draw: map },
  'subway-tall-map': { w: 1000, h: 1530, quality: 0.9, cut: true, draw: mapTall },
  'subway-ours': { w: 1856, h: 288, quality: 0.9, cut: true, draw: hair },
};
