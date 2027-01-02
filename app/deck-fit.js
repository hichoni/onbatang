// 글꼴을 바꾼 글의 크기 맞추기: 새 글꼴이 넓어 줄이 늘어난 글은 예전 줄 수로 돌아올 때까지 조금씩 줄인다.
// 줄이 몇 줄인지는 브라우저가 실제로 그려 봐야 안다. 화면 밖에 글만 모아 그려서 높이를 잰다.
// 저절로 맞추는 큰 글과 도형 안의 글은 여기서 빼고 text-fit.js 에 맡긴다.
import { autoSized, cleanItem, fontFamilyOf } from '../src/index.js';
import { shaped } from '../src/model.js';

const LEAST = 0.8;             // 이보다 더 줄이지 않는다(글이 너무 작아지면 줄이 하나 느는 편이 낫다)
const STEP = 0.95, CHUNK = 24, WIDTH = 1000;

/** 이 글꼴들의 파일을 받아 둔다. 받지 못하면(인터넷이 끊김) false. */
export async function loadFonts(ids, text = '가나다 ABC 123') {
  const names = [...new Set(ids)].map(fontFamilyOf).filter(Boolean);
  if (!names.length || !document.fonts?.load) return true;
  const done = await Promise.all(names.map((name) => document.fonts.load(`40px "${name}"`, text).then((faces) => faces.length > 0, () => false)));
  return done.every(Boolean);
}

// 글들을 화면 밖에 그려 크기를 잰다 → [{ tall(높이), wide(글이 차지한 너비), room(상자의 너비) }]. 자리와 상자 높이는 줄 수와 상관없으니 떼고 잰다.
function measure(items, view) {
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
      return nodes.length === part.length ? nodes.map((node) => ({ tall: node.offsetHeight, wide: node.scrollWidth, room: node.clientWidth })) : part.map(() => ({ tall: 0, wide: 0, room: 0 }));
    });
  } finally { host.remove(); }
}
// 줄을 바꾸지 않는 글(PPT 에서 온 것)은 줄이 늘지 않고 옆으로 길어지므로 너비를 잰다
const heights = (items, view) => measure(items, view).map((m, k) => (items[k].nowrap ? m.wide : m.tall));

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
      if (it.t === 'text' && old?.t === 'text' && it.text && !autoSized(it) && !shaped(it) && (it.font !== old.font || it.typeface !== old.typeface)) rows.push({ s, i, it, old, size: it.size });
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
    if (next[r.s] === after[r.s]) next[r.s] = { ...after[r.s], items: after[r.s].items.slice() };
    next[r.s].items[r.i] = made;
  }
  return next;
}

/**
 * 글이 바뀐 글상자들의 크기를 맞춘다. rows: [{ it(바뀐 글), old(바꾸기 전), least(가장 작은 배수), long(여러 문장인지) }] → [{ size, over, grow }].
 * 이름처럼 짧은 글은 바꾸기 전의 줄 수로 돌아올 때까지 줄인다. 높이로 비교하면 글자를 반으로 줄인 두 줄도 한 줄과 같아 보인다.
 * 여러 문장인 글(long)은 줄 수가 달라도 괜찮아서 높이로 비교하고, 줄을 바꾸지 않는 글은 상자(나 예전 글의 너비) 안에 들 때까지 줄인다.
 * over: 가장 작은 크기로도 그만큼 줄지 않았다. grow: 그때 늘어난 높이(장 너비의 %).
 */
export function fitWords(rows, view) {
  const out = rows.map((r) => ({ size: r.it.size, over: false, grow: 0 }));
  const reach = (m, it, long) => (it.nowrap ? m.wide : long ? m.tall : m.tall / it.size);
  const base = measure(rows.map((r) => r.old), view), goal = base.map((m, k) => (rows[k].old.nowrap ? Math.max(m.wide, m.room) : reach(m, rows[k].old, rows[k].long)));
  let left = rows.map((_, k) => k).filter((k) => goal[k] > 0 && rows[k].it.text);
  while (left.length) {
    // 줄이기 시작한 글은 조금 좁은 상자로 재서 여유를 둔다: 작은 화면에서는 글자 너비가 똑같이 줄지 않아 꼭 맞춘 글이 다시 꺾인다
    const now = measure(left.map((k) => ({ ...rows[k].it, size: out[k].size, ...(out[k].size < rows[k].it.size ? { w: rows[k].it.w * 0.98 } : {}) })), view);
    left = left.filter((k, n) => {
      const { it, least, long } = rows[k], stop = it.size * least;
      if (reach(now[n], { ...it, size: out[k].size }, long) <= goal[k] * 1.02) return false;
      if (out[k].size <= stop) { out[k].over = true; if (!it.nowrap) out[k].grow = Math.max(0, now[n].tall - base[k].tall) / WIDTH * 100; return false; }
      out[k].size = Math.max(stop, out[k].size * STEP);
      return true;
    });
  }
  return out;
}

// 그 칸의 글이 놓인 줄 수
const cellLines = (card, r, c) => {
  const node = card.querySelector(`.fi-table [data-r="${r}"][data-c="${c}"]`), range = document.createRange();
  if (!node) return 0;
  range.selectNodeContents(node);
  let n = 0, low = -Infinity;
  for (const b of range.getClientRects()) { if (b.width > 0 && b.top + b.height / 2 > low) { n++; low = b.bottom; } }
  return n;
};
/**
 * 글이 바뀐 표의 칸에서 이름처럼 짧은 글이 줄을 넘기면 그 칸의 글자만 줄인 표. old: 바꾸기 전의 표(줄과 칸이 같다).
 * 70%까지 줄여도 한 줄에 들지 않는 아주 긴 이름은 두 줄에 드는 가장 큰 크기로 둔다(한 줄을 고집하면 그 이름만 읽기 어렵게 작아진다).
 */
export function fitCells(it, old, view) {
  const C = it.cols.length, short = (cell) => !!cell.text && cell.text.length <= 14 && !cell.text.includes('\n'), first = (at) => it.cells[at].z || 1;
  let left = it.cells.map((_, at) => at).filter((at) => short(it.cells[at]) && it.cells[at].text !== old.cells[at].text);
  if (!left.length) return it;
  const host = document.createElement('div'), z = new Map(left.map((at) => [at, first(at)])), two = new Map();
  // wide: 잴 때만 조금 크게 그린다(줄이기 시작한 칸에 여유를 둔다. 위의 fitWords 와 같은 까닭이다)
  const sized = (wide) => it.cells.map((cell, at) => (z.has(at) && z.get(at) < first(at) ? { ...cell, z: z.get(at) * wide } : cell));
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, { position: 'fixed', left: '-20000px', top: '0', width: `${WIDTH}px`, visibility: 'hidden', pointerEvents: 'none' });
  document.body.append(host);
  try {
    while (left.length) {
      const card = view({ bg: '#ffffff', items: [{ ...it, cells: sized(1.04), rot: 0 }] });
      host.replaceChildren(card);
      left = left.filter((at) => {
        const now = z.get(at), lines = cellLines(card, Math.floor(at / C), at % C);
        if (lines < 2) return false;
        if (lines === 2 && !two.has(at)) two.set(at, now);
        if ((now <= first(at) * 0.7 && two.has(at)) || now <= 0.5) { z.set(at, two.get(at) || now); return false; }
        z.set(at, Math.max(0.5, now * STEP));
        return true;
      });
    }
  } finally { host.remove(); }
  return { ...it, cells: sized(1) };
}
