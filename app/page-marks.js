// 쪽 번호와 모든 장의 짧은 글: 장마다 같은 자리에 작은 글상자를 놓거나 뺀다. 화면을 모르는 순수 함수들이다.
// 놓은 글상자에는 foot 을 적는다(src/model.js FOOT_KINDS): 'n' 3 · 'nt' 3 / 12 · 'p' 3쪽 · 'text' 짧은 글. 뒤에 0 이 붙은 것은 첫 장(표지)을 빼고 세는 번호다.
// 글에는 늘 계산이 끝난 진짜 글이 들어 있어, foot 을 모르는 곳(옛 판, PPT, 그림)에서도 그대로 보인다. 장의 차례가 바뀌면 numberPages 가 다시 적는다.
import { newId, pageLimits, DOCUMENT_LIMITS } from '../src/document.js';
import { FOOT_KINDS, backgroundOf, cleanItem, fillOf, inkFor, paperWidth, shaped, sizeOfPoints, smallText } from '../src/model.js';
import { boxOfItem } from '../src/links.js';
import { cameraAllowed, cleanCamera, projectCamera } from '../src/slide-flow.js';
import { inkExtent } from './school-logo.js';

export const MARK_SPOTS = Object.freeze(['bl', 'bc', 'br', 'tl', 'tc', 'tr']);
export const MARK_SIZES = Object.freeze({ s: 0.8, m: 1, l: 1.35 });
export const MARK_TEXT = 40;
export const PLAIN_MARKS = Object.freeze({ number: '', zero: false, spot: 'br', text: '', textSpot: 'bl', size: 'm', skipFirst: false });
export const isMark = (item) => item?.t === 'text' && FOOT_KINDS.includes(item.foot);
const isNumber = (item) => isMark(item) && item.foot !== 'text';
const marksOf = (slide) => (Array.isArray(slide?.items) ? slide.items.filter(isMark) : []);
export const hasMarks = (slides) => Array.isArray(slides) && slides.some((slide) => slide?.items?.some?.(isMark));

/** 그 번호 모양으로 적은 글. n: 몇 번째 장인가(1부터) · total: 모두 몇 장인가 · cover: 번호를 세지 않는 첫 장(표지)이 있는가 */
export function markText(kind, n, total, cover = true) {
  const off = cover && kind.endsWith('0') ? 1 : 0, at = n - off;
  return kind.startsWith('nt') ? `${at} / ${Math.max(at, total - off)}` : kind[0] === 'p' ? `${at}쪽` : String(at);
}
/**
 * 쪽 번호를 지금 차례에 맞게 다시 적는다. 바뀐 장만 새 객체이고, 바뀐 것이 없으면 받은 목록을 그대로 돌려준다.
 * 발표에서 건너뛰는(숨긴) 장은 세지 않는다. 숨긴 장에는 다음 장의 번호를 적어 둔다.
 * 표지를 빼고 세던 자료에서 표지를 지우거나 숨겨 번호가 놓인 장이 맨 앞에 오면, 그 장이 1 이다(0 이 되지 않는다).
 * all: 여러 파트로 된 자료이면 모든 파트의 장을 보이는 차례로 늘어놓은 것(그 안에서 몇 번째인지 센다)
 */
export function numberPages(slides, all = slides) {
  if (!hasMarks(slides)) return slides;
  const at = new Map(), key = (slide) => slide?.id || slide;
  let n = 0;
  for (const slide of all) at.set(key(slide), slide?.hidden ? n + 1 : ++n);
  const cover = !all.find((slide) => !slide?.hidden)?.items?.some?.(isNumber);
  let changed = false;
  const next = slides.map((slide) => {
    if (!slide?.items?.some?.(isNumber)) return slide;
    let mine = false;
    const items = slide.items.map((it) => {
      if (!isNumber(it)) return it;
      const text = markText(it.foot, at.get(key(slide)) || 1, n, cover);
      if (text === it.text) return it;
      mine = true;
      const { runs, ...rest } = it;
      return { ...rest, text };
    });
    if (!mine) return slide;
    changed = true;
    return { ...slide, items };
  });
  return changed ? next : slides;
}

/** 쪽 번호에 적힌 수를 지운 장. 두 장이 같은지 볼 때 쓴다: 번호는 저절로 바뀌는 것이라 다른 창에서 고친 것으로 보지 않는다. */
export const withoutCount = (slide) => (slide?.items?.some?.(isNumber) ? { ...slide, items: slide.items.map((it) => (isNumber(it) ? { ...it, text: '0' } : it)) } : slide);

// ---------- 자리 ----------
const aspectOf = (v) => (Number.isFinite(v) && v > 0 ? Math.min(8, Math.max(1 / 8, v)) : 16 / 9);
const round = (v, k) => Math.round(v * k) / k;
const full = (it) => it.w >= 90 && it.h >= 90;
// 장 전체를 웹사이트나 활동이 덮는 장에는 놓지 않는다(school-logo.js 와 같은 기준). 그래도 한 장으로 센다.
const covered = (slide) => !!slide?.web || !!slide?.activity || (slide?.items || []).some((it) => (it?.t === 'web' || it?.t === 'yt') && full(it));
const wide = (text) => Array.from(text).reduce((n, c) => n + (/\s/.test(c) ? 0.32 : /[\u0021-\u007e]/.test(c) ? 0.6 : 0.97), 0);
const ALIGN = { l: 'l', c: 'c', r: 'r' };

/** 글자 크기(장 너비의 %). 종이는 10pt, 화면은 짧은 쪽의 3% 로 잡는다. */
export function markSize(size, aspect) {
  const a = aspectOf(aspect), k = MARK_SIZES[size] || 1;
  return round(paperWidth(a) ? sizeOfPoints(10 * k, a) : 3 * k * Math.min(1, 1 / a), 1000);
}
// 그 자리에 놓을 네모(장 너비의 % 단위로 [왼쪽, 위, 오른쪽, 아래])와 글상자의 자리
function spotBox(spot, text, size, a) {
  const margin = 4 * Math.min(1, 1 / a), h = size * 1.3, ink = Math.min(wide(text) * size * 1.06, 100 - 2 * margin), w = Math.min(100 - 2 * margin, Math.max(size < 2.5 ? 6 : 10, ink + size * 0.5));
  const left = spot[1] === 'l' ? margin : spot[1] === 'r' ? 100 - margin - w : 50 - w / 2, top = spot[0] === 't' ? margin : 100 / a - margin - h;
  const from = spot[1] === 'l' ? left : spot[1] === 'r' ? left + w - ink : 50 - ink / 2;
  return { x: left + w / 2, y: (top + h / 2) * a, w, ink: [from, top + size * 0.12, from + ink, top + h - size * 0.12] };
}
const share = (b, spot) => {
  const ox = Math.min(b[2], spot[2]) - Math.max(b[0], spot[0]), oy = Math.min(b[3], spot[3]) - Math.max(b[1], spot[1]);
  return ox > 0 && oy > 0 ? ox * oy / ((spot[2] - spot[0]) * (spot[3] - spot[1])) : 0;
};
const extent = (it, a) => { if (!shaped(it)) return inkExtent(it, a); const { cx, cy, hw, hh } = boxOfItem(it, a); return [cx - hw, cy - hh, cx + hw, cy + hh]; };
// 그 자리에 이미 글이나 작은 그림이 있는가. 넓은 색 면이나 사진 위에 통째로 올라가는 것은 괜찮다.
function taken(items, spot, a) {
  return items.some((it) => {
    if (!it || it.op === 0 || it.t === 'link') return false;
    const part = share(extent(it, a), spot), base = ['shape', 'image', 'art'].includes(it.t);
    return base ? part > 0.25 && part < 0.98 : part > 0.01 && !(it.t === 'table' && !it.cells?.some((cell) => cell?.text));
  });
}
// 그 자리에서 잘 보이는 글자색. 사진이나 영상 위이면 흰 글자에 그림자를 단다.
function inkAt(slide, items, spot, a) {
  for (const it of [...items].reverse()) {
    if (!it || (it.op ?? 100) < 60 || share(extent(it, a), spot) < 0.6) continue;
    if (it.t === 'image') return { color: '#ffffff', shadow: true };
    const fill = it.t === 'shape' ? (it.hollow ? '' : it.color) : it.t === 'text' ? (shaped(it) ? fillOf(it) : it.bgc) : '';
    if (fill) return { color: inkFor(fill) };
  }
  return slide.video ? { color: '#ffffff', shadow: true } : { color: backgroundOf(slide.bg).ink };
}
const roomFor = (slide, more) => slide.items.length + more <= pageLimits(slide, DOCUMENT_LIMITS).items;

/**
 * 모든 장에 쪽 번호와 짧은 글을 놓는다. 전에 놓은 것은 바꾼다. 받은 목록과 장은 고치지 않는다.
 * - number: '' 이면 번호를 놓지 않는다 · 'n' | 'nt' | 'p' · zero: 첫 장을 빼고 센다 · text: '' 이면 짧은 글을 놓지 않는다
 * - spot · textSpot: MARK_SPOTS 가운데 하나. 그 자리에 글이나 그림이 있는 장에서만 비어 있는 다른 자리로 옮긴다
 * - skipFirst: 첫 장에는 놓지 않는다 · font: 글꼴의 이름 · at: 그 장에만 놓는다
 * 돌려주는 것: { slides, placed(놓은 장 수), skipped(장 전체가 웹사이트나 활동이라 건너뛴 장 수), moved(다른 자리로 옮긴 장 수) }
 */
export function placeMarks(slides, options = {}) {
  const o = { ...PLAIN_MARKS, ...options }, list = Array.isArray(slides) ? slides : [], a = aspectOf(o.aspect), size = markSize(o.size, a);
  const words = String(o.text || '').replace(/\s+/g, ' ').trim().slice(0, MARK_TEXT), one = o.at !== undefined && o.at !== null;
  const kind = ['n', 'nt', 'p'].includes(o.number) ? `${o.number}${o.zero ? '0' : ''}` : '', wants = [...(kind ? [[kind, o.spot]] : []), ...(words ? [['text', o.textSpot]] : [])];
  let placed = 0, skipped = 0, moved = 0;
  const next = list.map((slide, i) => {
    if (!slide || (one && i !== o.at)) return slide;
    const old = marksOf(slide), rest = old.length ? slide.items.filter((it) => !isMark(it)) : slide.items || [], bare = old.length ? { ...slide, items: rest } : slide;
    if (!wants.length || (!one && o.skipFirst && i === 0)) return bare;
    if (covered(slide) || !roomFor({ ...slide, items: rest }, wants.length)) { skipped++; return bare; }
    // 장을 확대해 보여 주는 화면(camera)이 있으면 그 화면의 구석에 온다
    const cam = cameraAllowed(slide) && cleanCamera(slide.camera) || { x: 50, y: 50, z: 1 }, view = projectCamera({ ...slide, items: rest }).items, mine = [];
    let shifted = false;
    for (const [foot, want] of wants) {
      const text = foot === 'text' ? words : markText(foot, list.length, list.length), edge = want[0], other = edge === 'b' ? 't' : 'b';
      const sides = want[1] === 'c' ? ['c', 'r', 'l'] : [want[1], want[1] === 'r' ? 'l' : 'r', 'c'], tries = [...sides.map((s) => edge + s), ...sides.map((s) => other + s)];
      const seen = [...view, ...mine.map((m) => m.seen)], spot = tries.find((s) => !taken(seen, spotBox(s, text, size, a).ink, a)) || want, box = spotBox(spot, text, size, a);
      if (spot !== want) shifted = true;
      const item = {
        t: 'text', foot, text, x: box.x, y: box.y, w: box.w, size, align: ALIGN[spot[1]], font: o.font || undefined, op: 85, ...inkAt(slide, view, box.ink, a),
        // 장마다 다시 날아오거나 흔들리지 않게 가만히 둔다
        an: 'none', lp: 'none', lk: 'none', morphKey: 'off',
      };
      const stay = old.find((it) => (foot === 'text') === (it.foot === 'text'));
      const put = { ...item, x: round(cam.x + (item.x - 50) / cam.z, 1e4), y: round(cam.y + (item.y - 50) / cam.z, 1e4), w: round(item.w / cam.z, 1e4), size: round(size / cam.z, 1000) };
      mine.push({ seen: item, item: cleanItem({ ...smallText(put), id: stay?.id || newId('e') }, { keepSpaces: true }) });
    }
    placed++;
    if (shifted) moved++;
    return { ...slide, items: [...rest, ...mine.map((m) => m.item)] };
  });
  return { slides: numberPages(next, o.all || next), placed, skipped, moved };
}
/** 놓아 둔 쪽 번호와 짧은 글을 모두 뺀다. 없던 장은 같은 객체로 남는다. */
export const removeMarks = (slides) => (hasMarks(slides) ? slides.map((slide) => (marksOf(slide).length ? { ...slide, items: slide.items.filter((it) => !isMark(it)) } : slide)) : slides);

/** 자료에 놓여 있는 쪽 번호와 짧은 글의 모양(placeMarks 에 그대로 넘길 수 있다). 없으면 null. */
export function readMarks(slides, aspect) {
  if (!hasMarks(slides)) return null;
  const a = aspectOf(aspect), all = slides.flatMap((slide) => { const cam = cameraAllowed(slide) && cleanCamera(slide.camera) || { x: 50, y: 50, z: 1 }; return marksOf(slide).map((it) => ({ it, x: 50 + (it.x - cam.x) * cam.z, y: 50 + (it.y - cam.y) * cam.z, size: it.size * cam.z })); });
  const most = (list, of) => { const n = new Map(); for (const v of list) n.set(of(v), (n.get(of(v)) || 0) + 1); return [...n].sort((p, q) => q[1] - p[1])[0]?.[0]; };
  const numbers = all.filter((v) => isNumber(v.it)), texts = all.filter((v) => v.it.foot === 'text'), spotOf = (v) => `${v.y < 50 ? 't' : 'b'}${['l', 'c', 'r'].includes(v.it.align) ? v.it.align : 'r'}`;
  const kind = most(numbers, (v) => v.it.foot) || '', size = most(all, (v) => v.size);
  return {
    number: kind.replace('0', ''), zero: kind.endsWith('0'), spot: most(numbers, spotOf) || PLAIN_MARKS.spot, text: most(texts, (v) => v.it.text) || '', textSpot: most(texts, spotOf) || PLAIN_MARKS.textSpot,
    size: Object.keys(MARK_SIZES).sort((p, q) => Math.abs(markSize(p, a) - size) - Math.abs(markSize(q, a) - size))[0], skipFirst: slides.length > 1 && !marksOf(slides[0]).length && !covered(slides[0]), font: most(all, (v) => v.it.font) || '',
  };
}
/**
 * 새로 더한 장에도 둘레의 장과 같은 쪽 번호와 짧은 글을 놓는다. before: 더하기 전의 장들.
 * 자료의 장 대부분에 놓여 있을 때만 한다(몇 장에만 골라 놓은 자료에는 끼어들지 않는다).
 */
export function carryMarks(slides, before, aspect) {
  const known = new Set(before.map((s) => s.id || s)), fresh = (s) => !known.has(s.id || s) && !marksOf(s).length;
  const inside = before.filter((s, i) => i > 0 || before.length < 2);
  if (!hasMarks(before) || !slides.some(fresh) || inside.filter((s) => marksOf(s).length || covered(s)).length < inside.length * 0.6) return slides;
  const look = readMarks(before, aspect);
  return slides.map((slide, i) => (fresh(slide) && !(i === 0 && look.skipFirst) ? placeMarks([slide], { ...look, aspect, at: 0 }).slides[0] : slide));
}
/** 장의 비율이 바뀐 뒤 쪽 번호와 짧은 글을 새 모양의 같은 자리에 다시 놓는다. before: 바꾸기 전의 장들 · from, to: 장의 가로 ÷ 세로. 손으로 고른 글꼴과 굵기는 남긴다. */
export function reseatMarks(slides, before, from, to) {
  const look = readMarks(before, from);
  if (!look) return slides;
  return slides.map((slide) => {
    const old = marksOf(slide);
    if (!old.length) return slide;
    const made = placeMarks([slide], { ...look, number: old.some(isNumber) ? look.number : '', text: old.find((it) => it.foot === 'text')?.text || '', aspect: to, at: 0 }).slides[0];
    return { ...made, items: made.items.map((it) => { const was = isMark(it) && old.find((o) => o.id === it.id); return was ? { ...it, text: was.text, font: was.font, bold: was.bold, op: was.op } : it; }) };
  });
}
