// 학교 로고: 고른 그림을 다듬고(빈 가장자리 자르기, 줄이기), 로고에서 색을 뽑고, 모든 장의 같은 구석에 놓거나 뺀다.
// 위쪽(색 고르기, 자리 정하기)은 화면을 모르는 순수 함수이고, 아래쪽(그림 읽기)만 브라우저의 캔버스를 쓴다.
import { newId, pageLimits, DOCUMENT_LIMITS } from '../src/document.js';
import { boxOfItem } from '../src/links.js';
import { LOGO_ALT, shaped } from '../src/model.js';
import { cameraAllowed, cleanCamera, projectCamera } from '../src/slide-flow.js';

/** 이 설명이 달린 그림을 우리가 놓은 로고로 본다. 다시 넣거나 뺄 때 이것으로 찾는다. */
export { LOGO_ALT };
export const LOGO_CORNERS = Object.freeze(['tr', 'tl', 'br', 'bl']);     // 자동으로 고를 때 앞의 것부터
export const LOGO_SIZE = Object.freeze({ min: 5, max: 30, base: 9 });
export const isSchoolLogo = (item) => item?.t === 'image' && item.alt === LOGO_ALT;

const EDGE = 420;                 // 로고의 긴 쪽(px)
const URL_AIM = 80000;            // 주소의 글자 수. 장마다 그림이 한 번씩 들어가므로 작게 만든다
const FILE_MAX = 20 * 1024 * 1024, SVG_MAX = 5 * 1024 * 1024, PIXEL_MAX = 100e6;
const PLATE_PAD = 0.12;           // 흰 바탕의 여백(로고 넓이의 제곱근에 견준 값)
const PHOTO_MIN = 5;              // 보통 사진의 가장 작은 변(src/model.js 의 cleanItem). 이보다 작으면 작은 조각이라는 표를 단다

const fail = (code) => { throw Object.assign(new Error(code), { code }); };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const good = (v) => Number.isFinite(v) && v > 0;
const round = (v, k) => Math.round(v * k) / k;

// ---------- 색 ----------
const hexOf = (rgb) => `#${rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;
function hueOf(r, g, b) {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  if (!d) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
// 한 가지 색뿐인 로고의 강조색: 찬 색에는 호박색, 따뜻한 색에는 청록색을 곁들인다.
const AMBER = '#e8a126', TEAL = '#2b87ab';

/**
 * 로고의 픽셀(RGBA 배열)에서 대표색과 강조색을 고른다. 투명한 곳, 흰색, 회색, 검정은 세지 않는다.
 * 돌려주는 것: { main, accent }. 색이 거의 없는 로고(검정이나 회색)면 null.
 */
export function colorsFromPixels(data) {
  const bins = new Map();
  let seen = 0, colored = 0;
  for (let i = 0; i + 3 < (data?.length || 0); i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2], max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (min >= 236) continue;
    seen++;
    if (max < 40 || max - min < 28 || (max - min) / max < 0.16) continue;
    colored++;
    const key = (r >> 4) << 8 | (g >> 4) << 4 | b >> 4, bin = bins.get(key);
    if (bin) { bin.n++; bin.r += r; bin.g += g; bin.b += b; } else bins.set(key, { n: 1, r, g, b });
  }
  if (!colored || colored < seen * 0.02) return null;
  // 많이 쓴 색부터 색상(hue)이 가까운 것끼리 묶는다. 가장자리에 번진 옅은 색은 제 색의 묶음으로 들어간다.
  const groups = [];
  for (const bin of [...bins.values()].sort((a, b) => b.n - a.n)) {
    const rgb = [bin.r / bin.n, bin.g / bin.n, bin.b / bin.n], hue = hueOf(...rgb);
    const near = groups.filter((g) => hueGap(g.hue, hue) < 22).sort((a, b) => hueGap(a.hue, hue) - hueGap(b.hue, hue))[0];
    if (near) near.n += bin.n; else groups.push({ n: bin.n, hue, rgb });
  }
  groups.sort((a, b) => b.n - a.n);
  const main = groups[0], other = groups.find((g) => g !== main && hueGap(g.hue, main.hue) >= 30 && g.n >= colored * 0.025);
  return { main: hexOf(main.rgb), accent: other ? hexOf(other.rgb) : main.hue >= 90 && main.hue < 290 ? AMBER : TEAL };
}

// ---------- 가장자리 ----------
/**
 * 그림에서 내용이 있는 네모 { x, y, w, h }. 아무것도 없으면 null.
 * 투명한 가장자리를 먼저 자른다. 남은 것이 투명한 곳 없이 네 귀퉁이가 모두 같은 흰색이면 그 흰 가장자리도 자른다.
 * 자르기만 하고 색은 건드리지 않으므로 로고 안의 흰 부분은 그대로 남는다.
 */
export function contentBox(data, w, h) {
  const bounds = (box, filled) => {
    let l = Infinity, t = Infinity, r = -1, b = -1;
    for (let y = box.y; y < box.y + box.h; y++) for (let x = box.x; x < box.x + box.w; x++) {
      if (!filled((y * w + x) * 4)) continue;
      if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y;
    }
    return r < 0 ? null : { x: l, y: t, w: r - l + 1, h: b - t + 1 };
  };
  const box = bounds({ x: 0, y: 0, w, h }, (i) => data[i + 3] > 10);
  if (!box) return null;
  // 투명한 곳이 남아 있으면 흰 로고를 투명 바탕에 그린 것일 수 있어 흰색을 자르지 않는다.
  if (bounds(box, (i) => data[i + 3] < 245)) return box;
  const at = (x, y) => (y * w + x) * 4, right = box.x + box.w - 1, bottom = box.y + box.h - 1;
  const corners = [at(box.x, box.y), at(right, box.y), at(box.x, bottom), at(right, bottom)];
  const paper = [0, 1, 2].map((k) => corners.reduce((n, i) => n + data[i + k], 0) / 4);
  if (Math.min(...paper) < 232 || corners.some((i) => [0, 1, 2].some((k) => Math.abs(data[i + k] - paper[k]) > 10))) return box;
  return bounds(box, (i) => Math.abs(data[i] - paper[0]) > 22 || Math.abs(data[i + 1] - paper[1]) > 22 || Math.abs(data[i + 2] - paper[2]) > 22);
}

/** 로고의 비율(세로 ÷ 가로)에서 흰 바탕을 깐 그림의 비율을 구한다. 저장한 묶음에 plateRatio 가 없어도 맞게 놓을 수 있다. */
export function plateRatioOf(ratio) {
  const r = good(ratio) ? ratio : 1, pad = 2 * PLATE_PAD * Math.sqrt(r);
  return (r + pad) / (1 + pad);
}

// ---------- 자리 ----------
const aspectOf = (v) => (good(v) ? clamp(v, 1 / 8, 8) : 16 / 9);
/**
 * 장 안에서 로고가 차지하는 크기와 여백(가로는 장 너비의 %, 세로는 장 높이의 %).
 * size 는 정사각형 로고의 너비다. 옆으로 길거나 위로 긴 로고는 같은 값이면 너무 작아 보여 긴 쪽을 최대 1.6배까지 늘린다.
 * 현수막처럼 아주 긴 장은 너비의 % 로만 재면 로고가 장보다 커지므로 덜 커지게 잡는다.
 */
function logoBox(ratio, size, a) {
  const unit = a > 16 / 9 ? Math.sqrt(a * 16 / 9) : a < 9 / 16 ? Math.sqrt(a * 9 / 16) : a;   // 장 높이를 1 로 본 길이
  const short = Math.min(1, a), long = Math.max(1, a), banner = a >= 3 || a <= 0.34;
  const margin = Math.max(0.045 * short, banner ? Math.min(0.12 * short, 0.02 * long) : 0);   // 현수막의 양 끝은 고리를 다는 자리라 더 띄운다
  const side = size / 100 * unit * Math.min(1.6, Math.max(ratio, 1 / ratio) ** 0.35);
  let w = ratio > 1 ? side / ratio : side, h = w * ratio;
  const fit = Math.min(1, (a - 2 * margin) / w, (1 - 2 * margin) / h);
  w *= fit; h *= fit;
  return { w: w / a * 100, h: h * 100, mx: margin / a * 100, my: margin * 100 };
}
// 보통 조각의 크기는 0.1 단위로 저장된다. 그림이 잘리지 않게(틀에 꽉 채워 그린다) 비율이 가장 덜 어긋나는 값을 고른다.
function stored(w, h) {
  if (Math.min(w, h) < PHOTO_MIN + 0.05) return { w: round(w, 1e4), h: round(h, 1e4), layout: 'slide' };
  const per = h / w;
  let best = null;
  for (let k = -3; k <= 3; k++) {
    const tw = round(w + k / 10, 10), th = round(tw * per, 10), off = Math.abs(th / tw / per - 1) + Math.abs(k) * 1e-4;
    if (Math.min(tw, th) >= PHOTO_MIN && (!best || off < best.off)) best = { w: tw, h: th, off };
  }
  return best ? { w: best.w, h: best.h } : { w: round(w, 1e4), h: round(h, 1e4), layout: 'slide' };
}

const full = (it) => it.w >= 90 && it.h >= 90;
// 발표에서 장 전체를 다른 것이 덮는 장: 웹사이트와 HTML, 퀴즈와 한바탕 같은 활동. 로고가 보이지 않거나 누를 곳을 가린다.
// 영상 장면은 바탕에 깔리고 조각이 그 위에 보이므로 놓는다.
const covered = (slide) => !!slide?.web || !!slide?.activity || (slide?.items || []).some((it) => (it?.t === 'web' || it?.t === 'yt') && full(it));

// 글이 실제로 놓인 네모(장 너비의 % 단위). 글상자는 넓어도 글은 가운데에만 있을 때가 많아 글자 수로 어림한다.
// 글을 담은 도형은 도형이 보이므로 그 네모 전체를 본다(장을 가득 채운 것은 바탕이나 마찬가지라 글이 놓인 곳만).
const wide = (line) => Array.from(line).reduce((n, c) => n + (/\s/.test(c) ? 0.32 : /[\u0021-\u007e]/.test(c) ? 0.58 : 0.95), 0);
function inkBox(it, a) {
  const box = boxOfItem(it, a);
  if (it.t !== 'text' || (shaped(it) && !full(it))) return box;
  const em = it.size * (it.bold ? 1.05 : 1), lines = String(it.text || '').split('\n').map((l) => wide(l) * em), inner = Math.max(it.w, 0.1), lh = it.lh || 1.3;
  // 줄은 낱말 사이에서 바뀌고, 상자보다 긴 낱말만 가운데에서 끊긴다
  const rows = String(it.text || '').split('\n').reduce((n, l) => {
    let used = 0;
    for (const word of l.split(' ')) {
      const long = wide(word) * em, next = used ? used + em * 0.32 + long : long;
      if (used && next > inner * 1.02) { n++; used = long; } else used = next;
      while (used > inner * 1.02) { n++; used -= inner; }
    }
    return n + 1;
  }, 0);
  const tall = (rows * lh - (it.bgc ? 0 : Math.max(0, lh - 1.05))) * it.size / 2;          // 첫 줄 위와 끝 줄 아래의 줄 사이는 빈 곳이다
  const hw = it.bgc ? box.hw : Math.min(box.hw, Math.max(...lines) / 2 + it.size * (it.align === 'c' ? 0.2 : 0.1));
  const cx = it.align === 'l' ? box.cx - box.hw + hw : it.align === 'r' ? box.cx + box.hw - hw : box.cx;
  if (!good(it.h)) return { ...box, cx, hw, hh: tall };
  const hh = Math.min(box.hh, tall), up = it.valign === 'middle' ? 0 : it.valign === 'bottom' ? 1 : -1;
  return { ...box, cx, cy: box.cy + up * (box.hh - hh), hw, hh };
}
/** 조각이 실제로 보이는 네모 [왼쪽, 위, 오른쪽, 아래](장 너비의 % 단위). 돌린 조각은 돌린 뒤에 감싸는 네모로 본다. */
export function inkExtent(it, a) {
  const { cx, cy, hw, hh } = inkBox(it, a), t = (Number(it.rot) || 0) * Math.PI / 180, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t));
  const turnX = it.x + (cx - it.x) * Math.cos(t) - (cy - it.y / a) * Math.sin(t), turnY = it.y / a + (cx - it.x) * Math.sin(t) + (cy - it.y / a) * Math.cos(t);
  const w = hw * c + hh * s, h = hw * s + hh * c;
  return [turnX - w, turnY - h, turnX + w, turnY + h];
}
// 로고를 그 네모(장 너비의 % 단위)에 놓을 때 가리는 정도 { sum, hits, lost }. 글과 표는 조금만 닿아도 크게, 꾸밈은 작게 센다.
// hits 는 가려지는 글과 표, 차트의 수이고 lost 는 가려지는 글자 수의 어림이다. 아주 큰 글자의 귀퉁이나 표의 빈 칸은 가려도 읽을 수 있어 작게 나온다.
function cost(items, spot, a) {
  const area = (spot[2] - spot[0]) * (spot[3] - spot[1]);
  let sum = 0, hits = 0, lost = 0;
  for (const it of items) {
    if (!it || isSchoolLogo(it) || it.op === 0) continue;
    const empty = it.t === 'table' && !it.cells?.some((cell) => cell?.text);
    if (full(it) && (empty || ['shape', 'image', 'art'].includes(it.t))) continue;  // 장을 가득 채운 바탕(모눈으로 깐 빈 표도)
    const b = inkExtent(it, a), ox = Math.min(b[2], spot[2]) - Math.max(b[0], spot[0]), oy = Math.min(b[3], spot[3]) - Math.max(b[1], spot[1]);
    if (!(ox > 0 && oy > 0)) continue;
    const part = ox * oy / area;
    if (it.t === 'shape') sum += part > 0.98 ? 0.05 : 0.4 * part;                   // 색을 깐 면 위에 통째로 올라가는 것은 괜찮다
    else if (it.t === 'image') sum += part;
    else if (it.t === 'art' || it.t === 'emoji') sum += 0.7 * part;
    else if (it.t === 'link') sum += 0.2 * part;
    else if (part > 0.01) { sum += 1 + part; hits++; if (!empty) lost += ox * oy / (it.size || 3) ** 2; }
  }
  return { sum, hits, lost };
}
// 네 구석이 모두 막힌 장에서 차례로 해 보는 [크기, 글과 띄울 틈]
const TRIES = [[1, 0.6], [0.8, 0.6], [0.65, 0.6], [0.65, 0]];

/**
 * 로고를 모든 장의 같은 구석에 놓는다. 앞에 놓은 로고가 있으면 바꾼다. 받은 목록과 장은 고치지 않는다.
 * - corner: 'auto' 면 글과 그림을 가장 적게 가리는 구석을 고른다(비기면 오른쪽 위, 왼쪽 위, 오른쪽 아래, 왼쪽 아래 차례).
 *   그 구석에 글이나 표, 차트가 있는 장에서만 비어 있는 다른 구석으로 옮기고, 모두 막혔으면 조금 줄인다. 구석을 골라 주면 모든 장이 그대로 따른다.
 * - home: 'auto' 에서 되도록 쓸 구석을 미리 정한다.
 * - at: 그 장에만 놓는다. 콕 집어 고른 것이므로 skipFirst 보다 먼저다.
 * 돌려주는 것: { slides, placed(놓은 장 수), skipped(자리가 없거나 장 전체가 웹사이트나 활동이라 건너뛴 장 수), corner(놓은 구석), moved(다른 구석으로 옮긴 장 수) }
 */
export function placeLogo(slides, logo, { corner = 'auto', home = '', size = LOGO_SIZE.base, plate = false, skipFirst = false, aspect, at } = {}) {
  const list = Array.isArray(slides) ? slides : [], a = aspectOf(aspect), one = at !== undefined && at !== null;
  const onPlate = !!plate && !!logo?.plate, url = onPlate ? logo.plate : logo?.url, raw = good(logo?.ratio) ? logo.ratio : 1;
  const fixed = LOGO_CORNERS.includes(corner) ? corner : null;
  if (typeof url !== 'string' || !url) return { slides, placed: 0, skipped: 0, corner: fixed || LOGO_CORNERS[0], moved: 0 };
  const ratio = onPlate ? (good(logo.plateRatio) ? logo.plateRatio : plateRatioOf(raw)) : raw;
  const whole = clamp(Number.isFinite(Number(size)) && size !== null ? Number(size) : LOGO_SIZE.base, LOGO_SIZE.min, LOGO_SIZE.max);
  const base = logoBox(ratio, whole, a);
  const spotOf = (c, box = base) => ({ x: c[1] === 'r' ? 100 - box.mx - box.w / 2 : box.mx + box.w / 2, y: c[0] === 'b' ? 100 - box.my - box.h / 2 : box.my + box.h / 2 });
  const itemFor = (slide, where, box = base) => {
    // 장을 확대해 보여 주는 화면(camera)이 있으면 그 화면의 구석에 온다.
    const cam = cameraAllowed(slide) && cleanCamera(slide.camera) || { x: 50, y: 50, z: 1 }, spot = spotOf(where, box);
    const { w, h, layout } = stored(box.w / cam.z, box.h / cam.z);
    return {
      t: 'image', ...(layout ? { layout } : {}), x: round(cam.x + (spot.x - 50) / cam.z, 1e4), y: round(cam.y + (spot.y - 50) / cam.z, 1e4), rot: 0, op: 100, lock: false,
      // 장마다 다시 날아오거나 흔들리지 않게 가만히 둔다. 이어 움직이기는 같은 그림끼리 저절로 짝지으므로 morphKey 는 달지 않는다.
      an: 'none', lp: 'none', fx: false, fy: false, w, h, mask: 'none', url, alt: LOGO_ALT,
    };
  };
  const roomFor = (slide) => {
    const items = Array.isArray(slide.items) ? slide.items : [], rest = items.filter((it) => !isSchoolLogo(it));
    const small = rest.length < items.length ? [...rest, itemFor(slide, 'tr')] : rest;
    const limits = pageLimits({ items: small }, DOCUMENT_LIMITS);
    return rest.length < limits.items && rest.filter((it) => it?.t === 'image').length < limits.photos;
  };
  const wanted = (i) => (one ? i === at : !(skipFirst && i === 0));
  const able = list.map((slide, i) => wanted(i) && !!slide && !covered(slide) && roomFor(slide));

  const shown = (i) => projectCamera({ ...list[i], items: Array.isArray(list[i].items) ? list[i].items : [] }).items;
  const costOf = (items, c, box = base, gap = TRIES[0][1]) => { const { x, y } = spotOf(c, box); return cost(items, [x - box.w / 2 - gap, (y - box.h / 2) / a - gap, x + box.w / 2 + gap, (y + box.h / 2) / a + gap], a); };
  const views = fixed ? [] : list.map((slide, i) => able[i] && shown(i));
  let where = fixed || home;
  if (!where) {
    const costs = LOGO_CORNERS.map((c, order) => views.reduce((sum, items) => sum + (items ? costOf(items, c).sum + order * 0.01 : 0), 0));       // 거의 비기면 앞의 구석
    where = LOGO_CORNERS[costs.indexOf(Math.min(...costs))];
  }
  // 그 장에서 놓을 [구석, 크기]
  const placeOf = (i) => {
    if (fixed || !costOf(views[i], where).hits) return [where, base];
    let best = null;
    for (const [k, gap] of TRIES) {
      const box = logoBox(ratio, whole * k, a);
      best = LOGO_CORNERS.map((c) => ({ c, box, ...costOf(views[i], c, box, gap) })).sort((p, q) => !!p.hits - !!q.hits || p.lost - q.lost || p.sum - q.sum)[0];
      if (!best.hits) break;
    }
    return [best.c, best.box];
  };

  let placed = 0, skipped = 0, moved = 0;
  const next = list.map((slide, i) => {
    if (!wanted(i)) return !one && i === 0 && slide ? without(slide) : slide;
    if (!able[i]) { skipped++; return without(slide); }      // 옛 로고가 남아 두 가지 로고가 섞이지 않게
    placed++;
    const items = Array.isArray(slide.items) ? slide.items : [], old = items.filter(isSchoolLogo), [corner, box] = placeOf(i), fresh = itemFor(slide, corner, box);
    if (corner !== where) moved++;
    // 앞에 놓은 로고의 이름표를 물려받아야 그 로고에 이은 연결선이 끊기지 않는다.
    const id = old.find((it) => it.id)?.id || newId('e');
    if (old.length === 1 && items[items.length - 1] === old[0] && old[0].id && same(old[0], { ...fresh, id })) return slide;
    return { ...slide, items: [...items.filter((it) => !isSchoolLogo(it)), { ...fresh, id }] };
  });
  return { slides: next, placed, skipped, corner: where, moved };
}
const same = (a, b) => { const keys = Object.keys(b); return Object.keys(a).length === keys.length && keys.every((k) => a[k] === b[k]); };
const without = (slide) => (slide?.items?.some?.(isSchoolLogo) ? { ...slide, items: slide.items.filter((it) => !isSchoolLogo(it)) } : slide);

/**
 * 모양을 바꾼 장들(slides)의 로고를 새 모양의 구석에 다시 놓는다. before: 바꾸기 전의 장들, from · to: 장의 가로 ÷ 세로.
 * 자료에서 가장 많이 쓴 구석을 그대로 쓰고, 글을 가리면 '알아서'처럼 비어 있는 구석으로 옮긴다.
 * 글을 가려도 모든 장이 한 구석이었으면 직접 고른 구석이니 그대로 따르고, 구석에 없던 로고(손으로 옮긴 것)는 건드리지 않는다.
 */
export function reseatLogos(slides, before, from, to) {
  const spots = before.map((slide) => {
    const old = slide.items.find(isSchoolLogo);
    if (!old) return null;
    const corner = (old.y < 50 ? 't' : 'b') + (old.x < 50 ? 'l' : 'r'), logo = { url: old.url, ratio: old.h / old.w / from }, { z } = cameraAllowed(slide) && cleanCamera(slide.camera) || { z: 1 };
    const size = old.w * z / logoBox(logo.ratio, 10, from).w * 10, put = placeLogo([slide], logo, { corner, size, aspect: from }).slides[0].items.find(isSchoolLogo);
    return put && Math.abs(put.x - old.x) < 1 && Math.abs(put.y - old.y) < 1 ? { corner, logo, size } : null;
  });
  const found = spots.filter(Boolean), most = (c) => found.filter((v) => v.corner === c).length;
  if (!found.length) return slides;
  const home = LOGO_CORNERS.reduce((a, b) => (most(b) > most(a) ? b : a)), size = Math.max(...found.map((v) => v.size));
  const put = (slide, i, aspect, corner) => placeLogo([slide], spots[i].logo, { corner, home, size, aspect });
  const corner = most(home) === found.length && before.some((slide, i) => spots[i] && put(slide, i, from, 'auto').moved) ? home : 'auto';
  return slides.map((slide, i) => (spots[i] ? put(slide, i, to, corner).slides[0] : slide));
}

/** 우리가 놓은 로고를 모두 뺀다. removed 는 로고를 뺀 장의 수이고, 로고가 없던 장은 같은 객체로 남는다. */
export function removeLogo(slides) {
  if (!hasLogo(slides)) return { slides, removed: 0 };
  let removed = 0;
  return { slides: slides.map((slide) => { const next = without(slide); if (next !== slide) removed++; return next; }), removed };
}
export const hasLogo = (slides) => Array.isArray(slides) && slides.some((slide) => Array.isArray(slide?.items) && slide.items.some(isSchoolLogo));

// ---------- 그림 읽기(브라우저) ----------
const openImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(Object.assign(new Error('LOGO_UNREADABLE'), { code: 'LOGO_UNREADABLE' }));
  img.src = src;
});
async function openBlob(blob) {
  const src = URL.createObjectURL(blob);
  try { return await openImage(src); } finally { URL.revokeObjectURL(src); }
}
const readText = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result)); r.onerror = () => reject(r.error);
  r.readAsText(blob);
});
function paint(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w)); canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  draw(ctx, canvas.width, canvas.height);
  return canvas;
}
const pixelsOf = (canvas) => canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data;

const UNIT = { '': 1, px: 1, pt: 4 / 3, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 };
const lengthOf = (value) => { const m = /^\s*([\d.]+(?:e[+-]?\d+)?)\s*([a-z]*)\s*$/i.exec(value || ''), n = m && Number(m[1]) * UNIT[m[2].toLowerCase()]; return good(n) ? n : 0; };
/**
 * SVG 는 <img> 로만 그린다. 그 안에서는 스크립트가 돌지 않고 바깥 파일도 받지 않는다. 문서에는 넣지 않는다.
 * 크기를 적지 않은 SVG 는 브라우저마다 다르게(작게, 또는 0 으로) 읽히므로 그릴 크기를 적어 준다.
 */
function readSvg(text) {
  let source = text.replace(/^\uFEFF/, '');
  // xmlns 가 빠진 SVG(웹페이지에서 복사한 것)는 그림으로 열리지 않아 채워 준다.
  source = source.replace(/<svg\b[^>]*>/i, (tag) => (/\sxmlns\s*=/.test(tag) ? tag : tag.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"')));
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml'), root = doc.documentElement;
  if (root?.localName !== 'svg' || doc.querySelector('parsererror')) fail('LOGO_UNREADABLE');
  // 받지 못하는 바깥 그림은 깨진 그림 표시로 그려지고, foreignObject 는 캔버스를 읽지 못하게 막는 브라우저가 있어 미리 뺀다.
  for (const node of [...doc.querySelectorAll('script, foreignObject, image, feImage')]) {
    const href = [...node.attributes].find((a) => a.localName === 'href')?.value || '';
    if (!/image$/i.test(node.localName) || !/^\s*(?:data:|#)/i.test(href)) node.remove();
  }
  const seen = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const vb = seen.length === 4 && seen.every(Number.isFinite) && seen[2] > 0 && seen[3] > 0 ? seen
    : [0, 0, lengthOf(root.getAttribute('width')) || 1024, lengthOf(root.getAttribute('height')) || 1024];
  root.setAttribute('viewBox', vb.join(' '));
  root.removeAttribute('preserveAspectRatio');
  const style = root.getAttribute('style') || '';
  return { ratio: vb[3] / vb[2], open: (w, h) => {
    root.setAttribute('width', w); root.setAttribute('height', h);
    root.setAttribute('style', `${style};width:${w}px!important;height:${h}px!important`);
    return openBlob(new Blob([new XMLSerializer().serializeToString(doc)], { type: 'image/svg+xml' }));
  } };
}
const within = (ratio, edge) => { const w = ratio > 1 ? edge / ratio : edge; return [Math.max(1, Math.round(w)), Math.max(1, Math.round(w * ratio))]; };

async function trimSvg(blob) {
  if (blob.size > SVG_MAX) fail('LOGO_TOO_BIG');
  const svg = readSvg(await readText(blob)), [w, h] = within(svg.ratio, 1024), first = await svg.open(w, h);
  const look = paint(w, h, (ctx) => ctx.drawImage(first, 0, 0, w, h)), box = contentBox(pixelsOf(look), w, h);
  if (!box) fail('LOGO_EMPTY');
  // 큰 종이에 작게 그린 로고도 또렷하게, 자른 곳이 420px 가 되도록 다시 그린다.
  const k = Math.min(EDGE / Math.max(box.w, box.h), 8), big = await svg.open(Math.round(w * k), Math.round(h * k));
  return paint(box.w * k, box.h * k, (ctx) => ctx.drawImage(big, -box.x * k, -box.y * k, w * k, h * k));
}
async function trimPhoto(blob) {
  const img = await openBlob(blob), sw = img.naturalWidth, sh = img.naturalHeight;
  if (!sw || !sh) fail('LOGO_UNREADABLE');
  if (sw * sh > PIXEL_MAX) fail('LOGO_TOO_BIG');
  const k = Math.min(1, 1200 / Math.max(sw, sh)), look = paint(sw * k, sh * k, (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h));
  const box = contentBox(pixelsOf(look), look.width, look.height);
  if (!box || Math.max(box.w, box.h) < 4) fail('LOGO_EMPTY');
  const fx = sw / look.width, fy = sh / look.height, w = box.w * fx, h = box.h * fy, s = Math.min(1, EDGE / Math.max(w, h));
  return paint(w * s, h * s, (ctx, cw, ch) => ctx.drawImage(img, box.x * fx, box.y * fy, w, h, 0, 0, cw, ch));
}

// 투명한 곳을 살리려고 PNG 로 만든다. 크면 WebP(투명한 곳 없는 그림은 JPG)로, 그래도 크면 조금씩 줄인다. 사파리는 WebP 를 만들지 못해 PNG 를 준다.
function encode(canvas) {
  const long = Math.max(canvas.width, canvas.height), data = pixelsOf(canvas);
  let solid = true, best = '';
  for (let i = 3; i < data.length && solid; i += 4) solid = data[i] === 255;
  for (const edge of [long, 340, 260, 200]) {
    if (edge > long) continue;
    const c = edge === long ? canvas : paint(canvas.width * edge / long, canvas.height * edge / long, (ctx, w, h) => ctx.drawImage(canvas, 0, 0, w, h));
    for (const [type, quality] of [['image/png'], solid ? ['image/jpeg', 0.9] : ['image/webp', 0.9]]) {
      const url = c.toDataURL(type, quality);
      if (url.startsWith(`data:${type};base64,`) && (!best || url.length < best.length)) best = url;
      if (best && best.length <= URL_AIM) return best;
    }
  }
  return best || fail('LOGO_UNREADABLE');
}
function plated(canvas) {
  const pad = PLATE_PAD * Math.sqrt(canvas.width * canvas.height), k = Math.min(1, EDGE / (Math.max(canvas.width, canvas.height) + 2 * pad));
  return paint((canvas.width + 2 * pad) * k, (canvas.height + 2 * pad) * k, (ctx, w, h) => {
    const r = Math.min(w, h) * 0.14;
    ctx.beginPath(); ctx.moveTo(r, 0); ctx.arcTo(w, 0, w, h, r); ctx.arcTo(w, h, 0, h, r); ctx.arcTo(0, h, 0, 0, r); ctx.arcTo(0, 0, w, 0, r); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.drawImage(canvas, pad * k, pad * k, canvas.width * k, canvas.height * k);
  });
}

/**
 * 고른 그림(PNG, JPG, WebP, SVG, GIF)을 자료에 넣을 로고로 다듬는다.
 * 돌려주는 것: { url, ratio(세로 ÷ 가로), plate(흰 둥근 바탕을 깐 그림), plateRatio }. 파일은 보통 60KB 아래다.
 * 쓸 수 없으면 code 가 달린 오류를 던진다: LOGO_UNREADABLE(그림이 아님), LOGO_EMPTY(빈 그림), LOGO_TOO_BIG(너무 큼).
 */
export async function prepareLogo(blob) {
  if (!blob || !Number.isFinite(blob.size)) fail('LOGO_UNREADABLE');
  if (!blob.size) fail('LOGO_EMPTY');
  if (blob.size > FILE_MAX) fail('LOGO_TOO_BIG');
  try {
    // 종류가 적히지 않은 파일도 있어 첫머리의 글도 본다.
    const svg = /svg/i.test(blob.type) || /\.svg$/i.test(blob.name || '') || /^\uFEFF?\s*<(?:\?xml|!--|!doctype\s+svg|svg)/i.test(await readText(blob.slice(0, 400)));
    const canvas = await (svg ? trimSvg(blob) : trimPhoto(blob)), plate = plated(canvas);
    return { url: encode(canvas), ratio: canvas.height / canvas.width, plate: encode(plate), plateRatio: plate.height / plate.width };
  } catch (error) {
    if (/^LOGO_/.test(error?.code || '')) throw error;
    throw Object.assign(new Error('LOGO_UNREADABLE'), { code: 'LOGO_UNREADABLE', cause: error });
  }
}

/** 로고 그림의 대표색과 강조색 { main, accent }. 검정이나 회색뿐이면 null. */
export async function logoColors(url) {
  const img = await openImage(url), k = Math.min(1, 320 / Math.max(img.naturalWidth, img.naturalHeight));
  // 줄이면서 섞인 색이 생기지 않게 가까운 점의 색을 그대로 쓴다.
  return colorsFromPixels(pixelsOf(paint(img.naturalWidth * k, img.naturalHeight * k, (ctx, w, h) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(img, 0, 0, w, h); })));
}
