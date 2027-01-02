// 누르면 가는 곳(go): 조각 하나를 누르면 다른 장이나 주소로 간다. 화면을 모르는 순수한 함수들이다.
// 저장하는 모양은 글 하나다.
//   '#next' · '#prev' · '#first' · '#last' · '#back'(방금 보던 장) · '#<장의 이름표>'
//   'https://…' · 'http://…' · 'mailto:…' · 'tel:…'  (그 밖의 것, 특히 javascript: · data: · file: 은 받지 않는다)
import { isId } from './document.js';

/** 장을 가리키는 낱말. */
export const GO_WORDS = Object.freeze([
  { id: 'next', name: '다음 장' },
  { id: 'prev', name: '이전 장' },
  { id: 'first', name: '첫 장' },
  { id: 'last', name: '마지막 장' },
  { id: 'back', name: '방금 보던 장' },
]);
const words = GO_WORDS.map((w) => w.id);
export const GO_LIMIT = 2000;
// 스스로 눌리는 것(영상 · 웹사이트 상자)과 연결선에는 두지 않는다.
export const canGo = (item) => !!item && !['link', 'yt', 'web'].includes(item.t);

/** 저장해도 되는 값만 남긴다. 아니면 ''. */
export function cleanGo(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  if (!s || s.length > GO_LIMIT || /[\u0000-\u001f\u007f\s<>"'`\\]/.test(s)) return '';
  if (s[0] === '#') { const id = s.slice(1); return words.includes(id) || isId(id) ? s : ''; }
  if (/^mailto:/i.test(s)) return /^mailto:[^@?&]+@[^@?&]+\.[^@?&]+$/i.test(s) ? s : '';
  if (/^tel:/i.test(s)) return /^tel:\+?[0-9*#().-]{2,30}$/i.test(s) ? s : '';
  try {
    const url = new URL(s);
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname && !url.username && !url.password && url.href.length <= GO_LIMIT ? url.href : '';
  } catch { return ''; }
}
/** 사람이 적은 주소를 다듬는다: 'naver.com' → 'https://naver.com/', 메일 주소 → mailto:, 전화번호 → tel:. 알아볼 수 없으면 ''. */
export function typedGo(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (/^(https?|mailto|tel):/i.test(s)) return cleanGo(/^tel:/i.test(s) ? s.replace(/\s+/g, '') : encodeSpaces(s));
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(s)) return '';                                     // 모르는 종류의 주소(javascript: 등)
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(s)) return cleanGo(`mailto:${s}`);
  const ip = /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split('.').every((n) => +n < 256), day = /^(19|20)\d\d[-./]\s*\d{1,2}[-./]\s*\d{1,2}\.?$/.test(s);      // 숫자로 된 주소와 날짜는 전화번호가 아니다
  if (day) return '';
  if (!ip && /^\+?[\d\s().-]{7,20}$/.test(s) && s.replace(/\D/g, '').length >= 7) return cleanGo(`tel:${s.replace(/\s+/g, '')}`);
  const host = s.split(/[/?#]/)[0];
  return /^[^\s.]+(\.[^\s.]+)+(:\d+)?$/.test(host) || /^localhost(:\d+)?$/.test(host) ? cleanGo(encodeSpaces(`https://${s}`)) : '';
}
const encodeSpaces = (s) => s.replace(/\s/g, '%20').replace(/["'<>`\\]/g, (c) => encodeURIComponent(c).replace("'", '%27'));
/** 장으로 가는 것인가. */
export const goesToPage = (go) => typeof go === 'string' && go[0] === '#';
/**
 * 장으로 가는 go 가 가리키는 차례(0부터). 갈 수 없으면 -1.
 * ids: 지금 보여 주는 장들의 이름표(숨긴 장은 뺀 것) · at: 지금 장 · back: 방금 보던 장의 차례(없으면 -1)
 */
export function goIndex(go, ids, at, back = -1) {
  if (!goesToPage(go) || !ids.length) return -1;
  const id = go.slice(1), last = ids.length - 1;
  const to = id === 'next' ? at + 1 : id === 'prev' ? at - 1 : id === 'first' ? 0 : id === 'last' ? last : id === 'back' ? back : ids.indexOf(id);
  return Number.isInteger(to) && to >= 0 && to <= last ? to : -1;
}
/** 화면에 보일 이름. pages: [{ id, name }] (장의 이름표와 '3. 제목' 같은 이름) */
export function goName(go, pages = []) {
  if (!go) return '';
  if (goesToPage(go)) return GO_WORDS.find((w) => w.id === go.slice(1))?.name || pages.find((p) => p.id === go.slice(1))?.name || '지워진 장';
  if (/^(mailto|tel):/i.test(go)) return go.replace(/^[a-z]+:/i, '');
  try { const u = new URL(go); return decodeURI(u.host + (u.pathname === '/' ? '' : u.pathname)); } catch { return go; }
}
/**
 * 장들을 복사해 이름표가 바뀌었을 때, 그 장들끼리 잇던 것을 새 이름표로 고친다. ids: Map(옛 이름표 → 새 이름표).
 * only: 다른 자료로 옮길 때. 함께 옮기지 않은 장을 가리키던 링크는 뺀다.
 */
export function moveGo(items, ids, { only = false } = {}) {
  const at = (it) => (goesToPage(it?.go) && !words.includes(it.go.slice(1)) ? it.go.slice(1) : ''), touch = (it) => { const id = at(it); return !!id && (only || ids.has(id)); };
  if (!items.some(touch)) return items;
  return items.map((it) => { if (!touch(it)) return it; const { go, ...rest } = it, id = ids.get(go.slice(1)); return id ? { ...rest, go: `#${id}` } : rest; });
}
/**
 * 그림으로 구운 장(HTML 수업, PDF) 위에 얹을 링크의 자리들을 정리한다: [{ x, y, w, h(장의 %, x와 y 는 가운데), rot, go, label }].
 */
export function cleanGoSpots(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, 200).flatMap((row) => {
    const go = cleanGo(row?.go);
    if (!go || !['x', 'y', 'w', 'h', 'rot'].every((key) => Number.isFinite(row[key])) || Math.abs(row.x) > 550 || Math.abs(row.y) > 550 || row.w <= 0 || row.h <= 0 || row.w > 1500 || row.h > 1500 || Math.abs(row.rot) > 360) return [];
    return [{ x: row.x, y: row.y, w: row.w, h: row.h, rot: row.rot, go, label: typeof row.label === 'string' ? row.label.slice(0, 60) : '' }];
  });
}
