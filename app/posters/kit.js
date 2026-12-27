import { sheet } from '../studio/kit.js';
import { fitted } from '../fit-page.js';

/**
 * 틀 하나. ratio 모양으로 그리고, 다른 모양의 장에는 통째로 줄여 놓는다. draw(s) 는 studio/kit.js 의 sheet 에 그린다(너비 100, 세로 s.H).
 * group: '포스터' · '현수막' · '세로 배너'
 */
export const poster = (id, name, group, ratio, bg, draw, more = {}) => {
  const [w, h] = ratio.split(':').map(Number), own = w / h;
  return { id: `print-${id}`, name, group: `포스터·현수막 · ${group}`, poster: true, ratio, bg, ...more,
    items: (aspect) => { const s = sheet(own); draw(s); return fitted(s.items, own, aspect); } };
};
