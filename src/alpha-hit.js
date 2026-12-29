// 그림의 투명한 곳을 눌렀는지 본다(배경을 지운 사진, 오려 낸 그림). 그런 곳은 그 밑의 요소가 눌린다.
// 그림을 작게 한 번 그려 어디가 비었는지 적어 두고(그림마다 한 번), 누른 점과 그 둘레를 거기서 찾는다.
const SIDE = 256, KEEP = 24, CLEAR = 24;      // 적어 두는 그림의 긴 쪽, 적어 둘 그림 수, 이보다 옅으면 빈 곳(0~255)
const seen = new Map();                       // 그림 주소 → { w, h, alpha } 또는 null(투명한 곳이 없거나 읽을 수 없다)

function alphaOf(img) {
  const key = img.currentSrc || img.src;
  if (seen.has(key)) return seen.get(key);
  if (!img.complete || !img.naturalWidth) return null;
  const k = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
  let map = null;
  try {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    const { data } = g.getImageData(0, 0, w, h), alpha = new Uint8Array(w * h);
    let empty = false;
    for (let i = 0; i < alpha.length; i++) { alpha[i] = data[i * 4 + 3]; empty ||= alpha[i] < CLEAR; }
    if (empty) map = { w, h, alpha };
  } catch { /* 다른 사이트의 그림은 읽을 수 없다: 꽉 찬 그림으로 본다 */ }
  if (seen.size >= KEEP) seen.delete(seen.keys().next().value);
  seen.set(key, map);
  return map;
}

/** 그림에서 투명한 곳의 비율(0~1). 꽉 찬 사진이거나 읽을 수 없는 그림이면 0. */
export function clearShare(img) {
  const map = img && alphaOf(img);
  return map ? map.alpha.filter((a) => a < CLEAR).length / map.alpha.length : 0;
}

/**
 * 상자 안의 한 점이 그림의 어디인가(0~1)와 그림 전체가 놓인 크기. at 은 상자 가운데에서 잰 거리.
 * 자른 그림(crop)은 그 칸이 상자에 꼭 맞고, 아니면 가득 채운다(cover: 넘치는 쪽이 양쪽으로 똑같이 잘려 있다).
 */
export function pointIn(at, box, ratio, crop) {
  if (crop) return { u: crop.x + (at.x / box.w + 0.5) * crop.w, v: crop.y + (at.y / box.h + 0.5) * crop.h, w: box.w / crop.w, h: box.h / crop.h };
  const wide = box.w / box.h > ratio, w = wide ? box.w : box.h * ratio, h = wide ? box.w / ratio : box.h;
  return { u: at.x / w + 0.5, v: at.y / h + 0.5, w, h };
}

/** 누른 점(at: 상자 가운데에서 잰 거리)과 그 둘레 slack 픽셀이 모두 투명한가 */
export function clearPoint(img, at, box, slack = 0, crop) {
  const map = alphaOf(img);
  if (!map || !(box.w > 0) || !(box.h > 0)) return false;
  const { u, v, w, h } = pointIn(at, box, img.naturalWidth / img.naturalHeight, crop);
  const rx = Math.ceil(slack / w * map.w), ry = Math.ceil(slack / h * map.h);
  const cx = Math.floor(u * map.w), cy = Math.floor(v * map.h);
  for (let y = Math.max(0, cy - ry); y <= Math.min(map.h - 1, cy + ry); y++)
    for (let x = Math.max(0, cx - rx); x <= Math.min(map.w - 1, cx + rx); x++) if (map.alpha[y * map.w + x] >= CLEAR) return false;
  return true;
}
