// '알뜰시장 영수증'(app/decks/receipt.js)의 도장 테두리. 글자는 편집기에서 얹고, 이 그림을 그 위에 올린다: 빨간 테두리와 함께, 잉크가 덜 묻은 자리(종이색 얼룩)가 글자 위까지 덮인다.
import { clouds, dice, keep, touch } from './ink.js';

const RED = '#C8281E', ROLL = [245, 244, 239];
const box = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const stamp = { w: 800, h: 320, cut: true, quality: .7, draw(ctx, w, h) {
  // 두 겹 테두리: 바깥은 굵고 안쪽은 가늘다
  ctx.strokeStyle = RED; ctx.lineWidth = 18; box(ctx, 21, 21, w - 42, h - 42, 28); ctx.stroke();
  ctx.lineWidth = 5; box(ctx, 42, 42, w - 84, h - 84, 13); ctx.stroke();
  // 고무 도장의 가장자리는 잉크가 조금 번지고, 넓은 곳은 군데군데 비어 있다
  touch(ctx, w, h, (p, x, y) => {
    const big = clouds(x / 120, y / 90, 11), fine = clouds(x / 5, y / 5, 5, 3), wear = big * .62 + fine * .52 + Math.max(0, x / w - .55) * .16;
    if (p.a > 0) { p.a *= wear > .66 ? Math.max(0, 1 - (wear - .66) * 22) : 1; return; }
    // 글자가 놓일 안쪽: 종이색 얼룩
    if (x < 50 || y < 50 || x > w - 50 || y > h - 50 || wear < .665) return;
    [p.r, p.g, p.b] = ROLL; p.a = Math.min(1, (wear - .665) * 24) * 235;
  });
} };

export default { 'receipt-stamp': stamp };
