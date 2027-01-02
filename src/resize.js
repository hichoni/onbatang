// Pointer resizing uses the item's local axes, rather than its distance from the
// centre. The actual painted box is separate from the padded selection outline.
import { cleanItem, scaleItem, placeRange } from './model.js';

// 변 손잡이: 오른쪽(wide) · 아래(tall) · 왼쪽(left) · 위(top). 나머지는 모서리(nw · ne · sw · se).
const SIDES = { wide: { x: 1, y: 0 }, tall: { x: 0, y: 1 }, left: { x: -1, y: 0 }, top: { x: 0, y: -1 } };
export const handleAxes = handle => SIDES[handle] || {
  x: handle.includes('w') ? -1 : 1,
  y: handle.includes('n') ? -1 : 1,
};
const validBox = box => ['width', 'height', 'stageWidth', 'stageHeight'].every(k => Number.isFinite(box[k]) && box[k] > 0);

/** Keep the opposite corner/edge still after model limits or text reflow. */
export function anchorResizedItem(item, next, box) {
  if (!validBox(box) || box.centered) return { ...next, x: item.x, y: item.y };
  const { x, y } = handleAxes(box.handle || 'se');
  const localX = x * (box.afterWidth - box.width) / 2;
  const localY = y * (box.afterHeight - box.height) / 2;
  const rad = (item.rot || 0) * Math.PI / 180;
  return {
    ...next,
    x: item.x + (localX * Math.cos(rad) - localY * Math.sin(rad)) / box.stageWidth * 100,
    y: item.y + (localX * Math.sin(rad) + localY * Math.cos(rad)) / box.stageHeight * 100,
  };
}

// scaleItem also scales the font. Text width and font limits must all constrain
// the same scale, so reaching a width limit cannot distort a Shift resize.
function proportionalItem(item, factor) {
  let k = Math.max(0.000001, factor);
  for (let pass = 0; pass < 3; pass++) {
    const next = scaleItem(item, k);
    const ratios = ['w', 'h', 'size'].filter(key => Number.isFinite(item[key]) && item[key] > 0).map(key => next[key] / item[key]);
    const real = k >= 1 ? Math.min(...ratios) : Math.max(...ratios);
    if (Math.abs(real - k) < 0.000001) return next;
    k = real;
  }
  return scaleItem(item, k);
}

/**
 * Resize a clean item from pointer displacement in CSS pixels. Shift preserves
 * the ratio; Ctrl keeps the centre. Ordinary text keeps its font and natural
 * height, while imported fixed-height text resizes its frame. Emoji retain their
 * intrinsic ratio because their model stores a font size, not an image frame.
 * Existing cleaning/size limits remain the only limits on saved dimensions.
 */
export function resizeItemFromHandle(item, box) {
  if (!validBox(box) || item.lock) return item;
  const { width, height, stageWidth, stageHeight, handle = 'se', centered = false } = box;
  const { x, y } = handleAxes(handle);
  const rad = (item.rot || 0) * Math.PI / 180;
  const dx = (Number(box.dx) || 0) * Math.cos(rad) + (Number(box.dy) || 0) * Math.sin(rad);
  const dy = -(Number(box.dx) || 0) * Math.sin(rad) + (Number(box.dy) || 0) * Math.cos(rad);
  const multiple = centered ? 2 : 1;
  const proportional = box.proportional || item.t === 'emoji';
  const denominator = x * x * width * width + y * y * height * height;
  const factor = 1 + multiple * (x * width * dx + y * height * dy) / denominator;
  const targetWidth = width + x * dx * multiple;
  const targetHeight = height + y * dy * multiple;
  const naturalText = item.t === 'text' && !Number.isFinite(item.h);
  const targetAt = progress => {
    if (proportional) return proportionalItem(item, 1 + (factor - 1) * progress);
    const clean = cleanItem({
      ...item,
      w: item.w * Math.max(0, width + (targetWidth - width) * progress) / width,
      ...(!naturalText ? { h: item.h * Math.max(0, height + (targetHeight - height) * progress) / height } : {}),
    }, { keepSpaces: true });
    // Preserve all authored metadata and properties; only cleaned dimensions
    // change. No new layout marker or storage schema is needed for resizing.
    return { ...item, w: clean.w, ...(!naturalText && Number.isFinite(clean.h) ? { h: clean.h } : {}) };
  };
  const target = targetAt(1);
  const sizeAt = progress => {
    if (progress === 1) return target;
    if (proportional) return proportionalItem(item, 1 + ((item.t === 'text' ? target.size / item.size : target.w / item.w) - 1) * progress);
    const clean = cleanItem({ ...item, w: item.w + (target.w - item.w) * progress,
      ...(!naturalText ? { h: item.h + (target.h - item.h) * progress } : {}),
    }, { keepSpaces: true });
    return { ...item, w: clean.w, ...(!naturalText && Number.isFinite(clean.h) ? { h: clean.h } : {}) };
  };
  const painted = next => ({
    ...box,
    afterWidth: width * next.w / item.w,
    afterHeight: Number.isFinite(item.h) ? height * next.h / item.h
      : proportional ? height * (item.t === 'text' ? next.size / item.size : next.w / item.w) : height,
  });
  // Saved centres stay within the existing 0..100 model contract. Stop the
  // size change at that boundary instead of clamping the centre and moving the
  // opposite corner. Limits are evaluated after dimension cleaning/rounding.
  let progress = 1;
  for (let pass = 0; pass < 8; pass++) {
    const next = sizeAt(progress);
    const size = painted(next), anchored = anchorResizedItem(item, next, size);
    let allowed = 1;
    for (const key of ['x', 'y']) {
      const delta = anchored[key] - item[key], [lo, hi] = key === 'y' ? placeRange(item, size.afterHeight / stageHeight * 100) : [0, 100];
      if (anchored[key] < lo && delta < 0) allowed = Math.min(allowed, (lo - item[key]) / delta);
      if (anchored[key] > hi && delta > 0) allowed = Math.min(allowed, (hi - item[key]) / delta);
    }
    if (allowed === 1) return anchored;
    progress *= Math.max(0, allowed - 0.00001);
  }
  return item;
}

// ---------- 숫자로 적는 자리와 크기 ----------
// 모두 장의 너비 · 높이를 100 으로 본 값이다. 가로 · 세로는 돌리기 전 상자의 왼쪽 위를 가리킨다.
// size { w, h }: 화면에서 잰 그 조각의 너비 · 높이(글상자의 높이와 이모지는 그려 봐야 안다).
const show = (v, digits = 10) => Math.round(v * digits) / digits + 0;          // + 0: -0 을 0 으로
/** 비율을 지키는 종류(한쪽을 바꾸면 다른 쪽도 따라간다). */
export const keepsRatio = item => item?.t === 'emoji' || item?.t === 'math' || !!item?.qr;
/** 숫자 칸에 보일 값과 고칠 수 있는지: { x, y, w, h, rot, autoHeight }. autoHeight: 글에 맞춰 높이가 정해지는 글상자. */
export function frameOf(item, size) {
  return {
    x: show(item.x - size.w / 2), y: show(item.y - size.h / 2), w: show(size.w), h: show(size.h), rot: show(item.rot || 0, 1),
    autoHeight: item.t === 'text' && !Number.isFinite(item.h),
  };
}
/**
 * 숫자 칸 하나(key: 'x' · 'y' · 'w' · 'h' · 'rot')를 value 로 바꾼 조각. 크기를 바꾸면 왼쪽 위가 그대로 있고, 돌리면 가운데가 그대로 있다.
 * 한도는 cleanItem 의 것을 그대로 따른다. 바꿀 수 없는 값이면 받은 조각을 그대로 돌려준다.
 * measure(조각): 크기를 바꾼 뒤의 너비 · 높이를 다시 재는 함수(글이 다시 줄바꿈되면 높이가 달라진다). 없으면 비율로 셈한다.
 */
export function setFrame(item, key, value, size, measure = null) {
  if (!item || item.lock || item.t === 'link' || !Number.isFinite(value) || !(size?.w > 0) || !(size?.h > 0)) return item;
  const clean = next => cleanItem(next, { keepSpaces: true }) || item;
  if (key === 'rot') return clean({ ...item, rot: ((Math.round(value) + 180) % 360 + 360) % 360 - 180 || 0 });
  if (key === 'x' || key === 'y') return clean({ ...item, [key]: value + (key === 'x' ? size.w : size.h) / 2 });
  if (key !== 'w' && key !== 'h') return item;
  let sized;
  if (keepsRatio(item)) sized = clean(scaleItem(item, Math.max(0.000001, value / size[key])));
  else if (key === 'h' && !Number.isFinite(item.h)) return item;
  else sized = clean({ ...item, [key]: value });
  const kx = sized.w / item.w, after = measure?.(sized) || { w: size.w * kx, h: Number.isFinite(item.h) ? size.h * sized.h / item.h : keepsRatio(item) ? size.h * kx : size.h };
  return clean({ ...sized, x: item.x - size.w / 2 + after.w / 2, y: item.y - size.h / 2 + after.h / 2 });
}
