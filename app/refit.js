// 그림의 모양(비율)을 바꿀 때 틀에서 온 장을 새 모양의 틀 자리로 다시 놓는다. 화면을 모르는 순수 함수만 둔다.
// 어느 틀에서 왔는지는 저장해 두지 않고, 지금 모양의 틀과 조각의 자리를 견주어 찾는다. 전에 만든 자료에도 통하고 저장하는 내용도 늘지 않는다.
import { settings, autoSized, backgroundOf, layoutList, layoutItems, cleanDesign, cleanItem, joinedPlace, refill, reshapeItems, shaped, unfitted, unworded } from '../src/model.js';
import { newId } from '../src/document.js';
import { coverCrop } from '../src/crop.js';
import { restyleDeck } from './deck-style.js';
import { inkExtent, isSchoolLogo, reseatLogos } from './school-logo.js';

const near = (a, b, gap = 0.06) => Math.abs(a - b) <= gap;
const alike = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const equal = (a, b) => a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => equal(a[k], b[k])));
/** 두 장 목록의 배경과 조각이 모두 같은가. 노트처럼 자리와 상관없는 것은 보지 않는다. */
export function sameSlides(a, b) {
  try { return a.length === b.length && a.every((d, i) => { const [p, q] = [d, b[i]].map((v) => cleanDesign(v)); return p.id === q.id && equal([p.bg, p.items], [q.bg, q.items]); }); } catch { return false; }
}
const plain = (v) => String(v || '').replace(/[^\p{L}\p{N}]/gu, '');
// 로고와 쪽 번호는 틀의 조각이 아니다: 견주지 않고 따로 옮긴다
const apart = (it) => isSchoolLogo(it) || !!it?.foot;
const piecesOf = (slide) => (slide?.items || []).filter((it) => it && !apart(it));
// 도형에 글을 쓰면 글상자(t: 'text')가 되지만 틀에서는 그 도형이다
const kind = (it) => (shaped(it) ? 'shape' : it.t);
// 도형에 글을 썼거나 글을 지운 것은 도형끼리 견준다(글상자의 color 는 글자색이고 도형의 color 는 채움색이다)
const level = (f, s, ...more) => (f.t === s.t ? [f, s, ...more] : [f, s, ...more].map((it) => (shaped(it) ? unworded(it) : it)));
// 저절로 줄거나 좁아진 제목과 표는 틀에 놓였던 크기와 자리로 되돌려서 본다
const unfit = (slide, aspect = settings().aspect) => (slide?.items?.some(autoSized) ? { ...slide, items: slide.items.map((it) => unfitted(it, aspect)) } : slide);
const cellsOf = (it) => it.cells.map((cell) => cell?.text || '').join('|');
const samePlace = (f, s) => kind(f) === kind(s) && near(f.x, s.x) && near(f.y, s.y) && near(f.w, s.w);
const grown = (f, s) => kind(f) === kind(s) && near(f.x, s.x) && near(f.w, s.w) && near(f.y, s.y, 15);

// 조각의 내용. 틀의 그림은 파일 주소가 자료 안의 그림으로 바뀌어 있어 주소로는 견줄 수 없다.
function contentOf(it) {
  if (it.t === 'text') return it.text;
  if (it.t === 'shape') return [it.shape, it.color, it.w, it.h].join();
  if (it.t === 'image') return it.deco ? [it.deco, it.w, it.h].join() : it.url;
  if (it.t === 'table') return cellsOf(it);
  if (it.t === 'chart') return JSON.stringify([it.labels, it.series]);
  return it.art || it.ch || '';
}

/**
 * 장마다 어느 틀의 쪽에서 왔는지 찾는다: { id, group, bg, items(지금 모양의 틀) }. 틀에서 온 것이 아니거나 많이 벗어났으면 null.
 * 틀 조각의 반이 넘게(적어도 셋) 제자리에 있어야 그 틀로 본다. 지금 설정의 모양이 장의 모양과 같을 때 부른다.
 */
export function sourcesOf(slides) {
  const pages = layoutList().filter((l) => typeof l.items === 'function' && !l.paper && !l.poster), drawn = new Map();
  let group = null;
  return slides.map((slide) => {
    const pieces = piecesOf(unfit(slide));
    if (pieces.length < 3) return null;
    let best = null, top = 0;
    // 앞 장과 같은 벌부터 본다. 자리가 같은 틀이 여럿이면 내용까지 같은 쪽을 고른다.
    for (const page of [...pages.filter((l) => l.group === group), ...pages.filter((l) => l.group !== group)]) {
      if (!drawn.has(page)) drawn.set(page, layoutItems(page.id));
      const items = drawn.get(page), left = new Set(pieces);
      let hits = 0, same = 0;
      for (const f of items) for (const s of left) if (samePlace(f, s)) { left.delete(s); hits++; if (contentOf(f) === contentOf(s)) same++; break; }
      // 고친 글이 길어 아래로 늘어난 글상자와 표도 센다. 조각이 서넛뿐인 표지에서는 하나만 움직여도 틀을 놓친다.
      if (hits > 1) for (const f of items) for (const s of left) if (['text', 'table'].includes(f.t) && grown(f, s)) { left.delete(s); hits++; break; }
      const score = (hits + same * 0.3) / items.length;
      if (hits < 3 || hits * 2 <= items.length || score <= top) continue;
      best = page; top = score;
      if (score > 1.25) break;
    }
    if (best) group = best.group;
    return best && { id: best.id, group: best.group, bg: best.bg, items: drawn.get(best) };
  });
}

// 틀의 조각(f)이 지금 장의 어느 조각(s)인지: 그대로인 것, 내용만 고친 것, 옮긴 것, 크기를 바꾸었거나 고치면서 위아래로 움직인 것의 차례로 짝짓는다.
function pairsOf(source, pieces) {
  const pairs = new Map(), left = new Set(pieces), body = (it) => ['text', 'table', 'chart', 'image'].includes(it.t);
  for (const pass of [
    (f, s) => samePlace(f, s) && contentOf(f) === contentOf(s),
    samePlace,
    (f, s) => kind(f) === kind(s) && contentOf(f) === contentOf(s),
    (f, s) => kind(f) === kind(s) && near(f.x, s.x) && near(f.y, s.y),
    (f, s) => body(f) && grown(f, s),
  ]) for (const f of source) {
    if (pairs.has(f)) continue;
    for (const s of left) if (pass(f, s)) { pairs.set(f, s); left.delete(s); break; }
  }
  return { pairs, added: pieces.filter((s) => left.has(s)) };
}

const likeness = (a, b) => {
  const grams = (v) => new Set(Array.from({ length: Math.max(1, v.length - 1) }, (_, i) => v.slice(i, i + 2)));
  const [p, q] = [grams(a), grams(b)];
  return 2 * [...p].filter((v) => q.has(v)).length / (p.size + q.size);
};
/** 새 모양의 틀(target) 조각마다 지금 모양의 틀(source) 가운데 어느 조각의 자리인지. 모양에 따라 글을 잇거나 나눠 놓은 틀이 있어 여럿일 수 있다. */
function rolesOf(source, target) {
  const roles = new Map(), used = new Set();
  const give = (g, list) => { roles.set(g, list); list.forEach((f) => used.add(f)); };
  const rest = (list, seen, t) => list.filter((it) => !seen.has(it) && (!t || it.t === t));
  for (const key of [
    (it) => it.t + (it.t === 'image' ? it.url : it.t === 'shape' ? it.shape + it.color : contentOf(it)),
    (it) => (it.t === 'text' ? plain(it.text) && `t${plain(it.text)}` : it.t + (it.shape || it.deco || (it.t === 'table' ? [it.cols.length, it.rows.length] : ''))),
    (it) => (['text', 'shape'].includes(it.t) ? '' : it.t),
  ]) for (const g of rest(target, roles)) {
    const want = key(g), f = want && rest(source, used).find((it) => key(it) === want);
    if (f) give(g, [f]);
  }
  for (const g of rest(target, roles, 'text')) {             // 여러 글을 이어 놓은 글
    const whole = plain(g.text), parts = rest(source, used, 'text').filter((f) => plain(f.text) && whole.includes(plain(f.text)));
    if (parts.reduce((n, f) => n + plain(f.text).length, 0) >= whole.length * 0.6 && whole) give(g, parts);
  }
  for (const f of rest(source, used, 'text')) {              // 한 글을 나눠 놓은 글들
    const whole = plain(f.text), parts = rest(target, roles, 'text').filter((g) => plain(g.text) && whole.includes(plain(g.text)));
    if (whole && parts.reduce((n, g) => n + plain(g.text).length, 0) >= whole.length * 0.6) parts.forEach((g) => give(g, [f]));
  }
  for (const g of rest(target, roles, 'text')) {             // 말을 조금 바꾼 글
    const best = rest(source, used, 'text').map((f) => [likeness(plain(f.text), plain(g.text)), f]).sort((a, b) => b[0] - a[0])[0];
    if (best?.[0] >= 0.4) give(g, [best[1]]);
  }
  const [last, ...more] = rest(target, roles, 'text'), [only, ...others] = rest(source, used, 'text');
  if (last && only && !more.length && !others.length) give(last, [only]);
  return roles;
}

// ---------- 색과 글꼴 ----------
const HEX = /^#[0-9a-f]{6}$/;
const styled = (key, v) => key === 'font' || typeof v === 'string' && HEX.test(v);
// 틀의 색과 글꼴이 지금 장에서 무엇으로 바뀌었는지 센다
function tally(f, s, votes, key = '') {
  if (styled(key, f) && styled(key, s)) { const row = votes.get(f) || votes.set(f, new Map()).get(f); row.set(s, (row.get(s) || 0) + 1); }
  else if (f && s && typeof f === 'object' && typeof s === 'object') for (const k of Object.keys(f)) tally(f[k], s[k], votes, k);
  return votes;
}
const winner = (row) => [...row].sort((a, b) => b[1] - a[1])[0][0];
// 틀(f)에서 지금 장(s)으로 오며 바뀐 것만 새 모양의 틀(g, 색을 입힌 것은 h)에 옮긴다
function carry(f, s, g, h, to, key = '') {
  if (alike(f, s)) return h;
  if (styled(key, f) && styled(key, s)) return f === g && s !== to(f) ? s : h;
  if (![f, s, g, h].every((v) => v && typeof v === 'object') || Array.isArray(f) && !(f.length === s.length && f.length === g.length)) return s;
  const out = Array.isArray(f) ? [] : {};
  for (const k of new Set([...Object.keys(h), ...Object.keys(s)])) {
    const v = !(k in s) ? (k in f ? undefined : h[k]) : k in f ? carry(f[k], s[k], g[k], h[k], to, k) : s[k];
    if (v !== undefined) out[k] = v;
  }
  return out;
}

// ---------- 글과 사진 ----------
// 글자 너비는 어림한 값이라 상자를 조금 좁게 보고 잰다. 어림보다 넓은 글꼴에서 줄이 하나 더 생겨도 넘치지 않는다.
const heightOf = (it, aspect) => { const box = inkExtent({ ...it, w: it.w * 0.94, rot: 0 }, aspect); return box[3] - box[1]; };
// 글을 고친 글상자가 틀이 비워 둔 자리를 넘지 않게 줄인다. 제목은 원래 높이 안에 들게 먼저 줄여 보고, 안 되거나 본문이면 아래가 빈 만큼 내려 쓴다.
function fitWords(it, g, target, aspect) {
  const own = inkExtent({ ...g, rot: 0 }, aspect), tall = own[3] - own[1];
  const below = target.filter((o) => o !== g && ['text', 'table', 'chart'].includes(o.t)).map((o) => inkExtent(o, aspect)).filter((b) => b[1] >= own[3] - 0.5 && b[0] < own[2] && b[2] > own[0]);
  const room = Math.max(tall, Math.min(96 / aspect, ...below.map((b) => b[1] - 1)) - own[1]);
  const shrink = (limit, least) => { let { size } = it; while (heightOf({ ...it, size }, aspect) > limit && size * 0.95 >= least) size *= 0.95; return { ...it, size }; };
  let next = g.size >= 5 ? shrink(tall * 1.02, Math.max(5, g.size * 0.3)) : it, h = heightOf(next, aspect);
  if (h > tall * 1.02) { next = shrink(room, Math.min(3, g.size * 0.6)); h = heightOf(next, aspect); }
  return h > tall ? { ...next, y: it.y + (h - tall) / 2 * aspect } : next;
}
// 사진을 새 자리에 채운다. 자르기는 보던 가운데와 확대한 정도를 지킨다.
function fitPhoto(s, spot, from, to) {
  const { crop, ...rest } = s;
  if (!crop) return { ...rest, ...spot };
  const old = s.w / s.h * from, source = old * crop.h / crop.w, zoom = Math.min(1, crop.w / coverCrop(source, old).w), full = coverCrop(source, spot.w / spot.h * to);
  const w = full.w * zoom, h = full.h * zoom, slide = (at, size) => Math.min(1 - size, Math.max(0, at - size / 2));
  return { ...rest, ...spot, crop: { x: slide(crop.x + crop.w / 2, w), y: slide(crop.y + crop.h / 2, h), w, h } };
}

// ---------- 더한 것 ----------
// 틀에 없는 조각. 틀의 글이나 그림에 얹은 것은 그 조각을 따라가고, 나머지는 장에서 같은 자리에 두되 글을 가리면 가까운 빈 곳으로 옮긴다.
function placeAdded(added, pairs, made, from, to) {
  const lines = added.filter((it) => it.t === 'link'), left = added.filter((it) => it.t !== 'link'), out = new Map(lines.map((it) => [it, it]));
  const words = [...made.values()].filter((it) => ['text', 'table', 'chart'].includes(it.t)).map((it) => inkExtent(it, to));
  const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  while (left.length) {
    // 서로 겹치거나 한 그룹인 것(상자와 그 위의 글)은 함께 움직인다
    const bunch = [left.shift()];
    for (let i = 0; i < bunch.length; i++) for (const it of [...left]) if (it.g && it.g === bunch[i].g || over(inkExtent(it, from), inkExtent(bunch[i], from))) { bunch.push(it); left.splice(left.indexOf(it), 1); }
    const span = (list, a) => list.map((it) => inkExtent(it, a)).reduce((p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]);
    const box = span(bunch, from), mid = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
    const host = [...pairs].filter(([, s]) => made.has(s) && s.w < 95).map(([, s]) => [s, inkExtent(s, from)])
      .filter(([, b]) => mid[0] > b[0] && mid[0] < b[2] && mid[1] > b[1] && mid[1] < b[3]).sort(([, a], [, b]) => (a[2] - a[0]) * (a[3] - a[1]) - (b[2] - b[0]) * (b[3] - b[1]))[0];
    const [was, now] = host ? [host[1], inkExtent(made.get(host[0]), to)] : [[0, 0, 100, 100 / from], [0, 0, 100, 100 / to]];
    // 세로와 가로를 오갈 때마다 줄어 읽을 수 없게 되지 않게, 글은 본문의 가장 작은 크기까지만 줄인다
    const least = Math.min(100 / to / (box[3] - box[1]), Math.max(0, ...bunch.filter((it) => it.t === 'text').map((it) => Math.min(1, 2.5 / it.size))));
    const small = reshapeItems(bunch, from, to, { fit: true, least }), first = span(small, to), half = [(first[2] - first[0]) / 2, (first[3] - first[1]) / 2], middle = [first[0] + half[0], first[1] + half[1]];
    const want = [0, 1].map((i) => now[i] + (mid[i] - was[i]) / (was[i + 2] - was[i]) * (now[i + 2] - now[i]));
    const inside = (v, i) => { const end = i ? 100 / to : 100; return half[i] * 2 >= end ? end / 2 : Math.min(end - half[i], Math.max(half[i], v)); };
    const hidden = (p) => words.reduce((n, b) => n + over(b, [p[0] - half[0], p[1] - half[1], p[0] + half[0], p[1] + half[1]]), 0);
    let spot = want.map(inside);
    if (!host || !['text', 'table', 'chart'].includes(host[0].t)) {
      const size = half[0] * half[1] * 4, bad = (p) => hidden(p) / size * 300 + Math.hypot(p[0] - spot[0], p[1] - spot[1]);
      const spots = [spot]; for (let x = 0; x <= 20; x++) for (let y = 0; y <= 20; y++) spots.push([x * 5, y * 5 / to].map(inside));
      if (hidden(spot) > size * 0.02) spot = spots.map((p) => [bad(p), p]).sort((a, b) => a[0] - b[0])[0][1];
    }
    small.forEach((it, i) => out.set(bunch[i], cleanItem({ ...it, x: it.x + spot[0] - middle[0], y: it.y + (spot[1] - middle[1]) * to }, { keepSpaces: true }) || it));
  }
  return out;
}

const SPOT = ['x', 'y', 'w', 'h', 'size', 'most', 'room', 'id', 'text', 'runs', 'url', 'crop', 'layout', 'long'];
const part = (it, own) => Object.fromEntries(Object.entries(it).filter(([k]) => SPOT.includes(k) === !!own));

function refitSlide(slide, source, pairs, added, dress, from, to, fit) {
  const target = layoutItems(source.id), roles = rolesOf(source.items, target), { to: tone, items: worn } = dress(target);
  const wrote = source.items.some((f) => f.t === 'text' && pairs.has(f) && pairs.get(f).text !== f.text);
  // 자리를 잇던 글이 지워졌으면 갈 곳 없는 고친 글이 그 자리를 쓴다. 떠도는 글로 두면 다음에 모양을 바꿀 때 틀을 놓친다.
  const led = new Set([...roles.values()].flat()), stray = [...pairs.keys()].filter((f) => f.t === 'text' && !led.has(f) && pairs.get(f).text !== f.text);
  for (const [g, list] of roles) if (g.t === 'text' && stray.length && !list.some((f) => pairs.has(f))) roles.set(g, [stray.shift()]);
  const made = new Map(), next = [], loose = new Set();       // loose: 내용이나 글꼴이 바뀌어 화면에서 크기를 맞춰야 하는 것
  target.forEach((g, i) => {
    const h = worn[i], list = roles.get(g), kept = (list || []).filter((f) => pairs.has(f)), f = kept[0], s = pairs.get(f);
    // 이 모양에만 있는 조각. 글을 고친 장에는 틀의 안내 글을 새로 들이지 않는다.
    if (!list) { if (!(wrote && g.t === 'text' && plain(g.text).length > 3)) next.push(h); return; }
    if (!s) return;                                          // 지운 것은 되살리지 않는다
    const [pf, ps, pg, ph] = level(f, s, g, h);
    let it = { ...part(ph, true), ...carry(part(pf), part(ps), part(pg), part(ph), tone) };
    if (!made.has(s) && s.id) it.id = s.id;
    if (it.t === 'shape' && shaped(s)) {
      // 글은 도형이 커지거나 작아진 만큼 크기를 바꾸고, 새 도형에 맞는지는 화면에서 맞춘다
      const { color, hollow, ...rest } = it, { most, ...words } = s;
      it = refill({ ...words, ...rest, t: 'text', bgc: s.bgc, size: (most || s.size) * Math.sqrt(it.w * it.h / to / (s.w * s.h / from)) }, hollow ? '' : color);
      loose.add(it);
    } else if (g.t === 'text' && s.t === 'text') {
      const parts = target.filter((o) => roles.get(o)?.[0] === f), turn = parts.indexOf(g), edited = list.some((o) => pairs.get(o)?.text !== o.text);
      if (edited) {
        const own = s.text.split('\n'), split = parts.length > 1 && own.length === parts.length;
        if (parts.length > 1 && !split && turn) return;      // 나눠 놓은 글의 자리가 남으면 비운다
        // 목록은 줄마다 한 항목이다: 새 자리가 한 줄짜리여도 줄을 잇지 않는다
        const rows = kept.some((o) => pairs.get(o).list), wide = !rows && !g.text.includes('\n') && f.text.includes('\n');
        delete it.runs;
        it.text = split ? own[turn] : kept.map((o) => pairs.get(o).text).join(rows || g.text.includes('\n') ? '\n' : ' ');
        if (wide) it.text = it.text.replace(/\n/g, ' ');
        if (s.runs && it.text.length === s.text.length) it.runs = s.runs;
        if (s.long) Object.assign(it, { long: true, layout: 'slide' });
      } else if (f.text === g.text && !alike(f.runs, s.runs)) { const runs = carry(f.runs, s.runs, g.runs, h.runs, tone, 'runs'); if (runs) it.runs = runs; else delete it.runs; }
      it.size = h.size * (shaped(s) && s.most || s.size) / f.size;
      const auto = h.room && s.size === f.size && !shaped(it);  // 사람이 크기를 바꾸지 않은 큰 글: 새 자리에서도 저절로 맞는다
      if (shaped(it)) { if (edited || it.size !== h.size || it.font !== g.font) loose.add(it); } else if (edited || it.size > h.size * 1.01 || it.font !== g.font) { Object.assign(it, fitWords(it, g, target, to), auto && { y: h.y }); loose.add(it); }
      if (auto) {
        // 새 모양에서 두 줄로 나뉜 제목이거나 두 줄로 나뉜 자리에 옮겨 온 제목이면 빠진 조각의 자리까지 쓴다
        const lines = s.room?.text !== f.room?.text && s.room?.text.split('\n'), pieces = !edited || it.text.split('\n').length === parts.length ? [] : parts.length > 1 ? parts : lines ? target.filter((o) => o.t === 'text' && lines.includes(o.text)) : [];
        Object.assign(it, { room: h.room }, joinedPlace(pieces));
        it.room = { ...it.room, nowSize: it.size };
      }
    } else if (g.t === 'image') {
      if (f.deco && !s.deco) it = fitPhoto({ ...it, url: s.url, crop: s.crop, w: s.w, h: s.h }, { x: h.x, y: h.y, w: h.w, h: h.h }, from, to);
    } else if (g.t === 'table') {
      if (s.cells.length !== f.cells.length) { const { rows, cols, cells } = s; Object.assign(it, { rows, cols, cells }); }
      if (cellsOf(s) !== cellsOf(f)) { it.h = h.h * s.h / f.h; it.y = h.y + (it.h - h.h) / 2; }   // 길어진 만큼 아래로
      it.size = h.size * s.size / f.size;
      if (cellsOf(s) !== cellsOf(f) || it.size !== h.size || it.font !== g.font) loose.add(it);
    }
    if (!made.has(s)) made.set(s, it);
    next.push(it);
  });
  // 새 모양의 틀에 자리가 없는 것 가운데 고쳤거나 연결선이 물린 것은 더한 것처럼 남긴다
  const held = new Set(piecesOf(slide).flatMap((it) => (it.t === 'link' ? [it.from, it.to] : [])));
  const lost = [...pairs].filter(([f, s]) => !made.has(s) && ![...roles.values()].some((list) => list.includes(f)) && (contentOf(f) !== contentOf(s) || held.has(s.id))).map(([, s]) => s);
  const extra = new Set([...added, ...lost]), logos = slide.items.filter(apart), put = placeAdded([...extra], pairs, made, from, to);
  let before = null;
  for (const s of piecesOf(slide)) {
    if (extra.has(s)) { const it = put.get(s); next.splice(before ? next.indexOf(before) + 1 : 0, 0, it); before = it; } else if (made.has(s) && next.includes(made.get(s))) before = made.get(s);
  }
  // 한 장에 둘 수 있는 수를 넘으면 틀의 작은 꾸밈부터 뺀다
  const mine = new Set(put.values()), spare = next.filter((it) => !mine.has(it) && ['shape', 'art'].includes(it.t)).sort((a, b) => a.w * a.h - b.w * b.h);
  while (next.length + logos.length > settings().maxItems && spare.length) next.splice(next.indexOf(spare.shift()), 1);
  const ids = new Set(), items = [...next, ...reshapeItems(logos, from, to, { fit: true })].map((it) => {
    const clean = cleanItem(it, { keepSpaces: true }) || it, out = clean.id ? clean : { ...clean, id: newId('e') };
    if (autoSized(it)) out.room = { ...it.room, nowSize: out.size, nowW: out.w };
    if (loose.has(it)) ids.add(out.id);
    return out;
  });
  return { ...slide, items: fit(items, (it) => ids.has(it.id)) };
}

/**
 * 장들을 새 모양(to)에 맞춘다. sources: 옛 모양(from)에서 찾아 둔 sourcesOf 의 결과. 틀에서 온 장은 새 모양의 틀 자리로, 나머지는 통째로 줄여 맞춘다.
 * 고친 글과 사진, 표, 차트, 색과 글꼴, 로고, 더하거나 지운 것을 지킨다. 지금 설정의 모양이 to 일 때 부른다. 받은 장은 고치지 않는다.
 * fit(조각들, 고친 것인가): 고친 큰 글과 표의 크기를 화면에서 재어 맞추는 함수. 없으면 글자 수로 어림한 크기로 둔다.
 */
export function refitDeck(slides, sources, from, to, fit = (items) => items) {
  const own = slides.map((slide, i) => (sources[i] ? unfit(slide, from) : slide));
  const found = own.map((slide, i) => sources[i] && pairsOf(sources[i].items, piecesOf(slide)));
  const paper = (bg) => backgroundOf(bg)?.bg, votes = (list) => { const out = new Map(); list.forEach((i) => { if (!found[i]) return; tally(paper(sources[i].bg), paper(slides[i].bg), out); for (const [f, s] of found[i].pairs) tally(...level(f, s), out); }); return out; };
  const all = votes(slides.map((_, i) => i));
  const next = slides.map((slide, i) => {
    if (!sources[i]) return { ...slide, items: reshapeItems(slide.items, from, to, { fit: true }) };
    // 이 장에 쓰인 색은 이 장에서 바뀐 대로, 이 장에 없던 색은 자료 전체에서 바뀐 대로
    const map = new Map([...all, ...votes([i])].map(([v, row]) => [v, winner(row)]).filter(([a, b]) => a !== b)), tone = (v) => map.get(v) || v;
    const dress = (items) => {
      const colors = [...map].filter(([v]) => HEX.test(v));
      const worn = colors.length ? restyleDeck([{ bg: sources[i].bg, items }], { colors: {}, map: new Map(colors), aspect: to }).slides[0].items : items;
      return { to: tone, items: worn.map((it) => (it.font && tone(it.font) !== it.font ? { ...it, font: tone(it.font) } : it)) };
    };
    return refitSlide(own[i], sources[i], found[i].pairs, found[i].added, dress, from, to, fit);
  });
  const mine = slides.map((_, i) => i).filter((i) => sources[i]), seated = reseatLogos(mine.map((i) => next[i]), mine.map((i) => slides[i]), from, to);
  mine.forEach((i, k) => { next[i] = seated[k]; });
  return next;
}
