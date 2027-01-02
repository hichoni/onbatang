// 표 조각(t:'table'): 줄 × 칸의 글과 꾸밈. 저장하는 모양의 정리 · 줄과 칸의 셈 · 그리기 · 다른 프로그램에서 복사한 표 읽기.
// 화면을 모르는 셈은 모두 받은 표를 그대로 두고 새 표를 돌려준다. 할 수 없는 일이면 null.
//
//   { cols:[수], rows:[수], cells:[칸], hr?, hc?, hbg? } + 조각의 자리와 글 꾸밈(size · font · color · align · valign · line · lc: model.js)
//   - cols · rows: 비율(그릴 때 합으로 나눈다). 줄 높이는 "적어도 이만큼"이라 글이 많으면 그 줄이 자란다.
//   - cells: 줄 차례로 늘어놓은 한 줄 배열(길이 = 줄 × 칸). 합친 칸은 왼쪽 위 칸에 cs(가로) · rs(세로)를 적고, 가려진 칸은 {} 로 둔다.
//   - 칸: { text, runs, cs, rs, bgc, color, bold, italic, under, align, valign, z, bt, br, bb, bl }. 표 전체와 같은 값은 적지 않는다.
//     z: 글자 크기의 배율 · bt br bb bl: 위 오른쪽 아래 왼쪽 선 굵기의 배율(0 이면 선 없음). 칸에는 절대 크기를 적지 않는다
//     (표를 통째로 키우거나 장을 당길 때 표 전체의 size · line 만 바꾸면 되게).
//   - hr: 첫 줄이 제목 · hc: 첫 칸이 제목 · hbg: 제목의 바탕색
import { el } from './dom.js';
import { cleanRuns, runPieces, shiftRuns } from './runs.js';

export const TABLE_LIMITS = Object.freeze({ rows: 60, cols: 20, cells: 600, text: 1000, total: 20000 });
export const TABLE_SIZE = Object.freeze({ min: 0.5, max: 30, base: 2.2 });
export const TABLE_LINE = Object.freeze({ min: 0, max: 2, base: 0.15 });
export const TABLE_LEADING = 1.35;        // 줄 간격(editor.css 의 .fi-table 과 같다)
export const TABLE_HEAD = '#e9eef6';
const Z = [0.5, 3], SPAN = [0.01, 10000];
const ALIGNS = ['l', 'c', 'r'], VALIGNS = ['top', 'middle', 'bottom'], EDGES = ['bt', 'br', 'bb', 'bl'];

const hex = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : '');
const round = (v, digits = 1000) => Math.round(v * digits) / digits;
const within = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v));
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** 칸에 담을 글: 줄바꿈은 하나로, 보이지 않는 조종 글자는 뺀다. 띄어쓰기는 그대로(문서에서 "성    명"처럼 쓴다). */
export const cellText = (v) => {
  const s = String(v ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').slice(0, TABLE_LIMITS.text);
  const last = s.charCodeAt(s.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? s.slice(0, -1) : s;
};

/** 저장된 표를 그대로 받을 수 있는지: 받을 수 없으면 까닭(글), 받을 수 있으면 ''. 넘치는 자료를 잘라서 열지 않으려고 먼저 본다. */
export function tableProblem(raw) {
  const { cols, rows, cells } = raw || {};
  if (![cols, rows, cells].every(Array.isArray) || !cols.length || !rows.length) return 'shape';
  if (rows.length > TABLE_LIMITS.rows || cols.length > TABLE_LIMITS.cols || rows.length * cols.length > TABLE_LIMITS.cells || cells.length > rows.length * cols.length) return 'cells';
  let total = 0;
  for (const c of cells) {
    const n = typeof c?.text === 'string' ? c.text.length : 0;
    if (n > TABLE_LIMITS.text) return 'text';
    total += n;
  }
  return total > TABLE_LIMITS.total ? 'text' : '';
}

/** 칸 하나를 정리한다. base: 그 칸이 물려받는 값 { color, align, valign, head } */
function cleanCell(raw, base) {
  const c = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, out = {};
  const text = cellText(c.text);
  if (text) out.text = text;
  if (hex(c.bgc)) out.bgc = hex(c.bgc);
  if (hex(c.color) && hex(c.color) !== base.color) out.color = hex(c.color);
  // 제목 칸에 일부러 준 굵게는 적어 둔다: "첫 줄이 제목"을 껐을 때 사라지지 않게
  if (c.bold === true || (c.bold === false && base.head)) out.bold = c.bold;
  if (c.italic === true) out.italic = true;
  if (c.under === true) out.under = true;
  if (ALIGNS.includes(c.align) && c.align !== base.align) out.align = c.align;
  if (VALIGNS.includes(c.valign) && c.valign !== base.valign) out.valign = c.valign;
  if (Number.isFinite(c.z)) { const z = round(within(c.z, Z)); if (z !== 1) out.z = z; }
  // 명단의 이름을 넣는 칸(app/roster.js): 이름을 넣기 전의 글자 배수를 적어 둔다. 다음에 다시 넣을 때 그 칸을 그 크기로 쓴다.
  if (Number.isFinite(c.seat)) out.seat = round(within(c.seat, Z));
  if (text && c.who === true) out.who = true;      // 명단에서 넣은 글이 든 칸(document.js nameTexts). 글을 지우면 풀린다
  for (const k of EDGES) if (Number.isFinite(c[k])) { const v = round(within(c[k], [0, 10]), 100); if (v !== 1) out[k] = v; }
  if (text && Array.isArray(c.runs) && c.runs.length) {
    const runs = cleanRuns(text, c.runs, { bold: out.bold ?? base.head, italic: out.italic, under: out.under, color: out.color || base.color });
    if (runs.length) out.runs = runs;
  }
  return out;
}
/** 표의 줄 · 칸 · 내용을 정리한다: { cols, rows, cells, hr?, hc?, hbg? }. 표로 볼 수 없거나 한도를 넘으면 null. 두 번 정리해도 같다. */
export function cleanTable(raw) {
  const it = raw && typeof raw === 'object' ? raw : {};
  if (tableProblem(it)) return null;
  const track = (list) => list.map((v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? round(within(Number(v), SPAN), 10000) : 1));
  const cols = track(it.cols), rows = track(it.rows), C = cols.length, R = rows.length;
  const hr = it.hr === true, hc = it.hc === true;
  const color = hex(it.color) || '#1d2433', align = ALIGNS.includes(it.align) ? it.align : 'c', valign = VALIGNS.includes(it.valign) ? it.valign : 'middle';
  const cells = new Array(R * C).fill(null), taken = new Array(R * C).fill(false);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const at = r * C + c;
    if (taken[at]) { cells[at] = {}; continue; }
    const src = it.cells[at], cell = cleanCell(src, { color, align, valign, head: (hr && r === 0) || (hc && c === 0) });
    // 합친 칸: 표 밖으로 나가거나 먼저 합친 칸과 겹치면 들어가는 만큼만
    const want = (v, room) => Math.min(room, Math.max(1, Math.floor(Number(v)) || 1));
    let cs = want(src?.cs, C - c), rs = want(src?.rs, R - r);
    for (let k = 1; k < cs; k++) if (taken[at + k]) { cs = k; break; }
    rows: for (let k = 1; k < rs; k++) for (let n = 0; n < cs; n++) if (taken[at + k * C + n]) { rs = k; break rows; }
    for (let k = 0; k < rs; k++) for (let n = 0; n < cs; n++) taken[at + k * C + n] = true;
    if (cs > 1) cell.cs = cs;
    if (rs > 1) cell.rs = rs;
    cells[at] = cell;
  }
  return { cols, rows, cells, ...(hr ? { hr } : {}), ...(hc ? { hc } : {}), ...(hex(it.hbg) && hex(it.hbg) !== TABLE_HEAD ? { hbg: hex(it.hbg) } : {}) };
}

// ---------- 칸 찾기 ----------
export const tableDims = (t) => ({ R: t.rows.length, C: t.cols.length });
/** 자리마다 그 자리를 덮는 칸(왼쪽 위)의 번호. */
export function tableOwners(t) {
  const { R, C } = tableDims(t), out = new Array(R * C).fill(-1);
  t.cells.forEach((cell, at) => {
    if (out[at] >= 0) return;
    for (let k = 0; k < (cell.rs || 1); k++) for (let n = 0; n < (cell.cs || 1); n++) out[at + k * C + n] = at;
  });
  return out;
}
/** (r, c) 자리를 덮는 칸: { r, c, rs, cs, cell }. 표 밖이면 null. */
export function cellAt(t, r, c) {
  const { R, C } = tableDims(t);
  if (!(r >= 0 && c >= 0 && r < R && c < C)) return null;
  const at = tableOwners(t)[r * C + c], cell = t.cells[at];
  return { r: Math.floor(at / C), c: at % C, rs: cell.rs || 1, cs: cell.cs || 1, cell };
}
/** 두 자리를 모서리로 하는 네모. 걸친 합친 칸이 모두 들어오게 넓힌다. { r1, c1, r2, c2 } */
export function tableRange(t, a, b = a) {
  const { R, C } = tableDims(t), owners = tableOwners(t), fit = (v, n) => Math.min(n - 1, Math.max(0, v));
  let r1 = fit(Math.min(a.r, b.r), R), r2 = fit(Math.max(a.r, b.r), R), c1 = fit(Math.min(a.c, b.c), C), c2 = fit(Math.max(a.c, b.c), C);
  for (let grew = true; grew;) {
    grew = false;
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) {
      const at = owners[r * C + c], cell = t.cells[at], R1 = Math.floor(at / C), C1 = at % C, R2 = R1 + (cell.rs || 1) - 1, C2 = C1 + (cell.cs || 1) - 1;
      if (R1 < r1 || C1 < c1 || R2 > r2 || C2 > c2) { r1 = Math.min(r1, R1); c1 = Math.min(c1, C1); r2 = Math.max(r2, R2); c2 = Math.max(c2, C2); grew = true; }
    }
  }
  return { r1, c1, r2, c2 };
}
export const wholeTable = (t) => ({ r1: 0, c1: 0, r2: t.rows.length - 1, c2: t.cols.length - 1 });
/** 네모 안의 (가려지지 않은) 칸 번호들. 줄 차례. */
export function rangeCells(t, { r1, c1, r2, c2 }) {
  const C = t.cols.length, owners = tableOwners(t), out = [];
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (owners[r * C + c] === r * C + c) out.push(r * C + c);
  return out;
}
/** 다음(dir 1) · 앞(-1) 칸. 끝이면 null. */
export function nextCell(t, r, c, dir = 1) {
  const C = t.cols.length, list = rangeCells(t, wholeTable(t)), here = cellAt(t, r, c), at = list.indexOf(here.r * C + here.c) + dir;
  return at >= 0 && at < list.length ? { r: Math.floor(list[at] / C), c: list[at] % C } : null;
}
export const isHeadCell = (t, r, c) => (t.hr === true && r === 0) || (t.hc === true && c === 0);
/** 표에 쓴 글을 줄마다(칸은 빈칸 하나로) 이은 것: 찾기 · 요약에 쓴다. */
export const tableTexts = (t) => (Array.isArray(t?.cells) ? t.cells : []).map((c) => c?.text || '').filter(Boolean);
export function tableSummary(t) {
  const { R, C } = tableDims(t), first = tableTexts(t).slice(0, 4).join(', ').replace(/\s+/g, ' ');
  return `표 ${R}줄 ${C}칸${first ? `: ${first.length > 60 ? `${first.slice(0, 60)}…` : first}` : ''}`;
}

// ---------- 바꾸기 ----------
const fits = (R, C) => R >= 1 && C >= 1 && R <= TABLE_LIMITS.rows && C <= TABLE_LIMITS.cols && R * C <= TABLE_LIMITS.cells;
const copy = (t) => ({ ...t, cols: t.cols.slice(), rows: t.rows.slice(), cells: t.cells.map((c) => ({ ...c })) });
// 새 줄 · 칸이 물려받는 꾸밈(글 · 합치기 · 부분 서식은 빼고)
const lookOf = ({ text, runs, cs, rs, who, ...look } = {}) => look;

// ---------- 선의 격자 ----------
// 줄과 칸을 넣고 지울 때는 선을 칸이 아니라 자리로 다룬다: 모든 선을 격자로 읽어 옮긴 뒤 다시 칸에 적는다.
// H[b][c]: 줄 b 의 위(b = R 이면 표의 맨 아래) 가로선 · V[r][b]: 칸 b 의 왼쪽(b = C 이면 표의 오른쪽 끝) 세로선. 합친 칸 속이라 선이 없는 자리는 null.
function readLines(t) {
  const { R, C } = tableDims(t), owners = tableOwners(t), at = (r, c) => t.cells[owners[r * C + c]];
  const H = Array.from({ length: R + 1 }, (_, b) => t.cols.map((_v, c) => (b === R ? at(R - 1, c).bb ?? 1 : b && owners[(b - 1) * C + c] === owners[b * C + c] ? null : at(b, c).bt ?? 1)));
  const V = t.rows.map((_, r) => Array.from({ length: C + 1 }, (_v, b) => (b === C ? at(r, C - 1).br ?? 1 : b && owners[r * C + b - 1] === owners[r * C + b] ? null : at(r, b).bl ?? 1)));
  return { H, V };
}
function writeLines(t, { H, V }) {
  const { R, C } = tableDims(t), owners = tableOwners(t);
  const cells = t.cells.map((cell, i) => {
    if (owners[i] !== i) return {};
    const { bt, bb, bl, br, ...rest } = cell, r = Math.floor(i / C), c = i % C;
    const set = (key, v) => { if ((v ?? 1) !== 1) rest[key] = v; };
    set('bt', H[r][c]); set('bl', V[r][c]);
    if (r + (cell.rs || 1) === R) set('bb', H[R][c]);
    if (c + (cell.cs || 1) === C) set('br', V[r][C]);
    return rest;
  });
  return { ...t, cells };
}
const known = (list) => list.filter((v) => v !== null && v !== undefined);
// 가장 많은 값(같으면 가는 쪽). 없으면 undefined.
const usual = (list) => { const n = new Map(); for (const v of known(list)) n.set(v, (n.get(v) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0]; };
// 선이 하나도 없는 줄인지(표 위에 얹은 선 없는 제목 줄). 안쪽 선만 있는 표의 가장자리 줄은 아니다.
function bareRow({ H, V }, r) {
  const R = V.length, open = (list) => list[0] === 0 && list.at(-1) === 0;
  if (known(V[r]).some(Boolean) || (r === 0 && known(H[0]).some(Boolean)) || (r === R - 1 && known(H[R]).some(Boolean))) return false;
  return ![V[r - 1], V[r + 1]].some((near) => near && open(near) && (near.length === 2 || known(near.slice(1, -1)).some(Boolean)));
}
// 줄 from 을 따라 새로 생기는 가로선(칸 c 의 자리)
function newLine({ H, V }, from, c) {
  const R = V.length;
  if (bareRow({ H, V }, from)) return 0;
  if (R === 1) { const top = H[0][c], side = V[0][0], mid = usual(V[0].slice(1, -1)); return mid === undefined || (top && !side) ? top : mid; }      // 줄이 하나뿐이면 세로선을 보고 짐작한다
  const mine = usual(H.slice(1, R).map((line) => line[c])) ?? usual(H.slice(1, R).flat()) ?? 1;
  const near = known([from > 0 ? H[from][c] : null, from < R - 1 ? H[from + 1][c] : null]);
  return near.includes(mine) || near.length < 2 ? mine : near[0];
}
// 줄과 칸을 바꾼 표(칸을 줄처럼 다룰 때 쓴다)
function flip(t) {
  const { R, C } = tableDims(t), cells = [];
  for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) {
    const { cs, rs, bt, bb, bl, br, ...rest } = t.cells[r * C + c];
    for (const [k, v] of Object.entries({ cs: rs, rs: cs, bt: bl, bl: bt, bb: br, br: bb })) if (v !== undefined) rest[k] = v;
    cells.push(rest);
  }
  return { ...t, rows: t.cols, cols: t.rows, hr: t.hc, hc: t.hr, cells };
}
function addTracks(t, at, n, from) {
  const { C } = tableDims(t), owners = tableOwners(t), lines = readLines(t), { H, V } = lines, next = copy(t), made = [];
  const through = (c) => at > 0 && at < t.rows.length && owners[(at - 1) * C + c] === owners[at * C + c];        // 합친 칸을 가로지른다: 그 칸이 길어진다
  for (let k = 0; k < n; k++) for (let c = 0; c < C; c++) {
    const src = owners[from * C + c], look = through(c) ? {} : lookOf(t.cells[src]);
    if (c !== src % C) delete look.seat;      // 합친 자리 아래에 생긴 칸은 첫 칸만 자리다
    // 제목 칸에 준 굵게는 제목이 아닌 새 칸에 따라오지 않는다
    if (look.bold && isHeadCell(t, Math.floor(src / C), src % C) && !isHeadCell(t, at + k, c)) delete look.bold;
    made.push(look);
  }
  for (const own of new Set(owners)) { const r = Math.floor(own / C), rs = next.cells[own].rs || 1; if (r < at && r + rs > at) next.cells[own].rs = rs + n; }
  next.rows.splice(at, 0, ...new Array(n).fill(t.rows[from]));
  next.cells.splice(at * C, 0, ...made);
  // 세로선: from 의 것. 합친 칸이라 없으면 가장 가까운 줄의 것
  const bare = bareRow(lines, from), order = V.map((_, r) => r).sort((a, b) => Math.abs(a - from) - Math.abs(b - from));
  const side = V[from].map((v, b) => v ?? (bare ? 0 : V[order.find((r) => V[r][b] !== null)]?.[b] ?? usual(V.map((line) => line.slice(1, -1)).flat()) ?? V[from][0]));
  // 가로선: at 의 선은 새 줄의 위나 아래 한쪽에 남고, 나머지는 새로 생긴다
  const extra = t.cols.map((_, c) => (through(c) ? null : newLine(lines, from, c))), more = Array.from({ length: n }, () => extra);
  const first = at === 0 || from >= at || (at === 1 && from === 0 && at < t.rows.length && !bare);          // 제목 줄 아래의 굵은 선은 제목 줄에 붙어 있는다
  return writeLines(next, { H: [...H.slice(0, at), ...(first ? [H[at], ...more] : [...more, H[at]]), ...H.slice(at + 1)], V: [...V.slice(0, at), ...Array.from({ length: n }, () => side), ...V.slice(at)] });
}
// 줄을 지운다. 합친 칸은 남는 자리가 있으면 그 처음 자리로 내용을 옮긴다. 모두 지우게 되면 null.
function dropTracks(t, r1, r2) {
  const { R, C } = tableDims(t), owners = tableOwners(t), lines = readLines(t), { H, V } = lines, rows = t.rows.map((_, r) => r).filter((r) => r < r1 || r > r2);
  if (!rows.length) return null;
  const seen = new Set(), cells = [];
  for (const r of rows) for (let c = 0; c < C; c++) {
    const own = owners[r * C + c], r0 = Math.floor(own / C);
    if (seen.has(own)) { cells.push({}); continue; }
    seen.add(own);
    const { rs: was = 1, ...cell } = t.cells[own], rs = rows.filter((k) => k >= r0 && k < r0 + was).length;
    cells.push(rs > 1 ? { ...cell, rs } : cell);
  }
  // 새 가장자리는 예전 가장자리의 선을 물려받는다. 지운 것이 선 없는 제목 줄이면 그 아래에 있던 선이 남는다.
  const [top, end] = [rows[0], rows.at(-1)], edge = (gone, near, outer) => t.cols.map((_, c) => (gone ? near[c] ?? outer[c] : outer[c]));
  const level = rows.map((r) => H[r].map((v, c) => v ?? (r > 0 && rows.includes(r - 1) ? null : H[Math.floor(owners[r * C + c] / C)][c])));
  if (top > 0) level[0] = edge(bareRow(lines, 0), H[top], H[0]);
  return writeLines({ ...t, rows: rows.map((r) => t.rows[r]), cells }, { H: [...level, end < R - 1 ? edge(bareRow(lines, R - 1), H[end + 1], H[R]) : H[R]], V: rows.map((r) => V[r]) });
}
const tallBy = (t, next) => next && { ...next, h: t.h * sum(next.rows) / sum(t.rows) };

/** 줄을 at 앞에 n 개 넣는다. from: 높이와 꾸밈을 따를 줄. 표의 높이도 그만큼 는다(나머지 줄은 그대로). */
export const insertRows = (t, at, n = 1, from = Math.min(t.rows.length - 1, at)) => (fits(t.rows.length + n, t.cols.length) ? tallBy(t, addTracks(t, at, n, from)) : null);
/** 칸(세로 줄)을 at 앞에 n 개 넣는다. 표의 너비는 그대로 두고 나눠 가진다. */
export function insertCols(t, at, n = 1, from = Math.min(t.cols.length - 1, at)) {
  if (!fits(t.rows.length, t.cols.length + n)) return null;
  const next = flip(addTracks(flip(t), at, n, from)), C = next.cols.length;
  // 이름 칸이 한 줄에 하나뿐인 표(명렬표)에서 옆에 더한 칸은 비고 칸이다. 자리표처럼 나란한 것만 자리를 잇는다.
  t.rows.forEach((_, r) => { if (t.cells.slice(r * t.cols.length, (r + 1) * t.cols.length).filter((c) => c.seat).length < 2) for (let k = 0; k < n; k++) delete next.cells[r * C + at + k].seat; });
  return next;
}
/** 줄 r1 ~ r2 를 지운다. 모두 지우게 되면 null. */
export const deleteRows = (t, r1, r2 = r1) => tallBy(t, dropTracks(t, r1, r2));
export const deleteCols = (t, c1, c2 = c1) => { const made = dropTracks(flip(t), c1, c2); return made && flip(made); };

/** 고른 칸을 하나로 합친다. 글은 줄을 바꿔 모은다. 칸이 하나뿐이거나 글이 한 칸의 한도를 넘으면 null. */
export function mergeCells(t, range) {
  const { r1, c1, r2, c2 } = tableRange(t, { r: range.r1, c: range.c1 }, { r: range.r2, c: range.c2 }), C = t.cols.length;
  const list = rangeCells(t, { r1, c1, r2, c2 });
  if (list.length < 2) return null;
  const parts = list.map((at) => t.cells[at]).filter((c) => c.text), text = parts.map((c) => c.text).join('\n');
  if (text.length > TABLE_LIMITS.text) return null;
  const next = copy(t), first = { ...lookOf(t.cells[list[0]]), ...(text ? { text } : {}), ...(parts.some((c) => c.who || c.seat) ? { who: true } : {}) };
  let at = 0;
  const runs = parts.flatMap((c) => { const made = (c.runs || []).map((r) => ({ ...r, s: r.s + at, e: r.e + at })); at += c.text.length + 1; return made; });
  if (runs.length) first.runs = runs;
  // 바깥 선은 그 변에 있던 칸의 것을 따른다
  const last = t.cells[tableOwners(t)[r2 * C + c2]];
  for (const k of ['br', 'bb']) { if (last[k] === undefined) delete first[k]; else first[k] = last[k]; }
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) next.cells[r * C + c] = {};
  if (c2 > c1) first.cs = c2 - c1 + 1;
  if (r2 > r1) first.rs = r2 - r1 + 1;
  next.cells[r1 * C + c1] = first;
  return next;
}
/** 고른 네모 안의 합친 칸을 모두 나눈다(글은 왼쪽 위 칸에, 꾸밈은 모두에). 합친 칸이 없으면 null. */
export function splitCells(t, range) {
  const C = t.cols.length, list = rangeCells(t, range).filter((at) => (t.cells[at].cs || 1) * (t.cells[at].rs || 1) > 1);
  if (!list.length) return null;
  const next = copy(t);
  for (const at of list) {
    const { cs = 1, rs = 1, ...cell } = t.cells[at], look = lookOf(cell);
    for (let r = 0; r < rs; r++) for (let c = 0; c < cs; c++) next.cells[at + r * C + c] = r || c ? { ...look } : cell;
  }
  return next;
}
/** 고른 칸마다 값을 바꾼다. patch: 넣을 값(undefined 면 지운다) 또는 (칸, r, c) → 그런 값. */
export function patchCells(t, range, patch) {
  const next = copy(t), C = t.cols.length;
  for (const at of rangeCells(t, range)) {
    const add = typeof patch === 'function' ? patch(t.cells[at], Math.floor(at / C), at % C) : patch;
    for (const [k, v] of Object.entries(add || {})) if (v === undefined) delete next.cells[at][k]; else next.cells[at][k] = v;
  }
  return next;
}
/** 한 칸의 글을 바꾼다(부분 서식은 바뀐 곳에 맞춰 옮긴다). */
export function setCellText(t, r, c, raw) {
  const own = cellAt(t, r, c), next = { ...t, cells: t.cells.slice() }, text = cellText(raw), { text: before = '', runs, ...rest } = own.cell;
  const moved = runs?.length ? shiftRuns(before, text, runs, { ...rest, color: rest.color || t.color, bold: rest.bold ?? isHeadCell(t, own.r, own.c) }) : [];
  next.cells[own.r * t.cols.length + own.c] = { ...rest, ...(text ? { text } : {}), ...(moved.length ? { runs: moved } : {}) };
  return next;
}
export const tableLength = (t) => t.cells.reduce((n, c) => n + (c.text?.length || 0), 0);

/** 네모(없으면 표 전체)의 지금 꾸밈: 모두 같으면 그 값, 다르면 undefined. { color, bgc, bold, italic, under, align, valign, size } */
export function rangeLook(t, range = null) {
  const C = t.cols.length, looks = rangeCells(t, range || wholeTable(t)).map((at) => { const { z, ...look } = cellLook(t, Math.floor(at / C), at % C, t.cells[at]); return { ...look, size: round(z * t.size) }; });
  return Object.fromEntries(Object.keys(looks[0]).map((k) => [k, looks.every((l) => l[k] === looks[0][k]) ? looks[0][k] : undefined]));
}
/** 네모(없으면 표 전체)의 꾸밈을 바꾼다. patch: { color, bgc, bold, italic, under, align, valign, size }. 표 전체의 색 · 정렬 · 크기는 표에 적고 칸마다의 것은 지운다. */
export function styleTable(t, range, patch) {
  let next = { ...t };
  for (const [k, v] of Object.entries(patch)) {
    if (!range && k === 'size') next.size = v;
    else if (!range && ['color', 'align', 'valign'].includes(k)) { next[k] = v; next = patchCells(next, wholeTable(next), { [k]: undefined }); }
    else if (k === 'size') next = patchCells(next, range, (c) => ({ z: v / t.size, ...(c.seat ? { seat: v / t.size } : {}) }));      // 손으로 바꾼 크기는 이름을 다시 넣어도 지킨다
    else next = patchCells(next, range || wholeTable(next), { [k]: k === 'bgc' && !v ? undefined : v });
    // 칸 전체의 굵기 · 색을 바꾸면 그 서식의 부분 서식은 지운다
    const run = { bold: 'b', italic: 'i', under: 'u', color: 'c' }[k];
    if (run) next = patchCells(next, range || wholeTable(next), (c) => (c.runs ? { runs: c.runs.map(({ [run]: _, ...r }) => r).filter((r) => Object.keys(r).length > 2) } : null));
  }
  return next;
}

export const BORDER_KINDS = Object.freeze([['all', '모든 선'], ['outer', '바깥 선'], ['inner', '안쪽 선'], ['h', '가로선만'], ['none', '선 없음']]);
/**
 * 고른 네모의 선을 바꾼다. 맞닿은 두 칸 사이의 선은 오른쪽(아래) 칸의 bl(bt)에만 적는다. 표의 오른쪽 · 아래 끝만 br · bb 에 적는다.
 * k: 그릴 선의 굵기 배율.
 */
export function setBorders(t, range, kind, k = 1) {
  const { R, C } = tableDims(t), { r1, c1, r2, c2 } = range, next = copy(t), owners = tableOwners(t);
  const want = {
    all: { edge: 1, h: 1, v: 1 }, outer: { edge: 1, h: 0, v: 0 }, inner: { h: 1, v: 1 }, h: { top: 1, side: 0, h: 1, v: 0 }, none: { edge: 0, h: 0, v: 0 },
  }[kind];
  if (!want) return null;
  const line = (r, c, key, on) => {
    if (on === undefined || r < 0 || c < 0 || r >= R || c >= C) return;
    const own = owners[r * C + c], cell = next.cells[own], r0 = Math.floor(own / C), c0 = own % C;
    // 합친 칸은 그 칸의 그 변일 때만
    if ((key === 'bl' && c0 !== c) || (key === 'bt' && r0 !== r)) return;
    if (on && k === 1) delete cell[key]; else cell[key] = on ? k : 0;
  };
  const topOn = want.top ?? want.edge, sideOn = want.side ?? want.edge;
  for (let r = r1; r <= r2; r++) {
    line(r, c1, 'bl', sideOn);
    if (c2 === C - 1) line(r, c2, 'br', sideOn); else line(r, c2 + 1, 'bl', sideOn);
    for (let c = c1 + 1; c <= c2; c++) line(r, c, 'bl', want.v);
  }
  for (let c = c1; c <= c2; c++) {
    line(r1, c, 'bt', topOn);
    if (r2 === R - 1) line(r2, c, 'bb', topOn); else line(r2 + 1, c, 'bt', topOn);
    for (let r = r1 + 1; r <= r2; r++) line(r, c, 'bt', want.h);
  }
  return next;
}
/** 칸의 너비 경계(at 과 at-1 사이)를 표 너비의 share(0~1) 만큼 옮긴다. 양옆 두 칸의 합은 그대로다. */
export function dragCol(t, at, share, least = 0.02) {
  const total = sum(t.cols), a = t.cols[at - 1], b = t.cols[at], min = Math.min(least * total, a, b);
  const move = Math.min(b - min, Math.max(min - a, share * total)), cols = t.cols.slice();
  cols[at - 1] = a + move; cols[at] = b - move;
  return { ...t, cols };
}
/** 줄 at 의 높이를 장 높이의 dh(%) 만큼 바꾼다. 다른 줄은 그대로이고 표의 높이가 따라 바뀐다. */
export function dragRow(t, at, dh, least = 0.6) {
  const list = rowHeights(t);
  list[at] = Math.max(least, list[at] + dh);
  return withHeights(t, list);
}
/** 줄마다의 높이(장 높이의 %). */
export const rowHeights = (t) => { const total = sum(t.rows); return t.rows.map((v) => t.h * v / total); };
export const withHeights = (t, list) => ({ ...t, rows: list.map((v) => round(v, 10000)), h: sum(list) });
/** 고른 줄의 높이 · 칸의 너비를 고르게. */
export const evenRows = (t, r1, r2) => { const list = t.rows.slice(), v = sum(list.slice(r1, r2 + 1)) / (r2 - r1 + 1); return { ...t, rows: list.map((x, i) => (i >= r1 && i <= r2 ? v : x)) }; };
export const evenCols = (t, c1, c2) => { const list = t.cols.slice(), v = sum(list.slice(c1, c2 + 1)) / (c2 - c1 + 1); return { ...t, cols: list.map((x, i) => (i >= c1 && i <= c2 ? v : x)) }; };

// ---------- 다른 프로그램에서 복사한 표 ----------
/**
 * 줄마다의 칸 목록 → 표의 내용 { R, C, cells }. 칸: { text, cs?, rs?, bold?, align?, bgc? }.
 * 합친 칸이 차지한 자리는 건너뛰며 놓는다(HTML 표와 같은 규칙). over: 한도를 넘어 받을 수 없다.
 */
export function gridOf(rows) {
  const spots = new Map(), key = (r, c) => `${r}:${c}`;
  let C = 0, R = rows.length;
  if (R > TABLE_LIMITS.rows) return { over: true };
  for (let r = 0; r < rows.length; r++) {
    let c = 0;
    for (const raw of rows[r]) {
      while (spots.has(key(r, c))) c++;
      const cs = Math.max(1, Math.floor(Number(raw.cs)) || 1), rs = Math.min(R - r, Math.max(1, Math.floor(Number(raw.rs)) || 1));
      if (c + cs > TABLE_LIMITS.cols) {
        // 엑셀은 줄 끝에 빈 칸을 길게 붙이기도 한다: 글이 없으면 버리고, 있으면 받을 수 없다
        if (String(raw.text ?? '').trim()) return { over: true };
        break;
      }
      for (let k = 0; k < rs; k++) for (let n = 0; n < cs; n++) if (!spots.has(key(r + k, c + n))) spots.set(key(r + k, c + n), k || n ? {} : { ...raw, cs, rs });
      c += cs;
      C = Math.max(C, c);
    }
  }
  if (!R || !C) return null;
  if (R * C > TABLE_LIMITS.cells) return { over: true };
  const cells = [];
  let total = 0;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const cell = { ...(spots.get(key(r, c)) || {}) }, text = String(cell.text ?? '');
    if (text.length > TABLE_LIMITS.text) return { over: true };
    total += text.length;
    if (cell.cs === 1) delete cell.cs;
    if (cell.rs === 1) delete cell.rs;
    cells.push(cell);
  }
  return total > TABLE_LIMITS.total ? { over: true } : { R, C, cells };
}
// 목록의 머리표만 든 칸: 글머리와 글 사이를 탭으로 띄운 목록은 표가 아니다(숫자만 있는 칸은 번호가 붙은 명단일 수 있어 표로 본다)
const BULLET = /^\s*(?:[•◦▪■□○●◎·∙*\-–—▶▷►▸◆◇◈※☞✓✔★☆→❖\u2460-\u2473]|\(?(?:\d{1,3}|[\uac00-\ud7a3]|[a-zA-Z])[.)])?\s*$/;
/** 칸이 mark(탭이나 쉼표)로 나뉜 글 → 줄마다의 칸 글 [[글]]. 따옴표로 묶은 칸은 그 안의 줄바꿈과 mark 까지 한 칸으로 읽는다. 줄바꿈은 \n 이어야 한다. */
export function splitRows(text, mark = '\t') {
  const rows = [[]], whole = new RegExp(`^"(?:[^"]|"")*"(?:${mark}|\\n|$)`);
  let cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '' && whole.test(text.slice(i, i + 4000))) quoted = true;
    else if (ch === mark) { rows.at(-1).push(cell); cell = ''; }
    else if (ch === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else cell += ch;
  }
  rows.at(-1).push(cell);
  return rows;
}
/**
 * 탭으로 나뉜 글(엑셀 · 구글 시트) → gridOf 의 값. 따옴표로 묶은 여러 줄 칸도 읽는다.
 * 줄마다 칸 수가 같고 둘 이상이어야 표로 본다. 들여 쓴 글과 글머리 목록은 표가 아니다(null).
 */
export function gridFromText(value) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  if (!text.includes('\t')) return null;
  const rows = splitRows(text).map((row) => row.map((cell) => ({ text: cell })));
  if (rows[0].length < 2 || rows.some((row) => row.length !== rows[0].length) || rows.every((row) => BULLET.test(row[0].text))) return null;
  return gridOf(rows);
}
const cssColor = (v) => {
  const s = String(v || '').trim(), m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(s);
  if (hex(s)) return hex(s);
  if (!m || (m[4] !== undefined && parseFloat(m[4]) === 0)) return '';
  return `#${[1, 2, 3].map((i) => Math.min(255, Number(m[i])).toString(16).padStart(2, '0')).join('')}`;
};
// 칸 안의 글: 문단 · 줄바꿈 표시는 줄을 바꾸고, 소스에만 있는 줄바꿈과 겹친 띄어쓰기는 한 칸으로
function nodeText(node, indent = false) {
  let out = '';
  const line = () => { if (out && !out.endsWith('\n')) out += '\n'; };
  const walk = (n) => {
    if (n.nodeType === 3) { const s = n.data.replace(/[\t\n\r ]+/g, ' '); out += !out || out.endsWith('\n') || out.endsWith(' ') ? s.replace(/^ /, '') : s; return; }
    if (n.nodeType !== 1 || /^(STYLE|SCRIPT)$/.test(n.nodeName)) return;
    if (n.nodeName === 'BR') { out = `${out.endsWith(' ') ? out.slice(0, -1) : out}\n`; return; }
    const block = /^(P|DIV|LI|H[1-6]|TR)$/.test(n.nodeName);
    if (block) line();
    n.childNodes.forEach(walk);
    if (block) line(); else if (/^T[DH]$/.test(n.nodeName) && out && !/\s/.test(out.at(-1))) out += ' ';   // 표 안의 표: 칸 사이를 띄운다
  };
  node.childNodes.forEach(walk);
  // 온바탕에서 복사한 칸은 앞의 띄어쓰기까지 그대로. 다른 프로그램은 칸의 여백으로 &nbsp; 를 넣기도 해서 뺀다
  const text = out.replace(/^[ \n]+/, '').replace(/\u00a0/g, ' ').replace(/ +\n/g, '\n');
  return indent && text.trim() ? text.trimEnd() : text.trim();
}
// 표를 뺀 나머지에 글이 있는지(첫 글을 만나면 멈춘다: 긴 문서도 빠르게)
function hasText(node) {
  for (const n of node.childNodes) {
    if (n.nodeType === 3 ? /[^\s\u00a0]/.test(n.data) : n.nodeType === 1 && !/^(STYLE|SCRIPT)$/.test(n.nodeName) && hasText(n)) return true;
  }
  return false;
}
// 위의 합친 칸이 가리는 빈 줄은 두고(빼면 아래 줄이 밀린다), 아무것도 없는 빈 줄은 뺀다
function trimRows(rows) {
  let covered = 0;
  return rows.filter((row) => {
    const keep = row.length > 0 || covered > 0;
    covered = Math.max(covered - 1, ...row.map((cell) => (Number(cell.rs) || 1) - 1), 0);
    return keep;
  });
}
/**
 * 복사한 HTML 속의 첫 표 → gridOf 의 값. 표가 없으면 null. 문서 전체를 복사한 것(표 밖에도 글이 있다)이면 { mixed: true } 를 함께 돌려준다.
 * 글자 · 합치기 · 굵게 · 정렬 · 바탕색만 읽는다. 받은 HTML 을 화면에 넣지 않는다.
 */
export function gridFromHtml(html) {
  if (typeof DOMParser !== 'function' || !/<table[\s>]/i.test(html || '')) return null;
  const doc = new DOMParser().parseFromString(html, 'text/html'), table = doc.querySelector('table');
  if (!table) return null;
  const rows = [...table.rows].filter((tr) => tr.closest('table') === table).map((tr) => [...tr.cells].map((td) => {
    const bold = td.nodeName === 'TH' || /bold|[6-9]00/.test(td.style.fontWeight) || [...td.childNodes].some((n) => /^(B|STRONG)$/.test(n.nodeName));
    const align = { left: 'l', center: 'c', right: 'r' }[td.style.textAlign || td.getAttribute('align') || td.querySelector('p,div')?.style.textAlign || td.querySelector('p,div')?.getAttribute('align')];
    const bgc = cssColor(td.style.backgroundColor || td.getAttribute('bgcolor'));
    return { text: nodeText(td, table.hasAttribute('data-onbatang')), ...(td.hasAttribute('data-names') ? { who: true } : {}), cs: td.colSpan, rs: td.rowSpan, ...(bold ? { bold: true } : {}), ...(align ? { align } : {}), ...(bgc && bgc !== '#ffffff' ? { bgc } : {}) };
  }));
  let grid = gridOf(trimRows(rows));
  if (!grid) return grid;
  if (grid.over && rows.flat().length === 1) grid = { R: 1, C: 1, cells: [{}] };      // 긴 글을 담은 칸 하나: 글로 넣는다
  // 칸 너비를 적어 두었으면 그 비율을 따른다
  const widths = grid.over ? [] : [...table.querySelectorAll(':scope > colgroup > col, :scope > col')].flatMap((col) => new Array(Math.max(1, col.span || 1)).fill(parseFloat(col.getAttribute('width') || col.style.width) || 0));
  if (widths.length >= grid.C && widths.slice(0, grid.C).every((w) => w > 0)) grid.cols = widths.slice(0, grid.C);
  table.remove();
  return hasText(doc.body) || doc.querySelector('table') ? { ...grid, mixed: true } : grid;
}
/**
 * 붙여 넣은 것이 표인지 가린다: { grid(gridOf 의 값. 표가 아니면 null), text(글로 넣을 때의 글) }.
 * 웹 페이지나 문서에서 복사한 글(HTML 이 있는데 표가 없거나, 표 밖에도 글이 있다)은 글이다. HTML 없이 글만 온 때만 탭을 보고 짐작한다.
 */
/** 글을 HTML 로: 메일이나 문서에 붙여도 줄바꿈과 이어진 빈칸이 남게 */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/^ | {2,}/gm, (v) => '&nbsp;'.repeat(v.length)).replace(/\n/g, '<br>');
export const namedHtml = (text) => `<p data-names="1">${esc(text)}</p>`;
/** 온바탕에서 복사한 학생의 글인가(editor.js stampClipboard, 칸은 rangeText). 글자로만 붙일 때도 이 표시를 보고 who 를 잇는다. */
export const NAMED_HTML = /<(?:p|td)\b[^>]* data-names="1"/;
export function pastedTable({ text = '', html = '' } = {}) {
  let value = String(text || '').replace(/\r\n?/g, '\n');
  const found = gridFromHtml(html);
  if (found && !found.mixed) {
    if (found.over || found.R * found.C > 1) return { grid: found, text: value };
    // 한 칸만 복사했다: 엑셀은 여러 줄 글을 따옴표로 싸서 준다
    const one = value.replace(/\n+$/, '');
    const flat = (s) => String(s || '').replace(/\s+/g, '');
    if (/^"(?:[^"]|"")*"$/.test(one) && flat(one) !== flat(found.cells[0].text)) value = one.slice(1, -1).replace(/""/g, '"');
    return { grid: null, text: value, ...(found.cells[0].who ? { who: true } : {}) };
  }
  const guess = found || /<\w+[\s>]/.test(html || '') ? null : gridFromText(value);
  return { grid: guess && !guess.over ? guess : null, text: value, ...(NAMED_HTML.test(html || '') ? { who: true } : {}) };
}
/** 고른 칸들을 다른 프로그램에 붙일 수 있는 글로: { text(탭), html } */
export function rangeText(t, range) {
  const C = t.cols.length, owners = tableOwners(t), rows = [], alone = rangeCells(t, range).length === 1, quote = (s) => (!alone && /[\t\n"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  let html = '<table data-onbatang="1">';
  for (let r = range.r1; r <= range.r2; r++) {
    const row = [];
    html += '<tr>';
    for (let c = range.c1; c <= range.c2; c++) {
      const at = r * C + c, cell = t.cells[at];
      row.push(quote(owners[at] === at ? cell.text || '' : ''));
      if (owners[at] !== at) continue;
      const style = [cell.bgc ? `background-color:${cell.bgc}` : '', `text-align:${{ l: 'left', c: 'center', r: 'right' }[cell.align || t.align || 'c']}`, (cell.bold ?? isHeadCell(t, r, c)) ? 'font-weight:bold' : ''].filter(Boolean).join(';');
      html += `<td${cell.text && (cell.who || cell.seat) ? ' data-names="1"' : ''}${cell.cs > 1 ? ` colspan="${cell.cs}"` : ''}${cell.rs > 1 ? ` rowspan="${cell.rs}"` : ''} style="${style}">${esc(cell.text || '')}</td>`;
    }
    rows.push(row.join('\t'));
    html += '</tr>';
  }
  return { text: rows.join('\n'), html: `${html}</table>` };
}
/** 복사한 칸들(grid)을 (r, c)부터 채운다. 모자란 줄과 칸은 더한다. 한도를 넘거나 합친 칸이 어긋나면 null. */
export function fillCells(t, r, c, grid) {
  let next = t;
  const needR = r + grid.R - t.rows.length, needC = c + grid.C - t.cols.length;
  if (needR > 0) next = insertRows(next, next.rows.length, needR, next.rows.length - 1);
  if (next && needC > 0) next = insertCols(next, next.cols.length, needC, next.cols.length - 1);
  if (!next) return null;
  const area = { r1: r, c1: c, r2: r + grid.R - 1, c2: c + grid.C - 1 }, all = tableRange(next, { r: area.r1, c: area.c1 }, { r: area.r2, c: area.c2 });
  if (JSON.stringify(area) !== JSON.stringify(all)) return null;                // 합친 칸을 반만 덮는다
  next = splitCells(next, area) || copy(next);
  const C = next.cols.length;
  for (let k = 0; k < grid.R; k++) for (let n = 0; n < grid.C; n++) {
    const src = grid.cells[k * grid.C + n], at = (r + k) * C + c + n;
    // 글과 합치기만 가져온다: 꾸밈은 붙이는 표의 것을 따른다
    next.cells[at] = { ...lookOf(next.cells[at]), ...(src.text ? { text: cellText(src.text), ...(src.who ? { who: true } : {}) } : {}), ...(src.cs > 1 ? { cs: src.cs } : {}), ...(src.rs > 1 ? { rs: src.rs } : {}) };
  }
  return tableProblem(next) ? null : next;
}

// ---------- 그리기 ----------
const light = (color) => { const n = parseInt(color.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 >= 150; };
/** 칸 하나의 실제 꾸밈(물려받은 값까지): { color, bgc, bold, italic, under, align, valign, z } */
export function cellLook(t, r, c, cell = cellAt(t, r, c)?.cell || {}) {
  const head = isHeadCell(t, r, c), bgc = cell.bgc || (head ? t.hbg || TABLE_HEAD : '');
  // 제목 칸의 바탕이 글자색과 비슷하게 어두우면(밝으면) 글자를 반대로: 제목 색만 바꿔도 읽힌다
  const base = t.color || '#1d2433', color = cell.color || (head && !cell.bgc && light(bgc) === light(base) ? (light(bgc) ? '#1d2433' : '#ffffff') : base);
  return { color, bgc, bold: cell.bold ?? head, italic: !!cell.italic, under: !!cell.under, align: cell.align || t.align || 'c', valign: cell.valign || t.valign || 'middle', z: cell.z || 1 };
}
function paintCell(td, cell, look) {
  const pieces = cell.runs?.length ? runPieces(cell.text, cell.runs) : null;
  if (!pieces) { td.textContent = cell.text || ''; return; }
  td.replaceChildren(...pieces.map(({ text, run }) => {
    if (!run) return document.createTextNode(text);
    const span = el('span', { text });
    if (run.b !== undefined) span.style.fontWeight = run.b ? '800' : '500';
    if (run.i !== undefined) span.style.fontStyle = run.i ? 'italic' : 'normal';
    if (run.u) { span.style.textDecorationLine = 'underline'; span.style.textUnderlineOffset = '.12em'; }
    if (run.c) span.style.color = run.c;
    return span;
  }));
}
/**
 * 표 조각을 그린다. 줄 높이와 글자 크기 · 선 굵기는 바깥 조각의 변수(--fe-th · --fe-tline)를 따르므로, 크기를 바꾸는 동안에는 placeTable 만 다시 부른다.
 * 줄 높이를 %로 적으면 글이 많은 줄이 자랄 때 다른 줄이 찌그러져서(크로미움) 길이로 적는다.
 */
export function tableView(t) {
  const { R, C } = tableDims(t), owners = tableOwners(t);
  const body = el('tbody');
  for (let r = 0; r < R; r++) {
    const tr = el('tr');
    for (let c = 0; c < C; c++) {
      const at = r * C + c;
      if (owners[at] !== at) continue;
      const cell = t.cells[at], look = cellLook(t, r, c, cell), head = isHeadCell(t, r, c), rs = cell.rs || 1, cs = cell.cs || 1;
      const td = el(head ? 'th' : 'td', { colspan: cs > 1 ? String(cs) : null, rowspan: rs > 1 ? String(rs) : null, scope: head ? (t.hr && r === 0 ? 'col' : 'row') : null, dataset: { r: String(r), c: String(c) } });
      const s = td.style;
      if (look.bgc) s.backgroundColor = look.bgc;
      if (look.color !== t.color) s.color = look.color;
      if (look.bold) s.fontWeight = '800';
      if (look.italic) s.fontStyle = 'italic';
      if (look.under) { s.textDecorationLine = 'underline'; s.textUnderlineOffset = '.12em'; }
      s.textAlign = { l: 'left', c: 'center', r: 'right' }[look.align];
      s.verticalAlign = look.valign;
      if (look.z !== 1) s.fontSize = `${look.z}em`;
      const edge = (side, k) => { s[`border${side}Width`] = k === 1 ? 'var(--fe-tline)' : k ? `calc(var(--fe-tline) * ${k})` : '0'; };
      edge('Left', cell.bl ?? 1);
      edge('Top', cell.bt ?? 1);
      if (c + cs === C) edge('Right', cell.br ?? 1);
      if (r + rs === R) edge('Bottom', cell.bb ?? 1);
      paintCell(td, cell, look);
      tr.append(td);
    }
    body.append(tr);
  }
  return el('div', { class: 'fi fi-table' }, el('table', { 'aria-label': tableSummary(t) },
    el('colgroup', {}, ...t.cols.map(() => el('col'))), body));
}
/** 표의 크기에 따라 바뀌는 값: 줄 높이 · 칸 너비 · 글자 크기 · 선. 칸의 글은 건드리지 않으므로 글을 쓰는 중에도 부른다. */
export function placeTable(node, t) {
  node.style.setProperty('--fe-th', `calc(${t.h}cqw / var(--fe-ratio, 1))`);
  node.style.setProperty('--fe-tline', `${t.line}cqw`);
  node.style.setProperty('--fe-tcolor', t.lc);
  node.style.setProperty('--fe-ts', `${t.size}cqw`);
  node.style.fontSize = `${t.size}cqw`;
  node.style.color = t.color;
  const rows = sum(t.rows), cols = sum(t.cols);
  node.querySelectorAll('tr').forEach((tr, r) => { tr.style.height = `calc(var(--fe-th) * ${round((t.rows[r] || 0) / rows, 1e6)})`; });
  node.querySelectorAll('col').forEach((col, c) => { col.style.width = `${round((t.cols[c] || 0) / cols * 100, 1e4)}%`; });
}
/** 처음 넣는 표. */
export function sampleTable(R = 3, C = 3, { head = true } = {}) {
  return { cols: new Array(C).fill(1), rows: new Array(R).fill(1), cells: Array.from({ length: R * C }, () => ({})), ...(head && R > 1 ? { hr: true } : {}) };
}
