import { sheet, family } from './kit.js';
const page = (a) => { const s = sheet(a); s.text('말랑한 오후', 7, 7, 86, 10); return s.items; };
export const SOFT = family('soft', '말랑한 오후', '준비 중', Array.from({ length: 8 }, (_, i) => [`p${i}`, `쪽 ${i + 1}`, '#FFFFFF', page]));
