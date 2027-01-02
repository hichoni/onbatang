// Editable PresentationML export. Stored designs and source files are never changed.
// Package parts follow ISO/IEC 29500 PresentationML; ZIP creation stays dependency-free.
import {projectCamera} from '../src/slide-flow.js';
import {zipStore} from './zip.js';
import {autoSized, cleanDesign, settings, fontList, backgroundOf, hangsPunctuation, shaped, unworded} from '../src/model.js';
import {wordsPad} from '../src/shapes.js';
import {listLines, markWidth} from '../src/lists.js';
import {goesToPage} from '../src/go.js';
import {designToBlob, designSheet} from '../src/export.js';
import {itemView, paintCard, wordsOf} from '../src/render.js';
import {sceneFrame} from '../src/scene.js';
import {runPieces} from '../src/runs.js';
import { cellLook, rowHeights, tableDims, tableOwners, tableSummary, TABLE_LEADING } from '../src/table.js';
import { linkEnds, linkControl, linkCorners, linkLabelAt, linkLabelSize } from '../src/links.js';
import { texMathmlToOmml } from '../src/omml.js';

export const PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
export const PPTX_MAX_SLIDES = 200;
export const PPTX_MAX_BYTES = 128 * 1024 * 1024;
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const encoder = new TextEncoder();
const nativeShapes = new Set(['rect', 'round', 'circle', 'pill', 'line']);
const object = value => value && typeof value === 'object' && !Array.isArray(value);
export class PptxExportError extends Error {
  constructor(code, message, details = {}) { super(message); this.name = 'PptxExportError'; this.code = code; this.details = details; }
}
const fail = (code, message, details) => { throw new PptxExportError(code, message, details); };
const abort = signal => { if (signal?.aborted) throw new DOMException('내보내기를 취소했어요.', 'AbortError'); };
async function cancellable(job, signal) {
  if (signal?.aborted) { Promise.resolve(job).catch(() => {}); abort(signal); }
  if (!signal) return job;
  let stop;
  try { return await Promise.race([job, new Promise((_, reject) => { stop = () => reject(new DOMException('내보내기를 취소했어요.', 'AbortError')); signal.addEventListener('abort', stop, {once: true}); })]); }
  finally { signal.removeEventListener('abort', stop); }
}
function xml(value) {
  const text = String(value);
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(text)) fail('INVALID_XML_TEXT', '저장할 수 없는 문자가 있어요. 글을 확인해 주세요.');
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
const color = value => /^#[a-f0-9]{6}$/i.test(value || '') ? value.slice(1).toUpperCase() : '1D2433';
const solid = (value, opacity = 100) => `<a:solidFill><a:srgbClr val="${color(value)}">${opacity < 100 ? `<a:alpha val="${Math.round(opacity * 1000)}"/>` : ''}</a:srgbClr></a:solidFill>`;
const rels = entries => XML + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${entries.map(([id, type, target, mode]) => `<Relationship Id="${xml(id)}" Type="${R}/${type}" Target="${xml(target)}"${mode ? ` TargetMode="${mode}"` : ''}/>`).join('')}</Relationships>`;
const group = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
// 조각의 이름표. link: 조각 전체를 누르면 가는 곳(a:hlinkClick). 없으면 빈 글.
const named = (id, name, link = '', more = '') => `<p:cNvPr id="${id}" name="${xml(name)}"${more}${link ? `>${link}</p:cNvPr>` : '/>'}`;
// 누르면 가는 곳(src/go.js)의 낱말 → PowerPoint 쇼의 이동
const JUMPS = {'#next': 'nextslide', '#prev': 'previousslide', '#first': 'firstslide', '#last': 'lastslide', '#back': 'lastslideviewed'};
const namespaces = `xmlns:a="${A}" xmlns:r="${R}" xmlns:p="${P}"`;
// 발표자 노트: 노트 쪽(세로 A4 비율)의 아래쪽 본문 칸에 글만 적는다. PowerPoint 의 노트 창에 그대로 보인다.
const NOTES_BODY = '<p:nvSpPr><p:cNvPr id="2" name="Notes Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="4400550"/><a:ext cx="5486400" cy="3600450"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>';
const notesText = text => `<p:sp>${NOTES_BODY}<p:txBody><a:bodyPr/><a:lstStyle/>${text.split('\n').map(line => line ? `<a:p><a:r><a:rPr lang="ko-KR" dirty="0"/><a:t xml:space="preserve">${xml(line)}</a:t></a:r></a:p>` : '<a:p><a:endParaRPr lang="ko-KR"/></a:p>').join('')}</p:txBody></p:sp>`;

function dimensions(size, aspect) {
  let ratio = Number.isFinite(aspect) && aspect >= .125 && aspect <= 8 ? aspect : 16 / 9;
  if (size !== undefined) {
    // A4(210 × 297): 픽셀이 아니라 mm 로 적힌 비율이다. PowerPoint 의 A4 용지 크기 그대로.
    if (size?.unit === 'px' && Math.min(size.width, size.height) === 210 && Math.max(size.width, size.height) === 297) return {width: size.width * 36000, height: size.height * 36000, aspect: size.width / size.height};
    if (!object(size) || !['px', 'pt', 'emu'].includes(size.unit) || !Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) fail('INVALID_SLIDE_SIZE', '슬라이드 크기를 확인해 주세요.');
    ratio = size.width / size.height;
    if (ratio < .125 || ratio > 8) fail('INVALID_SLIDE_SIZE', '지원하는 슬라이드 비율은 1:8부터 8:1까지예요.');
    const scale = {px: 9525, pt: 12700, emu: 1}[size.unit];
    if (size.unit !== 'px' || (size.width >= 128 && size.height >= 128)) {
      const width = Math.round(size.width * scale), height = Math.round(size.height * scale);
      if (width < 914400 || height < 914400 || width > 51206400 || height > 51206400) fail('INVALID_SLIDE_SIZE', 'PowerPoint 슬라이드의 가로와 세로는 각각 1~56인치여야 해요.');
      return {width, height, aspect: ratio};
    }
  }
  return {width: 9144000, height: Math.round(9144000 / ratio), aspect: ratio};
}
function transform(box, item = {}) {
  const rot = Math.round((item.rot || 0) * 60000);
  return `<a:xfrm${rot ? ` rot="${rot}"` : ''}${item.fx ? ' flipH="1"' : ''}${item.fy ? ' flipV="1"' : ''}><a:off x="${Math.round(box.x)}" y="${Math.round(box.y)}"/><a:ext cx="${Math.max(1, Math.round(box.w))}" cy="${Math.max(1, Math.round(box.h))}"/></a:xfrm>`;
}
function itemBox(item, size, textHeight) {
  const w = item.w * size.width / 100;
  const h = item.t === 'text' ? (item.h ? item.h * size.height / 100 : textHeight) : item.h * size.height / 100;
  return {x: item.x * size.width / 100 - w / 2, y: item.y * size.height / 100 - h / 2, w, h};
}
// 연결선 → PowerPoint 의 직선 연결선(straightConnector1). 굵기 · 색 · 점선 · 화살표 머리가 그대로 고칠 수 있게 들어간다.
// (두 도형에 "붙는" 연결은 하지 않는다: PowerPoint 에서 도형을 옮기면 선은 제자리에 남는다.)
// 선 위의 글 → 선의 한가운데에 놓는 작은 글상자(흰 바탕 · 선 색 굵은 글). PowerPoint 에서 그대로 고칠 수 있다.
function nativeLinkLabel(item, id, size) {
  const [cx, cy] = linkLabelAt(item, settings().aspect).map((v, k) => v * (k ? size.height : size.width) / 100);
  const emu = linkLabelSize(item) / 100 * size.width, pt = emu / 12700;
  const w = Math.round(Array.from(item.label).length * emu * 1.05 + emu), h = Math.round(emu * 1.7);
  // 모양: 흰 바탕(처음) · 선 색 바탕에 흰 글('fill') · 바탕 없이('none'). 글꼴은 글상자와 같은 규칙으로 이름을 적는다.
  const fill = item.labelStyle === 'none' ? '<a:noFill/>' : item.labelStyle === 'fill' ? solid(item.color, item.op) : solid('#ffffff', 100);
  const ink = item.labelStyle === 'fill' ? solid('#ffffff', item.op) : solid(item.color, item.op);
  const family = item.labelFont ? typeface({ font: item.labelFont }, () => {}) : '';
  const face = family ? `<a:latin typeface="${xml(family)}"/><a:ea typeface="${xml(family)}"/><a:cs typeface="${xml(family)}"/>` : '';
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xml(`${item.id || '연결선'} 글`)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${Math.round(cx - w / 2)}" y="${Math.round(cy - h / 2)}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="${item.labelStyle === 'none' ? 'rect' : 'roundRect'}"><a:avLst/></a:prstGeom>${fill}<a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="none" lIns="0" rIns="0" tIns="0" bIns="0" anchor="ctr"><a:noAutofit/></a:bodyPr><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="ko-KR" sz="${Math.max(100, Math.round(pt * 100))}" b="1" dirty="0">${ink}${face}</a:rPr><a:t>${xml(item.label)}</a:t></a:r></a:p></p:txBody></p:sp>`;
}
function nativeLink(item, id, size) {
  const toEmu = ([x, y]) => [x * size.width / 100, y * size.height / 100];
  const [[x1, y1], [x2, y2]] = linkEnds(item, settings().aspect).map(toEmu);
  // 머리 모양 → PowerPoint 의 선 끝 모양(막대는 PowerPoint 에 없어 머리 없이). 빈 동그라미는 동그라미로.
  const ENDS = { arrow: 'triangle', open: 'arrow', dot: 'oval', ring: 'oval', diamond: 'diamond' };
  const endType = (shape) => ENDS[shape || 'arrow'] || '';
  const atStart = item.head === 'both' || item.head === 'start' ? endType(item.startShape) : '', atEnd = item.head === 'end' || item.head === 'both' ? endType(item.endShape) : '';
  const head = atStart ? `<a:headEnd type="${atStart}"/>` : '', tail = atEnd ? `<a:tailEnd type="${atEnd}"/>` : '';
  const dashVal = item.dash === 'dot' ? 'sysDot' : item.dash === 'dashdot' ? 'dashDot' : item.dash ? 'dash' : '';
  const ln = `<a:ln w="${Math.max(1, Math.round(item.line / 100 * size.width))}" cap="${item.dash === true ? 'flat' : 'rnd'}">${solid(item.color, item.op)}${dashVal ? `<a:prstDash val="${dashVal}"/>` : ''}${head}${tail}</a:ln>`;
  const corners = linkCorners(item, settings().aspect);
  if (corners) {
    // 꺾인 선: 곧은 마디 셋으로 된 열린 도형(채우기 없음). 화살표 머리는 선(ln)에 붙는다.
    const [m1, m2] = corners.map(toEmu), all = [[x1, y1], m1, m2, [x2, y2]];
    const left = Math.min(...all.map((p) => p[0])), top = Math.min(...all.map((p) => p[1]));
    const w = Math.max(1, Math.round(Math.max(...all.map((p) => p[0])) - left)), h = Math.max(1, Math.round(Math.max(...all.map((p) => p[1])) - top));
    const pt = ([x, y]) => `<a:pt x="${Math.round(x - left)}" y="${Math.round(y - top)}"/>`;
    return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xml(item.id || `연결선 ${id}`)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${Math.round(left)}" y="${Math.round(top)}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="${w}" h="${h}" fill="none"><a:moveTo>${pt(all[0])}</a:moveTo><a:lnTo>${pt(m1)}</a:lnTo><a:lnTo>${pt(m2)}</a:lnTo><a:lnTo>${pt(all[3])}</a:lnTo></a:path></a:pathLst></a:custGeom><a:noFill/>${ln.replace(/(<\/a:solidFill>(?:<a:prstDash val="[A-Za-z]+"\/>)?)/, '$1<a:round/>')}</p:spPr></p:sp>`;
  }
  const control = linkControl(item, settings().aspect);
  if (control) {
    // 곡선: 2차 베지어 하나로 된 열린 도형(채우기 없음). 화살표 머리는 선(ln)에 붙어 그대로 고칠 수 있다.
    const [qx, qy] = toEmu(control);
    const left = Math.min(x1, x2, qx), top = Math.min(y1, y2, qy);
    const w = Math.max(1, Math.round(Math.max(x1, x2, qx) - left)), h = Math.max(1, Math.round(Math.max(y1, y2, qy) - top));
    const pt = (x, y) => `<a:pt x="${Math.round(x - left)}" y="${Math.round(y - top)}"/>`;
    return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xml(item.id || `연결선 ${id}`)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${Math.round(left)}" y="${Math.round(top)}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="${w}" h="${h}" fill="none"><a:moveTo>${pt(x1, y1)}</a:moveTo><a:quadBezTo>${pt(qx, qy)}${pt(x2, y2)}</a:quadBezTo></a:path></a:pathLst></a:custGeom><a:noFill/>${ln}</p:spPr></p:sp>`;
  }
  const flip = `${x2 < x1 ? ' flipH="1"' : ''}${y2 < y1 ? ' flipV="1"' : ''}`;
  return `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${id}" name="${xml(item.id || `연결선 ${id}`)}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm${flip}><a:off x="${Math.round(Math.min(x1, x2))}" y="${Math.round(Math.min(y1, y2))}"/><a:ext cx="${Math.max(1, Math.round(Math.abs(x2 - x1)))}" cy="${Math.max(1, Math.round(Math.abs(y2 - y1)))}"/></a:xfrm><a:prstGeom prst="straightConnector1"><a:avLst/></a:prstGeom>${ln}</p:spPr></p:cxnSp>`;
}
function presetOf(item, box, size) {
  const rounded = ['round', 'pill', 'line'].includes(item.shape) || item.r > 0;
  const preset = item.shape === 'circle' ? 'ellipse' : rounded ? 'roundRect' : 'rect';
  // Legacy round rectangles use 4cqw in editor.css (lines use 1cqw), capped
  // at half the short side. Resolve against this export's aspect, not global config.
  const radius = item.shape === 'pill' ? 100 : item.r ?? (item.shape === 'round' || item.shape === 'line'
    ? Math.min(100, (item.shape === 'round' ? 8 : 2) * size.width / Math.min(box.w, box.h)) : 0);
  return {preset, radius};
}
// body: 도형 안의 글(textBody). 글이 없는 도형이면 빈 글.
function nativeShape(item, box, id, size, link = '', body = '') {
  const {preset, radius} = presetOf(item, box, size);
  const edge = Math.min((item.line || 0) * size.width / 100, Math.min(box.w, box.h) / 2);
  return `<p:sp><p:nvSpPr>${named(id, item.id || `도형 ${id}`, link)}<p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${transform(box, item)}<a:prstGeom prst="${preset}"><a:avLst>${preset === 'roundRect' ? `<a:gd name="adj" fmla="val ${Math.round(radius * 500)}"/>` : ''}</a:avLst></a:prstGeom>${item.hollow ? '<a:noFill/>' : solid(item.color, item.op)}<a:ln w="${Math.round(edge)}">${edge ? solid(item.lc || item.color, item.op) : '<a:noFill/>'}</a:ln></p:spPr>${body}</p:sp>`;
}
// 도형 안의 글 칸: 안쪽 여백 { l, t, r, b }(EMU)과 글이 놓일 너비 room(카드 너비의 %).
// PowerPoint 는 동그라미와 둥근 네모의 글 자리를 도형보다 좁게 잡고 거기서 여백을 또 뺀다. 그만큼 덜어 적어야 화면과 같은 자리가 된다.
function wordsFrame(item, box, size) {
  const pad = wordsPad(item, size.aspect), cq = size.width / 100, {preset, radius} = presetOf(item, box, size), arc = Math.min(box.w, box.h) * radius / 100;
  const [x, y] = (!nativeShapes.has(item.shape) ? [0, 0] : preset === 'ellipse' ? [box.w, box.h] : [arc, arc]).map(v => v / 2 * (1 - Math.SQRT1_2));
  const less = (v, own) => Math.max(0, Math.round(v * cq - own)), [l, t, r, b] = [less(pad.l, x), less(pad.t, y), less(pad.r, x), less(pad.b, y)];
  return {insets: {l, t, r, b}, room: (box.w - 2 * x - l - r) / cq};
}
function typeface(item, warn) {
  if (item.typeface) return item.typeface;
  const font = fontList().find(candidate => candidate.id === item.font);
  const family = font?.exportFamily || (font?.family && !/^mc-|^gai-/.test(font.family) ? font.family : font?.name && font.id !== 'gothic' ? font.name : '맑은 고딕');
  if (font?.id !== 'gothic' && !font?.exportFamily && (!font?.family || /^mc-|^gai-/.test(font.family))) warn('FONT_NAME_INFERRED', '글꼴의 표시 이름을 사용했어요. PowerPoint에서 글꼴 이름을 확인해 주세요.', {font: family});
  return family;
}
// 한 줄의 너비를 넓게 어림한 값(글자 크기의 배수). 제목 글꼴이 없는 PC 에서는 맑은 고딕, 굴림 같은 더 넓은 글꼴로 바뀐다: 한글 한 자가 글자 크기만 하다.
const roomNeeded = text => Math.max(...text.split('\n').map(line => [...line].reduce((sum, ch) => sum + (ch < 'ᄀ' ? .7 : 1.05), 0)));
// 목록(list)의 줄마다: 문단에 적을 글의 자리(from ~ to)와 들여 쓴 너비(left, hang: 글자 크기의 배수), PowerPoint 의 머리표(bullet).
// 머리표와 번호는 글에서 떼어 PowerPoint 가 그리게 한다. '가.' 처럼 PowerPoint 에 없는 번호는 글자로 남기고 들여쓰기만 맞춘다.
function listRows(text) {
  const rows = listLines(text), wide = markWidth(rows), counts = [], used = new Set();
  return rows.map(({line, at, item: li, skip}) => {
    if (!li) { counts.length = 0; return {from: at + skip, to: at + line.length, left: 0}; }
    const {level, kind, n, mark, head} = li;
    // PowerPoint 는 빈 문단에 머리표를 그리지 않고 번호도 세지 않는다: 쓴 것이 없는 항목은 머리표를 글자로 남긴다.
    if (!line.slice(head).trim()) { counts.length = level; used.add(level); return {from: at + head - mark.length - 1, to: at + line.length, left: wide * (level + 1), hang: wide, level, bullet: ''}; }
    const type = /^[1-9]\d*\.$/.test(mark) ? 'arabicPeriod' : /^[1-9]\d*\)$/.test(mark) ? 'arabicParenR' : '';
    // PowerPoint 는 목록이 끊기면 1부터 센다. 다른 수에서 시작한 목록은 이어지는 줄마다 그 시작 번호를 함께 적는다.
    // 앞에 다른 목록이 있었으면 1 도 적는다(빈 줄을 건너 이어 세지 않게).
    const was = counts[level], on = was?.type === type && was.next === n, start = on ? was.start : n, told = on ? was.told : start > 1 || used.has(level);
    counts.length = level; counts[level] = type ? {type, start, told, next: n + 1} : undefined;
    if (type) used.add(level);
    const bullet = kind !== 'num' ? `<a:buFont typeface="${/[✓☐]/.test(mark) ? 'Segoe UI Symbol' : 'Arial'}"/><a:buChar char="${mark}"/>` : type ? `<a:buAutoNum type="${type}"${told ? ` startAt="${start}"` : ''}/>` : '';
    return {from: at + head - (bullet ? 0 : mark.length + 1), to: at + line.length, left: wide * (level + 1), hang: wide, level, bullet};
  });
}
// 글 칸(p:txBody): 글상자와 글을 담은 도형이 함께 쓴다. insets · room 은 wordsFrame 과 같다.
function textBody(item, size, warn, whole, {insets, room}) {
  const requestedSize = item.size * size.width / 12700;
  if (!Number.isFinite(requestedSize) || requestedSize < 100 || requestedSize > 400000) fail('UNSUPPORTED_FONT_SIZE', 'PowerPoint에서 편집할 글자 크기는 1~4000pt여야 해요. 글자 크기를 바꾸거나 그림 PPTX로 내보내 주세요.', {elementId: item.id, pointSize: requestedSize / 100});
  const family = typeface(item, warn), fontSize = Math.round(requestedSize);
  warn('FONT_NOT_EMBEDDED', '글자는 편집할 수 있으며, 받는 기기에 글꼴이 없으면 다른 글꼴로 보일 수 있어요.', {font: family});
  const styleOf = (b, i, u) => `lang="ko-KR" sz="${fontSize}" b="${b ? 1 : 0}" i="${i ? 1 : 0}"${u ? ' u="sng"' : ''}`;
  const style = styleOf(item.bold, item.italic, item.under);
  // 글 테두리(a:ln)와 그림자(a:outerShdw). 화면의 테두리는 글자 크기의 약 9%라 PowerPoint 에서도 그 굵기로 맞춘다.
  const outline = item.stroke ? `<a:ln w="${Math.round(requestedSize / 100 * 12700 * .09)}">${solid(item.stroke, item.op)}</a:ln>` : '';
  const shadow = item.shadow ? '<a:effectLst><a:outerShdw blurRad="50800" dist="25400" dir="5400000" algn="t" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="50000"/></a:srgbClr></a:outerShdw></a:effectLst>' : '';
  // 부분 서식(runs): 구간마다 굵게 · 기울임 · 밑줄 · 색이 다른 a:r 로 나눈다.
  const propsOf = (run = null) => `<a:rPr ${run ? styleOf(run.b ?? item.bold, run.i ?? item.italic, run.u ?? item.under) : style}>${outline}${solid(run?.c || item.color, item.op)}${shadow}<a:latin typeface="${xml(family)}"/><a:ea typeface="${xml(family)}"/><a:cs typeface="${xml(family)}"/></a:rPr>`;
  const properties = propsOf();
  const lines = [[]];
  for (const piece of runPieces(item.text, item.runs)) piece.text.split('\n').forEach((part, k) => { if (k) lines.push([]); if (part) lines[lines.length - 1].push({ text: part, run: piece.run }); });
  const runsXml = (pieces) => (pieces.length ? pieces : [{ text: '', run: null }]).map(({ text, run }) => `<a:r>${run ? propsOf(run) : properties}<a:t xml:space="preserve">${xml(text)}</a:t></a:r>`).join('');
  const rows = item.list ? listRows(item.text) : null, em = value => Math.round(value * item.size * size.width / 100);
  // 화면에서 저절로 넘어간 줄이 없는 글(whole)은 글꼴이 바뀌어 넓어져도 줄이 넘어가지 않게 적는다. 칸은 그대로라 가운데와 오른쪽 맞춤의 자리도 그대로다.
  // 칸이 넉넉한 글은 어떤 글꼴로도 넘어가지 않으니 그대로 둔다: PowerPoint 에서 길게 고치면 줄이 저절로 바뀐다.
  const needed = rows ? Math.max(...rows.map(row => row.left + roomNeeded(item.text.slice(row.from, row.to)))) : roomNeeded(item.text);
  const keep = item.nowrap || whole && item.size * needed > room;
  // CSS line-height multiplies the font size. DrawingML percentages multiply
  // the font's normal line metrics instead, making otherwise identical text taller.
  // Exact points preserve the authored baseline distance without shrinking text
  // to an explicit frame whose visible overflow may be intentional in the editor.
  const lineSpacing = Math.round(requestedSize * (item.lh || 1.25));
  const paragraph = (pieces, row) => `<a:p><a:pPr algn="${{l: 'l', c: 'ctr', r: 'r'}[item.align] || 'ctr'}" hangingPunct="${hangsPunctuation(item) ? 1 : 0}"${row?.left ? ` marL="${em(row.left)}" indent="${-em(row.hang)}"${row.level ? ` lvl="${row.level}"` : ''}` : ''}><a:lnSpc><a:spcPts val="${lineSpacing}"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="0"/></a:spcAft>${row?.bullet || ''}</a:pPr>${runsXml(pieces)}<a:endParaRPr ${style}/></a:p>`;
  const paragraphs = (rows ? rows.map(row => paragraph(runPieces(item.text, item.runs, row.from, row.to), row)) : lines.map(pieces => paragraph(pieces))).join('');
  return `<p:txBody><a:bodyPr wrap="${keep ? 'none' : 'square'}" lIns="${insets.l}" rIns="${insets.r}" tIns="${insets.t}" bIns="${insets.b}" anchor="${{top: 't', middle: 'ctr', bottom: 'b'}[item.valign] || 't'}"><a:noAutofit/></a:bodyPr><a:lstStyle/>${paragraphs}</p:txBody>`;
}
function nativeText(item, box, id, body, link = '', name = item.id || `글상자 ${id}`) {
  return `<p:sp><p:nvSpPr>${named(id, name, link)}<p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${transform(box, item)}<a:prstGeom prst="${item.bgc ? 'roundRect' : 'rect'}"><a:avLst/></a:prstGeom>${item.bgc ? solid(item.bgc, item.op) : '<a:noFill/>'}<a:ln><a:noFill/></a:ln></p:spPr>${body}</p:sp>`;
}
// 표 → PowerPoint 표(고칠 수 있다). 줄 높이는 화면에서 잰 높이(heights: EMU)를 그대로 적는다. PowerPoint 는 맞닿은 두 칸에 같은 선이 적혀 있어야 그 선을 그린다.
function nativeTable(item, box, id, size, heights, warn, link = '') {
  const { R, C } = tableDims(item), owners = tableOwners(item), family = typeface(item, warn), cq = size.width / 100;
  warn('FONT_NOT_EMBEDDED', '글자는 편집할 수 있으며, 받는 기기에 글꼴이 없으면 다른 글꼴로 보일 수 있어요.', {font: family});
  // 칸 너비 · 줄 높이: 정수로 나눈 합이 표의 크기와 같게(나머지는 마지막 것에)
  const whole = (list, total) => { const sum = list.reduce((a, b) => a + b, 0); let at = 0, left = 0; return list.map((v, i) => { at += v; const edge = i === list.length - 1 ? Math.round(total) : Math.round(total * at / sum), out = Math.max(1, edge - left); left = edge; return out; }); };
  const widths = whole(item.cols, box.w), tall = whole(heights, heights.reduce((a, b) => a + b, 0));
  const face = `<a:latin typeface="${xml(family)}"/><a:ea typeface="${xml(family)}"/><a:cs typeface="${xml(family)}"/>`;
  // 두 자리 사이의 선: 오른쪽(아래) 칸의 bl(bt). 한 칸 안(합친 칸의 속)이면 선이 없다.
  const cellOf = (r, c) => item.cells[owners[r * C + c]];
  const upright = (r, c) => (c === 0 ? cellOf(r, 0).bl ?? 1 : c === C ? cellOf(r, C - 1).br ?? 1 : owners[r * C + c - 1] === owners[r * C + c] ? 0 : cellOf(r, c).bl ?? 1);
  const level = (r, c) => (r === 0 ? cellOf(0, c).bt ?? 1 : r === R ? cellOf(R - 1, c).bb ?? 1 : owners[(r - 1) * C + c] === owners[r * C + c] ? 0 : cellOf(r, c).bt ?? 1);
  const edge = (tag, k) => { const w = Math.round(k * item.line * cq); return w > 0 ? `<a:${tag} w="${w}" cap="flat" cmpd="sng" algn="ctr">${solid(item.lc)}<a:prstDash val="solid"/></a:${tag}>` : `<a:${tag} w="0"><a:noFill/></a:${tag}>`; };
  const pad = Math.round(item.size * cq);
  // 옆 여백은 글이 붙는 쪽만 화면과 같게 둔다. PowerPoint 의 맑은 고딕은 화면의 본고딕보다 넓어서, 양쪽을 다 두면 한 줄이던 칸이 두 줄이 되고 표가 아래로 길어진다.
  const tc = (r, c) => {
    const at = r * C + c, own = owners[at], r0 = Math.floor(own / C), c0 = own % C, cell = item.cells[own], look = cellLook(item, r0, c0, cell), first = own === at;
    const sz = Math.round(item.size * look.z * size.width / 12700);
    const props = (tag, run) => `<a:${tag} lang="ko-KR" sz="${sz}" b="${(run?.b ?? look.bold) ? 1 : 0}" i="${(run?.i ?? look.italic) ? 1 : 0}"${(run?.u ?? look.under) ? ' u="sng"' : ''}>${solid(run?.c || look.color)}${face}</a:${tag}>`;
    const lines = [[]];
    if (first) for (const piece of runPieces(cell.text || '', cell.runs)) piece.text.split('\n').forEach((part, k) => { if (k) lines.push([]); if (part) lines[lines.length - 1].push(`<a:r>${props('rPr', piece.run)}<a:t xml:space="preserve">${xml(part)}</a:t></a:r>`); });
    const para = `<a:pPr algn="${{l: 'l', c: 'ctr', r: 'r'}[look.align]}"><a:lnSpc><a:spcPts val="${Math.round(sz * TABLE_LEADING)}"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="0"/></a:spcAft><a:buNone/></a:pPr>`;
    const span = first ? `${cell.cs > 1 ? ` gridSpan="${cell.cs}"` : ''}${cell.rs > 1 ? ` rowSpan="${cell.rs}"` : ''}` : `${r0 !== r && cell.cs > 1 && c0 === c ? ` gridSpan="${cell.cs}"` : ''}${c0 !== c && cell.rs > 1 && r0 === r ? ` rowSpan="${cell.rs}"` : ''}${c0 !== c ? ' hMerge="1"' : ''}${r0 !== r ? ' vMerge="1"' : ''}`;
    return `<a:tc${span}><a:txBody><a:bodyPr/><a:lstStyle/>${lines.map(parts => `<a:p>${para}${parts.join('')}${parts.length ? '' : props('endParaRPr')}</a:p>`).join('')}</a:txBody>`
      + `<a:tcPr marL="${Math.round(pad * (look.align === 'l' ? .5 : .1))}" marR="${Math.round(pad * (look.align === 'r' ? .5 : .1))}" marT="${Math.round(pad * .3)}" marB="${Math.round(pad * .3)}" anchor="${{top: 't', middle: 'ctr', bottom: 'b'}[look.valign]}">${edge('lnL', upright(r, c))}${edge('lnR', upright(r, c + 1))}${edge('lnT', level(r, c))}${edge('lnB', level(r + 1, c))}${look.bgc ? solid(look.bgc) : '<a:noFill/>'}</a:tcPr></a:tc>`;
  };
  const rows = tall.map((h, r) => `<a:tr h="${h}">${widths.map((_, c) => tc(r, c)).join('')}</a:tr>`).join('');
  return `<p:graphicFrame><p:nvGraphicFramePr>${named(id, item.id || `표 ${id}`, link, ` descr="${xml(item.alt || tableSummary(item))}"`)}<p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>`
    + `<p:xfrm><a:off x="${Math.round(box.x)}" y="${Math.round(box.y)}"/><a:ext cx="${Math.round(box.w)}" cy="${tall.reduce((a, b) => a + b, 0)}"/></p:xfrm><a:graphic><a:graphicData uri="${A.replace(/main$/, 'table')}"><a:tbl><a:tblPr${item.hr ? ' firstRow="1"' : ''}${item.hc ? ' firstCol="1"' : ''}/><a:tblGrid>${widths.map(w => `<a:gridCol w="${w}"/>`).join('')}</a:tblGrid>${rows}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`;
}
function picture(box, id, relation, name, item = {}, crop = '', link = '') {
  return `<p:pic><p:nvPicPr>${named(id, name, link, item.alt ? ` descr="${xml(item.alt)}"` : '')}<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${relation}">${item.op < 100 ? `<a:alphaModFix amt="${Math.round(item.op * 1000)}"/>` : ''}</a:blip>${crop}<a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${transform(box, item)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:ln><a:noFill/></a:ln></p:spPr></p:pic>`;
}
// 수식 → PowerPoint 수식(고칠 수 있다). PowerPoint 가 스스로 쓰는 모양 그대로: 수식을 모르는 프로그램은 대신 그림(fallback)을 쓴다.
// 글상자는 수식 조각의 자리 · 크기 · 돌림을 그대로 쓰고, 수식은 가운데에 놓는다. 그림은 지금 보이는 모양이다(설명 글은 TeX).
const MC = 'http://schemas.openxmlformats.org/markup-compatibility/2006', A14 = 'http://schemas.microsoft.com/office/drawing/2010/main';
function equation(box, id, relation, pictureBox, omml, item, name, size, link = '') {
  const descr = ` descr="${xml(`수식: ${item.tex}`.slice(0, 1000))}"`;
  const shape = `<p:sp><p:nvSpPr>${named(id, name, link, descr)}<p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${transform(box, item)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>`
    + `<p:txBody><a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" rtlCol="0" anchor="ctr"><a:noAutofit/></a:bodyPr><a:lstStyle/><a:p><a:pPr algn="ctr"/><a14:m>${omml}</a14:m><a:endParaRPr lang="ko-KR" sz="${size}" dirty="0"/></a:p></p:txBody></p:sp>`;
  return `<mc:AlternateContent xmlns:mc="${MC}"><mc:Choice xmlns:a14="${A14}" Requires="a14">${shape}</mc:Choice><mc:Fallback>${picture(pictureBox, id, relation, name, {...item, alt: `수식: ${item.tex}`}, '', link)}</mc:Fallback></mc:AlternateContent>`;
}
/** 수식 글자 크기(1/100 pt): 저장한 모양(1000 = 1em)이 수식 상자에 들어간 배율에서 1em 의 높이. */
export function equationSize(item, box) {
  const [, , w, h] = item.m?.vb || [];
  if (!(w > 0 && h > 0)) return 2800;
  const em = Math.min(box.w / w, box.h / h) * 1000;   // EMU
  return Math.max(100, Math.min(400000, Math.round(em / 12700 * 100)));
}
function canvasBlob(canvas, type = 'image/png') {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new PptxExportError('RASTER_FAILED', '그림을 파일로 만들지 못했어요.')), type, .92));
}
async function imageElement(url, signal) {
  abort(signal);
  if (typeof Image === 'undefined') fail('BROWSER_REQUIRED', '사진을 내보내려면 브라우저가 필요해요.');
  const image = new Image(); image.decoding = 'sync';
  let timer, onAbort;
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve; image.onerror = () => reject(new PptxExportError('IMAGE_UNAVAILABLE', '사진을 읽지 못했어요. 빠진 그림 없이 저장하려면 다시 확인해 주세요.'));
      onAbort = () => reject(new DOMException('내보내기를 취소했어요.', 'AbortError'));
      signal?.addEventListener('abort', onAbort, {once: true});
      timer = setTimeout(() => reject(new PptxExportError('IMAGE_TIMEOUT', '사진을 읽는 시간이 길어 내보내기를 멈췄어요.')), 45000);
      image.src = url;
    });
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); }
  abort(signal);
  if (!image.naturalWidth || !image.naturalHeight) fail('IMAGE_UNAVAILABLE', '사진 크기를 읽지 못했어요.');
  return image;
}
// PPTX 에 넣는 사진은 PNG 나 JPG 여야 해서 WebP 는 바꾼다: 비치는 곳이 있으면 PNG, 없으면 둘 가운데 작은 것(사진은 JPG 가 PNG 의 5분의 1쯤이다). 장을 그림으로 그릴 때(raster)는 WebP 그대로 쓴다: PNG 로 바꾸면 열 배 넘게 커져 사진 한 장의 한도(300만 글자)를 넘는다.
async function photo(item, signal, {raster = false} = {}) {
  const response = await fetch(item.url, {signal, method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer'});
  if (!response.ok) fail('IMAGE_UNAVAILABLE', '사진 파일을 읽지 못했어요.');
  const blob = await response.blob(); abort(signal);
  if (blob.size > PPTX_MAX_BYTES) fail('PPTX_SIZE_LIMIT', '사진 파일이 너무 커요.');
  const url = URL.createObjectURL(blob);
  try {
    const image = await imageElement(url, signal);
    if (['image/png', 'image/jpeg', ...(raster ? ['image/webp'] : [])].includes(blob.type)) return {blob, width: image.naturalWidth, height: image.naturalHeight};
    const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    if (canvas.width * canvas.height > 16777216) fail('IMAGE_SIZE_LIMIT', '사진 해상도가 너무 커요.');
    const context = canvas.getContext('2d'); context.drawImage(image, 0, 0);
    const {data} = context.getImageData(0, 0, canvas.width, canvas.height);
    let clear = false; for (let i = 3; i < data.length && !clear; i += 4) clear = data[i] < 255;
    const png = await canvasBlob(canvas), jpeg = clear ? null : await canvasBlob(canvas, 'image/jpeg');
    return {blob: jpeg && jpeg.size < png.size ? jpeg : png, width: canvas.width, height: canvas.height};
  } finally { URL.revokeObjectURL(url); }
}
async function prepareRaster(design, signal, aspect) {
  const prepared = structuredClone(design);
  for (const item of prepared.items) {
    if (item.t === 'yt') fail('UNSUPPORTED_VIDEO', '연결한 동영상은 PPTX로 내보낼 수 없어요. 그림으로 바꾼 뒤 다시 저장해 주세요.');
    if (item.t !== 'image') continue;
    const {blob} = await photo(item, signal, {raster: true});
    item.url = await new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob);
    });
  }
  if (prepared.video) {
    const blob = await settings().loadVideo?.(prepared.video.src);
    if (!(blob instanceof Blob) || !blob.size) fail('VIDEO_UNAVAILABLE', '영상 파일이 없어서 첫 장면을 만들 수 없어요.');
    const frame = await sceneFrame(prepared.video, {edge: Math.min(1920, Math.max(1280, Math.round(1280 / aspect)))});
    if (!frame?.url) fail('VIDEO_UNAVAILABLE', '영상의 첫 장면을 읽지 못했어요. 빠진 그림 없이 저장하려면 영상을 확인해 주세요.');
    await imageElement(frame.url, signal);
  }
  abort(signal); return prepared;
}
async function renderWhole(design, options) {
  const prepared = await prepareRaster(design, options.signal, options.aspect);
  return designToBlob(prepared, {width: 1280, aspect: options.aspect});
}
async function renderElement(design, index, options) {
  const prepared = await prepareRaster({...design, items: [design.items[index]], video: undefined}, options.signal, options.aspect);
  const width = 1280, height = Math.round(width / options.aspect);
  const rendered = await designSheet(prepared, [{items: [0], bg: false, box: {x: 0, y: 0, w: width, h: height}, at: {x: 0, y: 0}}], {width, height, sheetWidth: width, sheetHeight: height});
  abort(options.signal);
  // PowerPoint selects a picture's rectangular frame, including transparent
  // pixels. A full-slide frame would cover unrelated editable objects below it.
  // Crop the already painted result so rotation, masks, flips and antialiasing
  // stay exact, and keep only the part visible inside the slide.
  const rgba = rendered.canvas.getContext('2d').getImageData(0, 0, width, height).data;
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!rgba[(y * width + x) * 4 + 3]) continue;
      left = Math.min(left, x); top = Math.min(top, y);
      right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
  }
  // Retain an entirely transparent/off-slide element as a 1px transparent
  // picture instead of dropping its identity or leaving a slide-sized hitbox.
  if (right < left) { left = 0; top = 0; right = 0; bottom = 0; }
  const canvas = document.createElement('canvas');
  canvas.width = right - left + 1; canvas.height = bottom - top + 1;
  canvas.getContext('2d').drawImage(rendered.canvas, left, top, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  return {blob: await canvasBlob(canvas), missingFonts: rendered.missingFonts,
    bounds: {x: left / width, y: top / height, w: canvas.width / width, h: canvas.height / height}};
}

function rasterBox(rendered, size) {
  if (!rendered?.bounds) return {x: 0, y: 0, w: size.width, h: size.height};
  const box = rendered.bounds;
  if (!object(box) || !['x', 'y', 'w', 'h'].every(key => Number.isFinite(box[key])) || box.x < 0 || box.y < 0 || box.w <= 0 || box.h <= 0 || box.x + box.w > 1 + Number.EPSILON || box.y + box.h > 1 + Number.EPSILON) fail('INVALID_RASTER', '그림의 위치를 확인하지 못해서 PPTX를 저장하지 않았어요.');
  return {x: box.x * size.width, y: box.y * size.height, w: box.w * size.width, h: box.h * size.height};
}
// 표의 줄마다의 높이(EMU): 글이 많아 자란 줄까지 화면에서 잰다. 화면이 없으면 저장된 높이.
async function tableHeights(item, size) {
  const saved = rowHeights(item).map(h => h * size.height / 100);
  if (typeof document === 'undefined' || !document.body) return saved;
  await document.fonts?.ready;
  const card = paintCard(document.createElement('div'), 'paper'); card.className = 'fe-card';
  card.style.cssText = `position:fixed;left:-20000px;top:0;width:960px;height:${960 / size.aspect}px;visibility:hidden;pointer-events:none;`;
  card.style.setProperty('--fe-ratio', String(size.aspect));
  const node = itemView(item); card.append(node); document.body.append(card);
  try { const list = [...node.querySelectorAll('tr')].map(tr => tr.getBoundingClientRect().height); return list.length === saved.length && list.every(h => h > 0) ? list.map(h => h / 960 * size.width) : saved; }
  finally { card.remove(); }
}
// 저절로 넘어간 줄을 화면과 같은 곳에서 나눈 글. 줄 앞의 빈칸을 줄 바꿈으로 바꾸어 글자 수가 같으니 부분 서식(runs)도 제자리다.
// 낱말 가운데서 나뉜 줄이 있으면 나누지 않는다.
function brokenText(node, text) {
  const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), range = document.createRange(), tops = [], out = text.split('');
  for (let part = walk.nextNode(); part; part = walk.nextNode()) for (let k = 0; k < part.length; k++) { range.setStart(part, k); range.setEnd(part, k + 1); tops.push(range.getBoundingClientRect().top); }
  if (tops.length !== text.length) return '';
  for (let k = 1, last = 0; k < text.length; k++) {
    if (/\s/.test(text[k])) continue;
    if (tops[k] > tops[last] + 2 && !text.slice(last, k).includes('\n')) { if (last === k - 1) return ''; out[k - 1] = '\n'; }
    last = k;
  }
  return out.join('');
}
// 글상자의 높이(EMU)와, 저절로 넘어간 줄이 없는지(whole: 화면이 없으면 모른다). 높이를 정한 글상자도 줄은 재어 본다.
// 저절로 크기를 맞춘 제목은 자리에 빠듯해서, 넘어간 줄을 그 자리에서 나눈 글(text)을 함께 준다.
async function textFrame(item, size, warn) {
  const fixed = item.h ? item.h * size.height / 100 : 0;
  if (typeof document !== 'undefined' && document.body) {
    const card = paintCard(document.createElement('div'), 'paper'); card.className = 'fe-card';
    card.style.cssText = `position:fixed;left:-20000px;top:0;width:960px;height:${960 / size.aspect}px;visibility:hidden;pointer-events:none;`;
    card.style.setProperty('--fe-ratio', String(size.aspect));
    // 글을 담은 도형은 도형의 크기로 글 칸의 너비가 정해진다: 높이를 지우지 않고 그 안의 글 칸을 잰다
    const node = itemView({...item, ...(shaped(item) ? {} : {h: undefined}), rot: 0, fx: false, fy: false}), words = wordsOf(node), tall = () => words.getBoundingClientRect().height; card.append(node); document.body.append(card);
    try {
      // 아직 보지 않은 장의 글꼴은 이때 처음 받는다: 한 번 재어 받기 시작하게 한 뒤 기다린다
      tall(); await document.fonts?.ready;
      const height = tall(), text = autoSized(item) && !item.list ? brokenText(node, item.text) : ''; node.style.whiteSpace = 'pre';
      if (height > 0) return {height: fixed || height / 960 * size.width, whole: !!text || Math.abs(tall() - height) < 1, text: text || item.text};
    } finally { card.remove(); }
  }
  if (fixed) return {height: fixed, whole: false};
  warn('TEXT_HEIGHT_APPROXIMATE', '글상자 높이를 줄 수로 계산했어요. PowerPoint에서 줄 바꿈을 확인해 주세요.');
  return {height: Math.max(1, item.text.split('\n').length) * item.size * size.width / 100 * (item.lh || 1.25) + (item.bgc ? item.size * size.width / 100 * .44 : 0), whole: false};
}

/** Every slide is exported, or the operation rejects without a partial download.
 * renderSlide(design,{aspect,signal,pageNumber}) / renderItem(design,index,options)
 * can be injected; each must return Blob or {blob,missingFonts?} with a PNG/JPEG image.
 * renderItem may include bounds:{x,y,w,h} in 0..1 slide coordinates for a cropped image.
 */
// 주제 → PowerPoint 구역(p14:sectionLst). 구역은 모든 장을 빠짐없이 덮어야 하므로, 첫 주제 앞의 장들은 「처음」 구역이 된다.
const SECTION_URI = '{521415D9-36F7-43E2-AB2F-B90AF26B5E84}';
const P14 = 'http://schemas.microsoft.com/office/powerpoint/2010/main';
export function sectionList(topics) {
  const groups = [];
  topics.forEach((name, i) => { if (!groups.length || name) groups.push({ name: name || '처음', ids: [] }); groups[groups.length - 1].ids.push(256 + i); });
  if (!topics.some(Boolean)) return '';
  const guid = (n) => `{${String(n + 1).padStart(8, '0')}-0000-4000-8000-${String(n + 1).padStart(12, '0')}}`;
  return `<p:extLst><p:ext uri="${SECTION_URI}"><p14:sectionLst xmlns:p14="${P14}">${groups.map((g, n) => `<p14:section name="${xml(g.name)}" id="${guid(n)}"><p14:sldIdLst>${g.ids.map((id) => `<p14:sldId id="${id}"/>`).join('')}</p14:sldIdLst></p14:section>`).join('')}</p14:sectionLst></p:ext></p:extLst>`;
}
/**
 * mathml(tex) → MathML 글(약속): 주면 수식을 PowerPoint 에서 고칠 수 있는 수식으로 넣는다(src/omml.js). 없거나 옮기지 못하면 그림으로 넣는다.
 */
export async function createPptx({slides, aspect = 16 / 9, size, title = '온바탕', mode = 'editable', signal, onProgress, renderSlide = renderWhole, renderItem = renderElement, mathml = null} = {}) {
  abort(signal);
  if (!Array.isArray(slides) || !slides.length || slides.length > PPTX_MAX_SLIDES) fail('SLIDE_LIMIT', '슬라이드를 1~200쪽 선택해 주세요.');
  if (!['editable', 'image'].includes(mode)) fail('INVALID_MODE', '편집 가능한 PPTX 또는 그림 PPTX를 선택해 주세요.');
  if (typeof title !== 'string' || title.length > 1000) fail('INVALID_TITLE', '파일 제목을 확인해 주세요.');
  xml(title);
  const slideSize = dimensions(size, aspect), input = structuredClone(slides), warnings = [], files = [], media = [], content = [], slideIds = [];
  const photos = new Map();   // 사진 주소 → 받아 둔 사진(media: 담은 파일 이름). 여러 장에 놓은 같은 사진은 한 번만 담는다
  const topics = [];   // 장마다 그 장에서 시작하는 주제 이름(PowerPoint 의 구역)
  const pageOf = new Map();   // 링크로 갈 수 있는 장의 이름표 → 쪽 번호(숨긴 장은 뺀다)
  input.forEach((page, i) => { if (page?.id && page.hidden !== true && !pageOf.has(page.id)) pageOf.set(page.id, i + 1); });
  let byteCount = 0, noted = false;
  const add = (name, value) => { const bytes = typeof value === 'string' ? encoder.encode(value) : value; byteCount += bytes.length + name.length * 2 + 100; if (byteCount > PPTX_MAX_BYTES) fail('PPTX_SIZE_LIMIT', 'PPTX 파일이 128MB를 넘어요. 자료를 나누어 내보내 주세요.'); files.push({name, bytes}); };
  const warn = (pageNumber, elementId) => (code, message, extra = {}) => warnings.push({code, pageNumber, ...(elementId ? {elementId} : {}), message, ...extra});
  async function addImage(rendered, warning) {
    abort(signal); const blob = rendered instanceof Blob ? rendered : rendered?.blob;
    if (!(blob instanceof Blob) || !blob.size || !['image/png', 'image/jpeg'].includes(blob.type)) fail('INVALID_RASTER', '그림을 완성하지 못해서 PPTX를 저장하지 않았어요.');
    if (blob.size + byteCount > PPTX_MAX_BYTES) fail('PPTX_SIZE_LIMIT', 'PPTX 파일이 128MB를 넘어요.');
    const ext = blob.type === 'image/jpeg' ? 'jpeg' : 'png', name = `image${media.length + 1}.${ext}`;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (ext === 'png' ? bytes.length < 24 || ![137,80,78,71,13,10,26,10].every((value, index) => bytes[index] === value) : bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216) fail('INVALID_RASTER', '그림 파일 형식이 잘못되어 PPTX를 저장하지 않았어요.');
    add(`ppt/media/${name}`, bytes); media.push(name);
    for (const font of rendered?.missingFonts || []) warning('FONT_UNAVAILABLE', '그림을 만들 때 글꼴을 불러오지 못했어요.', {font});
    return name;
  }
  for (let index = 0; index < input.length; index += 1) {
    abort(signal); const raw = input[index], pageNumber = index + 1;
    if (!object(raw) || !Array.isArray(raw.items)) fail('INVALID_SLIDE', '슬라이드 내용을 확인해 주세요.', {pageNumber});
    const original = cleanDesign(raw, {keepSpaces: true}), design = projectCamera(original);
    if (design.items.length !== raw.items.length || design.items.some((item, n) => item.t !== raw.items[n].t || (item.t === 'text' && item.text !== raw.items[n].text))) fail('UNSUPPORTED_CONTENT', '정리 과정에서 달라지는 요소가 있어요. 원본을 보존하기 위해 내보내기를 멈췄어요.', {pageNumber});
    const pageWarn = warn(pageNumber), relations = [['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml']], shapes = [];
    if (design.notes) relations.push([`rId${relations.length + 1}`, 'notesSlide', `../notesSlides/notesSlide${pageNumber}.xml`]);
    const full = {x: 0, y: 0, w: slideSize.width, h: slideSize.height};
    async function raster(result, name, item = {}, box = full, crop = '', link = '') {
      const mediaName = result?.media || await addImage(result, warn(pageNumber, item.id));
      const relation = `rId${relations.length + 1}`; relations.push([relation, 'image', `../media/${mediaName}`]);
      shapes.push(picture(box, shapes.length + 2, relation, name, item, crop, link));
    }
    // 누르면 가는 곳(item.go) → 조각 전체에 거는 a:hlinkClick. 없으면 빈 글.
    function linkOf(item) {
      if (!item.go) return '';
      if (JUMPS[item.go]) return `<a:hlinkClick r:id="" action="ppaction://hlinkshowjump?jump=${JUMPS[item.go]}"/>`;
      const inside = goesToPage(item.go), to = inside ? pageOf.get(item.go.slice(1)) : 0;
      if (inside && !to) { warn(pageNumber, item.id)('LINK_TARGET_MISSING', '숨긴 장이나 이 파일에 없는 장으로 가는 링크는 뺐어요.'); return ''; }
      const relation = `rId${relations.length + 1}`;
      relations.push(inside ? [relation, 'slide', `slide${to}.xml`] : [relation, 'hyperlink', item.go, 'External']);
      return `<a:hlinkClick r:id="${relation}"${inside ? ' action="ppaction://hlinksldjump"' : ''}/>`;
    }
    const options = {aspect: slideSize.aspect, signal, pageNumber};
    // 수식 하나를 PowerPoint 수식으로: TeX → MathML(mathml) → OMML. 옮기지 못하면 false(부르는 쪽이 그림으로 넣는다).
    async function equationOf(item, itemIndex, id) {
      const box = itemBox(item, slideSize), sz = equationSize(item, box);
      let omml = '';
      try { omml = texMathmlToOmml(await cancellable(Promise.resolve(mathml(item.tex)), signal), {size: sz, color: item.color, alpha: item.op ?? 100}); }
      catch (error) { if (error?.name === 'AbortError') throw error; return false; }
      const rendered = await cancellable(renderItem(design, itemIndex, options), signal);
      const mediaName = await addImage(rendered, warn(pageNumber, item.id));
      const relation = `rId${relations.length + 1}`; relations.push([relation, 'image', `../media/${mediaName}`]);
      shapes.push(equation(box, id, relation, rasterBox(rendered, slideSize), omml, item, item.id || `수식 ${id}`, sz, linkOf(item)));
      return true;
    }
    if (design.video || design.pa || design.tr || design.items.some(item => (item.an && item.an !== 'none') || item.em || item.ex || item.aw || (item.lp && item.lp !== 'none'))) pageWarn('STATIC_EXPORT', '움직임과 소리는 포함하지 않고 현재 그림을 저장해요.');
    // 웹사이트 장: PowerPoint 에는 사이트가 들어가지 않는다(표지 그림 · 주소만).
    if (design.web) pageWarn('WEB_AS_PICTURE', design.web.html ? `HTML 장은 표지 그림으로 저장해요. 파일: ${design.web.filename}` : `웹사이트 장은 표지 그림으로 저장해요. 주소: ${design.web.url}`);
    if (mode === 'image' && design.items.some(item => item.go)) pageWarn('LINK_OMITTED', '장을 그림 한 장으로 저장해서 조각에 걸어 둔 링크는 넣지 못했어요.');
    if (mode === 'image') await raster(await cancellable(renderSlide(original, options), signal), `슬라이드 ${pageNumber}`);
    else {
      if (design.video || design.web || !/^#[a-f0-9]{6}$/i.test(backgroundOf(design.bg).bg)) {
        if (!design.video && !design.web) pageWarn('BACKGROUND_RASTERIZED', '꾸민 바탕은 모양을 보존한 그림으로 저장해요.');
        await raster(await cancellable(renderSlide({...design, items: []}, options), signal), design.video ? '영상 첫 장면' : design.web ? '웹사이트 표지' : '슬라이드 바탕');
      }
      for (let itemIndex = 0; itemIndex < design.items.length; itemIndex += 1) {
        abort(signal); const item = design.items[itemIndex], itemWarn = warn(pageNumber, item.id), id = shapes.length + 2;
        if (item.t === 'text') {
          const frame = await cancellable(textFrame(item, slideSize, itemWarn), signal), box = itemBox(item, slideSize, frame.height), link = linkOf(item);
          if (shaped(item)) {
            const bare = unworded(item), body = textBody(item, slideSize, itemWarn, frame.whole, wordsFrame(item, box, slideSize));
            // 뒤집지 않고 적는다: 이 도형들은 뒤집어도 모양이 같은데, PowerPoint 는 위아래로 뒤집은 도형의 글을 거꾸로 그린다.
            if (nativeShapes.has(item.shape)) shapes.push(nativeShape({...bare, fx: false, fy: false}, box, id, slideSize, link, body));
            else {
              itemWarn('ELEMENT_RASTERIZED', '이 도형은 모양을 보존한 그림으로 저장하고, 안의 글은 그 위의 글상자로 저장해요.', {type: 'shape', shape: item.shape});
              const rendered = await cancellable(renderItem({...design, items: design.items.map((other, n) => n === itemIndex ? bare : other)}, itemIndex, options), signal);
              await raster(rendered, item.id || `그림 ${id}`, {}, rasterBox(rendered, slideSize), '', link);
              const over = shapes.length + 2;
              shapes.push(nativeText({...item, bgc: '', fx: false, fy: false}, box, over, body, link, `${item.id || `도형 ${id}`} 글`));
            }
          } else {
            const inset = item.bgc ? Math.round(item.size * slideSize.width / 100 * .5) : 0, across = Math.round(inset * .44);
            shapes.push(nativeText(item, box, id, textBody({...item, text: frame.text ?? item.text}, slideSize, itemWarn, frame.whole, {insets: {l: inset, t: across, r: inset, b: across}, room: item.w - (item.bgc ? item.size : 0)}), link));
          }
        } else if (item.t === 'shape' && nativeShapes.has(item.shape)) shapes.push(nativeShape(item, itemBox(item, slideSize), id, slideSize, linkOf(item)));
        else if (item.t === 'link') { shapes.push(nativeLink(item, id, slideSize)); if (item.label) shapes.push(nativeLinkLabel(item, shapes.length + 2, slideSize)); }
        else if (item.t === 'image' && item.mask === 'none') {
          const loaded = photos.get(item.url) || await photo(item, signal); photos.set(item.url, loaded); loaded.media ||= await addImage(loaded, itemWarn);
          const box = itemBox(item, slideSize), sourceAspect = loaded.width / loaded.height, targetAspect = box.w / box.h;
          const horizontal = sourceAspect > targetAspect, crop = Math.max(0, Math.round((1 - (horizontal ? targetAspect / sourceAspect : sourceAspect / targetAspect)) * 50000));
          const c=item.crop,explicit=c?`<a:srcRect l="${Math.round(c.x*100000)}" t="${Math.round(c.y*100000)}" r="${Math.round((1-c.x-c.w)*100000)}" b="${Math.round((1-c.y-c.h)*100000)}"/>`:null;
          await raster(loaded, item.id || `사진 ${id}`, item, box, explicit??(crop ? `<a:srcRect ${horizontal ? `l="${crop}" r="${crop}"` : `t="${crop}" b="${crop}"`}/>` : ''), linkOf(item));
        } else if (item.t === 'table' && !item.rot && item.op === 100 && Math.min(...item.cells.map(c => c.z || 1)) * item.size * slideSize.width / 12700 >= 100) {
          shapes.push(nativeTable(item, itemBox(item, slideSize), id, slideSize, await cancellable(tableHeights(item, slideSize), signal), itemWarn, linkOf(item)));
        } else if (item.t === 'math' && typeof mathml === 'function' && await equationOf(item, itemIndex, id)) {
          // 고칠 수 있는 수식으로 넣었다(그림은 수식을 모르는 프로그램이 쓴다)
        } else {
          if (item.t === 'web') itemWarn('WEB_AS_PICTURE', `웹사이트 상자는 표지 그림으로 저장해요. 주소: ${item.url}`);
          else if (item.t === 'math') itemWarn('MATH_AS_PICTURE', 'PowerPoint 수식으로 옮기지 못한 수식은 보이는 그대로 그림으로 저장해요. 고치려면 온바탕에서 고쳐 다시 내려받아요.');
          else if (item.t === 'chart') itemWarn('CHART_AS_PICTURE', `차트${item.title ? ` '${item.title}'` : ''}는 보이는 그대로 그림으로 저장해요. 숫자를 고치려면 온바탕에서 고쳐 다시 내려받아요.`);
          else if (item.t === 'table') itemWarn('TABLE_AS_PICTURE', '돌리거나 비치게 한 표, 글자가 아주 작은 표는 보이는 그대로 그림으로 저장해요. PowerPoint에서 고치려면 기울기와 투명도를 되돌리고 다시 내려받아요.');
          else itemWarn('ELEMENT_RASTERIZED', '이 요소는 모양을 보존한 그림으로 저장해요.', {type: item.t, ...(item.shape ? {shape: item.shape} : {})});
          const rendered = await cancellable(renderItem(design, itemIndex, options), signal);
          await raster(rendered, item.id || `그림 ${id}`, {}, rasterBox(rendered, slideSize), '', linkOf(item));
        }
      }
    }
    abort(signal);
    add(`ppt/slides/slide${pageNumber}.xml`, XML + `<p:sld ${namespaces}${design.hidden ? ' show="0"' : ''}><p:cSld><p:bg><p:bgPr>${solid(backgroundOf(design.bg).bg)}<a:effectLst/></p:bgPr></p:bg><p:spTree>${group}${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`);
    add(`ppt/slides/_rels/slide${pageNumber}.xml.rels`, rels(relations));
    slideIds.push(`<p:sldId id="${256 + index}" r:id="rId${index + 2}"/>`);
    topics.push(design.topic || '');
    content.push([`/ppt/slides/slide${pageNumber}.xml`, 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml']);
    if (design.notes) {
      add(`ppt/notesSlides/notesSlide${pageNumber}.xml`, XML + `<p:notes ${namespaces}><p:cSld><p:spTree>${group}${notesText(design.notes)}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>`);
      add(`ppt/notesSlides/_rels/notesSlide${pageNumber}.xml.rels`, rels([['rId1', 'notesMaster', '../notesMasters/notesMaster1.xml'], ['rId2', 'slide', `../slides/slide${pageNumber}.xml`]]));
      content.push([`/ppt/notesSlides/notesSlide${pageNumber}.xml`, 'application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml']);
      noted = true;
    }
    onProgress?.({completed: pageNumber, total: input.length, pageNumber});
  }
  const parts = [
    ['/ppt/presentation.xml', 'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'],
    ['/ppt/slideMasters/slideMaster1.xml', 'application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml'],
    ['/ppt/slideLayouts/slideLayout1.xml', 'application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml'],
    ['/ppt/theme/theme1.xml', 'application/vnd.openxmlformats-officedocument.theme+xml'],
    ['/docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties+xml'],
    ['/docProps/app.xml', 'application/vnd.openxmlformats-officedocument.extended-properties+xml'], ...content,
    ...(noted ? [['/ppt/notesMasters/notesMaster1.xml', 'application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml'], ['/ppt/theme/theme2.xml', 'application/vnd.openxmlformats-officedocument.theme+xml']] : [])];
  const notesMasterId = `rId${input.length + 2}`;
  add('[Content_Types].xml', XML + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>${parts.map(([name, type]) => `<Override PartName="${name}" ContentType="${type}"/>`).join('')}</Types>`);
  add('_rels/.rels', XML + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${R}/extended-properties" Target="docProps/app.xml"/></Relationships>`);
  add('docProps/core.xml', XML + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(title)}</dc:title><dc:creator>온바탕</dc:creator></cp:coreProperties>`);
  add('docProps/app.xml', XML + `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>온바탕</Application><Slides>${input.length}</Slides></Properties>`);
  add('ppt/presentation.xml', XML + `<p:presentation ${namespaces}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>${noted ? `<p:notesMasterIdLst><p:notesMasterId r:id="${notesMasterId}"/></p:notesMasterIdLst>` : ''}<p:sldIdLst>${slideIds.join('')}</p:sldIdLst><p:sldSz cx="${slideSize.width}" cy="${slideSize.height}"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle/>${sectionList(topics)}</p:presentation>`);
  add('ppt/_rels/presentation.xml.rels', rels([['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'], ...input.map((_, i) => [`rId${i + 2}`, 'slide', `slides/slide${i + 1}.xml`]), ...(noted ? [[notesMasterId, 'notesMaster', 'notesMasters/notesMaster1.xml']] : [])]));
  const colorMap = '<p:clrMap accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" bg1="lt1" bg2="lt2" folHlink="folHlink" hlink="hlink" tx1="dk1" tx2="dk2"/>';
  add('ppt/slideMasters/slideMaster1.xml', XML + `<p:sldMaster ${namespaces}><p:cSld><p:spTree>${group}</p:spTree></p:cSld>${colorMap}<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`);
  add('ppt/slideMasters/_rels/slideMaster1.xml.rels', rels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'theme', '../theme/theme1.xml']]));
  add('ppt/slideLayouts/slideLayout1.xml', XML + `<p:sldLayout ${namespaces} type="blank" preserve="1"><p:cSld name="빈 슬라이드"><p:spTree>${group}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`);
  add('ppt/slideLayouts/_rels/slideLayout1.xml.rels', rels([['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']]));
  const colors = {dk1:'000000',lt1:'FFFFFF',dk2:'1D2433',lt2:'FFFDF5',accent1:'1C7ED6',accent2:'2F9E44',accent3:'FFD43B',accent4:'E03131',accent5:'7048E8',accent6:'F76707',hlink:'0563C1',folHlink:'954F72'};
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  const theme = XML + `<a:theme xmlns:a="${A}" name="온바탕"><a:themeElements><a:clrScheme name="온바탕">${Object.entries(colors).map(([key, value]) => `<a:${key}><a:srgbClr val="${value}"/></a:${key}>`).join('')}</a:clrScheme><a:fontScheme name="온바탕"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface="맑은 고딕"/><a:cs typeface="Arial"/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface="맑은 고딕"/><a:cs typeface="Arial"/></a:minorFont></a:fontScheme><a:fmtScheme name="온바탕"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${[6350,12700,19050].map(width => `<a:ln w="${width}" cap="flat" cmpd="sng" algn="ctr">${fill}<a:prstDash val="solid"/><a:miter lim="800000"/></a:ln>`).join('')}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  add('ppt/theme/theme1.xml', theme);
  if (noted) {
    add('ppt/theme/theme2.xml', theme);
    add('ppt/notesMasters/notesMaster1.xml', XML + `<p:notesMaster ${namespaces}><p:cSld><p:spTree>${group}<p:sp>${NOTES_BODY}<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ko-KR"/></a:p></p:txBody></p:sp></p:spTree></p:cSld>${colorMap}</p:notesMaster>`);
    add('ppt/notesMasters/_rels/notesMaster1.xml.rels', rels([['rId1', 'theme', '../theme/theme2.xml']]));
  }
  abort(signal); const bytes = zipStore(files); abort(signal);
  if (bytes.length > PPTX_MAX_BYTES) fail('PPTX_SIZE_LIMIT', 'PPTX 파일이 128MB를 넘어요.');
  return {blob: new Blob([bytes], {type: PPTX_MIME}), bytes, mimeType: PPTX_MIME, ext: 'pptx', slideCount: input.length, warnings, size: {width: slideSize.width, height: slideSize.height, unit: 'emu'}};
}
