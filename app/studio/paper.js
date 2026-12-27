import { sheet, family } from './kit.js';
const page = (a) => { const s = sheet(a); s.text('종이 산책', 7, 7, 86, 10); return s.items; };
export const PAPER = family('paper', '종이 산책', '준비 중', Array.from({ length: 8 }, (_, i) => [`p${i}`, `쪽 ${i + 1}`, '#FFFFFF', page]));
