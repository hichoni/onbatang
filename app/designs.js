import {flowFields,cleanMorphKey} from '../src/slide-flow.js';
import {cleanStory,copyStoryBindings} from '../src/story.js';
// 미니캔 앱의 규칙: 그림 한 편의 기록, 화면 비율, 이름, 차례, 내려받는 크기.
// DOM·저장소를 쓰지 않는 순수 함수만 둔다. 디자인 그 자체({ bg, items })의 모양과 정리는 모듈(src/model.js)의 것을 쓴다.
//
// 그림 한 편은 슬라이드 여러 장으로 되어 있다: { id, name, ratio, slides: [{ bg, items }, …], uploads: [사진(data 주소), …], updatedAt }
// 슬라이드에는 움직임(pa · tr)과 영상 장면(video: 그 장의 바탕에 까는 영상)이 딸릴 수 있다. 영상 파일은 이 기기에만 있고(videos.js), 슬라이드에는 그 열쇠와 쓰는 구간만 적힌다.
// (슬라이드가 생기기 전의 기록은 design 하나만 가지고 있다. 읽을 때 슬라이드 한 장짜리로 바꾼다.)
// uploads 는 그 그림에 올린 파일들이다(업로드 칸의 "올린 파일"). 슬라이드에서 쓰는 사진은 모두 여기에도 있고,
// 올려 두기만 하고 아직 쓰지 않은 사진도 여기에 남는다. 이 칸이 없는 예전 기록은 슬라이드에서 쓰는 사진들로 읽는다.
// 그림은 이 기기(브라우저의 IndexedDB, store.js)에만 저장된다. 서버로는 아무것도 보내지 않는다.

/** 고를 수 있는 화면 비율(aspect 는 가로 ÷ 세로). */
import { cleanEffect, effectable } from '../src/effect-assets.js';
import { SCHEMA_VERSION, DOCUMENT_LIMITS, DocumentError, fail, isId, newId, legacyId, cleanSize, metadata, cleanAssets, validatePageInput, validateReferences, slideNotes, slideHidden, slideTopic, slideDur, slideVoice, cleanRoom, LOGO_ALT } from '../src/document.js';
import { relink } from '../src/links.js';
import { moveGo } from '../src/go.js';
import { cleanActivity } from '../src/activity.js';
import {cleanCrop} from '../src/crop.js';
import {cleanRuns} from '../src/runs.js';
import {designWeb} from '../src/web.js';
import {designLive} from '../src/live.js';
import {cleanChart} from '../src/chart.js';
import {cleanMath} from '../src/math.js';
import {cleanTable} from '../src/table.js';
export { SCHEMA_VERSION, DocumentError };

export const RATIOS = [
  { id: '1:1', name: '정사각형', desc: '카드 한 장', aspect: 1 },
  { id: '4:5', name: '세로', desc: '포스터처럼', aspect: 4 / 5 },
  { id: '16:9', name: '가로', desc: '발표 화면처럼', aspect: 16 / 9 },
  { id: '9:16', name: '길게', desc: '휴대폰 화면처럼', aspect: 9 / 16 },
  // A4: 정수 비율(mm)로 적는다. 0.173.0 이하도 이 비율의 자료를 그대로 연다(이름만 "원본 비율").
  { id: '210:297', name: 'A4 세로', desc: '가정통신문처럼', aspect: 210 / 297 },
  { id: '297:210', name: 'A4 가로', desc: '표 · 계획서처럼', aspect: 297 / 210 },
  // 현수막과 배너: 정수 비율(cm). 0.176.0 이하는 4:1 보다 긴 자료를 열지 못한다(새 판에서 열라고 알린다).
  { id: '500:90', name: '현수막', desc: '500 × 90cm, 건물과 교문', aspect: 500 / 90, banner: true },
  { id: '300:90', name: '짧은 현수막', desc: '300 × 90cm, 무대와 교실', aspect: 300 / 90, banner: true },
  { id: '60:180', name: '세로 배너', desc: '60 × 180cm, 세워 두는 배너', aspect: 60 / 180, banner: true },
];
/** 받는 장의 가로 ÷ 세로(1:8 ~ 8:1). 편집기의 configure 와 같다. */
export const ASPECT_MIN = 1 / 8, ASPECT_MAX = 8;
/** 현수막이나 배너처럼 아주 길쭉한 장인가. 크게 내려받기와 인쇄 크기를 가른다. */
export const isBanner = (aspect) => aspect >= 3 || aspect <= 0.34;
export const DEFAULT_RATIO = '16:9';
export const MAX_DESIGNS = 60;        // 둘 수 있는 그림 수(내 그림의 칸 수: 한 PPT 를 나눠 담은 파트들은 한 칸으로 센다, homeEntries)
export const MAX_SLIDES = 200;        // 그림 한 편의 슬라이드 수(src/document.js DOCUMENT_LIMITS.pages 와 같다)
export const MAX_NAME = 30;
export const MAX_CARD_PHOTOS = 10;    // 슬라이드 한 장에 놓을 수 있는 사진 수
export const MAX_UPLOADS = 20;        // 그림 한 편에 올려 둘 수 있는 파일 수(더 올리려면 안 쓰는 것을 지운다)
// 목록의 한도(예전 그림은 슬라이드마다 다른 사진을 써서 20개를 넘을 수 있다). 장마다 다른 사진 한 장(PDF 의 쪽 그림 등)과 올려 둔 파일이 다 들어가게
// 장 수 + 올려 둘 수 있는 파일 수로 둔다(40장일 때 60, 100장이면 120).
const MAX_LIBRARY = MAX_SLIDES + MAX_UPLOADS;

/** 내려받는 그림의 크기. edge 는 긴 쪽의 길이(px). */
export const EXPORT_SIZES = [
  { id: 'small', name: '작게', edge: 1080, desc: '메시지로 보내거나 문서에 붙일 때' },
  { id: 'medium', name: '보통', edge: 1920, desc: '화면에 크게 띄울 때' },
  { id: 'large', name: '크게', edge: 3840, desc: '인쇄하거나 아주 큰 화면에 띄울 때' },
  { id: 'banner', name: '현수막용', edge: 10000, desc: '인쇄소에 맡길 때', banner: true },
];
/** 그 모양의 장에서 고를 수 있는 크기. 현수막용은 길쭉한 장에만 있다(다른 모양에서는 너무 큰 그림이 된다). */
export const exportSizesFor = (aspect) => EXPORT_SIZES.filter((s) => !s.banner || isBanner(aspect));
export const DEFAULT_EXPORT = 'medium';
/** 지난번에 고른 내려받기 크기·파일 종류를 기억해 두는 자리(localStorage). */
export const EXPORT_KEY = 'minican.export';
/** 영상으로 내려받을 때의 크기. short 는 짧은 쪽의 길이(px). 큰 화면에 띄워도 글자가 또렷한 쪽(1080)을 기본으로 둔다. */
export const VIDEO_SIZES = [
  { id: 'hd', name: '작게', short: 720, desc: '파일이 작아요. 메시지로 보낼 때' },
  { id: 'fhd', name: '보통', short: 1080, desc: '글자가 또렷해요. 화면에 띄울 때' },
];
export const DEFAULT_VIDEO = 'fhd';
/** 그 크기로 내려받을 때의 가로·세로(px). aspect 는 가로 ÷ 세로. 긴 쪽이 edge 가 된다. */
export function exportSize(sizeId, aspect) {
  const size = exportSizesFor(aspect).find((x) => x.id === sizeId) || EXPORT_SIZES.find((x) => x.id === DEFAULT_EXPORT);
  const a = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  // 현수막용은 아이폰이 그릴 수 있는 넓이(4096 × 4096)를 넘지 않게 긴 쪽을 줄인다: 500×90 은 9600, 300×90 은 7400, 60×180 은 7000
  const edge = size.banner ? Math.min(size.edge, Math.floor(4096 * Math.sqrt(Math.max(a, 1 / a)) / 100) * 100) : size.edge;
  const width = a >= 1 ? edge : Math.round(edge * a);
  const height = a >= 1 ? Math.round(edge / a) : edge;
  return { id: size.id, width, height };
}

/** 가로 ÷ 세로가 A4 종이인가(세로 · 가로). 인쇄할 때 여백 없이 원래 크기로 뽑는다. */
export const isPaper = (aspect) => [210 / 297, 297 / 210].some((a) => Math.abs(a - aspect) < 0.002);   // PDF · PPT 의 A4 는 비율이 조금씩 다르다
export { CARD_RATIOS, cardPaper } from '../src/document.js';
export const ratioOf = (id) => {
  const preset = RATIOS.find((r) => r.id === id);
  if (preset) return preset;
  const m = typeof id === 'string' && /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(id);
  const aspect = m && Number(m[1]) / Number(m[2]);
  return aspect >= ASPECT_MIN && aspect <= ASPECT_MAX ? { id, name: '원본 비율', desc: id, aspect } : RATIOS[0];
};
export const aspectOf = record => record?.size ? cleanSize(record.size).width / record.size.height : ratioOf(record?.ratio).aspect;
/** Describe the stored canvas without rounding it to an editor preset or resizing it. */
export function canvasRatioOf(record) {
  // Allow only floating-point representation noise, not a nearby custom ratio.
  const sameAspect = (a, b) => Math.abs(a - b) <= Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b)) * 4;
  const aspect = aspectOf(record), preset = RATIOS.find(value => sameAspect(value.aspect, aspect));
  const originalSize = record?.originalSize ? cleanSize(record.originalSize, 'originalSize') : null;
  const original = record?.source?.kind === 'pptx' && originalSize !== null
    && sameAspect(originalSize.width / originalSize.height, aspect);
  const size = original ? originalSize : record?.size ? cleanSize(record.size) : null;
  let id = preset?.id || ratioOf(record?.ratio).id;
  if (!preset && size) {
    const gcd = (a, b) => b ? gcd(b, a % b) : a;
    const divisor = Number.isSafeInteger(size.width) && Number.isSafeInteger(size.height) ? gcd(size.width, size.height) : 1;
    id = `${size.width / divisor}:${size.height / divisor}`;
  }
  return { id, aspect, preset: preset?.id || null, original,
    label: `${original ? '원본 비율' : '현재 비율'} · ${id}` };
}
/** 그 가로 ÷ 세로와 같은 비율(RATIOS). 실행 취소로 되돌린 크기는 7.2:9 처럼 적히기도 해서 글이 아니라 값으로 견준다. 없으면 null. */
export const presetOf = (aspect) => RATIOS.find((r) => Math.abs(r.aspect - aspect) <= Number.EPSILON * 16) || null;
/** 카드에 적는 모양 이름. PPT 에서 온 그림은 원본 크기 그대로라 '원본 비율', 온바탕에서 만든 그림은 크기로 알아낸다. */
export const ratioName = (record) => ((record?.source?.kind !== 'pptx' && presetOf(aspectOf(record))) || ratioOf(record?.ratio)).name;
/** 이전 버전에서 마지막으로 고른 비율을 저장하던 키. */
export const RATIO_KEY = 'minican.ratio';
/** 꾸미는 화면의 발표자 노트 칸을 펴 두었는지 기억해 두는 자리(localStorage). */
export const NOTES_OPEN_KEY = 'minican.notes-open';

/** 새 그림의 이름표. */
export function newDesignId(now = Date.now(), rand = Math.random()) {
  return `d${now.toString(36)}${Math.floor(rand * 36 ** 4).toString(36).padStart(4, '0')}`;
}
export const isDesignId = (id) => typeof id === 'string' && /^d[a-z0-9]{6,24}$/.test(id);

const cleanName = (raw) => String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

// 장의 움직임(조합 효과 pa · 전환 효과 tr). 슬라이드를 새로 짜 맞추는 곳마다 함께 옮겨 적는다(빠뜨리면 저장하면서 움직임이 사라진다).
// 여기서는 짧은 이름인지만 본다: 어떤 효과가 있는지는 편집기 모듈(src/motion.js)이 알고, 모르는 이름은 그릴 때 버려진다.
const MOTION_ID = /^[a-z][a-z0-9]{1,11}$/;
export function slideMotion(slide) {
  const out = flowFields(slide);
  for (const key of ['pa', 'tr']) if (typeof slide?.[key] === 'string' && MOTION_ID.test(slide[key])) out[key] = slide[key];
  return out;
}

// 장의 영상 장면(그 장의 바탕에 까는 영상). 여기서는 모양만 본다: 열쇠가 짧은 글이고 길이가 숫자인지.
// 값의 범위(쓰는 구간이 원본 안에 있는지 등)는 그릴 때 편집기 모듈(src/model.js 의 cleanVideo)이 맞춘다.
const VIDEO_KEY = /^[A-Za-z0-9_-]{4,64}$/;
export function slideVideo(slide) {
  const v = slide?.video;
  if (!v || typeof v !== 'object' || Array.isArray(v) || typeof v.src !== 'string' || !VIDEO_KEY.test(v.src) || !Number.isFinite(v.dur) || !(v.dur > 0)) return {};
  const video = { src: v.src, dur: v.dur };
  for (const key of ['in', 'out', 'vol']) if (Number.isFinite(v[key])) video[key] = v[key];
  if (v.fit === 'cover' || v.fit === 'contain') video.fit = v.fit;
  if (v.auto === true) video.auto = true;           // 장이 열리면 바로 틀기(없으면 누를 때 튼다)
  return { video };
}
/** 장에 딸린 것 모두(움직임 · 영상 장면 · 발표자 노트). 슬라이드를 새로 짜 맞추는 곳({ bg, items } 를 만드는 곳)마다 함께 펼쳐 넣는다(빠뜨리면 저장하면서 사라진다). */
export const slideExtra = (slide) => ({ ...metadata(slide, { identity: true }), ...slideMotion(slide), ...slideVideo(slide), ...designLive(slide), ...designWeb(slide), ...slideNotes(slide), ...slideHidden(slide), ...slideTopic(slide), ...slideDur(slide), ...slideVoice(slide), ...(slide?.activity === undefined ? {} : {activity:cleanActivity(slide.activity)}) });
export function withSlideMotion(slide, motion) {
  const { pa, tr, ...extra } = slideExtra(slide);
  return { bg: slide.bg, items: slide.items, ...extra, ...slideMotion({pa:motion?.pa,tr:motion?.tr}) };
}
/** 영상 장면이 있는 장인지. */
export const hasVideo = (slide) => !!slideVideo(slide).video;
/** 슬라이드들이 쓰는 영상 파일의 열쇠들(같은 파일은 한 번만). */
export function deckVideos(slides) {
  return [...new Set((Array.isArray(slides) ? slides : []).map((d) => slideVideo(d).video?.src).filter(Boolean))];
}
/** 슬라이드들이 쓰는 녹음 파일의 열쇠들(같은 파일은 한 번만). 녹음 파일도 unusedVideos 와 같은 규칙으로 정리한다. */
export function deckVoices(slides) {
  return [...new Set((Array.isArray(slides) ? slides : []).map((d) => slideVoice(d).voice?.src).filter(Boolean))];
}
/**
 * 그 그림(designId)에 딸린 영상 파일 가운데 이제 아무 데서도 쓰지 않는 것들의 열쇠(이 기기에서 지워도 되는 것).
 * - files: 이 기기에 있는 영상 파일들 [{ key, design(그 파일을 넣은 그림) }] · more: 그 밖에 살펴볼 열쇠들(지운 그림이 쓰던 것)
 * - used: 지금 쓰이는 열쇠들(그 그림의 지금 슬라이드 + 내가 아는 다른 모든 그림의 슬라이드)
 * 다른 그림에 딸린 파일은 건드리지 않는다.
 */
export function unusedVideos(files, designId, used, more = []) {
  const busy = new Set(used);
  const mine = (Array.isArray(files) ? files : []).filter((f) => f && f.design === designId).map((f) => f.key);
  return [...new Set([...mine, ...more])].filter((key) => typeof key === 'string' && key && !busy.has(key));
}

// Visual fields remain compatible with model.js; nested extension data is explicitly validated.
const ITEM_FIELDS = ['t', 'x', 'y', 'w', 'h', 'rot', 'op', 'lock', 'g', 'go', 'foot', 'list', 'most', 'an', 'aw', 'awGroup', 'em', 'lp', 'ex', 'sp', 'dl', 'fx', 'fy', 'text', 'size', 'color', 'font', 'bold', 'italic', 'under', 'align', 'valign', 'lh', 'nowrap', 'hangingPunct', 'long', 'typeface', 'bgc', 'ch', 'shape', 'r', 'line', 'lc', 'hollow', 'art', 'yt', 'start', 'end', 'auto', 'full', 'cc', 'loop', 'url', 'path', 'mask', 'alt', 'deco', 'qr', 'qc', 'stroke', 'shadow', 'lk', 'lkem', 'lkloop', 'from', 'to', 'head', 'dash', 'curve', 'elbow', 'fromSide', 'toSide', 'bend', 'turn', 'startShape', 'endShape', 'label', 'labelAt', 'avoid', 'labelSize', 'labelStyle', 'labelFont', 'fromPos', 'toPos', 'who'];   // 연결선의 자리(pts · vh)는 저장하지 않는다: 읽을 때 잇는 두 조각에서 다시 계산한다
const cleanSlide = (d, index, documentId) => {
  if (!d || typeof d !== 'object' || Array.isArray(d)) fail('INVALID_PAGE', `slides.${index}`, d);
  const pageId = d.id ?? legacyId('p', `${documentId}:page:${index}`);
  if (d.items !== undefined && !Array.isArray(d.items)) fail('INVALID_ITEMS', `slides.${index}.items`, d);
  const items = Array.isArray(d.items) ? d.items : [];
  validatePageInput({ ...d, items });
  return { bg: d.bg, ...slideExtra({ ...d, id: pageId }), items: items.map((item, i) => {
    const out = {};
    for (const k of ITEM_FIELDS) if (['string', 'number', 'boolean'].includes(typeof item[k])) out[k] = item[k];
    const effect = effectable(item) && cleanEffect(item.effect,item);
    if (effect) out.effect = effect;
    if(cleanMorphKey(item.morphKey))out.morphKey=cleanMorphKey(item.morphKey);
    const crop=item.t==='image'?cleanCrop(item.crop):null;
    const runs=item.t==='text'&&Array.isArray(item.runs)&&item.runs.length?cleanRuns(String(item.text??''),item.runs,item):[];
    // 차트: 표(항목 · 계열)와 꾸밈(종류 · 제목 · 단위 · 색 묶음 · 값 보이기)은 chart.js 가 정리한다.
    const chart=item.t==='chart'?cleanChart(item):null;
    // 수식: TeX 글과 그린 모양(검사한 것만)은 math.js 가 정리한다.
    const math=item.t==='math'?cleanMath(item):null;
    // 표: 줄 · 칸 · 칸마다의 글과 꾸밈은 table.js 가 정리한다(배열은 위의 ITEM_FIELDS 로 옮겨지지 않는다).
    const table=item.t==='table'?cleanTable(item):null;
    return { ...out, ...(crop?{crop}:{}), ...(runs.length?{runs}:{}), ...cleanRoom(item), ...(chart||{}), ...(math||{}), ...(table||{}), ...(item.layout==='slide'?{layout:'slide'}:{}), ...metadata({ ...item, id: item.id ?? legacyId('e', `${documentId}:${pageId}:${i}`) }, { identity: true }) };
  }) };
};
const MAX_DECK_PARTS = 100;
/**
 * 온바탕 파일로 연 여러 파트 자료의 묶음(app.js 의 fileDecks)을 파트마다 적어 둔 것: { id, title?, part(0부터), parts, pageOrder? }.
 * 그림 기록 안에 있으므로 계정을 거쳐 다른 기기에서도 한 자료로 묶인다(예전에는 처음 연 기기의 localStorage 에만 있었다).
 * 모양이 이상하면 버린다(그림은 그대로 읽는다).
 */
export function fileDeckOf(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v) || !isId(v.id)) return {};
  const { part, parts } = v;
  if (!Number.isSafeInteger(parts) || parts < 2 || parts > MAX_DECK_PARTS || !Number.isSafeInteger(part) || part < 0 || part >= parts) return {};
  const title = cleanName(v.title);
  const order = Array.isArray(v.pageOrder) && v.pageOrder.length <= parts * MAX_SLIDES && v.pageOrder.every(isId)
    && new Set(v.pageOrder).size === v.pageOrder.length ? [...v.pageOrder] : null;
  return { fileDeck: { id: v.id, ...(title ? { title } : {}), part, parts, ...(order ? { pageOrder: order } : {}) } };
}
/**
 * 저장해 둔 기록 하나를 정리한다. { id, name, ratio, slides, updatedAt, … } 모양이 아니면 null.
 * 슬라이드(디자인)는 그대로 둔다(그릴 때 모듈의 cleanDesign 이 정리한다). 다만 터무니없이 큰 것은 받지 않는다.
 * 슬라이드가 생기기 전의 기록(design 하나)은 슬라이드 한 장짜리로 읽는다.
 */
export function cleanRecord(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  // 첫 화면의 가벼운 기록(cardOf)은 그림이 아니다: 첫 장만 들었으므로 저장하거나 열면 나머지 장이 사라진다.
  if (r.card === true) fail('CARD_RECORD', 'document', raw);
  if (r.id !== undefined && !isDesignId(r.id)) return null;
  if (r.schemaVersion !== undefined && r.schemaVersion !== SCHEMA_VERSION) fail('UNSUPPORTED_SCHEMA', 'schemaVersion', raw, { supported: SCHEMA_VERSION });
  const one = r.design && typeof r.design === 'object' && !Array.isArray(r.design) ? [r.design] : null;
  const many = Array.isArray(r.slides) && r.slides.length ? r.slides : one;
  if (!many) return null;
  if (many.length > MAX_SLIDES) fail('PAGE_LIMIT', 'slides', raw, { limit: MAX_SLIDES, actual: many.length });
  const id = r.id ?? legacyId('d', JSON.stringify(raw));
  const slides = many.map((d, i) => cleanSlide(d, i, id));
  const preset = ratioOf(r.ratio);
  const pair = preset.id.split(':').map(Number);
  const size = cleanSize(r.size ?? r.originalSize ?? { width: pair[0], height: pair[1], unit: 'px' });
  const revision = r.revision ?? 0;
  if (!Number.isSafeInteger(revision) || revision < 0) fail('INVALID_REVISION', 'revision', raw);
  const out = {
    id, schemaVersion: SCHEMA_VERSION, revision,
    size, originalSize: cleanSize(r.originalSize ?? size, 'originalSize'),
    source: { kind: 'local' }, ...metadata(r), assets: cleanAssets(r.assets), ...fileDeckOf(r.fileDeck),
    name: cleanName(r.name) || '이름 없는 그림',
    ratio: `${size.width}:${size.height}`,
    slides, ...(r.story===undefined?{}:{story:cleanStory(r.story)}),
    uploads: libraryOf(r.uploads, slides),
    updatedAt: Number.isFinite(r.updatedAt) && r.updatedAt > 0 ? r.updatedAt : 0,
  };
  validateReferences(out);
  return out;
}

/** Import/migration boundary. Rejection retains the exact input, with a machine-readable reason. */
export function migrateRecord(raw) {
  try {
    const record = cleanRecord(raw);
    if (!record) fail('INVALID_RECORD', 'document', raw);
    return record;
  } catch (error) {
    if (error instanceof DocumentError) error.original = raw;
    throw error;
  }
}
/** A copy has fresh identities; origin references describe where its content came from. */
export function copyRecord(raw) {
  const r = migrateRecord(raw), id = newDesignId();
  const pageIds=new Map(r.slides.map(p=>[p.id,newId('p')]));
  // 사본은 원래 묶음(fileDeck)에 끼지 않는다: 같은 파트 번호로 원본 묶음에 섞여 들어가지 않게.
  return migrateRecord({ ...r, ...(r.story?{story:copyStoryBindings(r.story,pageIds)}:{}),fileDeck: undefined, id, revision: 0, name: `${r.name} 복사`, origin: { documentId: r.id, revision: r.revision },
    slides: r.slides.map(p => ({ ...p, id: pageIds.get(p.id), ...(p.activity?{activity:{...p.activity,id:newId('a')}}:{}), origin: { documentId: r.id, pageId: p.id, revision: r.revision },
      items: moveGo(p.items, pageIds).map(e => ({ ...e, id: newId(), origin: { documentId: r.id, pageId: p.id, elementId: e.id, revision: r.revision } })) })) });
}

// ---------- 올린 파일 목록 ----------
const isPhotoData = (u) => typeof u === 'string' && u.length <= 3000000 && /^data:image\/(png|jpeg|webp);base64,/.test(u);
/** 슬라이드들에서 쓰는 사진(data 주소)들. 같은 사진은 한 번만. */
export function deckPhotos(slides) {
  const out = [];
  for (const d of Array.isArray(slides) ? slides : []) {
    for (const it of Array.isArray(d?.items) ? d.items : []) {
      if (it && it.t === 'image' && !it.qr && isPhotoData(it.url) && !out.includes(it.url)) out.push(it.url);      // QR 코드는 올린 파일이 아니다
    }
  }
  return out;
}
/**
 * 올린 파일 목록을 정리한다: 올린 차례대로(uploads), 그 뒤에 슬라이드에서 쓰는데 목록에 없던 사진을 붙인다
 * (배경을 지워 새로 생긴 사진, 목록이 없던 예전 그림의 사진). 같은 사진은 한 번만, 사진이 아닌 것은 뺀다.
 */
export function libraryOf(uploads, slides) {
  const out = [];
  for (const u of [...(Array.isArray(uploads) ? uploads : []), ...deckPhotos(slides)]) {
    if (isPhotoData(u) && !out.includes(u)) out.push(u);
  }
  if (out.length > MAX_LIBRARY) fail('UPLOAD_LIMIT', 'uploads', uploads, { limit: MAX_LIBRARY });
  return out;
}
/** 그 사진을 뺀 슬라이드들(올린 파일을 지울 때 쓴 곳에서도 지운다). 바뀐 것이 없으면 받은 목록을 그대로 돌려준다. */
export function dropPhoto(slides, url) {
  let changed = false;
  const out = (Array.isArray(slides) ? slides : []).map((d) => {
    const items = (Array.isArray(d?.items) ? d.items : []).filter((it) => !(it && it.t === 'image' && it.url === url));
    if (items.length === (d?.items || []).length) return d;
    changed = true;
    return { ...d, items };
  });
  return changed ? out : slides;
}

/** 새 기록(빈 슬라이드 한 장). n 은 "그림 n" 이름에 쓸 번호. */
export function newRecord(ratio = DEFAULT_RATIO, n = 1, now = Date.now()) {
  return migrateRecord({ id: newDesignId(now), name: `그림 ${n}`, ratio: ratioOf(ratio).id, slides: [{ items: [] }], updatedAt: now });
}
// ---------- 첫 화면의 가벼운 기록(카드) ----------
// 첫 화면은 그림마다 이름 · 고친 때 · 첫 장만 쓴다. 그림 전체(모든 장의 사진, 올린 HTML 원본)를 그림 수만큼 들고 있으면
// 그림이 많은 기기에서 메모리가 기가 단위로 차고, 아이폰은 그 전에 탭이 죽는다. 그래서 목록은 카드로만 든다(store.js listCards).
// 카드: 그림 기록에서 slides 를 첫 장 하나로 줄이고(올린 HTML 원본은 뺀다: 작은 그림은 표지 사진이나 파일 이름으로 그린다),
// 올린 파일 목록 · 이야기 원고를 뺀 것. 대신 장 수(pages)와 딸린 영상 · 녹음 열쇠(videos · voices)를 적어 둔다. card: true.
// 카드는 저장하거나 열 수 없다(cleanRecord 가 받지 않는다). 그림이 필요하면 이름표로 다시 읽는다(store.js getDesign).
const CARD_HTML = '<!doctype html>';
const coverSlide = (slide) => (typeof slide?.web?.html === 'string' ? { ...slide, web: { ...slide.web, html: CARD_HTML } } : slide);
export const isCard = (record) => record?.card === true;
export function cardOf(record) {
  if (isCard(record)) return record;
  const { slides, uploads, story, ...rest } = record;
  const all = Array.isArray(slides) ? slides : [];
  return { ...rest, slides: all.slice(0, 1).map(coverSlide), pages: all.length, videos: deckVideos(all), voices: deckVoices(all), card: true };
}
/** 그림(또는 카드)의 장 수 · 딸린 영상 열쇠 · 녹음 열쇠. */
export const pagesOf = (record) => (isCard(record) ? record.pages : Array.isArray(record?.slides) ? record.slides.length : 0);
export const videosOf = (record) => (isCard(record) ? record.videos : deckVideos(record?.slides));
export const voicesOf = (record) => (isCard(record) ? record.voices : deckVoices(record?.slides));

/** 최근에 고친 것부터. */
export function sortRecords(list) {
  return list.slice().sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id));
}
/** 그림을 만든 때(ms): 새 그림의 id 에 들어 있는 시각(newDesignId). 알 수 없으면 0(가져온 PPT 파트 등). */
export function createdOf(record) {
  const m = /^d([a-z0-9]{6,10})[a-z0-9]{4}$/.exec(record?.id || '');
  const ms = m ? parseInt(m[1], 36) : 0;
  return ms > Date.UTC(2020, 0, 1) && ms < Date.now() + 864e5 ? ms : 0;
}
const PART_NAME = /^(.*\S)\s*·\s*(\d{1,3})$/;
// 가져온 자료(PPT · PDF): 파트로 나뉘어 있으면 한 칸으로 묶고, "PPT · PDF" 로 거른다.
const isPpt = (record) => record?.source?.kind === 'pptx' || record?.source?.kind === 'pdf';
/**
 * 첫 화면 "내 그림"의 칸들. 한 PPT 를 나눠 담은 파트들(이름 끝이 " · 2" 처럼 번호)은 한 칸으로 묶는다.
 * groups: 호스트가 아는 묶음 [{ id, title, documents: [그림 id…], createdAt? }](가져온 한 번 = 한 묶음). 없으면 같은 PPT 파일 · 같은 이름끼리 묶되,
 *   같은 파트 번호가 또 나오면(같은 PPT 를 다시 가져온 것) 다른 묶음으로 나눈다.
 * 돌려주는 것: [{ key, deck, records(파트 차례), name, pages, updatedAt, createdAt, ppt }]
 */
export function homeEntries(records, groups = []) {
  const byId = new Map(records.map((r) => [r.id, r]));
  const used = new Set();
  const out = [];
  const deck = (key, name, parts, createdAt = 0) => ({
    key, deck: true, records: parts, name, ppt: true,
    pages: parts.reduce((n, r) => n + pagesOf(r), 0),
    updatedAt: Math.max(...parts.map((r) => r.updatedAt || 0)),
    createdAt: createdAt || parts.map((r) => r.updatedAt).filter((t) => t > 0).sort((a, b) => a - b)[0] || 0,
  });
  const partNo = (r) => Number(PART_NAME.exec(r.name)?.[2]) || 0;
  for (const g of Array.isArray(groups) ? groups : []) {
    const parts = (Array.isArray(g?.documents) ? g.documents : []).map((id) => byId.get(id)).filter((r) => r && !used.has(r.id));
    if (parts.length < 2) continue;
    for (const r of parts) used.add(r.id);
    const title = String(g.title || PART_NAME.exec(parts[0].name)?.[1] || parts[0].name).trim();
    const made = Number.isFinite(g.createdAt) ? g.createdAt : Date.parse(g.createdAt) || 0;
    out.push(deck(`g:${g.id}`, title, parts.sort((a, b) => partNo(a) - partNo(b)), made));
  }
  // 호스트가 묶지 않은 PPT 파트: 같은 파일(sourceDocumentId) · 같은 이름(번호 앞)끼리
  const loose = new Map();
  for (const r of records) {
    if (used.has(r.id) || !isPpt(r)) continue;
    const m = PART_NAME.exec(r.name);
    if (!m) continue;
    const key = `${r.source.sourceDocumentId || ''}|${m[1]}`;
    if (!loose.has(key)) loose.set(key, []);
    loose.get(key).push(r);
  }
  for (const [key, list] of loose) {
    const sets = [];
    for (const r of list.slice().sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0) || a.id.localeCompare(b.id))) {
      const n = partNo(r);
      let set = sets.find((v) => !v.some((x) => partNo(x) === n));
      if (!set) sets.push(set = []);
      set.push(r);
    }
    sets.forEach((set, k) => {
      if (set.length < 2) return;
      for (const r of set) used.add(r.id);
      out.push(deck(`p:${key}:${k}`, PART_NAME.exec(set[0].name)[1], set.sort((a, b) => partNo(a) - partNo(b))));
    });
  }
  for (const r of records) if (!used.has(r.id)) out.push({ key: `r:${r.id}`, deck: false, records: [r], name: r.name, pages: pagesOf(r), updatedAt: r.updatedAt || 0, createdAt: createdOf(r), ppt: isPpt(r) });
  return out;
}
export const HOME_SORTS = Object.freeze([['recent', '최근 고친 순'], ['made', '만든 순'], ['name', '이름 순']]);
export const HOME_KINDS = Object.freeze([['all', '전체'], ['ppt', 'PPT · PDF'], ['mine', '직접 만든 것']]);
const squash = (text) => String(text || '').toLocaleLowerCase('ko').replace(/\s+/g, '');
/**
 * 계정이 목록으로만 알려 준 그림(app/sync.js 의 listed)을 정리한다. 첫 화면의 칸을 그리는 데 쓰는 것만 남긴다: 이름표 · 이름 · 고친 때 · 비율 · 가져온 종류 · 묶음.
 * 내용(슬라이드)은 없다. 모양이 이상하면 null.
 */
export function cleanListed(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  if (!isDesignId(r.id) || !Number.isFinite(r.updatedAt) || r.updatedAt < 0) return null;   // 고친 때가 0 인 옛 기록도 계정에 있는 그림이다(mergeAccount 와 같은 기준)
  let size = null;
  try { if (r.size) size = cleanSize(r.size); } catch { size = null; }
  const kind = ['pptx', 'pdf'].includes(r.source?.kind) ? r.source.kind : 'local';
  return { id: r.id, listed: true, name: cleanName(r.name) || '이름 없는 그림', updatedAt: r.updatedAt,
    ratio: size ? `${size.width}:${size.height}` : ratioOf(r.ratio).id, ...(size ? { size } : {}), source: { kind }, ...fileDeckOf(r.fileDeck) };
}
/**
 * 계정에만 있는 그림들(cleanListed)의 칸. 한 자료의 파트들(같은 묶음 fileDeck, 없으면 번호 앞 이름이 같은 PPT 파트)은 한 칸으로 묶는다.
 * 파트 번호가 겹치면 묶지 않는다. 돌려주는 것: [{ key, cloud: true, rows(파트 차례), name, ppt, updatedAt, createdAt }]
 */
export function cloudEntries(rows) {
  const out = [], used = new Set();
  const entry = (key, name, parts) => {
    for (const r of parts) used.add(r.id);
    const times = parts.map((r) => r.updatedAt).sort((a, b) => a - b);
    out.push({ key: `c:${key}`, cloud: true, rows: parts, name, ppt: parts.length > 1 || isPpt(parts[0]), updatedAt: times[times.length - 1], createdAt: times[0] });
  };
  const gather = (keyOf) => {
    const sets = new Map();
    for (const r of rows || []) { const key = used.has(r.id) ? null : keyOf(r); if (key != null) (sets.get(key) || sets.set(key, []).get(key)).push(r); }
    return sets;
  };
  for (const [id, parts] of gather((r) => r.fileDeck?.id)) {
    if (parts.length < 2 || new Set(parts.map((r) => r.fileDeck.part)).size !== parts.length) continue;
    parts.sort((a, b) => a.fileDeck.part - b.fileDeck.part);
    const head = parts.reduce((a, b) => (b.updatedAt > a.updatedAt ? b : a));
    entry(`f:${id}`, head.fileDeck.title || PART_NAME.exec(parts[0].name)?.[1] || parts[0].name, parts);
  }
  const partNo = (r) => Number(PART_NAME.exec(r.name)[2]);
  for (const [name, parts] of gather((r) => (isPpt(r) ? PART_NAME.exec(r.name)?.[1] : null))) {
    if (parts.length < 2 || new Set(parts.map(partNo)).size !== parts.length) continue;
    entry(`p:${name}`, name, parts.sort((a, b) => partNo(a) - partNo(b)));
  }
  for (const r of rows || []) if (!used.has(r.id)) entry(r.id, r.name, [r]);
  return out;
}
/** 거르고(kind · 이름 찾기) 늘어놓는다(sort). 날짜를 모르는 것은 뒤로, 같으면 이름 차례. */
export function arrangeEntries(entries, { kind = 'all', sort = 'recent', query = '' } = {}) {
  const want = squash(query);
  const kept = entries.filter((e) => (kind === 'ppt' ? e.ppt : kind === 'mine' ? !e.ppt : true) && (!want || squash(e.name).includes(want)));
  const byName = (a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }) || a.key.localeCompare(b.key);
  const when = (e) => (sort === 'made' ? e.createdAt || e.updatedAt : e.updatedAt || e.createdAt) || 0;
  return kept.sort(sort === 'name' ? byName : (a, b) => when(b) - when(a) || byName(a, b));
}
/** 다음 "그림 n" 번호: 이미 있는 번호 가운데 가장 큰 것 + 1. */
export function nextNumber(list) {
  const used = list.map((r) => /^그림 (\d+)$/.exec(r.name)).filter(Boolean).map((m) => Number(m[1]));
  return (used.length ? Math.max(...used) : 0) + 1;
}
/** 아무것도 없는 그림인지(모든 슬라이드에 요소도, 영상 장면도 없는지). */
export const isBlank = (record) => !(Array.isArray(record?.slides) && record.slides.some((d) => (Array.isArray(d?.items) && d.items.length) || hasVideo(d)));

/**
 * 내려받을 파일 이름(확장자 빼고). 영어·숫자로만 짓는다(한글 이름은 브라우저에 따라 이름이 사라질 수 있다).
 * page 를 주면 몇째 장인지 붙인다('…-03').
 */
export function fileName(now = new Date(), page = 0) {
  const p = (v) => String(v).padStart(2, '0');
  const base = `onbatang-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}`;
  return page > 0 ? `${base}-${p(page)}` : base;
}

// ---------- 슬라이드 다루기(모두 새 목록을 돌려준다) ----------

const emptySlide = () => ({ id: newId('p'), items: [] });
/**
 * at 번째 슬라이드 뒤에 빈 슬라이드를 넣는다. [새 목록, 새 슬라이드의 번호]. 꽉 찼으면 [그대로, -1]. bg 를 주면 그 배경으로.
 * like 를 주면 그 슬라이드의 움직임(조합 효과 · 전환 효과)을 이어받는다(앞 장과 같은 모양으로 넘어가고 나오게).
 */
export function addSlide(slides, at, bg, like = null) {
  if (slides.length >= MAX_SLIDES) return [slides, -1];
  const i = Math.min(slides.length, Math.max(0, at + 1));
  const next = slides.slice();
  next.splice(i, 0, { ...emptySlide(), ...(bg === undefined ? {} : { bg }), ...slideMotion(like) });
  return [next, i];
}
/** at 번째 슬라이드를 복제해 바로 뒤에 넣는다. [새 목록, 복제된 것의 번호]. 꽉 찼으면 [그대로, -1]. */
export function copySlide(slides, at) {
  if (slides.length >= MAX_SLIDES || !slides[at]) return [slides, -1];
  const next = slides.slice();
  const original = slides[at], page = JSON.parse(JSON.stringify(original));
  page.id = newId('p');
  if(page.activity)page.activity.id=newId('a');
  if (original.id) page.origin = { pageId: original.id };
  const ids = new Map();
  page.items = page.items.map(e => { const id = newId(); if (e.id) ids.set(e.id, id); return { ...e, id, ...(e.id ? { origin: { elementId: e.id, ...(original.id ? { pageId: original.id } : {}) } } : {}) }; });
  page.items = relink(page.items, ids);          // 연결선은 복제한 장의 두 조각을 잇는다
  next.splice(at + 1, 0, page);
  return [next, at + 1];
}
/** at 번째 슬라이드를 지운다. 마지막 한 장은 지우지 않고 비운다. [새 목록, 이어서 보여 줄 번호] */
export function removeSlide(slides, at) {
  if (!slides[at]) return [slides, at];
  if (slides.length === 1) return [[emptySlide()], 0];
  const next = slides.filter((_, i) => i !== at);
  return [next, Math.min(at, next.length - 1)];
}
/** at 번째 슬라이드를 앞(-1)이나 뒤(+1)로 옮긴다. [새 목록, 옮긴 뒤의 번호] */
export function moveSlide(slides, at, step) {
  const to = at + step;
  if (!slides[at] || to < 0 || to >= slides.length) return [slides, at];
  const next = slides.slice();
  [next[at], next[to]] = [next[to], next[at]];
  return [next, to];
}
/** '10월 4일 10:30' 처럼. */
export function whenText(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 사진 한 장의 한도(data 주소의 글자 수). 넘으면 setup.js 가 더 작게 줄인다(기기의 저장 공간을 아낀다). */
export const PHOTO_MAX_CHARS = 1000000;

/**
 * 들여 쓰는 곳의 표시(이름과 로고 그림 주소)를 정리한다. 꾸미는 화면 위 막대 맨 앞에 작게 놓는다.
 * 로고는 같은 곳의 상대 주소·https·그림 data 주소만 받는다. 아니면 표시하지 않는다(null).
 */
export function cleanBrand(raw) {
  const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
  const logo = typeof raw?.logo === 'string' ? raw.logo.trim() : '';
  if (!name || name.length > 40 || !logo || logo.length > 2000 || logo.startsWith('//')) return null;
  if (!/^(?:https:\/\/|data:image\/(?:png|jpeg|webp|svg\+xml)[;,]|\.{0,2}\/|[a-z0-9_-]+\/)/i.test(logo) || /^[a-z][a-z0-9+.-]*:/i.test(logo) && !/^(?:https|data):/i.test(logo)) return null;
  return { name, logo };
}

/** 자료의 무게(바이트). 장마다 똑같이 들어간 학교 로고는 내 사진 칸의 것까지 한 번만 센다(로고 때문에 활동이나 결과를 못 넣는 일이 없게). */
export function recordWeight(record) {
  const seen = new Set();
  const text = JSON.stringify(record, function (key, v) { if (Array.isArray(this) ? !seen.has(v) : key !== 'url' || this.alt !== LOGO_ALT) return v; if (seen.has(v)) return ''; seen.add(v); return v; });
  return new TextEncoder().encode(text).length;
}
/**
 * 여러 파트로 된 자료의 파트 하나를 저장할 수 있는가. 저장소는 한 파트를 1,048,576바이트까지만 받고, 같은 로고도 장마다 다시 센다.
 * 저장할 때의 모양(내 사진 칸까지)으로 잰다. 판 번호가 늘어날 자리로 조금 남겨 둔다.
 */
export const partFits = (record, extra = 0) => new TextEncoder().encode(JSON.stringify(migrateRecord(record))).length + extra <= 1040000;
