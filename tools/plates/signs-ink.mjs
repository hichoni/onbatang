// '간판 골목'(app/decks/signs.js)의 평면 그림: 글자가 지나가는 전광판. 불이 꺼진 점만 있다(켜진 글은 편집기의 둥근모 글자로 얹는다).
// 점 하나의 간격은 10.4px, 장에서는 0.65 다. 둥근모는 글자 하나가 16칸이라서 크기 10.4 로 쓰면 글자의 칸과 점이 꼭 맞는다.
const W = 1600, H = 288, TOP = 14, LOW = 238, P = 10.4;
export default {
  'signs-led': { w: W, h: H, cut: true, quality: 0.8, draw(ctx) {
    ctx.save(); ctx.shadowColor = 'rgba(30,4,8,.62)'; ctx.shadowBlur = 26; ctx.shadowOffsetX = 22; ctx.shadowOffsetY = 34; ctx.fillStyle = '#222'; ctx.fillRect(-80, TOP, W + 160, LOW - TOP); ctx.restore();
    // 알루미늄 테두리: 위는 하늘빛을 받아 밝고 아래는 어둡다
    const metal = (y, h, ...stops) => { const g = ctx.createLinearGradient(0, y, 0, y + h); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(-2, y, W + 4, h); };
    metal(TOP, 15, '#f4f5f4', '#c9cccc', '#a4a8a9', '#6d7173'); metal(LOW - 15, 15, '#8f9496', '#c4c8c8', '#8b8f91', '#4b4e50');
    const y0 = TOP + 15, y1 = LOW - 15; metal(y0, y1 - y0, '#0d0b0c', '#161213', '#1b1516');
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, y0, W, 5);
    const rows = 18, first = (y0 + y1) / 2 - (rows / 2) * P + P / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i <= W / P; i++) { const x = (i + 0.5) * P, y = first + j * P; ctx.fillStyle = '#33211f'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,190,170,.13)'; ctx.beginPath(); ctx.arc(x - 1, y - 1.1, 1.3, 0, 7); ctx.fill(); }
  } },
};
