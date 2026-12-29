// 글꼴을 바꾼 글의 크기 맞추기: 새 글꼴이 넓어 줄이 늘어난 글은 예전 줄 수로 돌아올 때까지 조금씩 줄인다.
// 줄이 몇 줄인지는 브라우저가 실제로 그려 봐야 안다. 화면 밖에 글만 모아 그려서 높이를 잰다.
import { autoSized, cleanItem, fontFamilyOf } from '../src/index.js';

const LEAST = 0.8;             // 이보다 더 줄이지 않는다(글이 너무 작아지면 줄이 하나 느는 편이 낫다)
const STEP = 0.95, CHUNK = 24, WIDTH = 1000;

/** 이 글꼴들의 파일을 받아 둔다. 받지 못하면(인터넷이 끊김) false. */
export async function loadFonts(ids, text = '가나다 ABC 123') {
  const names = [...new Set(ids)].map(fontFamilyOf).filter(Boolean);
  if (!names.length || !document.fonts?.load) return true;
  const done = await Promise.all(names.map((name) => document.fonts.load(`40px "${name}"`, text).then((faces) => faces.length > 0, () => false)));
  return done.every(Boolean);
}

// 글들을 화면 밖에 그려 높이를 잰다. 자리와 상자 높이는 줄 수와 상관없으니 떼고 잰다.
function heights(items, view) {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, { position: 'fixed', left: '-20000px', top: '0', width: `${WIDTH}px`, visibility: 'hidden', pointerEvents: 'none' });
  document.body.append(host);
  try {
    const cards = [];
    for (let at = 0; at < items.length; at += CHUNK) {
      const part = items.slice(at, at + CHUNK).map(({ id, h, valign, rot, g, effect, ...it }) => ({ ...it, rot: 0, op: 100, ...(it.nowrap ? { align: 'l' } : {}) }));
      const card = view({ bg: '#ffffff', items: part });
      cards.push([card, part]);
      host.append(card);
    }
    return cards.flatMap(([card, part]) => {
      const nodes = [...card.querySelectorAll('.fi-text')];
      // 줄을 바꾸지 않는 글(PPT 에서 온 것)은 줄이 늘지 않고 옆으로 길어지므로 너비를 잰다
      return nodes.length === part.length ? nodes.map((node, k) => (part[k].nowrap ? node.scrollWidth : node.offsetHeight)) : part.map(() => 0);
    });
  } finally { host.remove(); }
}

/**
 * before(바꾸기 전)와 after(글꼴을 바꾼 뒤)를 견주어 줄이 늘어난 글의 크기를 줄인 장 목록을 돌려준다. 두 목록의 장과 조각은 차례가 같아야 한다.
 * view(slide): 장 하나를 그리는 함수. 고칠 것이 없는 장은 받은 객체 그대로다.
 */
export function fitFonts(before, after, view) {
  const rows = [];
  after.forEach((slide, s) => {
    if (slide === before[s] || slide.items.length !== before[s]?.items.length) return;
    slide.items.forEach((it, i) => {
      const old = before[s].items[i];
      if (it.t === 'text' && old?.t === 'text' && it.text && (it.font !== old.font || it.typeface !== old.typeface)) rows.push({ s, i, it, old, size: it.size });
    });
  });
  if (!rows.length) return after;
  const goal = heights(rows.map((r) => r.old), view);
  rows.forEach((r, k) => { r.goal = goal[k]; });
  let left = rows.filter((r) => r.goal > 0);
  while (left.length) {
    const now = heights(left.map((r) => ({ ...r.it, size: r.size })), view);
    left = left.filter((r, k) => {
      if (now[k] <= r.goal * 1.02 || r.size <= r.it.size * LEAST) return false;
      r.size = Math.max(r.it.size * LEAST, r.size * STEP);
      return true;
    });
  }
  const next = after.slice();
  for (const r of rows) {
    if (r.size === r.it.size) continue;
    const made = cleanItem({ ...r.it, size: r.size }, { keepSpaces: true });
    if (!made) continue;
    if (autoSized(r.it)) made.room.nowSize = made.size;      // 저절로 맞춘 크기라 다음에 글을 고치면 또 맞춘다
    if (next[r.s] === after[r.s]) next[r.s] = { ...after[r.s], items: after[r.s].items.slice() };
    next[r.s].items[r.i] = made;
  }
  return next;
}
