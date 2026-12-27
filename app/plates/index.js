// 틀에 놓는 그림(app/plates/*.webp). 모두 온바탕이 tools/plates 의 장면을 직접 그린 것이고, 다른 곳의 그림이나 사진은 쓰지 않는다.
// 미리보기에서는 파일 주소로 보이고, 틀을 자료에 넣을 때에는 loadPlates 로 그림을 먼저 받아 자료 안에 담는다(사진과 같은 data 주소).
// 그래서 저장한 자료는 이 파일들이 없어도 그대로 열린다.
import { PLATE_SIZES } from './list.js';

const loaded = new Map();
export const hasPlate = (id) => Object.hasOwn(PLATE_SIZES, id);
/** 그림의 가로 ÷ 세로 */
export const plateRatio = (id) => PLATE_SIZES[id][0] / PLATE_SIZES[id][1];
const fileOf = (id) => new URL(`./${id}.webp`, import.meta.url).href;
/** 지금 쓸 주소: 받아 두었으면 data 주소, 아니면 파일 주소 */
export const plateUrl = (id) => loaded.get(id) || fileOf(id);
let files = null;
/** 틀의 그림 파일 주소인가(미리보기에서만 쓴다) */
export const isPlateFile = (url) => (files ||= new Set(Object.keys(PLATE_SIZES).map(fileOf))).has(url);

const asData = (blob) => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });
const waiting = new Map();
const load = (id) => {
  if (loaded.has(id)) return Promise.resolve();
  if (!waiting.has(id)) waiting.set(id, (async () => {
    const response = await fetch(fileOf(id));
    if (!response.ok) throw Error(`plate ${id}: ${response.status}`);
    loaded.set(id, await asData(new Blob([await response.arrayBuffer()], { type: 'image/webp' })));
  })().finally(() => waiting.delete(id)));
  return waiting.get(id);
};
const idOf = (url) => /\/plates\/([\w-]+)\.webp$/.exec(url)?.[1];
/** 이 요소들이 쓰는 틀 그림을 모두 받아 둔다. 하나라도 받지 못하면 실패한다. 받을 것이 없으면 null(기다릴 것이 없다). */
export function loadPlates(items) {
  const ids = [...new Set(items.filter((it) => it?.t === 'image' && isPlateFile(it.url)).map((it) => idOf(it.url)))];
  return ids.length ? Promise.all(ids.map(load)) : null;
}
