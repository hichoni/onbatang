// '곧 출발합니다'(app/decks/board.js)에서 글과 사진 위에 덮는 투명한 그림: 칸의 가운데 틈과 그늘. 글자와 사진이 넘어가는 조각에 인쇄된 것처럼 보이게 한다.
// 가로 일곱 칸, 세로 다섯 줄(표지 판과 같은 크기의 칸)이다. 위의 세 줄은 사진 위에 덮는 검은 창틀, 넷째 줄은 글자 위에 덮는 틈과 그늘, 다섯째 줄은 틈만 있다(칸이 더 큰 판에 쓴다).
// 옅은 그늘은 편집기가 빈 곳으로 보는 진하기(255 가운데 24)보다 옅게 두어, 그 밑의 글과 사진이 그대로 눌린다.
const COLS = 7, ROWS = 5, FAINT = 21 / 255;

function shade(ctx, x0, y0, x1, y1, from, to, rgb = '0,0,0') {
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${rgb},${from})`); g.addColorStop(1, `rgba(${rgb},${to})`);
  ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
}
function cell(ctx, x, y, w, h, kind) {
  const g = 5.8, r = 13.5, L = x + g, T = y + g, Rr = x + w - g, B = y + h - g, mid = y + h / 2, seam = 2.3;
  const framed = kind === 'frame';
  ctx.save();
  if (framed) {
    ctx.fillStyle = '#111312'; ctx.beginPath(); ctx.rect(x - 0.5, y - 0.5, w + 1, h + 1); ctx.roundRect(L, T, Rr - L, B - T, r); ctx.fill('evenodd');
    ctx.beginPath(); ctx.roundRect(L, T, Rr - L, B - T, r); ctx.clip();
    shade(ctx, L, T, Rr, T + 13, 0.5, 0);
  }
  if (kind !== 'line') shade(ctx, L, mid + seam, Rr, B, FAINT, FAINT);                          // 아랫조각은 조금 어둡다
  shade(ctx, L, mid + seam, Rr, mid + seam + 11, 0.3, 0);                  // 윗조각이 드리운 그늘
  shade(ctx, L, mid - seam - 1.6, Rr, mid - seam, 0.0, 0.32, '255,246,226');  // 윗조각 끝의 가는 빛
  ctx.fillStyle = '#0b0c0b'; ctx.fillRect(L, mid - seam, Rr - L, seam * 2);
  if (framed) for (const n of [L, Rr - 9]) { ctx.fillStyle = '#0b0c0b'; ctx.fillRect(n, mid - 12, 9, 24); ctx.fillStyle = '#6a6b68'; ctx.fillRect(n + (n === L ? 0 : 1), mid - 3.4, 8, 6); ctx.fillStyle = '#2b2c2b'; ctx.fillRect(n + (n === L ? 0 : 1), mid + 0.4, 8, 3); }
  ctx.restore();
}

export default {
  'board-seam': { w: 1600, h: 1125, cut: true, quality: 0.8, draw(ctx, w, h) {
    const cw = w / COLS, ch = h / ROWS;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cell(ctx, c * cw, r * ch, cw, ch, r < 3 ? 'frame' : r < 4 ? 'type' : 'line');
  } },
  // 차트의 막대를 아홉 칸으로 자르는 세로줄. 위아래로는 모두 같아서 차트의 높이에 맞춰 잘라 쓴다
  'board-cuts': { w: 1080, h: 1080, cut: true, quality: 0.8, draw(ctx, w, h) { ctx.fillStyle = '#111312'; for (let i = 1; i < 9; i++) ctx.fillRect((w / 9) * i - 4, 0, 8, h); } },
};
