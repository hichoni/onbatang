// 디자인을 그림 파일(PNG · JPG)로 만든다(브라우저). 내려받거나 다른 곳(질문 공책 등)에 붙일 때 쓴다.
//
// 방법: 화면에 그릴 때와 똑같은 요소(designView)를 SVG 안에 넣어(<foreignObject>) 그림 한 장으로 읽고, canvas 에 그려 파일로 만든다.
// 그래서 줄 바꿈·글꼴·도형이 편집 화면에서 보던 그대로 나온다.
// SVG 그림 안에서는 바깥 파일을 부를 수 없으므로, 스타일·글꼴·사진을 모두 그 안에 글자(data 주소)로 넣는다.
// 최신 크롬·엣지에서 된다(사파리는 이렇게 그린 canvas 를 파일로 꺼내지 못하게 막을 수 있다. 그때는 오류를 던진다).
import { el } from './dom.js';
import {projectCamera, cameraAllowed} from './slide-flow.js';
import { sceneContent } from './effect-scenes.js';
import { designView, itemView, paintCard, wordsOf } from './render.js';
import { tableNodeHeight } from './table-fit.js';
import { sceneView, scenesReady } from './scene.js';
import { cleanDesign, settings, fontList, fontFamilyOf, shaped } from './model.js';
import { fontFaceWeight } from './fonts.js';
import { loadArt } from './art.js';
import { buried } from './go-live.js';

const toDataUrl = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});
const escapeXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// XML 에 쓸 수 없는 글자(제어 문자, 짝을 잃은 반쪽 글자)가 하나라도 있으면 그림 전체가 읽히지 않는다. 미리 뺀다.
const xmlSafe = (s) => String(s)
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
  .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');

let cssJob = null;
/** 모듈의 스타일 글(한 번만 받아 둔다). */
function moduleCss() {
  cssJob ||= fetch(new URL('./editor.css', import.meta.url)).then((res) => {
    if (!res.ok) throw new Error(`editor.css 를 받지 못했어요 (${res.status})`);
    return res.text();
  }).catch((ex) => { cssJob = null; throw ex; });
  return cssJob;
}

const fontJobs = new Map();          // 글꼴 파일 주소 → data 주소(받는 중이면 약속)
function fontData(url) {
  if (!fontJobs.has(url)) {
    fontJobs.set(url, fetch(url).then((res) => { if (!res.ok) throw new Error('font'); return res.blob(); }).then(toDataUrl)
      .catch(() => { fontJobs.delete(url); return ''; }));
  }
  return fontJobs.get(url);
}
// 장 글의 기본 글꼴(본고딕). 파일은 화면의 스타일(app/brand.css · app/player.css)이 알리므로 거기 적힌 @font-face 를 찾아 담는다.
// 담지 않으면 그림 속 글만 기기의 글꼴로 바뀌어 너비가 달라지고, 표의 칸이 두 줄이 되어 아래 줄이 장 밖으로 밀린다.
const BASE_FONT = 'Onbatang UI';
async function baseFontRule() {
  for (const sheet of document.styleSheets) {
    let rules = [];
    try { rules = sheet.cssRules; } catch { /* 다른 곳에서 온 스타일은 읽지 못한다 */ }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule) || rule.style.getPropertyValue('font-family').replace(/["']/g, '').trim() !== BASE_FONT) continue;
      const src = /url\(\s*["']?([^"')]+)/.exec(rule.style.getPropertyValue('src'))?.[1];
      const data = src && await fontData(new URL(src, sheet.href || document.baseURI).href);
      if (data) return `@font-face { font-family: "${BASE_FONT}"; src: url("${data}"); font-weight: 100 900; }`;
    }
  }
  return '';
}
// 디자인이 쓰는 글꼴의 @font-face 들(파일이 있는 글꼴만). 못 받은 글꼴은 기본 글꼴로 나오고, 그 이름을 missing 에 적는다.
async function fontRules(design) {
  const used = new Set(design.items.flatMap((it) => (it.t === 'text' || it.t === 'table' ? [it.font] : it.t === 'link' && it.label && it.labelFont ? [it.labelFont] : [])));
  const missing = [];
  const rules = await Promise.all(fontList().filter((f) => used.has(f.id) && f.url).map(async (f) => {
    const data = await fontData(new URL(f.url, document.baseURI).href);
    if (!data) missing.push(f.name || f.id);
    return data ? `@font-face { font-family: "${fontFamilyOf(f.id)}"; src: url("${data}");${fontFaceWeight(f)} }` : '';
  }));
  return { css: rules.join('\n'), missing };
}
// 사진을 그림 안에 넣을 수 있게 data 주소로 바꾼다. 못 받은 사진은 뺀다.
async function inlineImages(card) {
  await Promise.all([...card.querySelectorAll('img')].map(async (img) => {
    const src = img.getAttribute('src') || '';
    if (src.startsWith('data:')) return;
    try {
      const res = await fetch(src, src.startsWith('blob:') ? {} : { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      img.setAttribute('src', await toDataUrl(await res.blob()));
    } catch {
      img.remove();
    }
  }));
}

// 사파리와 아이폰의 브라우저들(크롬 · 엣지 · 파이어폭스의 PC 판은 아니다)
const LATE_PICTURES = typeof navigator === 'object' && /AppleWebKit\//.test(navigator.userAgent) && !/Chrom(e|ium)\//.test(navigator.userAgent);
// 요소(node)를 너비 W · 높이 H 의 그림으로 읽어 canvas 에 그린다. fontCss: 그 안에서 쓸 @font-face 들.
async function paintNode(node, W, H, fontCss) {
  const css = await moduleCss(), base = node.textContent.trim() ? await baseFontRule() : '';
  const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const xhtml = xmlSafe(new XMLSerializer().serializeToString(node));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
    + `<foreignObject x="0" y="0" width="${W}" height="${H}">`
    + `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px;margin:0;font-family:${escapeXml(family).replace(/"/g, '&quot;')};">`
    + `<style>${escapeXml(xmlSafe(`${base}\n${fontCss}\n${css}`))}</style>${xhtml}</div></foreignObject></svg>`;
  const img = new Image();
  img.decoding = 'sync';
  const loaded = new Promise((resolve, reject) => { img.onload = resolve; img.onerror = () => reject(new Error('그림으로 바꾸지 못했어요')); });
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await loaded;
  try { await img.decode(); } catch { /* 이미 읽혔다 */ }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, W, H);
  // 사파리 계열은 처음 그릴 때 안에 든 사진이 아직 풀리지 않아 빈 채로 나온다. 잠깐 뒤에 같은 그림을 다시 그리면 나온다.
  if (LATE_PICTURES && node.querySelector('img')) for (const wait of [60, 140]) {
    await new Promise((resolve) => setTimeout(resolve, wait));
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(img, 0, 0, W, H);
  }
  return canvas;
}

// 영상 장면의 첫 모습을 그림으로 꺼낼 때의 긴 쪽(px): 내보내는 크기만큼, 다만 너무 크지 않게(원본보다 키우지는 않는다).
const sceneEdgeFor = (W, H) => Math.min(1920, Math.max(W, H));

/**
 * 디자인을 canvas 에 그린다. { canvas, width, height, missingFonts(받지 못해 기본 글꼴로 그린 글꼴의 이름들) }
 * - width: 그림의 너비(px). 높이는 비율(aspect: 가로 ÷ 세로. 안 주면 configure 의 값)에 맞춘다.
 * - transparent: 참이면 장의 바탕(바탕색 · 움직이는 배경 · 바탕에 깐 영상)을 비우고 조각만 그린다. 글의 그림자와 테두리는 그대로 나온다.
 */
export async function designToCanvas(design, { width = 1080, aspect = settings().aspect, withEffects = false, transparent = false } = {}) {
  const d = projectCamera(cleanDesign(design));
  if (transparent) { delete d.video; delete d.live; }
  const ratio = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  // 현수막처럼 길쭉한 장만 4096 보다 넓게 그린다. 넓이는 아이폰이 그릴 수 있는 캔버스(4096 × 4096) 안이다.
  const W = Math.max(16, Math.min(ratio >= 3 ? Math.floor(4096 * Math.sqrt(ratio)) : 4096, Math.round(width)));
  const H = Math.max(16, Math.round(W / ratio));
  // 영상 장면이 있으면 그 첫 모습이 바탕에 그림으로 들어간다(그림 파일에는 영상이 움직이지 않는다).
  // 영상 파일이 이 기기에 없으면 카드의 바탕색만 나온다(화면의 "영상이 없어요" 이름표는 내보내지 않는다).
  if (d.items.some((it) => it.t === 'art')) await loadArt();          // 그림 묶음의 그림은 그리기 전에 불러 둔다
  const card = designView(d, { sceneEdge: sceneEdgeFor(W, H), sceneNote: false, prepared:true });
  card.style.setProperty('--fe-ratio', String(ratio));
  card.style.setProperty('--fe-card-radius', '0');
  if (transparent) card.style.background = 'transparent';
  card.style.width = `${W}px`;
  card.style.height = `${H}px`;
  await scenesReady(card);
  const targets = withEffects && d.items.some(item => item.effect || item.go)
    ? [...card.children].filter(node => node.classList.contains('fi')) : null;
  const [fonts] = await Promise.all([fontRules(d), inlineImages(card)]);
  const canvas = await paintNode(card, W, H, fonts.css);
  const { effects, links } = targets ? measureTargets(card,targets,d.items,W,H) : { effects:[], links:[] };
  return { canvas, width: W, height: H, missingFonts: fonts.missing, ...(effects.length ? { effects } : {}), ...(links.length ? { links } : {}) };
}

// Measure intrinsic text/art sizes at the same export dimensions as the PNG.
// Rotation is saved separately so even narrow rotated pieces have an exact hit area.
// links: where each item that goes somewhere when pressed (go.js) sits on the picture.
function measureTargets(card,nodes,items,width,height) {
  const box = el('div', { 'aria-hidden':'true' });
  box.style.cssText = 'position:fixed;left:-20000px;top:0;visibility:hidden;pointer-events:none';
  box.append(card);
  document.body.append(box);
  try {
    const spot = (item,i) => !nodes[i]?.offsetWidth || !nodes[i].offsetHeight ? null : { x:item.x, y:item.y, w:nodes[i].offsetWidth / width * 100,
      h:nodes[i].offsetHeight / height * 100, rot:item.rot, label:(item.alt || item.text || '').slice(0,60) };
    return { effects: items.flatMap((item,i) => {
      const at = item.effect && spot(item,i);
      if (!at) return [];
      const content=sceneContent(item.effect.id,item,item.effect.sceneText);
      return [{ effect:item.effect, ...(content?{content}:{}), ...at }];
    }), links: items.flatMap((item,i) => { const at = item.go && !item.effect && !buried(nodes[i]) && spot(item,i); return at ? [{ ...at, rot:item.rot || 0, go:item.go }] : []; }) };
  } finally { box.remove(); }
}

/**
 * 디자인의 요소들을 칸(cell)마다 따로, 투명한 바탕에 그려 큰 그림 한 장(sheet)에 늘어놓는다.
 * 영상으로 만들 때 요소를 하나씩 움직이려고 쓴다(video.js). 글꼴을 한 번만 넣으므로, 요소마다 따로 그리는 것보다 훨씬 빠르다.
 * - design: 정리된 디자인(cleanDesign 을 거친 것. 요소 번호를 그대로 쓴다)
 * - cells: [{ items: [요소 번호…], bg(카드의 바탕도 그릴지), box: { x, y, w, h }(카드 위에서 잘라 낼 자리. px), at: { x, y }(sheet 위에 놓을 자리. px) }]
 *          바탕을 그리는 칸은 카드 밖으로 나간 것을 자르고, 나머지 칸은 자르지 않는다(움직이다 보면 카드 안으로 들어올 수 있다).
 * - width · height: 카드의 크기(px) · sheetWidth · sheetHeight: 큰 그림의 크기(px)
 * 돌려주는 것: { canvas, missingFonts }
 */
export async function designSheet(design, cells, { width, height, sheetWidth, sheetHeight, views = null }) {
  if (design.items.some((it) => it.t === 'art')) await loadArt();
  const root = el('div');
  root.style.cssText = `position:relative;width:${sheetWidth}px;height:${sheetHeight}px;overflow:hidden;`;
  for (const c of cells) {
    const card = paintCard(el('div', { class: 'fe-card' }, ...c.items.map((i) => views?.get(i) || itemView(design.items[i]))), design.bg);
    card.style.setProperty('--fe-ratio', String(width / height));
    card.style.setProperty('--fe-card-radius', '0');
    Object.assign(card.style, { position: 'absolute', left: `${-c.box.x}px`, top: `${-c.box.y}px`, width: `${width}px`, height: `${height}px` });
    if (!c.bg) Object.assign(card.style, { background: 'transparent', overflow: 'visible' });
    // 영상 장면의 첫 모습은 바탕과 함께 맨 아래 칸에 그린다(영상으로 만들 때에도 멈춘 그림으로 들어간다).
    else if (design.video) card.prepend(sceneView(design.video, { edge: sceneEdgeFor(width, height), note: false }));
    const cell = el('div', {}, card);
    cell.style.cssText = `position:absolute;left:${c.at.x}px;top:${c.at.y}px;width:${c.box.w}px;height:${c.box.h}px;overflow:hidden;`;
    root.append(cell);
  }
  await scenesReady(root);
  const [fonts] = await Promise.all([fontRules(design), inlineImages(root)]);
  return { canvas: await paintNode(root, sheetWidth, sheetHeight, fonts.css), missingFonts: fonts.missing };
}

/**
 * 디자인을 그림 파일로 만든다. { blob, type, ext, width, height, missingFonts }
 * - width · aspect · transparent: designToCanvas 와 같다. 투명한 바탕은 PNG 에만 쓴다(JPG 는 투명한 곳을 담지 못한다).
 * - type: 'image/png'(기본) 또는 'image/jpeg'. quality: JPG 의 화질(0~1).
 */
export async function designToBlob(design, { width = 1080, aspect, type = 'image/png', quality = 0.9, withEffects = false, transparent = false } = {}) {
  const mime = type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
  const made = await designToCanvas(design, { width, aspect, withEffects, transparent: transparent && mime === 'image/png' });
  const blob = await new Promise((resolve, reject) => {
    try { made.canvas.toBlob(resolve, mime, quality); } catch (ex) { reject(ex); }
  });
  if (!blob) throw new Error('그림 파일로 만들지 못했어요');
  return { blob, type: mime, ext: mime === 'image/jpeg' ? 'jpg' : 'png', width: made.width, height: made.height, missingFonts: made.missingFonts, ...(made.effects ? { effects:made.effects } : {}), ...(made.links ? { links:made.links } : {}) };
}

// Offline morphs contain raster pieces, never serialized HTML, fonts or remote
// asset URLs. Capture each piece without its rotation/opacity; the player applies
// those once. Camera projection changes the saved geometry, not the artwork.
export async function designToHtmlFlow(design, {width = 1080, aspect = settings().aspect, signal} = {}) {
  if (!cameraAllowed(design) || design.items?.some(it => ['web','yt'].includes(it.t))) return null;
  const d = cleanDesign(design), projected = projectCamera(d);
  const W = Math.max(16, Math.min(1920, Math.round(width))), H = Math.round(W / aspect);
  if (d.items.some(it => it.t === 'art')) await loadArt();
  const card = designView(d, {prepared:true});
  Object.assign(card.style, {width:`${W}px`,height:`${H}px`});
  card.style.setProperty('--fe-ratio', String(aspect));
  const box = el('div', {'aria-hidden':'true'});
  box.style.cssText = 'position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none';
  box.append(card); document.body.append(box);
  const digest = async text => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),v=>v.toString(16).padStart(2,'0')).join('');
  try {
    const [fonts] = await Promise.all([fontRules(d), inlineImages(card), document.fonts?.ready]);
    const bg = getComputedStyle(card).getPropertyValue('--fe-bg').trim();
    const nodes = [...card.children].filter(n=>n.classList.contains('fi')), items = [];
    for (const [i,node] of nodes.entries()) {
      signal?.throwIfAborted();
      const item = d.items[i], target = projected.items[i];
      const w = Math.max(1,node.offsetWidth), h = Math.max(1,item.t === 'table' ? tableNodeHeight(node) : node.offsetHeight);
      // Symmetric padding retains punctuation overhang, outlines and shadows,
      // and the words that run past the shape holding them. Only the shape itself
      // is mirrored, and the picture already shows that: the player must not flip it.
      const held = shaped(item), words = held ? wordsOf(node) : null;
      const spill = words ? Math.max(0, -words.offsetTop, words.offsetTop + words.offsetHeight - h) : 0;
      const pad = Math.ceil(Math.max(8, (item.size || 0) * W / 100, (item.line || 0) * W / 100 * 2) + spill);
      const sw = Math.ceil(w + 2*pad), sh = Math.ceil(h + 2*pad);
      const root = el('div'), layer = card.cloneNode(false), piece = node.cloneNode(true);
      root.style.cssText = `position:relative;width:${sw}px;height:${sh}px;overflow:hidden`;
      Object.assign(layer.style,{position:'absolute',left:`${sw/2-W/2}px`,top:`${sh/2-H/2}px`,background:'transparent',overflow:'visible',borderRadius:'0'});
      Object.assign(piece.style,{left:'50%',top:'50%',transform:'translate(-50%,-50%)',opacity:'1'});
      layer.append(piece);root.append(layer);
      // Bound each decoded bitmap, including unusually large/off-slide text.
      const z = target.w/item.w || 1;
      const scale = Math.min(z,2048/sw,2048/sh,Math.sqrt(4_000_000/(sw*sh)));
      const wrapper=el('div',{},root),rw=Math.max(1,Math.round(sw*scale)),rh=Math.max(1,Math.round(sh*scale));
      wrapper.style.cssText=`width:${rw}px;height:${rh}px;overflow:hidden`;
      root.style.transform=`scale(${scale})`;root.style.transformOrigin='0 0';
      const bitmap = await paintNode(wrapper,rw,rh,fonts.css);
      const image = bitmap.toDataURL('image/png');
      const row = {id:item.id,t:item.t,x:target.x,y:target.y,w:sw/W*100*z,h:sh/H*100*z,
        rot:item.rot||0,fx:!!item.fx&&!held,fy:!!item.fy&&!held,op:item.op??100,image,bgc:await digest(image)};
      for(const key of ['text','ch','art','shape','color','morphKey'])if(item[key]!==undefined)row[key]=item[key];
      if(item.url)row.url=await digest(item.url);
      if(item.origin?.elementId)row.origin={elementId:item.origin.elementId};
      items.push(row);bitmap.width=0;bitmap.height=0;
    }
    return {version:1,bg,items,...(d.tr==='move'?{tr:'move'}:{}),...(d.travel?{travel:d.travel}:{})};
  } finally {box.remove();}
}
