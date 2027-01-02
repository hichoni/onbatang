// 온바탕 편집기의 규칙(모델): 카드 위에 놓는 요소(텍스트·그래픽·도형·사진)의 모양과 정리, 끌기·크기·돌리기 계산, 템플릿.
// (발표할 때의 움직임 규칙은 motion.js 에 따로 있다. 여기서는 그 값을 정리해 주기만 한다.)
// DOM 도 저장소도 쓰지 않는 순수 함수만 둔다. 그래서 node 에서 그대로 테스트할 수 있고, 어떤 프로젝트에도 옮겨 쓸 수 있다.
//
// 디자인 한 장은 { bg, items } 이다.
//   - bg: 배경. 정해 둔 이름(BACKGROUNDS 의 id) 또는 '#rrggbb'.
//   - items: 요소들. 뒤에 있을수록 위에 보인다.
//   - video(있을 때만): 영상 장면. 이 장의 바탕에 까는 영상 { src, dur, in, out, vol, fit, auto }. 요소들은 그 위에 놓인다(아래 "영상 장면").
//     auto: true 면 장이 열리면 바로 튼다. 없으면 발표하다가 누를 때(다음 장으로) 튼다(PowerPoint 의 "클릭할 때"와 같다. 그때까지 첫 모습으로 기다린다).
// 자리(x, y)는 요소의 가운데 점을 카드의 가로·세로에 대한 백분율로, 크기(w)는 카드 너비에 대한 백분율로 적는다.
// 글자 크기(size)도 카드 너비를 100 으로 본 값이라, 카드가 커지거나 작아져도 모양이 그대로다.
//
// 프로젝트마다 다른 것(글꼴 목록, 어떤 그림 주소를 믿을지, 카드 비율, 개수 한도)은 configure() 로 한 번 정해 둔다.
import { cleanEffect, effectable } from './effect-assets.js';
import {flowFields,cleanMorphKey} from './slide-flow.js';
import { SHAPE_ASSETS, SHAPE_GROUPS, shapeAsset, holdsText, openShape } from './shapes.js';
import { neatList, hasListLine } from './lists.js';
import { cleanGo, canGo } from './go.js';
import { isArtId, artColorable, artAspect, artPack, artName } from './art.js';
import { isYouTubeId, ytStart, ytTime, YT_CC } from './youtube.js';
import { ENTER_IDS, COMBO_IDS, TRANSITION_IDS, EMPHASIS_IDS, IDLE_IDS, EXIT_IDS, SPEED_IDS, DELAY_MAX, STILL } from './motion.js';
import { metadata, newId, fail, validatePageInput, isSlideItem, itemTextLimit, pageLimits, slideNotes, slideHidden, cleanQrText, cardPaper, slideTopic, slideDur, slideVoice, cleanAlt, cleanRoom, ROOM_TEXT, ALT_LIMIT, SLIDE_LIMITS } from './document.js';
export { cleanAlt, ALT_LIMIT };
import { cleanActivity } from './activity.js';
import { cleanCrop } from './crop.js';
import { cleanRuns, dropRunKey, carryRuns, squeezeSegs } from './runs.js';
import { designWeb, cleanWebUrl, webHost } from './web.js';
import { cleanChart, sampleChart, chartSummary } from './chart.js';
import { cleanMath, mathBox, mathLabel } from './math.js';
import { cleanTable, sampleTable, styleTable, rangeLook, tableSummary, TABLE_SIZE, TABLE_LINE } from './table.js';
import { designLive, cleanLook } from './live.js';
import { LINK_HEADS, LINK_LINE, LINK_SIDES, LINK_BEND, LINK_SHAPES, LINK_LABEL_MAX, LINK_LABEL_AT, LINK_LABEL_SIZES, LINK_LABEL_STYLES, LINK_POS, CURVE_BEND, layoutLinks } from './links.js';

export { SHAPE_GROUPS };

export const MAX_ITEMS = 24;          // 카드 한 장에 놓을 수 있는 요소 수(기본값)
export const MAX_ITEM_TEXT = 120;     // 글상자 하나의 글자 수(기본값)
export const MAX_PHOTOS = 3;          // 카드 한 장에 넣을 수 있는 사진 수(기본값)

/** 배경 색(기본 목록). ink 는 그 위에 올릴 글자색, accent 는 강조색. */
export const BACKGROUNDS = [
  { id: 'navy', name: '남색', bg: '#26318f', ink: '#ffffff', accent: '#ffd43b' },
  { id: 'paper', name: '종이', bg: '#fffdf5', ink: '#1d2433', accent: '#d9480f' },
  { id: 'sky', name: '하늘', bg: '#d0ebff', ink: '#12305a', accent: '#1864ab' },
  { id: 'sun', name: '햇살', bg: '#ffd43b', ink: '#3b2f00', accent: '#8a4b00' },
  { id: 'mint', name: '민트', bg: '#d3f9d8', ink: '#123d1c', accent: '#2b8a3e' },
  { id: 'rose', name: '분홍', bg: '#ffe3e3', ink: '#5c1a1a', accent: '#c92a2a' },
  { id: 'grape', name: '보라', bg: '#5f3dc4', ink: '#ffffff', accent: '#ffe066' },
  { id: 'night', name: '밤하늘', bg: '#1d2433', ink: '#f8f9fa', accent: '#74c0fc' },
];
export const DEFAULT_BG = 'paper';

/** 기본 글꼴: 기기에 들어 있는 글꼴 하나. 프로젝트의 글꼴은 configure({ fonts }) 로 더한다. */
export const DEFAULT_FONT = 'gothic';
const SYSTEM_FONT = { id: DEFAULT_FONT, name: '기본', desc: '또렷한 기본 고딕', kind: '고딕' };

// 기본으로 믿는 그림 주소: https 주소, 이 화면에서 만든 blob 주소, 그림 data 주소.
// 다른 사람이 쓴 디자인을 보여 주는 프로젝트라면 configure({ cleanImage }) 로 "우리 저장소의 주소만"처럼 좁혀야 한다.
function defaultCleanImage(img) {
  const url = typeof img?.url === 'string' ? img.url : '';
  const ok = /^https:\/\/[^\s"'<>]+$/.test(url) ? url.length <= 2000
    : /^blob:[^\s"'<>]+$/.test(url) ? url.length <= 500
      : /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(url) && url.length <= 4000000;
  if (!ok) return null;
  return typeof img.path === 'string' && img.path ? { path: img.path.slice(0, 300), url } : { url };
}

const config = {
  fonts: [SYSTEM_FONT],
  fontAliases: {},
  cleanImage: defaultCleanImage,
  backgrounds: BACKGROUNDS,
  aspect: 1,
  maxItems: MAX_ITEMS,
  maxPhotos: MAX_PHOTOS,
  maxUploads: 0,              // 올린 파일 목록에 둘 수 있는 파일 수. 0 이면 목록을 쓰지 않는다(올리면 바로 카드에 놓이기만 한다)
  photoEdge: 800,             // 넣는 사진의 긴 쪽(px)
  maxText: MAX_ITEM_TEXT,
  layouts: null,              // null 이면 아래 LAYOUTS
  motion: false,              // 참이면 편집기에 움직임(애니메이션)을 고르는 칸이 나온다(발표 화면이 있는 프로젝트만 켠다)
  motionNote: '',             // 움직임 칸 아래의 안내 글(비우면 기본 글). 움직임이 어디에서 보이는지는 프로젝트마다 다르다
  loadVideo: null,            // 영상 장면의 파일을 꺼내 주는 함수(열쇠 → Blob 또는 null). 영상 장면을 쓰는 프로젝트만 준다
  loadVoice: null,            // 녹음한 목소리 파일을 꺼내 주는 함수(열쇠 → Blob 또는 null). 영상 만들기가 목소리를 담을 때 쓴다
};

/**
 * 프로젝트에 맞게 한 번 정해 둔다(화면을 그리기 전에). 준 것만 바뀐다.
 * - fonts: [{ id, name, desc?, url?, family?, special?, kind?, tags?, looks?, noFakeBold?, variable?, hidden? }] 기본 글꼴 뒤에 붙는다. url 이 있으면 fonts.js 가 그 파일을 글꼴로 알린다.
 *          family 는 화면에 쓸 글꼴 이름(없으면 'mc-' + id). noFakeBold: 이미 아주 굵은 한 굵기 글꼴이라 '굵게'를 켜도 덧그리지 않는다.
 * - fontAliases: { 옛 id: 새 id } 예전에 저장된 글꼴 이름을 이어 줄 때.
 * - cleanImage(img): 그림 정보 { url, path? } 를 살펴 믿을 수 있으면 { url, path? } 를, 아니면 null 을 돌려주는 함수.
 * - backgrounds: [{ id, name, bg, ink, accent? }] 배경 색 목록.
 * - aspect: 카드의 가로 ÷ 세로(정사각형 1, 16:9 는 16 / 9, 세로 4:5 는 0.8).
 * - maxItems · maxPhotos · maxText: 카드 한 장의 한도.
 * - maxUploads: 올린 파일 목록에 둘 수 있는 파일 수(기본 0: 목록을 쓰지 않는다). 1 이상이면 업로드 칸에 올린 파일들이 나오고,
 *               눌러서 다시 넣거나 지울 수 있다. 목록은 편집기의 getUploads() 로 꺼내 디자인과 함께 저장한다(편집기를 만들 때 uploads 로 다시 준다).
 * - photoEdge: 넣는 사진을 줄일 때의 긴 쪽(px, 400~2400. 기본 800). 크게 내보낼 프로젝트는 키운다(사진 파일이 커진다).
 * - motion: 참이면 편집기에서 움직임을 고를 수 있다(요소가 나타나는 효과 · 조합 효과 · 전환 효과. motion.js). 기본은 꺼져 있다:
 *           움직임은 발표 화면처럼 그것을 트는 화면이 있어야 쓸모가 있다(motion.js 의 playDesign · playTransition 으로 튼다).
 * - motionNote: 움직임 칸 아래에 적을 안내 글(120자까지). 움직임이 어디에서 보이는지 알려 준다. 비우면 "발표를 누르면 보여요 …" 가 나온다.
 * - loadVideo(src): 영상 장면의 파일(Blob)을 돌려주는 함수(비동기 가능. 이 기기에 없으면 null). 디자인에는 파일의 열쇠(src)만 들어 있어서,
 *                   영상 장면을 그리거나 트는 곳(scene.js)이 이것으로 파일을 꺼낸다. 주지 않으면 영상 장면은 "영상이 없어요"로 보인다.
 * - loadVoice(src): 녹음한 목소리 파일(Blob)을 돌려주는 함수(비동기 가능. 없으면 null). 장의 voice.src 로 꺼낸다(영상 만들기 video.js).
 * - readyLayout(items): 틀을 자료에 넣기 전에 부른다. 틀의 그림을 받아야 하면 Promise 를, 기다릴 것이 없으면 null 을 돌려준다.
 * - layouts: 템플릿 목록(LAYOUTS 와 같은 모양). items 는 목록 대신 함수여도 된다: items(aspect) 가 그 모양(가로 ÷ 세로)에 맞는 요소들을 돌려준다
 *            (정사각형과 가로로 긴 카드의 배치를 달리할 때).
 */
export function configure(next = {}) {
  if (Array.isArray(next.fonts)) {
    config.fonts = [SYSTEM_FONT, ...next.fonts.filter((f) => f && typeof f.id === 'string' && f.id !== DEFAULT_FONT && /^[\w-]+$/.test(f.id))];
  }
  if (next.fontAliases && typeof next.fontAliases === 'object') config.fontAliases = { ...next.fontAliases };
  if (typeof next.cleanImage === 'function') config.cleanImage = next.cleanImage;
  if (Array.isArray(next.backgrounds) && next.backgrounds.length) config.backgrounds = next.backgrounds;
  if (Number.isFinite(next.aspect) && next.aspect > 0) config.aspect = Math.min(8, Math.max(0.125, next.aspect));
  if (next.sheet === null || (next.sheet?.mm > 0 && next.sheet.aspect > 0)) config.sheet = next.sheet;
  if (Number.isFinite(next.photoEdge) && next.photoEdge >= 400 && next.photoEdge <= 2400) config.photoEdge = Math.round(next.photoEdge);
  for (const key of ['maxItems', 'maxPhotos', 'maxText', 'maxUploads']) {
    if (Number.isInteger(next[key]) && next[key] >= 0) config[key] = next[key];
  }
  if (Array.isArray(next.layouts)) config.layouts = next.layouts;
  if (typeof next.readyLayout === 'function' || next.readyLayout === null) config.readyLayout = next.readyLayout;
  if (typeof next.motion === 'boolean') config.motion = next.motion;
  if (typeof next.motionNote === 'string') config.motionNote = next.motionNote.trim().slice(0, 120);
  if (typeof next.loadVideo === 'function' || next.loadVideo === null) config.loadVideo = next.loadVideo;
  if (typeof next.loadVoice === 'function' || next.loadVoice === null) config.loadVoice = next.loadVoice;
  return settings();
}
/** 지금 설정(읽기용 사본). */
export function settings() {
  return { ...config, fonts: config.fonts.slice(), layouts: config.layouts || LAYOUTS };
}

/** 고를 수 있는 글꼴 전부(기본 글꼴이 맨 앞). */
export function fontList() {
  return config.fonts.slice();
}
/** 화면에 쓸 글꼴 이름(CSS font-family 의 첫 이름). 기본 글꼴이나 목록에 없는 id 면 빈 문자열. */
export function fontFamilyOf(id) {
  if (id === DEFAULT_FONT) return '';
  const f = config.fonts.find((k) => k.id === id);
  return f ? (f.family || `mc-${f.id}`) : '';
}
const cleanFont = (raw) => {
  const id = typeof raw === 'string' && Object.hasOwn(config.fontAliases, raw) ? config.fontAliases[raw] : raw;
  return config.fonts.some((f) => f.id === id) ? id : DEFAULT_FONT;
};

/** 글자·도형 색. */
export const COLORS = [
  { hex: '#1d2433', name: '검정' },
  { hex: '#ffffff', name: '하양' },
  { hex: '#868e96', name: '회색' },
  { hex: '#e03131', name: '빨강' },
  { hex: '#f76707', name: '주황' },
  { hex: '#ffd43b', name: '노랑' },
  { hex: '#2f9e44', name: '초록' },
  { hex: '#1c7ed6', name: '파랑' },
  { hex: '#26318f', name: '남색' },
  { hex: '#7048e8', name: '보라' },
  { hex: '#e64980', name: '분홍' },
  { hex: '#8d5524', name: '갈색' },
];

/** 카드에 놓을 수 있는 도형·꾸밈 요소(이름과 분류). 그림과 기본 크기·색은 shapes.js 에 있다. */
export const SHAPES = SHAPE_ASSETS.map(({ id, name, group }) => ({ id, name, group }));

export const ALIGNS = ['l', 'c', 'r'];
const VALIGNS = ['top', 'middle', 'bottom'];
export const TEXT_SIZE = { min: 2.5, max: 30 };
/** 쪽 번호의 모양: n '3' · nt '3 / 12' · p '3쪽', text 는 모든 장의 짧은 글. */
export const FOOT_KINDS = ['n', 'nt', 'p', 'n0', 'nt0', 'p0', 'text'];
const SHAPE_TEXT_MIN = 1;             // 도형 안의 글은 작은 도형에도 들어가야 해서 더 작게까지 쓴다
// Imported slides contain small labels and thin rules. Keep the ordinary editing
// defaults, while preserving these authored dimensions through cleaning and edits.
// The render-only layout marker survives guest projections that strip provenance.
const pptxItem = isSlideItem;
// Office defaults imported slide paragraphs to hanging punctuation. Keep an
// explicit false: public render-only items lose private source metadata.
export const hangsPunctuation = item => typeof item?.hangingPunct === 'boolean'
  ? item.hangingPunct : pptxItem(item);
export const textLimit = item => itemTextLimit(item, config.maxText);
/** 글상자 하나에 담을 수 있는 가장 긴 글. 보통 한도(maxText)를 넘으면 가져온 장의 글과 같은 표(layout: 'slide')를 달아 저장한다(roomyText). 프로젝트가 한도를 기본보다 줄여 두었으면 그 뜻을 따른다. */
export const longTextLimit = () => (config.maxText < MAX_ITEM_TEXT ? config.maxText : Math.max(config.maxText, SLIDE_LIMITS.text));
/**
 * text 를 담을 수 있게 한 글상자: 보통 한도를 넘는 글이면 표를 단다. 이 표는 예전 판도 읽으므로 긴 글이 그대로 열린다.
 * 줄 끝 문장부호 내어 쓰기는 켜지 않는다(짧을 때와 같은 자리에서 줄이 바뀌게). 한도 안이면 받은 그대로.
 * long: 가져온 글이 아니라 여기서 쓴 긴 글이라는 뜻. 글자 굵기를 보통 글상자와 같게 그리고, 글이 짧아지면 표를 뗀다(cleanItem).
 * 이 값을 모르는 예전 판에서는 글이 조금 가늘게 보일 뿐이다.
 */
export function roomyText(item, text) {
  return longTextLimit() > config.maxText && String(text ?? '').length > textLimit(item) ? { ...item, layout: 'slide', long: true, hangingPunct: item.hangingPunct === true } : item;
}
/** 긴 글을 max 글자까지씩 나눈다: 되도록 문단 끝, 아니면 낱말 사이에서. 글자는 하나도 버리지 않는다(나눈 자리의 빈칸 · 줄바꿈만 뺀다). */
export function splitText(text, max = longTextLimit()) {
  let rest = String(text ?? '');
  const out = [];
  while (rest.length > max) {
    const head = clip(rest, max), line = head.lastIndexOf('\n'), gap = Math.max(head.lastIndexOf(' '), line);
    const at = line > max / 2 ? line : gap > max / 2 ? gap : head.length;
    out.push(rest.slice(0, at));
    rest = rest.slice(at).replace(/^[ \n]+/, '');
  }
  if (rest || !out.length) out.push(rest);
  return out;
}
const textMin = item => pptxItem(item) ? 0.1 : shaped(item) ? SHAPE_TEXT_MIN : TEXT_SIZE.min;
/** 종이 문서인가: 장의 모양이 A4 면 종이 너비(mm)를, 아니면 0. 글자 크기를 pt 로 보이고 작은 글씨를 쓸 수 있는 곳을 가른다. */
export const paperWidth = (aspect = config.aspect) => {
  const mm = Math.abs(aspect - 210 / 297) < 0.002 ? 210 : Math.abs(aspect - 297 / 210) < 0.002 ? 297 : 0, { sheet } = config;
  // 가져온 자료의 실제 종이 크기를 알면(A3 · B5 도 비율은 A4 와 거의 같다) 그 크기가 A4 일 때만
  return mm && sheet && Math.abs(sheet.aspect - aspect) < 0.002 && Math.abs(sheet.mm - mm) > 6 ? 0 : mm;
};
/** 글자 크기(장 너비의 %) ↔ pt. 종이 문서가 아니면 0. */
export const pointsOf = (size, aspect) => size * paperWidth(aspect) / 100 * 72 / 25.4;
export const sizeOfPoints = (pt, aspect) => { const mm = paperWidth(aspect); return mm ? Math.round(pt * 25.4 / 72 / mm * 100 * 1000) / 1000 : 0; };
export const PAPER_POINTS = 8;           // 종이 문서에서 고를 수 있는 가장 작은 글자(pt)
const sizeMin = item => (item.source?.kind === 'pptx' || !paperWidth() || (pptxItem(item) && !item.long) ? textMin(item) : sizeOfPoints(PAPER_POINTS));
/**
 * 보통 글상자의 최소 크기보다 작은 글(종이 문서의 본문)에는 긴 글과 같은 표(roomyText)를 단다. 표가 없으면 저장할 때 최소 크기로 커진다.
 * 이 표는 0.173.0 도 읽으므로 같은 크기로 열린다. 글자를 다시 키우면 cleanItem 이 표를 뗀다.
 */
export const smallText = item => (item?.t === 'text' && item.size < TEXT_SIZE.min && !pptxItem(item) && !shaped(item) ? { ...item, layout: 'slide', long: true, hangingPunct: item.hangingPunct === true } : item);
/** 도형을 입은 글상자(글이 들어 있는 도형)인가. 도형의 채움색은 bgc(없으면 속이 비었다), 글자색은 color 다. */
export const shaped = (item) => item?.t === 'text' && holdsText(item.shape);
const widthMin = item => shaped(item) ? shapeMin(item) : pptxItem(item) ? 0.1 : 10;
const shapeMin = item => pptxItem(item) ? 0.01 : SIZE.min;
const heightMin = item => pptxItem(item) ? 0.01 : 0.6;
const LOCAL_TYPEFACES = ['Arial','Calibri','Aptos','Malgun Gothic','맑은 고딕','돋움','Gulim','굴림','학교안심 이어달리기 L','학교안심 바른돋움 B'];
/** 투명도: 100 이면 또렷하고, 낮을수록 비쳐 보인다. 아예 안 보이면 다시 고르기 어려워 10 까지만. */
export const OPACITY = { min: 10, max: 100 };
/** 사진의 테두리 모양. */
export const MASKS = [
  { id: 'none', name: '네모' },
  { id: 'round', name: '둥글게' },
  { id: 'circle', name: '동그라미' },
];
/**
 * 도형의 테두리 굵기(카드 너비를 100 으로 본 값). 막대는 1~10 단계이고 한 단계가 step 이다. base 는 처음 두를 때의 굵기.
 * 굵기는 요소를 키우거나 줄여도 그대로다.
 */
export const EDGE = { min: 0.4, max: 4, step: 0.4, base: 1.2 };
// 모서리 둥글기를 정하지 않은 둥근 네모는 예전처럼 카드 너비의 4% 로 둥글다(editor.css 의 .sh-round).
const OLD_ROUND = 4;
const SIZE = { min: 2, max: 140 };
const PHOTO_MIN = 5;
const TABLE_TALL = 300;         // 표는 줄이 늘면 장보다 길어질 수 있다(넘친 것을 보고 나누거나 줄인다)
const photoMin = item => pptxItem(item) ? 0.1 : PHOTO_MIN;
const PHOTO_MAX = 300;          // 사진은 카드보다 크게 키워 배경처럼 깔 수 있다
const shapeIds = SHAPES.map((s) => s.id);
const maskIds = MASKS.map((m) => m.id);

const num = (v, lo, hi, fallback, precision = 10) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.min(hi, Math.max(lo, n)) * precision) / precision;
};
/** 저절로 맞춰 둔 크기(document.js 의 cleanRoom) 그대로인 글이나 표인가. 지금 크기나 너비가 저절로 맞춘 값과 다르면 사람이 바꾼 것이라 다시 맞추지 않는다. */
export const autoSized = (it) => !!it?.room && it.room.nowSize === it.size && it.room.nowW === it.w;
/** 저절로 맞추기 전의 크기. 어느 글이 제목인지 크기로 가릴 때 쓴다(줄어든 제목이 본문보다 작을 수 있다). */
export const firstSize = (it) => (autoSized(it) ? it.room.size : it.size);
/** 너비를 바꿔도 글을 붙인 쪽(왼쪽 · 가운데 · 오른쪽)은 그 자리에 둔다. */
export function widenSide(it, w, aspect) {
  const d = (w - it.w) / 2 * (it.align === 'l' ? 1 : it.align === 'r' ? -1 : 0), a = it.rot * Math.PI / 180;
  return { ...it, w, x: it.x + Math.cos(a) * d, y: it.y + Math.sin(a) * d * aspect };
}
/** 저절로 맞춘 글이나 표를 맞추기 전의 크기와 너비로 되돌린 것. 사람이 크기를 바꾼 것은 그대로. */
export function unfitted(it, aspect = config.aspect) {
  if (!autoSized(it)) return it;
  const { room, ...own } = it, { size, w } = room;
  if (it.t === 'table') { const h = it.h * size / it.size; return { ...own, size, h, y: it.y + (h - it.h) / 2 }; }      // 위쪽 변은 그 자리
  return { ...widenSide(own, w, aspect), size, room: { ...room, nowSize: size, nowW: w } };
}
/** 큰 글을 저절로 줄일 때 멈추는 크기. 종이는 손에 들고 보므로 더 작아도 읽힌다. */
export const calmSize = (aspect = config.aspect) => Math.min(4, 7 / aspect) * (paperWidth(aspect) ? .65 : 1);
// 글자 크기: 종이 문서에서는 pt 로 맞출 수 있게 잘게 적는다
const measureSize = (item, ...args) => num(...args, pptxItem(item) ? 10000 : paperWidth() ? 1000 : 10);
const measure = (item, ...args) => num(...args, pptxItem(item) ? 10000 : 10);
// Screen-pixel nudges and anchored resizing need sub-tenth-percent positions,
// including after save/reopen. Dimension limits and their precision stay intact.
const position = (value, fallback) => num(value, 0, 100, fallback, 10000);
// 숫자로 적힌 값인가(없는 값·빈 글·글자는 아니다). "정하지 않음"과 0 을 가려야 하는 값에 쓴다.
const given = (v) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(Number(v));

// segs: 정리하면서 글이 당겨진 만큼 구간도 옮긴다(겹친 빈칸을 줄이면 그 뒤의 굵은 글자가 한 칸씩 밀리던 것).
const withRuns = (text, runs, base, segs = null) => { const list = Array.isArray(runs) && runs.length ? (segs ? carryRuns(runs, segs, text, base) : cleanRuns(text, runs, base)) : []; return list.length ? { runs: list } : {}; };
/** '#rrggbb' 만 색으로 받는다(소문자로). 아니면 fallback. */
export function cleanColor(raw, fallback = '#1d2433') {
  const s = String(raw ?? '').trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(s) ? s : fallback;
}

/** 배경 색 위에 올릴 글자색: 밝은 배경에는 어두운 글자, 어두운 배경에는 흰 글자. */
export function inkFor(hex) {
  const c = cleanColor(hex, '#ffffff');
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 >= 150 ? '#1d2433' : '#ffffff';
}

/** 배경. 목록의 이름이면 그것을, '#rrggbb' 면 그 색을(글자색은 밝기에 맞춰 정한다), 모르는 값이면 기본 배경을 돌려준다. */
export function backgroundOf(id) {
  const hex = cleanColor(id, '');
  if (hex) return { id: hex, name: '고른 색', bg: hex, ink: inkFor(hex), accent: inkFor(hex) };
  const list = config.backgrounds;
  return list.find((b) => b.id === id) || list.find((b) => b.id === DEFAULT_BG) || list[0];
}
/** 배경 값을 정리한다: 목록의 이름이나 '#rrggbb' 만 남기고, 아니면 기본 배경. */
export function cleanBg(raw) {
  return config.backgrounds.some((b) => b.id === raw) ? raw : cleanColor(raw, backgroundOf(DEFAULT_BG).id);
}

/** 그림 정보를 살펴 { url, path? } 로 정리한다(믿을 수 없는 주소면 null). 무엇을 믿을지는 configure({ cleanImage }) 가 정한다. */
export function cleanImg(img) {
  if (!img || typeof img !== 'object') return null;
  const out = config.cleanImage(img);
  return out && typeof out.url === 'string' ? out : null;
}

/** 글을 max 글자(UTF-16 단위)까지 자르되, 이모지처럼 두 칸짜리 글자가 반으로 잘려 깨지지 않게 한다(깨진 글자는 저장이 안 된다). */
export function clip(text, max) {
  const s = String(text ?? '').slice(0, max);
  const last = s.charCodeAt(s.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? s.slice(0, -1) : s;
}

const lines = (raw) => String(raw ?? '').split(/\r\n|\r|\n/).map((l) => l.replace(/[ \t]+/g, ' ').trim())
  .join('\n').replace(/\n{3,}/g, '\n\n').trim();

// 도형을 입은 글상자의 도형 쪽 값. 도형(t: 'shape')의 규칙과 같다.
function shapeLook(it, base, flip) {
  const asset = shapeAsset(it.shape), out = { shape: it.shape, h: measure(base, it.h, heightMin(base), SIZE.max, 30), valign: VALIGNS.includes(it.valign) ? it.valign : 'middle' };
  if (flip.fx) out.fx = true;
  if (flip.fy) out.fy = true;
  if (asset.corner && given(it.r)) out.r = Math.round(num(it.r, 0, 100, 0));
  // 속도 비고 테두리도 없으면 도형이 보이지 않는다: 테두리를 둘러 준다
  if (Number(it.line) > 0 || !it.bgc) {
    out.line = measure(base, it.line || EDGE.base, pptxItem(base) ? 0.01 : EDGE.min, EDGE.max, EDGE.base);
    out.lc = cleanColor(it.lc, it.bgc ? cleanColor(it.bgc) : cleanColor(it.color));
  }
  // most: 글이 길어 글자를 저절로 줄였을 때, 줄이기 전의(사람이 고른) 크기
  if (given(it.most) && Number(it.most) > Number(it.size)) out.most = num(it.most, 0.1, TEXT_SIZE.max, 7, 1000);
  return out;
}
/** 도형을 입은 글상자에서 글을 뺀 도형. 글이 비면 이렇게 되돌린다. */
export function unworded(it) {
  const { text, size, color, font, typeface, bold, italic, under, align, valign, bgc, runs, lh, stroke, shadow, lk, lkem, lkloop, list, most, room, who, hangingPunct, nowrap, long, ...rest } = it;
  return { ...rest, t: 'shape', color: bgc || rest.lc || color, ...(bgc ? {} : { hollow: true }) };
}
/** 도형에 글을 담을 글상자로 바꾼 것. 이름표 · 자리 · 움직임은 그대로다. look: 글의 모양({ size, color, font … }). 글을 담을 수 없는 도형이면 null. */
export function worded(it, text = '', look = {}) {
  if (it?.t !== 'shape' || !holdsText(it.shape)) return null;
  const { color, hollow, ...rest } = it;
  return cleanItem({ align: 'c', valign: 'middle', bold: true, color: inkFor(color), ...look, ...rest, t: 'text', text, bgc: hollow ? '' : color }, { keepSpaces: true });
}

/**
 * 놓은 것 하나를 저장할 수 있는 모양으로 정리한다. 모르는 종류이거나 내용이 없으면 null.
 * keepSpaces: 쓰는 중인 글이라 공백을 줄이지 않고 길이만 맞춘다(빈 글상자도 남긴다).
 */
export function cleanItem(item, { keepSpaces = false } = {}) {
  const it = item && typeof item === 'object' ? item : {};
  const base = {
    ...metadata(it),
    ...(cleanMorphKey(it.morphKey)?{morphKey:cleanMorphKey(it.morphKey)}:{}),
    ...(pptxItem(it) ? {layout:'slide'} : {}),
    // Slide artwork may continue beyond the viewport (PPT bleed and a shared
    // spatial story). Preserve bounded offstage coordinates instead of piling
    // every camera-clipped element onto the edge of the paper.
    x: pptxItem(it) ? num(it.x, -500, 500, 50, 10000) : position(it.x, 50),
    y: pptxItem(it) ? num(it.y, -500, 500, 50, 10000) : position(it.y, 50),
    rot: Math.round(num(it.rot, -180, 180, 0)),
    op: Math.round(num(it.op, pptxItem(it) ? 0 : OPACITY.min, OPACITY.max, OPACITY.max)), // 빈 PPT 객체도 이름표를 보존한다.
    lock: it.lock === true,                                                // 잠금(실수로 움직이지 않게)
  };
  // 이름표(id)는 있을 때만 남긴다: 여럿이 함께 꾸미는 프로젝트가 요소를 가려낼 때 쓴다(틴커랩 미니캔의 "함께 만드는 그림"). 혼자 쓰는 그림에는 없다.
  if (typeof it.id === 'string' && /^[a-z][a-z0-9]{5,31}$/.test(it.id)) base.id = it.id;
  const effect = effectable(it) && cleanEffect(it.effect,it);
  if (effect) base.effect = effect;
  if (it.go && canGo(it) && cleanGo(it.go)) base.go = cleanGo(it.go);                         // 누르면 가는 곳(go.js)
  // 그룹(g): 같은 표를 단 요소들은 한 번에 고르고 함께 옮긴다. 그룹으로 묶었을 때만 적는다.
  if (typeof it.g === 'string' && GROUP_ID.test(it.g)) base.g = it.g;
  // 움직임(발표할 때)은 정했을 때만 적는다. an: 나타나는 효과(또는 'none' = 가만히) · aw: 누를 때 나타난다(motion.js).
  if (ENTER_IDS.includes(it.an) || it.an === STILL) base.an = it.an;
  if (it.aw === true) base.aw = true;
  if (base.aw && Number.isInteger(it.awGroup) && it.awGroup >= 1 && it.awGroup <= 12) base.awGroup = it.awGroup;
  if (EMPHASIS_IDS.includes(it.em)) base.em = it.em;          // 강조 효과: 누를 때 한 번 움직인다
  if (IDLE_IDS.includes(it.lp) || it.lp === STILL) base.lp = it.lp;   // 계속 움직이기: 다 나온 뒤 장에 머무는 동안 되풀이해 움직인다('none' = 조합 효과가 있어도 가만히)
  if (EXIT_IDS.includes(it.ex)) base.ex = it.ex;              // 사라지는 효과: 누를 때 사라진다(나타나기 · 강조 다음 차례)
  if (SPEED_IDS.includes(it.sp)) base.sp = it.sp;             // 빠르기: 그 요소의 모든 움직임을 빠르게 · 느리게
  if (Number.isFinite(it.dl) && Math.round(Math.min(DELAY_MAX, it.dl) * 10) > 0) base.dl = Math.round(Math.min(DELAY_MAX, it.dl) * 10) / 10;   // 늦추기(초, 0.1 단위): 장이 열릴 때 제 차례보다 늦게
  const flip = { fx: it.fx === true, fy: it.fy === true };                 // 좌우·상하 뒤집기
  if (it.t === 'text') {
    const typed = String(it.text ?? ''), neat = keepSpaces || it.list !== true ? null : neatList(typed.replace(/\r\n?/g, '\n'));
    const text = clip(keepSpaces ? typed : neat ? neat.text : lines(it.text), textLimit(it));
    const shape = shaped(it);
    if (!text && !keepSpaces) return shape ? cleanItem(unworded(it)) : null;
    // 여기서 쓴 긴 글상자(roomyText)가 다시 짧아졌고 보통 글상자의 한도로도 똑같이 놓이면 표를 뗀다.
    const long = it.long === true && base.layout === 'slide' && base.source?.kind !== 'pptx';
    if (long && text.length <= config.maxText && it.size >= (shape ? SHAPE_TEXT_MIN : TEXT_SIZE.min) && it.w >= (shape ? SIZE.min : 10) && (!shape || it.h >= 0.6) && base.op >= OPACITY.min && base.x >= 0 && base.x <= 100 && base.y >= 0 && base.y <= 100) {
      const { layout, long: mark, hangingPunct, ...plain } = it;
      return cleanItem({ ...plain, text, ...(hangingPunct ? { hangingPunct } : {}) }, { keepSpaces });
    }
    return {
      t: 'text', ...base, ...(long ? { long: true } : {}), w: shape ? measure(base,it.w, shapeMin(base), SIZE.max, 30) : measure(base,it.w, widthMin(base), 100, 80), text,
      size: num(it.size, shape && !pptxItem(base) ? SHAPE_TEXT_MIN : textMin(base), TEXT_SIZE.max, 7, pptxItem(base) ? 10000 : 1000),
      // 목록: 머리표('• ' · '1. ')는 글 속의 진짜 글자이고, 이 표는 그것을 목록으로 가지런히 그리라는 뜻이다(lists.js).
      ...(it.list === true && hasListLine(text) ? { list: true } : {}),
      // 장마다 넣은 쪽 번호와 짧은 글(app/page-marks.js). 글은 늘 계산이 끝난 진짜 글이고, 이 표로 다시 셈할 글을 알아본다.
      ...(FOOT_KINDS.includes(it.foot) ? { foot: it.foot } : {}),
      ...(shape ? {} : cleanRoom(it)),
      ...(it.who === true && text.trim() ? {who:true} : {}),      // 명단에서 넣은 글(document.js nameTexts)
      ...(typeof it.hangingPunct === 'boolean' ? {hangingPunct:it.hangingPunct} : {}),
      // 줄 간격(글자 크기의 배수). 가져온 PPT 의 값도, 도구 막대의 줄 간격 단계도 이것이다. 정하지 않으면 기본(1.3).
      ...(given(it.lh) ? {lh:measure(base,it.lh,0.5,4,1.25)} : {}),
      // 글 테두리(stroke: 색) · 그림자(shadow): 사진 위 제목이 잘 읽히게. 정했을 때만 적는다.
      ...(it.stroke ? {stroke: cleanColor(it.stroke, '#ffffff')} : {}),
      ...(it.shadow === true ? {shadow: true} : {}),
      // 이 글상자의 글자 효과(live.js): 효과 이름 · 'none'(장의 효과를 쓰지 않음). 없으면 장의 효과를 따른다.
      ...(cleanLook(it.lk) ? {lk: cleanLook(it.lk)} : {}),
      // 누를 때 그 글자 효과의 강조 움직임(motion.js 의 차례에 든다). 켰을 때만 적는다.
      ...(it.lkem === true ? {lkem: true} : {}),
      // 머무는 동안 그 글자 효과의 계속 움직이기(live.js). 켰을 때만 적는다.
      ...(it.lkloop === true ? {lkloop: true} : {}),
      ...(shape ? shapeLook(it, base, flip) : {}),
      ...(pptxItem(base) ? {
        ...(given(it.h) && !shape ? {h:measure(base,it.h,0.01,140,10),valign:['top','middle','bottom'].includes(it.valign)?it.valign:'top'} : {}),
        ...(it.nowrap===true ? {nowrap:true} : {}),
        ...(LOCAL_TYPEFACES.includes(it.typeface) ? {typeface:it.typeface} : {}),
      } : {}),
      color: cleanColor(it.color),
      font: cleanFont(it.font),
      bold: it.bold === true,
      italic: it.italic === true,
      under: it.under === true,
      align: ALIGNS.includes(it.align) ? it.align : 'c',
      bgc: it.bgc ? cleanColor(it.bgc, '') : '',
      // 부분 서식: 글의 한 구간만 굵게 · 기울임 · 밑줄 · 다른 색(runs.js). 있을 때만 적는다.
      ...withRuns(text, it.runs, { bold: it.bold === true, italic: it.italic === true, under: it.under === true, color: cleanColor(it.color) }, neat?.segs || (keepSpaces || text === typed ? null : squeezeSegs(typed, text))),
    };
  }
  if (it.t === 'emoji') {
    const ch = typeof it.ch === 'string' ? it.ch.trim().slice(0, 16) : '';
    if (!ch) return null;
    return { t: 'emoji', ...base, ...flip, w: num(it.w, 4, SIZE.max, 20), ch };
  }
  if (it.t === 'shape') {
    const out = {
      t: 'shape', ...base, ...flip, w: measure(base,it.w, shapeMin(base), SIZE.max, 30), h: measure(base,it.h, heightMin(base), SIZE.max, 30),
      shape: shapeIds.includes(it.shape) ? it.shape : 'rect',
      color: cleanColor(it.color, '#1c7ed6'),
    };
    // 꾸밈(모서리·테두리)은 정했을 때만 적는다. 그래서 예전에 저장한 도형은 정리해도 그 모양 그대로다.
    const asset = shapeAsset(out.shape);
    // r: 모서리 둥글기(0~100). 짧은 변의 절반에 대한 % 라서 100 이면 양 끝이 반원이 된다. 크기를 바꿔도 둥근 정도가 그대로다.
    if (asset.corner && given(it.r)) out.r = Math.round(num(it.r, 0, 100, 0));
    // line: 테두리 굵기 · lc: 테두리 색 · hollow: 속을 비운다(테두리만). 테두리가 없으면 속을 비울 수 없다(보이지 않게 되므로).
    if (asset.edge && Number(it.line) > 0) {
      out.line = measure(base,it.line, pptxItem(base)?0.01:EDGE.min, EDGE.max, EDGE.base);
      out.lc = cleanColor(it.lc, out.color);
      if (it.hollow === true) out.hollow = true;
    }
    return out;
  }
  if (it.t === 'art') {
    // 그림 묶음의 그림(art.js): 이름만 저장한다. 한 가지 색으로 그린 묶음(선 아이콘 · 픽셀)만 색을 적는다.
    if (!isArtId(it.art) || !artPack(it.art)) return null;
    const out = { t: 'art', ...base, ...flip, w: num(it.w, SIZE.min, SIZE.max, 22), h: num(it.h, 0.6, SIZE.max, 22), art: it.art };
    if (artColorable(it.art)) out.color = cleanColor(it.color, '#1d2433');
    return out;
  }
  if (it.t === 'yt') {
    // 유튜브 영상(youtube.js): 영상의 이름표와 시작 시각만 저장한다. 뒤집지 않는다(글자가 거꾸로 보이므로).
    if (!isYouTubeId(it.yt)) return null;
    const out = { t: 'yt', ...base, w: num(it.w, SIZE.min, SIZE.max, 60), h: num(it.h, 0.6, SIZE.max, 60), yt: it.yt };
    const start = ytStart(it.start);
    if (start) out.start = start;
    const end = ytStart(it.end);
    if (end > start) out.end = end;                 // 이 초에서 멈춘다(되풀이면 시작 시각으로 돌아간다)
    if (it.auto === true) out.auto = true;          // 발표할 때 장이 열리면 바로 튼다(아니면 스페이스 바를 누를 때)
    if (it.full === true) out.full = true;          // 발표에서 틀면 장 전체(화면 가득)로 커진다. 끝나면 제자리
    if (YT_CC.includes(it.cc)) out.cc = it.cc;      // 자막 켜기: 한국어 · 영어 · 영상 자막
    if (it.loop === true) out.loop = true;          // 끝나면 처음(시작 시각)부터 다시
    return out;
  }
  if (it.t === 'math') {
    // 수식(math.js): TeX 글과 MathJax 로 그린 모양(검사한 것만)을 저장한다. 색은 글자색처럼. 뒤집지 않는다.
    const math = cleanMath(it);
    if (!math) return null;
    return { t: 'math', ...base, w: num(it.w, 1, SIZE.max, 30), h: num(it.h, 0.5, SIZE.max, 10), color: cleanColor(it.color, '#1d2433'), ...math };
  }
  if (it.t === 'chart') {
    // 차트(chart.js): 표(항목 × 계열)와 꾸밈만 저장하고, 그림은 그릴 때마다 만든다. 뒤집지 않는다.
    const chart = cleanChart(it);
    if (!chart) return null;
    return { t: 'chart', ...base, w: num(it.w, SIZE.min * 4, SIZE.max, 60), h: num(it.h, 4, SIZE.max, 40), ...chart };
  }
  if (it.t === 'table') {
    // 표(table.js): 줄 · 칸 · 칸마다의 글과 꾸밈. 글자 크기와 선 굵기는 여기(표 전체)에만 절대 크기로 적는다. 뒤집지 않는다.
    const table = cleanTable(it);
    if (!table) return null;
    return {
      t: 'table', ...base, w: num(it.w, 4, SIZE.max, 80, 100), h: num(it.h, 1, TABLE_TALL, 30, 100),
      size: num(it.size, TABLE_SIZE.min, TABLE_SIZE.max, TABLE_SIZE.base, 1000), font: cleanFont(it.font), color: cleanColor(it.color),
      align: ALIGNS.includes(it.align) ? it.align : 'c', valign: ['top', 'middle', 'bottom'].includes(it.valign) ? it.valign : 'middle',
      line: num(it.line, TABLE_LINE.min, TABLE_LINE.max, TABLE_LINE.base, 100), lc: cleanColor(it.lc, '#5a6376'), ...table, ...cleanRoom(it),
    };
  }
  if (it.t === 'web') {
    // 웹사이트 상자(web.js): 장 안의 한 자리에 다른 사이트를 연다. 주소만 저장한다(https). 뒤집지 않는다.
    const url = cleanWebUrl(it.url);
    if (!url) return null;
    return { t: 'web', ...base, w: num(it.w, SIZE.min, SIZE.max, 56), h: num(it.h, 0.6, SIZE.max, 56), url };
  }
  if (it.t === 'link') {
    // 연결선(links.js): 잇는 두 조각의 이름표와 꾸밈만 저장한다. 자리(x·y·w·h·pts·vh)는 cleanItems 가 두 조각에서 다시 계산한다.
    const isRef = (v) => typeof v === 'string' && /^[a-z][a-z0-9]{5,31}$/.test(v);
    if (!isRef(it.from) || !isRef(it.to) || it.from === it.to) return null;
    const out = {
      t: 'link', ...base, rot: 0, from: it.from, to: it.to,
      head: LINK_HEADS.includes(it.head) ? it.head : 'end',
      color: cleanColor(it.color, '#1d2433'),
      line: Math.round(num(it.line, LINK_LINE.min, LINK_LINE.max, LINK_LINE.base) * 100) / 100,
      // 점선: true(긴 점선) · 'dot'(동글 점) · 'dashdot'(긴 점과 점)
      ...(it.dash === true || it.dash === 'dot' || it.dash === 'dashdot' ? { dash: it.dash } : {}),
      // 머리 모양(처음 모양인 뾰족 화살표면 적지 않는다)
      ...(LINK_SHAPES.includes(it.startShape) && it.startShape !== 'arrow' ? { startShape: it.startShape } : {}),
      ...(LINK_SHAPES.includes(it.endShape) && it.endShape !== 'arrow' ? { endShape: it.endShape } : {}),
      // 선 위의 글: 한 줄(줄바꿈 · 겹친 띄어쓰기는 한 칸으로), LINK_LABEL_MAX 자까지
      ...(typeof it.label === 'string' && it.label.trim() ? { label: Array.from(it.label.replace(/\s+/g, ' ').trim()).slice(0, LINK_LABEL_MAX).join('') } : {}),
      ...(typeof it.label === 'string' && it.label.trim() && Number.isFinite(it.labelAt) && num(it.labelAt, LINK_LABEL_AT.min, LINK_LABEL_AT.max, 0.5, 1000) !== 0.5 ? { labelAt: num(it.labelAt, LINK_LABEL_AT.min, LINK_LABEL_AT.max, 0.5, 1000) } : {}),
      // 선 위 글의 크기 · 모양 · 글꼴(글이 있을 때만, 처음 값이면 적지 않는다)
      ...(typeof it.label === 'string' && it.label.trim() && Object.hasOwn(LINK_LABEL_SIZES, it.labelSize) ? { labelSize: it.labelSize } : {}),
      ...(typeof it.label === 'string' && it.label.trim() && LINK_LABEL_STYLES.includes(it.labelStyle) ? { labelStyle: it.labelStyle } : {}),
      ...(typeof it.label === 'string' && it.label.trim() && typeof it.labelFont === 'string' && cleanFont(it.labelFont) === it.labelFont && it.labelFont !== DEFAULT_FONT ? { labelFont: it.labelFont } : {}),
      // 곡선과 꺾인 선은 둘 중 하나(둘 다 적혀 있으면 꺾인 선)
      ...((it.elbow === 1 || it.elbow === -1) ? { elbow: it.elbow } : it.curve === 1 || it.curve === -1 ? { curve: it.curve } : {}),
      // 피해 가기: 꺾인 선만(다른 조각을 뚫지 않는 길을 스스로 찾는다)
      ...(it.avoid === true && (it.elbow === 1 || it.elbow === -1) ? { avoid: true } : {}),
      // 붙는 곳(없으면 알아서). 꾸밈이 아니라 잇는 자리라 스타일 복사에는 넣지 않는다.
      ...(LINK_SIDES.includes(it.fromSide) ? { fromSide: it.fromSide } : {}),
      ...(LINK_SIDES.includes(it.toSide) ? { toSide: it.toSide } : {}),
      // 고른 옆 위의 자리(가운데면 적지 않는다)
      ...(LINK_SIDES.includes(it.fromSide) && Number.isFinite(it.fromPos) && num(it.fromPos, LINK_POS.min, LINK_POS.max, 0.5, 100) !== 0.5 ? { fromPos: num(it.fromPos, LINK_POS.min, LINK_POS.max, 0.5, 100) } : {}),
      ...(LINK_SIDES.includes(it.toSide) && Number.isFinite(it.toPos) && num(it.toPos, LINK_POS.min, LINK_POS.max, 0.5, 100) !== 0.5 ? { toPos: num(it.toPos, LINK_POS.min, LINK_POS.max, 0.5, 100) } : {}),
    };
    // 손잡이로 고친 곡선의 깊이 · 꺾이는 자리(그 모양일 때만, 처음 값이면 적지 않는다)
    if (out.curve && Number.isFinite(it.bend)) { const b = num(it.bend, LINK_BEND.min, LINK_BEND.max, CURVE_BEND, 1000); if (b !== CURVE_BEND) out.bend = b; }
    if (out.elbow && Number.isFinite(it.turn)) { const v = num(it.turn, 0, 1, 0.5, 1000); if (v !== 0.5) out.turn = v; }
    // 계산해 둔 자리는 그대로 받아 두었다가(그릴 때 바로 쓰게) cleanItems 에서 새로 맞춘다.
    if (Array.isArray(it.pts) && [4, 6, 8].includes(it.pts.length) && it.pts.every(Number.isFinite) && [it.w, it.h, it.vh].every((v) => Number.isFinite(v) && v > 0)) Object.assign(out, { w: it.w, h: it.h, vh: it.vh, pts: [...it.pts] });
    else Object.assign(out, { w: 1, h: 1, vh: 1, pts: [0, 0, 0, 0] });
    return out;
  }
  if (it.t === 'image') {
    const img = cleanImg(it);
    if (!img) return null;
    const crop = cleanCrop(it.crop);
    return {
      t: 'image', ...base, ...flip, w: measure(base,it.w, photoMin(base), photoMax().w, 50), h: measure(base,it.h, photoMin(base), photoMax().h, 50),
      mask: maskIds.includes(it.mask) ? it.mask : 'none', ...img, ...(crop ? {crop} : {}),
      // 그림 설명(대체 텍스트): 화면 읽기 프로그램과 PPTX 의 설명 칸에 쓴다.
      ...(cleanAlt(it.alt) ? {alt: cleanAlt(it.alt)} : {}),
      // 틀에 딸려 온 그림: 틀을 바꾸면 함께 바뀐다(내가 올린 사진은 남는다). 'cut' 은 바탕이 투명한 오려 낸 그림이라 사진 자리로 쓰지 않는다.
      ...(it.deco === true || it.deco === 'cut' ? {deco: it.deco} : {}),
      // QR 코드: 담은 주소와 색. 그림은 여느 사진과 같고, 이 값이 있으면 주소를 다시 고칠 수 있다(src/qr.js).
      ...(cleanQrText(it.qr) ? {qr: cleanQrText(it.qr), ...(/^#[0-9a-f]{6}$/i.test(it.qc || '') ? {qc: it.qc.toLowerCase()} : {})} : {}),
    };
  }
  return null;
}

/** 도구 막대의 줄 간격 단계(글자 크기의 배수). */
export const LINE_SPACINGS = [1, 1.15, 1.3, 1.5, 2];

/** 요소들을 정리한다. 한도(기본 24개, 사진 3장)까지만 남긴다. */
export function cleanItems(items, opts) {
  const limits = pageLimits({items}, {items:config.maxItems,photos:config.maxPhotos,text:config.maxText});
  if (opts?.strict) validatePageInput({ items }, limits);
  const out = [];
  let photos = 0;
  for (const raw of Array.isArray(items) ? items : []) {
    const it = cleanItem(raw, opts);
    if (!it) { if (opts?.strict) fail('UNSUPPORTED_ELEMENT', 'items', items); continue; }
    if (it.t === 'image' && ++photos > limits.photos) continue;
    out.push(it);
    if (out.length >= limits.items) break;
  }
  // 연결선은 잇는 두 조각에서 자리를 다시 계산한다(조각이 없어진 선은 빠진다).
  return layoutLinks(out, config.aspect);
}

/**
 * 디자인 한 장 { bg, items } 을 저장하거나 그릴 수 있는 모양으로 정리한다.
 * 저장소에서 읽어 온 값, 다른 사람이 만든 값은 그리기 전에 꼭 이것을 거친다(모르는 값·믿을 수 없는 그림 주소는 버려진다).
 */
export function cleanDesign(design, opts) {
  const d = design && typeof design === 'object' ? design : {};
  const options = d.id ? { ...opts, strict: true, keepSpaces: true } : opts;
  return { ...metadata(d, { identity: true }), bg: cleanBg(d.bg), items: cleanItems(d.items, options), ...designMotion(d), ...designVideo(d), ...designLive(d), ...designWeb(d), ...slideNotes(d), ...slideHidden(d), ...slideTopic(d), ...slideDur(d), ...slideVoice(d), ...(d.activity === undefined ? {} : {activity:cleanActivity(d.activity)}) };
}
/**
 * 디자인의 움직임: pa(요소들의 조합 효과) · tr(이 장이 넘어올 때의 전환 효과). 정해 둔 것만 담아 돌려준다(없으면 빈 객체).
 * 디자인을 새로 짜 맞추는 곳({ bg, items } 를 만드는 곳)에서 이것을 함께 펼쳐 넣으면 움직임이 따라간다.
 */
export function designMotion(design) {
  const out = flowFields(design);
  if (COMBO_IDS.includes(design?.pa)) out.pa = design.pa;
  if (TRANSITION_IDS.includes(design?.tr)) out.tr = design.tr;
  return out;
}

// ---------- 영상 장면(한 장의 바탕에 까는 영상) ----------
// 영상 파일 그 자체는 디자인에 들어 있지 않다. 디자인은 파일을 가리키는 열쇠(src)와, 그 가운데 어디부터 어디까지 쓰는지만 가진다.
//   { src, dur, in, out, vol, fit }
//   - src: 파일의 열쇠(어디에 두는지는 프로젝트가 정한다. configure({ loadVideo }) 로 꺼낸다)
//   - dur: 원본의 길이(초) · in ~ out: 그 가운데 쓰는 구간(초). 앞뒤를 잘라도 원본은 그대로다.
//   - vol: 소리 크기(0~100. 0 이면 소리 없음) · fit: 화면 맞춤('cover' 꽉 채우기 · 'contain' 다 보이게)

/** 영상 장면의 화면 맞춤. */
export const VIDEO_FITS = [
  { id: 'cover', name: '꽉 채우기', hint: '화면을 가득 채워요(가장자리가 조금 잘릴 수 있어요)' },
  { id: 'contain', name: '다 보이게', hint: '영상이 다 보여요(남는 곳은 까맣게 돼요)' },
];
export const MIN_VIDEO = 0.5;          // 쓰는 구간의 가장 짧은 길이(초). 원본이 이보다 짧으면 영상 장면으로 쓰지 않는다
const MAX_VIDEO = 3600;               // 원본 길이의 한도(초)
const sec = (v) => Math.round(v * 100) / 100;
/** 영상 파일의 열쇠로 쓸 수 있는 글인가(영어·숫자·-·_ 4~64자). */
export const isVideoKey = (key) => typeof key === 'string' && /^[A-Za-z0-9_-]{4,64}$/.test(key);

/** 영상 장면을 정리한다. 열쇠가 이상하거나 길이를 모르면 null. 쓰는 구간은 원본 안에서, 가장 짧은 길이(MIN_VIDEO)보다 길게 맞춘다. */
export function cleanVideo(raw) {
  const v = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
  if (!v || !isVideoKey(v.src)) return null;
  if (!Number.isFinite(Number(v.dur))) return null;
  const dur = sec(Math.min(MAX_VIDEO, Number(v.dur)));
  if (!(dur >= MIN_VIDEO)) return null;
  // 시작을 먼저 0.01초 단위로 맞춘 뒤에 끝을 정한다(맞추기 전의 값으로 끝을 정하면, 맞추면서 구간이 가장 짧은 길이보다 짧아질 수 있다).
  const from = sec(given(v.in) ? Math.min(dur - MIN_VIDEO, Math.max(0, Number(v.in))) : 0);
  const to = sec(given(v.out) ? Math.min(dur, Math.max(from + MIN_VIDEO, Number(v.out))) : dur);
  return {
    src: v.src, dur, in: from, out: to,
    vol: given(v.vol) ? Math.round(Math.min(100, Math.max(0, Number(v.vol)))) : 100,
    fit: VIDEO_FITS.some((f) => f.id === v.fit) ? v.fit : 'cover',
    ...(v.auto === true ? { auto: true } : {}),
  };
}
/**
 * 디자인의 영상 장면: 있으면 { video } 를, 없으면 빈 객체를 돌려준다.
 * 디자인을 새로 짜 맞추는 곳({ bg, items } 를 만드는 곳)에서 designMotion 과 함께 펼쳐 넣으면 영상 장면이 따라간다.
 */
export function designVideo(design) {
  const video = cleanVideo(design?.video);
  return video ? { video } : {};
}
/** 쓰는 구간의 길이(초). */
export const videoSeconds = (video) => (video ? sec(video.out - video.in) : 0);
/**
 * 앞(edge 'in')이나 뒤('out')를 자른다. 반대쪽 끝은 그대로 두고, 구간이 MIN_VIDEO 보다 짧아지지 않게 멈춘다.
 * 정리된 새 영상 장면을 돌려준다(값이 이상하면 받은 것을 정리해서 그대로).
 */
export function trimVideo(video, edge, value) {
  const v = cleanVideo(video);
  const t = Number(value);
  if (!v || !Number.isFinite(t)) return v;
  if (edge === 'in') return cleanVideo({ ...v, in: Math.min(v.out - MIN_VIDEO, Math.max(0, t)) });
  if (edge === 'out') return cleanVideo({ ...v, out: Math.max(v.in + MIN_VIDEO, Math.min(v.dur, t)) });
  return v;
}
/** '0:07' · '1:05.3' 처럼(tenths: 소수 첫째 자리까지). */
export function videoTime(seconds, { tenths = false } = {}) {
  const s = Number.isFinite(Number(seconds)) ? Math.max(0, Number(seconds)) : 0;
  const whole = tenths ? Math.floor(s * 10 + 1e-6) / 10 : Math.round(s);
  const m = Math.floor(whole / 60);
  const rest = whole - m * 60;
  return `${m}:${tenths ? rest.toFixed(1).padStart(4, '0') : String(rest).padStart(2, '0')}`;
}

/** 빈 디자인. */
export function emptyDesign(bg = DEFAULT_BG) {
  return { bg: cleanBg(bg), items: [] };
}
/** 디자인에 쓴 글들(글상자의 글). */
export function designTexts(design) {
  return (Array.isArray(design?.items) ? design.items : []).filter((it) => it?.t === 'text' && it.text).map((it) => it.text);
}
/** 디자인에 넣은 사진들 [{ url, path? }] (안 쓰게 된 파일을 정리할 때 견준다). */
export function designImages(design) {
  return (Array.isArray(design?.items) ? design.items : []).filter((it) => it?.t === 'image' && it.url)
    .map((it) => (it.path ? { url: it.url, path: it.path } : { url: it.url }));
}

// ---------- 새로 놓기 ----------

export function newText(text = '글을 써요', extra = {}) {
  return cleanItem({ t: 'text', x: 50, y: 50, w: 80, text, size: 7, color: '#1d2433', align: 'c', ...extra }, { keepSpaces: true });
}
export function newEmoji(ch, extra = {}) {
  return cleanItem({ t: 'emoji', x: 50, y: 50, w: 22, ch, ...extra });
}
// 높이(h)는 카드 "세로"에 대한 백분율이다. 카드가 정사각형이 아니면 같은 길이라도 가로와 세로의 백분율이 다르므로,
// 너비 단위로 정한 높이에 카드의 가로 ÷ 세로(aspect)를 곱해 맞춘다.
const tall = (h) => h * config.aspect;
// 사진 크기의 한도. 정사각형 카드에서는 가로·세로 모두 300 이고, 길쭉한 카드에서는 짧은 쪽에 대한 백분율이 그만큼 커진다
// (세로로 긴 사진을 가로로 긴 카드에 꽉 차게 깔 수 있어야 하므로).
function photoMax() {
  return { w: Math.round(PHOTO_MAX * Math.max(1, 1 / config.aspect)), h: Math.round(PHOTO_MAX * Math.max(1, config.aspect)) };
}
/** 도형·꾸밈 요소: 그 애셋의 기본 크기와 색으로 가운데에 놓는다(shapes.js). 모르는 이름이면 네모. */
export function newShape(shape, extra = {}) {
  const a = shapeAsset(shape) || shapeAsset('rect');
  return cleanItem({ t: 'shape', x: 50, y: 50, shape: a.id, color: a.color, w: a.w, h: tall(a.h), r: a.r, ...extra });
}
/** 그림 묶음의 그림(art.js): 그 묶음의 기본 너비로, 그림의 비율을 지켜 가운데에 놓는다. 모르는 이름이면 null. */
export function newArt(id, extra = {}) {
  const pack = artPack(id);
  if (!pack) return null;
  const w = pack.w;
  return cleanItem({ t: 'art', x: 50, y: 50, art: id, w, h: tall(w / artAspect(id)), ...(pack.color ? { color: '#1d2433' } : {}), ...extra });
}
/** 유튜브 영상(youtube.js): 카드 너비의 60% 로, 16:9 비율을 지켜 가운데에 놓는다. 모르는 이름표면 null. */
export function newYouTube(id, { start = 0, ...extra } = {}) {
  if (!isYouTubeId(id)) return null;
  return cleanItem({ t: 'yt', x: 50, y: 50, yt: id, start, w: 60, h: tall(60 * 9 / 16), ...extra });
}
/** 수식: 글자 한 줄이 카드 너비의 6% 쯤 되게(제목 크기쯤) 가운데에 놓는다. content: { tex, m } */
export function newMath(content, extra = {}) {
  const math = cleanMath(content);
  return math ? cleanItem({ t: 'math', x: 50, y: 50, ...mathBox(math.m, config.aspect), ...math, ...extra }) : null;
}
/** 고친 수식의 크기: 글자 크기(1em 이 카드에서 차지하는 너비)를 그대로 두고 모양만 바꾼다. */
export function refitMath(item, content) {
  const math = cleanMath(content), old = cleanMath(item);
  if (!math) return null;
  const em = old ? (item.w / (old.m.vb[2] / 1000)) : 6;
  return { ...math, ...mathBox(math.m, config.aspect, em) };
}
/** 차트: 카드 너비의 64% 로, 4:3 쯤의 비율로 가운데에 놓는다(내용은 보기 표, 고쳐 쓰라고). */
export function newChart(kind = 'bar', extra = {}) {
  return cleanItem({ t: 'chart', x: 50, y: 50, w: 64, h: tall(64 * 3 / 4), ...sampleChart(kind), ...extra });
}
/** 표: 줄마다 글 한 줄이 넉넉히 들어갈 높이로, 가운데에 놓는다. 종이 문서에서는 11pt 로 본문 너비에 맞춘다. content: { cols, rows, cells, … } */
export function newTable(content = sampleTable(), extra = {}) {
  const paper = paperWidth(), size = paper ? sizeOfPoints(11) : TABLE_SIZE.base;
  const w = paper ? Math.round((paper - 40) / paper * 1000) / 10 : 80;
  return cleanItem({ t: 'table', x: 50, y: 50, w, h: tall(size * 2.2) * content.rows.length, size, ...content, ...extra });
}
/** 웹사이트 상자: 카드 너비의 56% 로, 16:10 쯤의 비율로 가운데에 놓는다. 주소가 https 가 아니면 null. */
export function newWebBox(url, extra = {}) {
  return cleanItem({ t: 'web', x: 50, y: 50, url, w: 56, h: tall(56 * 10 / 16), ...extra });
}
/** 선의 굵기(카드 너비를 100 으로 본 값). 막대는 1~15 단계이고 한 단계가 step 이다. */
export const THICK = { min: 0.8, max: 6.4, step: 0.4 };
/** 선인가(선·점선): 높이가 곧 굵기라서, 도구 막대에 "굵기"가 나온다. */
export const isLine = (item) => item?.t === 'shape' && !!shapeAsset(item.shape)?.thin;
/** 선의 굵기(카드 너비 단위). 높이는 카드 "세로"에 대한 백분율이라 카드의 비율로 나눠서 잰다. */
export const thickOf = (item) => Math.round((item.h / config.aspect) * 10) / 10;
/** 선의 굵기를 바꾼다(길이·자리·기울기는 그대로). */
export function thicken(item, thick) {
  if (!isLine(item)) return item;
  const t = Math.min(THICK.max, Math.max(THICK.min, Number(thick) || THICK.min));
  return heightenItem(item, t * config.aspect);
}
const shapely = (item) => item?.t === 'shape' || shaped(item);
/** 모서리 둥글기를 바꿀 수 있는 도형인가(네모·둥근 네모). 글을 담은 도형도 같다. */
export const canRound = (item) => shapely(item) && !!shapeAsset(item.shape)?.corner;
/** 테두리를 두르거나 속을 비울 수 있는 도형인가(면 하나로 된 그림). */
export const canEdge = (item) => shapely(item) && !!shapeAsset(item.shape)?.edge;
/** 도형의 채움색(속이 비었으면 ''). 글을 담은 도형은 채움색이 bgc 다. 도형이 아니면 ''. */
export const fillOf = (item) => (shaped(item) ? item.bgc : item?.t === 'shape' && !item.hollow ? item.color : '');
/** 도형 안의 글에 저절로 고르는 색: 채움색 위에서 잘 보이는 것. 속이 비었거나 구멍이 있는 도형이면 장의 글자색(ink). */
export const wordsInk = (item, ink = '#1d2433') => { const fill = fillOf(item); return fill && !openShape(item.shape) ? inkFor(fill) : ink; };
/**
 * 도형의 채움색을 바꾼다. 글자색이 저절로 고른 색이던 것은 새 채움색에 맞춰 함께 바뀐다(흰 도형 위의 흰 글이 되지 않게).
 * color 가 '' 이면 글을 담은 도형의 속을 비운다(도형이 사라지지 않게 테두리를 두른다). ink: 그때 쓸 장의 글자색.
 */
export function refill(item, color, ink = '#1d2433') {
  if (item.t === 'shape') { const { hollow, ...rest } = item; return { ...rest, color }; }
  if (!shaped(item)) return item;
  const next = { ...item, bgc: color, ...(!color && !item.line ? { line: EDGE.base, lc: item.lc || item.bgc } : {}) };
  const auto = !openShape(item.shape) && item.color === (item.bgc ? inkFor(item.bgc) : ink);
  return auto ? { ...next, color: color ? inkFor(color) : ink } : next;
}
/**
 * 지금 모서리 둥글기(0~100: 짧은 변의 절반에 대한 %). 막대의 처음 자리로 쓴다.
 * 둥글기를 정하지 않은 둥근 네모(예전 디자인·템플릿)는 카드 너비의 4% 로 둥글므로, 그것을 지금 크기에 견준 값을 돌려준다.
 */
export function cornerOf(item) {
  if (!canRound(item)) return 0;
  if (given(item.r)) return item.r;
  if (item.shape !== 'round') return 0;
  const half = Math.min(item.w, item.h / config.aspect) / 2;
  return half > 0 ? Math.round(Math.min(100, (OLD_ROUND / half) * 100)) : 100;
}
// 사진을 가로세로 비율(ratio = 세로 ÷ 가로)을 지키면서 카드의 가로·세로 box% 안에 들어가게 놓는다.
function photoIn(img, box) {
  const { ratio = 1, ...rest } = img || {};
  const r = (Number.isFinite(ratio) && ratio > 0 ? ratio : 1) * config.aspect;     // 세로% ÷ 가로%
  const w = r > 1 ? box / r : box;
  return cleanItem({ t: 'image', x: 50, y: 50, ...rest, w, h: w * r });
}
/** 사진: 비율을 지키면서 카드의 절반쯤 크기로 놓는다. img 는 { url, path?, ratio }. */
export function newPhoto(img) {
  return photoIn(img, 50);
}

// ---------- 끌기·크기·돌리기 ----------

const SNAP = 1.5;
/** 가운데(50) 가까이 오면 딱 붙인다. [값, 붙었는지] */
export function snapCenter(v) {
  return Math.abs(v - 50) <= SNAP ? [50, true] : [v, false];
}

/**
 * 조각의 가운데가 세로로 놓일 수 있는 범위 [처음, 끝]. 보통은 장 안(0 ~ 100)이다.
 * 장보다 긴 글상자(long, tall: 장의 높이를 100 으로 본 지금 높이)는 글의 처음과 끝을 모두 장 안으로 가져올 수 있게 그만큼 넓다.
 */
export const placeRange = (item, tall = 0) => (item?.long && tall > 100 ? [Math.max(-500, 90 - tall / 2), Math.min(500, 10 + tall / 2)] : [0, 100]);

/** 옮기기. snap 이 true 면 가운데에 붙인다. { item, guides: { v, h } } */
export function moveItem(item, x, y, { snap = true, tall = 0 } = {}) {
  const [sx, onV] = snap ? snapCenter(x) : [x, false];
  const [sy, onH] = snap ? snapCenter(y) : [y, false];
  const [lo, hi] = placeRange(item, tall);
  return { item: { ...item, x: position(sx, 50), y: num(sy, lo, hi, 50, 10000) }, guides: { v: onV, h: onH } };
}

/** 전체 크기를 k 배로(글상자는 글자 크기도 함께). 너무 작아지거나 커지지 않게 한계를 둔다. */
export function scaleItem(item, k) {
  const f = Number.isFinite(k) && k > 0 ? k : 1;
  if (shaped(item)) {
    // 도형 안의 글: 도형과 글자가 같은 비율로. 글자가 더 작아지거나 커질 수 없으면 거기서 멈춘다
    const lo = Math.max(Math.min(sizeMin(item), item.size) / item.size, shapeMin(item) / item.w, heightMin(item) / item.h);
    const hi = Math.min(TEXT_SIZE.max / (item.most || item.size), SIZE.max / item.w, SIZE.max / item.h);
    const real = Math.min(hi, Math.max(lo, f));
    return { ...item, size: num(item.size * real, 0.1, TEXT_SIZE.max, item.size, 1000), w: measure(item, item.w * real, 0, SIZE.max, item.w), h: measure(item, item.h * real, 0, SIZE.max, item.h),
      ...(item.most ? { most: num(item.most * real, 0.1, TEXT_SIZE.max, item.most, 1000) } : {}) };
  }
  if (item.t === 'text') {
    const size = measureSize({ ...item, ...(item.size * f < TEXT_SIZE.min ? { layout: 'slide' } : {}) }, item.size * f, Math.min(sizeMin(item), item.size), TEXT_SIZE.max, item.size);
    const real = size / item.size;
    return smallText({ ...item, size, w: measure(item,item.w * real, widthMin(item), 100, item.w), ...(given(item.h)?{h:measure(item,item.h*real,0.01,140,item.h)}:{}) });
  }
  if (item.t === 'emoji') return { ...item, w: num(item.w * f, 4, SIZE.max, item.w) };
  if (item.t === 'table') {
    // 표: 글자도 같은 비율로(칸의 크기는 배율이라 함께 바뀐다). 선 굵기는 도형의 테두리처럼 그대로 둔다.
    const lo = Math.max(TABLE_SIZE.min / item.size, 4 / item.w, 1 / item.h), hi = Math.min(TABLE_SIZE.max / item.size, SIZE.max / item.w, TABLE_TALL / item.h);
    const real = Math.min(hi, Math.max(lo, f));
    return { ...item, size: num(item.size * real, TABLE_SIZE.min, TABLE_SIZE.max, item.size, 1000), w: num(item.w * real, 4, SIZE.max, item.w, 100), h: num(item.h * real, 1, TABLE_TALL, item.h, 100) };
  }
  // 도형·사진: 가로세로 비율을 지킨다.
  const max = item.t === 'image' ? photoMax() : { w: SIZE.max, h: SIZE.max };
  const lo = item.t === 'image' ? Math.max(photoMin(item) / item.w, photoMin(item) / item.h) : Math.max(shapeMin(item) / item.w, heightMin(item) / item.h);
  const hi = Math.min(max.w / item.w, max.h / item.h);
  const real = Math.min(hi, Math.max(lo, f));
  return { ...item, w: measure(item,item.w * real, 0, max.w, item.w), h: measure(item,item.h * real, 0, max.h, item.h) };
}

/** 너비만(글상자·도형). */
export function widenItem(item, w) {
  if (item.t === 'text' && !shaped(item)) return { ...item, w: measure(item,w, widthMin(item), 100, item.w) };
  if (shapely(item)) return { ...item, w: measure(item,w, shapeMin(item), SIZE.max, item.w) };
  return item;
}
/** 높이만(도형). */
export function heightenItem(item, h) {
  return shapely(item) ? { ...item, h: measure(item,h, heightMin(item), SIZE.max, item.h) } : item;
}

/** 돌리기. 0·90·180·-90 도 가까이에서는 딱 붙인다. */
export function rotateItem(item, deg) {
  let d = ((Math.round(deg) + 180) % 360 + 360) % 360 - 180;
  for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(d - s) <= 4) d = s;
  if (d === -180) d = 180;
  return { ...item, rot: d };
}

/** 순서 바꾸기(뒤에 있을수록 위에 보인다). to: 'up' · 'down' · 'top' · 'bottom'. [새 목록, 새 번호] */
export function reorder(items, i, to) {
  if (i < 0 || i >= items.length) return [items, i];
  const last = items.length - 1;
  const at = to === 'top' ? last : to === 'bottom' ? 0 : to === 'up' ? Math.min(last, i + 1) : Math.max(0, i - 1);
  if (at === i) return [items, i];
  const list = items.slice();
  const [it] = list.splice(i, 1);
  list.splice(at, 0, it);
  return [list, at];
}

/**
 * i 번째 요소를 to 번째 자리로 옮긴다(레이어 목록에서 끌어 놓을 때). 다른 요소들의 차례는 그대로다. [새 목록, 옮긴 뒤의 번호]
 * 번호는 "뒤에 있을수록 위에 보인다"는 목록의 번호다. 자리가 그대로이거나 번호가 틀리면 [받은 목록, i].
 */
export function moveLayer(items, i, to) {
  const n = Array.isArray(items) ? items.length : 0;
  if (!Number.isInteger(i) || !Number.isInteger(to) || i < 0 || i >= n) return [items, i];
  const at = Math.min(n - 1, Math.max(0, to));
  if (at === i) return [items, i];
  const list = items.slice();
  const [it] = list.splice(i, 1);
  list.splice(at, 0, it);
  return [list, at];
}

/**
 * 여럿이 함께 꾸밀 때: 되돌리기 기록 하나(요소 목록)에 다른 사람이 바꾼 것을 끼워 넣는다.
 * 그래서 실행 취소는 내가 한 것만 되돌리고, 다른 사람이 바꾼 것은 그대로 남는다.
 *   patch.items: Map(이름표 → 새 요소 또는 null(지웠다)) · patch.added: Set(다른 사람이 새로 넣은 이름표) · patch.order: 지금 이름표 차례
 * 기록에 있는 요소는 그 자리에서 바꾸거나 빼고, 다른 사람이 새로 넣은 것은 지금 차례에서 바로 앞에 있는 요소 뒤에 넣는다(없으면 맨 아래).
 * (내가 넣은 요소를 다른 사람이 고친 것은 내가 넣기 전의 기록에 생기지 않는다.)
 */
export function rebaseItems(list, { items: patch = new Map(), added = new Set(), order = [] } = {}) {
  const out = [];
  const seen = new Set();
  for (const it of Array.isArray(list) ? list : []) {
    if (it && it.id && patch.has(it.id)) {
      seen.add(it.id);
      const v = patch.get(it.id);
      if (v) out.push(v);
    } else out.push(it);
  }
  for (const [id, v] of patch) {
    if (!v || seen.has(id) || !added.has(id)) continue;
    const before = order.slice(0, Math.max(0, order.indexOf(id))).reverse().find((k) => out.some((x) => x && x.id === k));
    const at = before ? out.findIndex((x) => x && x.id === before) + 1 : 0;
    out.splice(at, 0, v);
  }
  return out;
}

// 긴 글상자나 가져온 조각이 하나라도 있으면 그 장의 한도가 넓어진다(pageLimits). 그 조각을 지워도 장이 한도를 넘지 않게,
// 보통 조각은 넓어진 장에서도 보통 한도까지만 늘린다.
// 여기서 쓴 긴 글상자(long)는 글이 짧아지면 표를 떼므로 보통 조각으로 센다.
const ordinary = it => !pptxItem(it) || it.long === true;
const crowded = (items, it) => ordinary(it) && (items.filter(ordinary).length >= config.maxItems
  || (it.t === 'image' && items.filter((k) => k.t === 'image' && ordinary(k)).length >= config.maxPhotos));

/** 복사해서 조금 옆에 놓는다. 꽉 찼거나 사진이 한도까지 있으면 null. */
export function duplicateItem(items, i) {
  const it = items[i];
  const limits = pageLimits({items}, {items:config.maxItems,photos:config.maxPhotos,text:config.maxText});
  if (!it || items.length >= limits.items || crowded(items, it)) return null;
  if (it.t === 'image' && items.filter((k) => k.t === 'image').length >= limits.photos) return null;
  const { id, ...copy } = it;            // 복제한 것은 다른 요소다: 이름표를 물려받지 않는다
  return { ...copy, ...(id ? { id: newId(), origin: { elementId: id } } : {}), x: position(it.x + 4, 50), y: it.long ? num(it.y + 4, -500, 500, 50, 10000) : position(it.y + 4, 50) };
}

/**
 * 복사해 둔 요소를 붙여 넣을 새 요소. at({ x, y })을 주면 그 자리에, 아니면 원래 자리에서 조금 옆에 놓는다.
 * 잠금은 풀어서 붙인다. 꽉 찼거나 사진이 3장이면 null.
 */
export function pasteItem(items, item, at = null) {
  const limits = pageLimits({items:[...items,item]}, {items:config.maxItems,photos:config.maxPhotos,text:config.maxText});
  if (!item || items.length >= limits.items || crowded(items, item)) return null;
  if (item.t === 'image' && items.filter((k) => k.t === 'image').length >= limits.photos) return null;
  const { id, ...copy } = item;          // 붙여 넣은 것은 다른 요소다: 이름표를 물려받지 않는다
  return cleanItem({ ...copy, ...(id ? { id: newId(), origin: { elementId: id } } : {}), x: at ? at.x : item.x + 4, y: at ? at.y : item.y + 4, lock: false }, { keepSpaces: true });
}

/** 화면에 보일 짧은 이름(레이어 목록용). */
export function itemLabel(it) {
  if (it.t === 'text') return `${shaped(it) ? '도형 글' : '텍스트'}: ${(it.text || '(빈 글)').replace(/\s+/g, ' ').slice(0, 10)}`;
  if (it.t === 'emoji') return `그래픽 ${it.ch}`;
  if (it.t === 'shape') return `도형: ${SHAPES.find((s) => s.id === it.shape)?.name || '네모'}`;
  if (it.t === 'art') return `그림: ${artName(it.art) || it.art.slice(3)}`;
  if (it.t === 'yt') return `유튜브 영상${it.start ? ` (${ytTime(it.start)}부터)` : ''}${it.full ? ' · 화면 가득' : ''}${it.cc ? ' · 자막' : ''}`;
  if (it.t === 'web') return `웹사이트: ${webHost(it.url)}`;
  if (it.t === 'chart') return chartSummary(it).slice(0, 60);
  if (it.t === 'math') return mathLabel(it.tex);
  if (it.t === 'table') return tableSummary(it).slice(0, 60);
  if (it.t === 'link') return `연결선${it.head === 'none' ? '' : ' (화살표)'}${it.label ? ` "${it.label}"` : ''}`;
  return it.qr ? 'QR 코드' : '사진';
}

/** 크기를 한 숫자로(크기 막대용): 글상자는 글자 크기, 나머지는 너비. */
export function sizeOf(item) {
  return item.t === 'text' || item.t === 'table' ? item.size : item.w;
}
/** 크기 막대에서 고른 값으로 맞춘다(비율은 지킨다). */
export function resizeTo(item, value) {
  const now = sizeOf(item);
  return now > 0 ? scaleItem(item, value / now) : item;
}
/** 크기 막대의 범위. */
export function sizeRange(item) {
  // 이미 더 작은 글이면(문서를 줄여 놓은 것) 그 크기까지: '작게'가 글을 키우지 않게
  if (item.t === 'text') return { min: Math.min(sizeMin(item), item.size), max: TEXT_SIZE.max, step: pptxItem(item)?0.1:0.5 };
  if (item.t === 'emoji') return { min: 4, max: 100, step: 1 };
  if (item.t === 'table') return { min: Math.min(paperWidth() ? sizeOfPoints(PAPER_POINTS) : TABLE_SIZE.min * 2, item.size), max: TABLE_SIZE.max, step: 0.1 };
  return { min: item.t === 'image' ? photoMin(item) : shapeMin(item), max: item.t === 'image' ? 200 : 100, step: 1 };
}

/**
 * 페이지(카드)에 맞춰 정렬한다. where: 'left' · 'center' · 'right' · 'top' · 'middle' · 'bottom'.
 * hw, hh 는 화면에서 잰 절반 너비·절반 높이(카드 너비를 100 으로 본 값). 글상자와 그래픽은 그려 봐야 크기를 알 수 있어서 받는다.
 */
export function alignItem(item, where, hw = 0, hh = 0) {
  const x = where === 'left' ? hw : where === 'right' ? 100 - hw : where === 'center' ? 50 : item.x;
  const y = where === 'top' ? hh : where === 'bottom' ? 100 - hh : where === 'middle' ? 50 : item.y;
  return { ...item, x: position(x, item.x), y: num(y, ...placeRange(item, hh * 2), item.y, 10000) };
}

// ---------- 그룹 ----------
const GROUP_ID = /^g[a-z0-9]{3,15}$/;
/** 새 그룹 표. */
export function newGroupId(now = Date.now(), rand = Math.random()) {
  return `g${now.toString(36).slice(-6)}${Math.floor(rand * 36 ** 4).toString(36).padStart(4, '0')}`;
}
/**
 * 복제하거나 붙여 넣은 요소들의 그룹 표를 새것으로 바꾼다(원래 그룹과 섞이지 않게). 같은 표였던 것끼리는 새 표도 같다.
 * 한 그룹에서 하나만 들어 있으면 그것은 그룹에서 뺀다(혼자인 그룹은 뜻이 없다).
 */
export function regroup(list, makeId = newGroupId) {
  const counts = new Map();
  for (const it of list) if (it?.g) counts.set(it.g, (counts.get(it.g) || 0) + 1);
  const fresh = new Map();
  return list.map((it) => {
    if (!it?.g) return it;
    const { g, ...rest } = it;
    if (counts.get(g) < 2) return rest;
    if (!fresh.has(g)) fresh.set(g, makeId(Date.now(), Math.random()));
    return { ...rest, g: fresh.get(g) };
  });
}

/**
 * 여럿을 함께 키우고 줄인다(고른 것들을 감싸는 상자의 모서리 손잡이). (ax, ay): 그대로 있는 점(잡은 모서리의 맞은편 모서리).
 * 모두 같은 배율이어야 모양이 흐트러지지 않으므로, 어느 하나라도 더 커지거나 작아질 수 없으면 배율을 그만큼 줄인다.
 * 돌려주는 것: { items(받은 차례대로), k(실제로 쓴 배율) }
 */
export function scaleItems(items, k, ax, ay) {
  let f = Number.isFinite(k) && k > 0 ? k : 1;
  for (let pass = 0; pass < 2; pass++) {
    for (const it of items) {
      const real = it.w > 0 ? scaleItem(it, f).w / it.w : f;
      if (f > 1 && real < f) f = Math.max(1, real);
      if (f < 1 && real > f) f = Math.min(1, real);
    }
  }
  return {
    k: f,
    items: items.map((it) => {
      const sized = scaleItem(it, f);
      return { ...sized, x: position(ax + (it.x - ax) * f, it.x), y: it.long ? num(ay + (it.y - ay) * f, -500, 500, it.y, 10000) : position(ay + (it.y - ay) * f, it.y) };
    }),
  };
}

/**
 * 여럿을 서로에게 맞춰 정렬할 때 각자의 새 가운데. boxes: [{ x, y, hw, hh }]
 * (가운데와, 화면에서 잰 반너비·반높이. 모두 카드 너비·높이를 100 으로 본 값). 고른 것들을 감싸는 상자의 그 변(가운데)에 맞춘다.
 * where: 'left' · 'center' · 'right'(가로) · 'top' · 'middle' · 'bottom'(세로). 돌려주는 것: [{ x, y }] (받은 차례대로).
 */
export function alignBoxes(boxes, where) {
  if (!boxes.length) return [];
  const left = Math.min(...boxes.map((b) => b.x - b.hw));
  const right = Math.max(...boxes.map((b) => b.x + b.hw));
  const top = Math.min(...boxes.map((b) => b.y - b.hh));
  const bottom = Math.max(...boxes.map((b) => b.y + b.hh));
  return boxes.map((b) => ({
    x: where === 'left' ? left + b.hw : where === 'right' ? right - b.hw : where === 'center' ? (left + right) / 2 : b.x,
    y: where === 'top' ? top + b.hh : where === 'bottom' ? bottom - b.hh : where === 'middle' ? (top + bottom) / 2 : b.y,
  }));
}

/**
 * 새 조각을 놓을 빈 자리: 장의 오른쪽 아래에서 가까운 차례로 훑어, 이미 놓인 것(taken: [{ x0, y0, x1, y1 }])과 겹치지 않는 가운데를 찾는다.
 * w · h 는 놓을 것의 크기, gx · gy 는 장 끝에서 띄울 만큼. 모두 카드 너비·높이를 100 으로 본 값. 빈 곳이 없으면 null.
 */
export function freeSpot(taken, { w, h, gx = 0, gy = 0 }) {
  const walk = (from, to, step) => { const out = []; for (let v = from; v > to + 1e-6; v -= step) out.push(v); return [...out, to]; };
  const xs = walk(100 - gx - w / 2, Math.min(gx, 50 - w / 2) + w / 2, w / 4), ys = walk(100 - gy - h / 2, Math.min(gy, 50 - h / 2) + h / 2, h / 4);
  let best = null;
  for (const [k, y] of ys.entries()) for (const [m, x] of xs.entries()) {
    if (best && k + m >= best.far) continue;
    if (!taken.some((b) => b.x1 > x - w / 2 && b.x0 < x + w / 2 && b.y1 > y - h / 2 && b.y0 < y + h / 2)) best = { x, y, far: k + m };
  }
  return best && { x: best.x, y: best.y };
}

/**
 * 고르게 펼치기: 양 끝의 것은 그대로 두고, 사이의 빈칸이 모두 같아지게 가운데를 옮긴다. axis: 'x'(가로) · 'y'(세로).
 * 셋보다 적으면 옮길 것이 없어 받은 자리 그대로. 돌려주는 것: [{ x, y }] (받은 차례대로).
 */
export function distributeBoxes(boxes, axis) {
  const out = boxes.map((b) => ({ x: b.x, y: b.y }));
  if (boxes.length < 3 || (axis !== 'x' && axis !== 'y')) return out;
  const half = axis === 'x' ? 'hw' : 'hh';
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[a][axis] - boxes[b][axis]);
  const first = boxes[order[0]];
  const last = boxes[order[order.length - 1]];
  const start = first[axis] - first[half];
  const gap = (last[axis] + last[half] - start - boxes.reduce((n, b) => n + 2 * b[half], 0)) / (boxes.length - 1);
  let at = start;
  for (const i of order) {
    out[i][axis] = at + boxes[i][half];
    at += 2 * boxes[i][half] + gap;
  }
  return out;
}

/** 여럿을 함께 옮길 때 움직일 수 있는 만큼으로 줄인 거리: 가운데가 카드 밖(0 ~ 100)으로 나가는 것이 없게 한다. [dx, dy] */
export function clampShift(items, dx, dy, talls = []) {
  const xs = items.map((it) => it.x);
  const ys = items.map((it, i) => ({ y: it.y, range: placeRange(it, talls[i]) }));
  return [
    Math.min(100 - Math.max(...xs), Math.max(-Math.min(...xs), dx)),
    Math.min(...ys.map((k) => k.range[1] - k.y), Math.max(...ys.map((k) => k.range[0] - k.y), dy)),
  ];
}

// ---------- 스타일 복사 · 붙여넣기 ----------
// 캔바의 "스타일 복사", 파워포인트의 "서식 복사"처럼 꾸밈 값만 옮긴다(글·자리·크기·사진은 그대로).
// 종류마다 옮길 수 있는 값이 다르다. 둘 다 가진 값만 옮긴다(예: 글 → 도형이면 색과 투명도만).
const WORD_KEYS = ['color', 'font', 'typeface', 'size', 'bold', 'italic', 'under', 'align', 'valign', 'lh', 'bgc', 'stroke', 'shadow', 'lk', 'op'];
const STYLE_KEYS = {
  text: WORD_KEYS,
  shapeText: [...WORD_KEYS, 'line', 'lc', 'r'],          // 글을 담은 도형: 글의 꾸밈과 도형의 꾸밈을 함께
  shape: ['color', 'line', 'lc', 'hollow', 'r', 'op'],
  art: ['color', 'op'],
  emoji: ['op'],
  image: ['mask', 'op'],
  yt: ['op'],
  table: ['color', 'font', 'align', 'valign', 'line', 'lc', 'hbg', 'op'],
  link: ['color', 'line', 'head', 'startShape', 'endShape', 'dash', 'curve', 'elbow', 'avoid', 'labelSize', 'labelStyle', 'labelFont', 'op'],
};
const styleKind = (item) => (shaped(item) ? 'shapeText' : item?.t);
/** 요소의 꾸밈 값 { t, values } (스타일을 옮길 수 없는 것이면 null). */
export function styleOf(item) {
  const t = styleKind(item), keys = STYLE_KEYS[t];
  if (!keys) return null;
  const values = {};
  for (const k of keys) if (item[k] !== undefined) values[k] = item[k];
  if (t === 'shapeText' && item.most) values.size = item.most;
  return { t, values };
}
// 도형과 글을 담은 도형은 채움색의 이름이 다르다(color ↔ bgc · hollow). 서로 옮길 때 맞춰 준다.
// 보통 글의 꾸밈을 도형 글에 입힐 때 바탕색은 옮기지 않는다(바탕이 없던 글이면 도형의 속이 비어 버린다).
function styleFor(kind, style) {
  const v = style?.values || {};
  if (kind === 'shapeText' && style?.t === 'shape') return { t: 'shape', values: { bgc: v.hollow ? '' : v.color, line: v.line, lc: v.lc, r: v.r, op: v.op }, keys: ['bgc', 'line', 'lc', 'r', 'op'] };
  if (kind === 'shape' && style?.t === 'shapeText') return { t: 'shapeText', values: { color: v.bgc || v.lc || v.color, hollow: v.bgc ? undefined : true, line: v.line, lc: v.lc, r: v.r, op: v.op }, keys: ['color', 'hollow', 'line', 'lc', 'r', 'op'] };
  if (kind === 'shapeText' && style?.t === 'text') return { ...style, keys: WORD_KEYS.filter((k) => k !== 'bgc' && k !== 'valign') };
  return style;
}
/** styleOf 로 담아 둔 꾸밈 값을 요소에 입힌다. 담아 둔 쪽에 없던 값은 지운다(굵게가 아니었으면 굵게를 푼다). 잠긴 것·옮길 값이 없는 것은 그대로 돌려준다. ink: 장의 글자색 */
export function applyStyle(item, source, ink) {
  const style = styleFor(styleKind(item), source), mine = STYLE_KEYS[styleKind(item)], theirs = STYLE_KEYS[style?.t];
  if (!mine || !theirs || item.lock) return item;
  let keys = style.keys || mine.filter((k) => theirs.includes(k));
  if (item.t === 'art' && !artColorable(item.art)) keys = keys.filter((k) => k !== 'color');
  // 도형의 꾸밈을 글을 담은 도형에 입히면 글자색도 새 채움색에 맞춘다(흰 바탕에 흰 글이 되지 않게). 크기를 옮기면 줄이기 전 크기는 잊는다.
  const next = { ...(style.t === 'shape' && shaped(item) ? refill(item, style.values.bgc, ink) : item) };
  if (keys.includes('size')) delete next.most;
  for (const k of keys) { if (style.values[k] === undefined) delete next[k]; else next[k] = style.values[k]; }
  return next;
}

// ---------- 여럿을 함께 꾸미기 ----------
// 고른 것마다 종류가 달라도, 그 값을 가진 것에만 입힌다. 투명도(op)는 모두에게 있다.
const LOOK_KINDS = { color: ['text', 'shape', 'art', 'link', 'math', 'chart', 'table'], font: ['text', 'table'], size: ['text', 'table'], bold: ['text', 'table'], align: ['text', 'table'] };
/** 그 꾸밈(key: color · font · size · bold · align · op)을 바꿀 수 있는 조각인가(잠긴 것은 아니다). */
export function canLook(item, key) {
  if (!item || item.lock) return false;
  if (key === 'op') return true;
  return !!LOOK_KINDS[key]?.includes(item.t) && (key !== 'color' || item.t !== 'art' || artColorable(item.art));
}
/** 지금 값. 속을 비운 도형의 색은 테두리 색이고, 가져온 글꼴은 그 이름이 먼저다. */
export function lookValue(item, key) {
  if (item.t === 'table' && ['color', 'size', 'bold', 'align'].includes(key)) return key === 'size' ? item.size : rangeLook(item)[key];
  if (key === 'color') return shaped(item) ? item.bgc || item.lc : item.t === 'shape' && item.hollow ? item.lc : item.t === 'chart' ? item.color || '#273f3a' : item.color;
  return key === 'font' ? item.typeface || item.font : item[key];
}
/** 고른 것들의 같은 값: { count(바꿀 수 있는 것의 수), value(모두 같으면 그 값, 다르면 undefined), mixed } */
export function sharedLook(items, key) {
  const values = items.filter((it) => canLook(it, key)).map((it) => lookValue(it, key));
  const mixed = values.some((v) => v !== values[0]);
  return { count: values.length, value: mixed ? undefined : values[0], mixed };
}
/** 조각 하나의 꾸밈 하나를 바꾼다. value 가 함수면 지금 값을 받아 새 값을 정한다(모두 1 씩 크게). 못 바꾸거나 바뀐 것이 없으면 받은 그대로. */
export function restyle(item, key, value) {
  if (!canLook(item, key)) return item;
  let next = typeof value === 'function' ? value(lookValue(item, key)) : value;
  if (key === 'size') { const { min, max } = sizeRange(item); next = Math.min(max, Math.max(min, next)); }
  if (item.t === 'table' && ['color', 'size', 'bold', 'align'].includes(key)) {
    const styled = cleanItem(styleTable(item, null, { [key]: next }), { keepSpaces: true });
    return JSON.stringify(styled) !== JSON.stringify(cleanItem(item, { keepSpaces: true })) ? styled : item;
  }
  const patch = key === 'font' ? { font: next, typeface: undefined } : key === 'color' && item.t === 'shape' && item.hollow ? { lc: next } : { [key]: next };
  const style = styleOf(item), fill = key === 'color' && shaped(item);
  let made = fill ? (item.bgc ? refill(item, next) : { ...item, lc: next }) : style ? applyStyle(item, { t: style.t, values: { ...style.values, ...patch } }) : { ...item, ...patch };
  // 크기가 아닌 꾸밈을 바꿀 때는 저절로 줄인 크기를 그대로 둔다(styleOf 는 줄이기 전 크기를 담는다).
  if (key === 'size') delete made.most;
  else if (item.most && made !== item) { made.size = item.size; made.most = item.most; }
  // 글상자 전체의 굵기 · 색을 바꾸면 그 서식의 부분 서식은 지운다(하나만 골라 바꿀 때와 같다).
  const run = fill ? null : { bold: 'b', color: 'c' }[key];
  if (run && made.runs?.length) made = { ...made, runs: dropRunKey(made, run) };
  const clean = cleanItem(smallText(made), { keepSpaces: true });
  return clean && JSON.stringify(clean) !== JSON.stringify(cleanItem(item, { keepSpaces: true })) ? clean : item;
}

/** 사진을 카드에 꽉 차게 키워 가운데에 놓는다(배경처럼 깔 때). 기울기와 뒤집기는 그대로 둔다. */
export function coverItem(item) {
  if (item.t !== 'image') return item;
  const k = Math.max(100 / item.w, 100 / item.h);
  return { ...scaleItem(item, k), x: 50, y: 50, rot: 0 };
}

/**
 * 카드의 모양(가로 ÷ 세로)이 from 에서 to 로 바뀌었을 때 요소들을 새 모양에 맞춘다. 두 가지 방법이 있다(파워포인트의 "맞춤 확인 · 최대화"처럼).
 *
 * fit: false(크기는 그대로) — 요소의 크기는 그대로 두고, 자리는 새 카드에서 같은 비율의 자리로 옮긴다.
 *   - 도형·사진: 높이(h)는 카드 "세로"에 대한 백분율이라, 카드의 세로가 달라진 만큼 고쳐야 같은 모양으로 보인다(h × to ÷ from).
 *   - 글·그래픽: 크기가 카드 "너비"를 따르므로 그대로 둔다. 자리(x·y)도 그대로 둔다. 템플릿을 넣을 때와 같은 규칙이다.
 * fit: true(통째로 맞추기) — 지금 그림을 한 장의 사진처럼 보고, 새 카드 안에 다 들어가게 줄여서 가운데에 놓는다.
 *   - 새 카드가 더 납작하면 모든 요소가 같은 비율로 작아지고(양옆이 남는다), 더 길쭉하면 크기는 그대로이고 위아래가 남는다.
 *   - 요소끼리의 자리와 크기의 관계가 그대로라서, 겹치거나 잘리지 않는다.
 * 어느 쪽이든 카드에 꽉 차게 깔아 둔 사진은 새 모양에서도 꽉 차게 다시 깐다.
 * configure({ aspect: to }) 를 한 뒤에 부른다(크기의 한도가 지금 설정의 모양을 따르기 때문이다).
 */
export function reshapeItems(items, from, to, { fit = false, least = 0 } = {}) {
  const a = Number(from);
  const b = Number(to);
  const list = Array.isArray(items) ? items : [];
  if (!(a > 0) || !(b > 0) || a === b) return list;
  const k = b / a;
  // 통째로 맞추기: 카드의 너비를 1 로 보면 옛 카드는 1 × (1 ÷ a), 새 카드는 1 × (1 ÷ b). 옛 카드가 새 카드 안에 들어가는 가장 큰 배율 s.
  // least: 이보다 작은 배율로는 줄이지 않는다(카드를 넘을 수 있다).
  const s = fit ? Math.max(Math.min(1, least), Math.min(1, a / b)) : 1;
  const left = (1 - s) / 2;                 // 새 카드의 너비를 1 로 본 왼쪽 여백
  const top = (1 / b - s / a) / 2;          // 위쪽 여백(같은 단위)
  return list.map((it) => {
    if (!it) return it;
    const covered = it.t === 'image' && !it.rot && it.w >= 99.5 && it.h >= 99.5 && Math.abs(it.x - 50) < 0.5 && Math.abs(it.y - 50) < 0.5;
    let next = it;
    if (fit) {
      next = { ...it, x: (left + s * (it.x / 100)) * 100, y: (top + s * (it.y / 100) / a) * b * 100, w: it.w * s };
      if (it.t === 'text' || it.t === 'table') next.size = it.size * s;
      if (it.t === 'shape' || it.t === 'image' || it.t === 'art' || it.t === 'yt' || it.t === 'web' || it.t === 'chart' || it.t === 'math' || it.t === 'table' || it.t==='text'&&given(it.h)) next.h = it.h * k * s;
      if (it.line) next.line = it.line * s;      // 테두리도 같은 비율로 가늘어진다(둥글기는 % 라 그대로)
      if (it.most) next.most = it.most * s;
    } else if (it.t === 'shape' || it.t === 'image' || it.t === 'art' || it.t === 'yt' || it.t === 'web' || it.t === 'chart' || it.t === 'math' || it.t === 'table' || it.t==='text'&&given(it.h)) {
      next = { ...it, h: it.h * k };
    }
    if (next === it) return it;
    // 한쪽 변만 크기 한도에 걸리면 그림이 찌그러진다. 너무 크면 두 변을 같은 배율로 줄이고, 너무 작으면 작은 요소로 적어 그 크기를 지킨다.
    // 네모(모서리를 둥글릴 수 있는 도형)는 바탕이나 카드로 쓰므로 너비를 줄이지 않는다. 줄이면 그 위의 글이 밖으로 나온다.
    if (shapely(it) || it.t === 'art' || it.t === 'yt' || it.t === 'image') {
      const m = shapely(it) && shapeAsset(it.shape).corner ? 1 : Math.min(1, (it.t === 'image' ? photoMax().h : SIZE.max) / next.h);
      if (m < 1) next = { ...next, w: next.w * m, h: next.h * m };
      if (shapely(it) && (next.w < SIZE.min || next.h < heightMin(next)) || it.t === 'image' && Math.min(next.w, next.h) < photoMin(next)) next = { ...next, layout: 'slide' };
      else if (it.t === 'art' && next.w < SIZE.min) next = { ...next, h: next.h * SIZE.min / next.w, w: SIZE.min };
    }
    const clean = cleanItem(fit ? smallText(next) : next, { keepSpaces: true }) || it;
    if (fit && it.room) clean.room = { ...it.room, size: it.room.size * s, w: it.room.w * s, ...(autoSized(it) ? { nowSize: clean.size, nowW: clean.w } : {}) };
    return covered ? coverItem(clean) : clean;
  });
}

/** 사진을 카드 안에 다 보이게 맞춰 가운데에 놓는다. img 는 { url, path?, ratio(세로 ÷ 가로) }. */
export function fitPhoto(img) {
  return photoIn(img, 100);
}

// ---------- 텍스트 종류(제목 · 소제목 · 본문) ----------

export const TEXT_PRESETS = [
  { id: 'title', name: '큰 제목', text: '제목을 써요', size: 11, bold: true },
  { id: 'sub', name: '작은 제목', text: '작은 제목을 써요', size: 7.5, bold: true },
  { id: 'body', name: '이야기 글', text: '하고 싶은 이야기를 써요', size: 5, bold: false },
];
export function newPresetText(id, extra = {}) {
  const p = TEXT_PRESETS.find((k) => k.id === id) || TEXT_PRESETS[2];
  return newText(p.text, { size: p.size, bold: p.bold, ...extra });
}

// ---------- 틀(눌러서 시작하는 짜임) ----------
// 글은 모두 안내 글이다. 그대로 두고 올리면 점검에서 알려 준다(PLACEHOLDER_TEXTS).

const T = (text, extra) => ({ t: 'text', text, ...extra });
export const LAYOUTS = [
  {
    id: 'cover', name: '표지', bg: 'navy',
    items: [
      { t: 'emoji', ch: '📢', x: 50, y: 24, w: 22 },
      T('제목을 써요', { x: 50, y: 50, w: 86, size: 11, bold: true, color: '#ffffff' }),
      { t: 'shape', shape: 'line', x: 50, y: 63, w: 24, h: 1.4, color: '#ffd43b' },
      T('한 줄로 소개해요', { x: 50, y: 74, w: 80, size: 5, color: '#ffd43b' }),
    ],
  },
  {
    id: 'band', name: '띠 제목', bg: 'paper',
    items: [
      { t: 'shape', shape: 'rect', x: 50, y: 22, w: 100, h: 26, color: '#26318f' },
      T('제목을 써요', { x: 50, y: 22, w: 88, size: 9, bold: true, color: '#ffffff' }),
      T('알리고 싶은 내용을 써요', { x: 50, y: 60, w: 84, size: 5.5, color: '#1d2433' }),
    ],
  },
  {
    id: 'list', name: '세 가지', bg: 'sky',
    items: [
      T('세 가지 방법', { x: 50, y: 14, w: 88, size: 8.5, bold: true, color: '#12305a' }),
      { t: 'shape', shape: 'circle', x: 14, y: 36, w: 11, h: 11, color: '#1c7ed6' },
      T('1', { x: 14, y: 36, w: 10, size: 6, bold: true, color: '#ffffff' }),
      T('첫째 방법을 써요', { x: 58, y: 36, w: 70, size: 5, align: 'l', color: '#12305a' }),
      { t: 'shape', shape: 'circle', x: 14, y: 56, w: 11, h: 11, color: '#1c7ed6' },
      T('2', { x: 14, y: 56, w: 10, size: 6, bold: true, color: '#ffffff' }),
      T('둘째 방법을 써요', { x: 58, y: 56, w: 70, size: 5, align: 'l', color: '#12305a' }),
      { t: 'shape', shape: 'circle', x: 14, y: 76, w: 11, h: 11, color: '#1c7ed6' },
      T('3', { x: 14, y: 76, w: 10, size: 6, bold: true, color: '#ffffff' }),
      T('셋째 방법을 써요', { x: 58, y: 76, w: 70, size: 5, align: 'l', color: '#12305a' }),
    ],
  },
  {
    id: 'bubble', name: '말풍선', bg: 'mint',
    items: [
      { t: 'shape', shape: 'bubble', x: 50, y: 40, w: 84, h: 56, color: '#ffffff' },
      T('하고 싶은 말을 써요', { x: 50, y: 34, w: 70, size: 6.5, bold: true, color: '#123d1c' }),
      { t: 'emoji', ch: '🙂', x: 24, y: 82, w: 20 },
    ],
  },
  {
    id: 'question', name: '물음', bg: 'sun',
    items: [
      T('?', { x: 50, y: 28, w: 40, size: 28, bold: true, color: '#8a4b00' }),
      T('궁금한 것을 물어봐요', { x: 50, y: 60, w: 86, size: 7.5, bold: true, color: '#3b2f00' }),
      T('답은 다음 카드에서 알려 줘요', { x: 50, y: 80, w: 84, size: 4.5, color: '#3b2f00' }),
    ],
  },
  {
    id: 'end', name: '마무리', bg: 'rose',
    items: [
      { t: 'shape', shape: 'heart', x: 50, y: 30, w: 30, h: 28, color: '#e64980' },
      T('꼭 기억할 한 문장을 써요', { x: 50, y: 62, w: 86, size: 7.5, bold: true, color: '#5c1a1a' }),
      T('읽는 사람에게 부탁하는 말을 써요', { x: 50, y: 82, w: 84, size: 4.5, color: '#5c1a1a' }),
    ],
  },
];
/** 지금 쓰는 템플릿 목록(configure({ layouts }) 로 바꿨으면 그것). */
export function layoutList() {
  return config.layouts || LAYOUTS;
}
// 템플릿에 적힌 요소들. items 가 함수면 지금 카드의 모양(가로 ÷ 세로)을 넘겨 그 모양에 맞는 배치를 받는다.
const layoutRaw = (layout) => {
  const raw = typeof layout?.items === 'function' ? layout.items(config.aspect) : layout?.items;
  return Array.isArray(raw) ? raw : [];
};
// 틀마다의 글(빈 글은 빼고). 틀이 수백 개라 같은 모양의 장에서는 한 번만 모은다.
let guideTexts = { of: null };
function layoutTexts() {
  const of = layoutList(), { aspect } = config;
  if (guideTexts.of !== of || guideTexts.n !== of.length || guideTexts.aspect !== aspect) {
    const all = of.map((l) => layoutRaw(l).filter((it) => it?.t === 'text' && it.text));
    guideTexts = { of, n: of.length, aspect, rows: all.map((row) => row.map((it) => String(it.text))), names: all.flat().filter(samplePlace),
      same: of.map((l) => { const [w, h] = String(l?.ratio || '').split(':').map(Number); return w > 0 && h > 0 && Math.abs(w / h - aspect) < .01; }) };
  }
  return guideTexts.rows;
}
const samplePlace = (it) => String(it.text).trim().endsWith(SAMPLE_NAME) && String(it.text).trim().length < 16;      // "3학년 2반  김나래" 처럼 이어 쓴 글도
/** 이름표와 상장의 이름 자리에 쓴 이름. 상장처럼 "장" 이나 "상" 으로 끝나는 이름도 자리를 보고 안다. 없으면 ''. */
function typedName(texts) {
  layoutTexts();
  const near = (a, b) => Math.abs(a.x - b.x) < .01 && Math.abs(a.y - b.y) < .01;
  for (const it of texts) {
    const name = String(it.text).trim().replace(/^\d{1,2}학년\s*\d{1,2}반\s*/, '');
    if (name && name.length < 13 && !/[\n\d]/.test(name) && name !== SAMPLE_NAME && guideTexts.names.some((spot) => near(spot, it))) return name;
  }
  return '';
}
/** 한 글자씩 내려 쓴 세로 제목인가 */
const upright = (text) => /^\S(?:\s*\n\s*\S){2,}$/.test(text.trim());
/** 템플릿의 요소들(정리된 새 목록). 모르는 id 면 빈 목록. 도형의 높이는 너비 단위로 적혀 있어 카드 비율에 맞춘다. */
export function layoutItems(id) {
  const layout = layoutList().find((l) => l.id === id);
  if (!layout) return [];
  const items = layoutRaw(layout).map((it) => cleanItem(shapely(it) ? { ...it, h: tall(it.h) } : smallText(it), { keepSpaces: true })).filter(Boolean);
  // 큰 글(제목처럼 짧고, 장에서 가장 크거나 본문보다 훨씬 큰 글)에 원래 자리를 적는다. 본문은 쓰는 만큼 아래로 길어지는 것이 맞아 적지 않는다.
  const most = Math.max(0, ...items.filter((it) => it.t === 'text').map((it) => it.size));
  return items.map((it) => {
    const big = it.t === 'text' && (it.size === most || it.size >= calmSize() * 1.5) && it.text.length <= ROOM_TEXT && (it.text.split('\n').length < 4 || upright(it.text));
    return big ? { ...it, room: { text: it.text, font: it.font, size: it.size, w: it.w, nowSize: it.size, nowW: it.w } } : it;
  });
}
/** 한 글처럼 나란한 줄로 나뉜 제목을 첫 조각 하나에 쓸 때의 { y, room }: 빠진 조각의 자리까지 쓴다. 나란하지 않으면 null. */
export function joinedPlace(pieces) {
  const [slot, ...rest] = pieces;
  if (!rest.length || !slot.room || !rest.every((it) => it.x === slot.x && it.w === slot.w && it.align === slot.align)) return null;
  return { y: pieces.reduce((sum, it) => sum + it.y, 0) / pieces.length, room: { ...slot.room, text: pieces.map((it) => it.text.trim()).join('\n') } };
}
/**
 * 틀을 바꿀 때 이미 쓴 제목을 새 틀의 제목 자리로 옮긴다(틀을 고르느라 쓴 제목을 다시 쓰지 않게).
 * - 쓴 제목: 지금 장에서 안내 글이 아닌 글 가운데 가장 큰 글. 길거나(40자 넘게) 여러 줄(3줄 넘게)이면 제목이 아니라고 보고 옮기지 않는다.
 * - 제목 자리: 새 틀의 글 가운데 가장 큰 글(숫자 한 글자나 "?" 같은 꾸밈 글, "190일" 같은 큰 숫자, 날짜는 뺀다). 글꼴 · 색 · 자리는 새 틀의 것이다.
 *   긴 설명(40자 넘게)뿐이거나 큰 숫자에 작은 설명만 딸린 쪽에는 제목 자리가 없다.
 * - 새 틀의 제목이 두 줄로 나뉜 두 조각이면(주제 표지: 첫 줄 · 색을 넣은 둘째 줄) 쓴 제목은 첫 조각에 넣고 둘째 조각은 뺀다.
 *   가장 큰 글이 멀리 떨어져 여럿이면(전 · 후를 견주는 장) 어느 것이 제목인지 알 수 없어 옮기지 않는다.
 * - 이름표와 상장처럼 보기 이름(SAMPLE_NAME)이 있는 틀에는 사람 이름만 그 이름 자리로 옮긴다. "상장" 이나 학년 반 자리에 이름이 들어가지 않게.
 * 쓴 글의 크기가 같으면 위에 있는 글이 제목이다. 돌려주는 것: { items, title }(옮긴 것이 없으면 title 은 '').
 */
export const SAMPLE_NAME = '김나래';
const personName = (text) => /^[\uac00-\ud7a3]{2,4}$/.test(text) && !/[장상증표]$/.test(text);
export function carryTitle(from, to, placeholders = placeholderTexts(from)) {
  const words = (it) => String(it?.text || '').trim();
  const texts = (list) => (Array.isArray(list) ? list : []).filter((it) => it?.t === 'text' && !it.foot);      // 쪽 번호는 제목이 아니다
  const biggest = (list) => { const size = Math.max(...list.map(firstSize)); return list.filter((it) => firstSize(it) === size).sort((a, b) => a.y - b.y); };
  const none = { items: to, title: '' };
  const known = new Set(placeholders.map((text) => String(text).trim()));
  // 세 글자까지의 글("김나래", "상장", "12번")은 여러 틀에 흔해서, 같은 틀의 다른 안내 글이 이 장에 남아 있을 때만 안내 글로 본다
  const tiny = new Set(texts(from).map(words).filter((text) => text.length > 1 && text.length < 4)), here = new Set(texts(from).map(words).filter((text) => known.has(text)));
  if (tiny.size && here.size) {
    // 남은 안내 글이 가장 많이 맞는 틀이 지금 장의 틀이다
    const rows = layoutTexts().map((row) => { const own = new Set(row.map((text) => text.trim())); return { own, n: [...here].filter((text) => own.has(text)).length }; }), most = Math.max(...rows.map((row) => row.n));
    for (const row of rows) if (most && row.n === most) for (const text of tiny) if (row.own.has(text)) known.add(text);
  }
  const written = texts(from).filter((it) => words(it).length >= 2 && !known.has(words(it)));
  // 큰 숫자("190일", "5.19")와 날짜는 아무리 커도 제목 자리가 아니다. 남는 글이 없고 짧은 낱말이 하나뿐이면("운동회") 그것이 제목이다
  const figure = (it) => /^\d[\d.,:]*[^\s\d]{0,3}(?:\s원)?$|^\d{4}년\s|^\d{1,2}월\s\d{1,2}일/.test(words(it)), short = (it) => /^[\uac00-\ud7a3]{2,3}$/.test(words(it));
  let places = texts(to).filter((it) => words(it).length > 3 && !figure(it));
  if (!places.length) { places = texts(to).filter(short); if (places.length > 1) return none; }
  // 낱말 카드에서는 "나비" 처럼 짧은 낱말 하나가 다른 글보다 두 배 넘게 크면 그것이 제목이다
  const lead = places.length && cardPaper(config.aspect) ? biggest(texts(to).filter((it) => !figure(it))) : [];
  if (lead.length === 1 && short(lead[0]) && firstSize(lead[0]) >= firstSize(biggest(places)[0]) * 2) places = lead;
  if (!written.length || !places.length) return none;
  const title = words(biggest(written)[0]), who = (text) => (written.some((it) => it.who && words(it).includes(text)) ? { who: true } : {});
  if (title.length > 40 || title.split('\n').length > 3) return none;
  const named = texts(to).filter(samplePlace);
  if (named.length) {
    const name = typedName(written) || (personName(title) && !texts(from).some(samplePlace) ? title : '');      // 보기 이름이 그대로 있으면 이름은 아직 쓰지 않은 것이다
    if (name) { const { runs, ...kept } = named[0]; return { items: to.map((it) => (it === named[0] ? { ...kept, text: it.text.replace(SAMPLE_NAME, name), ...who(name) } : it)), title: name }; }
    if (biggest(texts(to).filter((it) => !figure(it))).some((it) => words(it).replace(/\s/g, '').length < 4)) return none;
  }
  // 나뉜 제목: 한 줄짜리 조각들이 바로 아래로 이어진다(글자 크기의 0.5~1.6배). 옆에 나란한 글은 제목 둘이다. 글자 크기는 카드 너비, y 는 카드 높이에 견준 값이다.
  const aspect = config.aspect > 0 ? config.aspect : 1;
  const stacked = (list) => list.every((it, i) => { const gap = i ? (it.y - list[i - 1].y) / aspect / it.size : 1; return !/\n/.test(words(it)) && gap >= .5 && gap <= 1.6; });
  let pieces = biggest(places);
  // 두세 글자짜리 첫 줄("수업 / 나눔의 날")도 같은 크기로 이어지면 제목의 조각이다
  const wider = texts(to).filter((it) => it.size === pieces[0].size && short(it) || pieces.includes(it)).sort((a, b) => a.y - b.y);
  if (wider.length > pieces.length && stacked(wider)) pieces = wider;
  // 넷이 넘게 이어지면 나뉜 제목이 아니라 줄마다 따로인 목록이다(제목은 세 줄까지로 본다)
  if (pieces.length > 3 || (pieces.length > 1 && !stacked(pieces))) return none;
  // 조각마다 옆에 다른 큰 글이 나란하면("번개" 처럼 달리고) 줄마다 따로인 글이지 나뉜 제목이 아니다
  const beside = (it) => texts(to).some((o) => !pieces.includes(o) && o.size >= it.size / 2 && Math.abs(o.y - it.y) / aspect < it.size * .4);
  if (pieces.length > 1 && pieces.every(beside)) return none;
  const [slot, ...rest] = pieces;
  if (words(slot).length > 40) return none;
  // 큰 숫자가 주인공이고 나머지는 본문만 한 작은 설명인 쪽
  if (slot.size < 4.5 && texts(to).some((it) => words(it).length > 3 && figure(it) && it.size > slot.size)) return none;
  // 한 글자씩 내려 쓴 세로 제목 자리에는 가로로 쓴 제목이 들어가지 않는다
  if (upright(words(slot))) return none;
  // 글 일부에만 입힌 꾸밈(runs)은 틀의 안내 글에 맞춘 것이라 뺀다
  const { runs, ...kept } = slot;
  return { items: to.filter((it) => !rest.includes(it)).map((it) => (it === slot ? { ...kept, ...joinedPlace(pieces), text: title, ...who(title) } : it)), title };
}
/**
 * 넣을 때 놓이는 안내 글들(템플릿·텍스트 종류·새 글상자). 숫자 한 글자 같은 것은 뺀다. "그대로 두었어요" 하고 알려 줄 때 쓴다.
 * from(장의 조각들)을 주면 종이의 크기가 정해진 틀(가정통신문, 이름표)의 글은 그 틀의 글이 이 장에 둘 이상(장의 크기가 다르면 절반 넘게) 그대로 남아 있을 때만 안내 글이다:
 * 발표에서 쓴 "우리 반 약속" 은 쓴 글이고, 가정통신문으로 시작해 장의 모양만 바꾼 글은 안내 글이다.
 */
export function placeholderTexts(from = null) {
  const now = from && new Set((Array.isArray(from) ? from : []).filter((it) => it?.t === 'text').map((it) => String(it.text || '').trim())), list = layoutList(), rows = layoutTexts();
  const used = (i, row) => !now || !list[i]?.paper || row.filter((text) => now.has(text.trim())).length >= Math.max(Math.min(2, row.length), guideTexts.same[i] ? 0 : row.length / 2);
  return [...new Set([
    '글을 써요',
    ...TEXT_PRESETS.map((p) => p.text),
    ...rows.flatMap((row, i) => (used(i, row) ? row.filter((text) => text.length > 3) : [])),
  ])];
}
/**
 * 틀을 바꿀 때 내 사진을 새 틀의 그림 자리에 넣는다(큰 자리부터, 앞에 있던 사진부터). 장을 가득 채운 바탕 그림과 오려 낸 그림은 자리로 보지 않고, 잠근 사진은 옮기지 않는다.
 * 돌려주는 것: { photos: 자리를 얻지 못해 그대로 둘 사진들, items: 새 틀의 요소들 }
 */
export function fillPhotos(photos, items) {
  const slots = items.filter((it) => it.t === 'image' && it.deco === true && (it.w < 98 || it.h < 98)).sort((a, b) => b.w * b.h - a.w * a.h);
  const given = new Map(photos.filter((it) => !it.lock).slice(0, slots.length).map((photo, i) => [slots[i], photo]));
  const used = new Set(given.values());
  return { photos: photos.filter((it) => !used.has(it)), items: items.map((it) => {
    const photo = given.get(it); if (!photo) return it;
    const { crop, ...rest } = photo;            // 자르기는 새 자리에 맞춰 다시 한다(가운데를 채운다)
    return cleanItem({ ...rest, x: it.x, y: it.y, w: it.w, h: it.h, rot: it.rot, op: it.op, mask: it.mask }, { keepSpaces: true });
  }) };
}
/** 모든 장에 넣은 학교 로고의 그림 설명. 이 글로 로고를 알아본다: 틀을 바꿀 때 사진 자리로 보내지 않고 맨 위에 그대로 둔다. */
export { LOGO_ALT } from './document.js';
/** 자리를 얻지 못한 내 사진은 새 틀의 맨 아래에 깔린다. 틀에 가득 깔린 그림이 있으면 그 바로 위에 둔다(그림 뒤에 숨어 버리지 않게). */
export function underLayout(photos, items) {
  let at = 0;
  items.forEach((it, i) => { if (it.t === 'image' && it.deco === true && it.w >= 98 && it.h >= 98) at = i + 1; });
  return [...items.slice(0, at), ...photos, ...items.slice(at)];
}
/** 기본 템플릿을 쓸 때의 안내 글들. */
export const PLACEHOLDER_TEXTS = placeholderTexts();
