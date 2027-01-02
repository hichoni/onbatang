// 목록: 글상자 안의 머리표와 번호. DOM 을 쓰지 않는 글 계산만 둔다(그리기와 커서는 list-view.js).
//
// 저장하는 모양: '• ' 나 '1. ' 은 글(text)에 진짜 글자로 들어 있고, 글상자에는 "목록으로 그린다"는 표(list: true) 하나만 더한다.
//   - 이 표를 모르는 예전 판에서도 머리표와 번호가 그대로 보인다(둘째 줄을 들여 맞추는 것만 없다).
//   - 찾아 바꾸기 · 이름 알림 · AI 도우미처럼 글만 보는 곳은 고칠 것이 없다.
//   - 표가 없는 글은 머리표로 시작해도 예전 그대로 그린다.
// 들여쓰기는 줄 앞의 넓은 빈칸(U+2003) 하나가 한 단계다. 머리표와 번호는 단계마다 모양이 달라서, 빈칸이 사라져도 단계를 알아본다.

export const LIST_LEVELS = 4;           // 0 ~ 3 단계
export const LIST_INDENT = '\u2003';
const HANGUL = '가나다라마바사아자차카타파하';

/** 고를 수 있는 목록. marks: 단계마다의 머리표. 번호는 공문서의 차례를 따른다(1. → 가. → 1) → 가)). */
export const LIST_KINDS = Object.freeze([
  { id: 'dot', name: '머리표', marks: ['•', '◦', '▪', '•'] },
  { id: 'num', name: '번호' },
  { id: 'dash', name: '줄표', marks: ['–', '–', '–', '–'] },
  { id: 'check', name: '체크', marks: ['✓', '✓', '✓', '✓'] },
  { id: 'box', name: '빈 네모', marks: ['☐', '☐', '☐', '☐'] },
]);
const KIND = new Map(LIST_KINDS.map((k) => [k.id, k]));
const MARK_KIND = new Map(LIST_KINDS.flatMap((k) => (k.marks || []).map((m) => [m, k.id])));
// 같은 머리표가 단계마다 다를 때, 빈칸 없이도 단계를 알아본다(◦ 는 둘째 단계).
const MARK_LEVEL = new Map([['◦', 1], ['▪', 2]]);

const numberMark = (level, n) => {
  const word = level % 2 ? HANGUL[(Math.max(1, n) - 1) % HANGUL.length] : String(Math.max(0, n));
  return `${word}${level < 2 ? '.' : ')'}`;
};
/** 단계와 차례에 맞는 머리표. */
export const markOf = (kind, level, n = 1) => (kind === 'num' ? numberMark(level, n) : (KIND.get(kind)?.marks || KIND.get('dot').marks)[Math.min(LIST_LEVELS - 1, Math.max(0, level))]);

/** 목록의 한 줄이면 { level, kind, n, mark, head(머리 글자 수), body }, 아니면 null. */
export function listLine(line) {
  const m = /^(\u2003*)(?:(\d{1,3})([.)])|([가-하])([.)])|([•◦▪–✓☐]))[ \u00a0]/.exec(line);
  if (!m) return null;
  const gap = m[1].length, head = m[0].length;
  const at = (level) => Math.min(LIST_LEVELS - 1, level);
  if (m[2] !== undefined) return { level: at(Math.max(gap, m[3] === ')' ? 2 : 0)), kind: 'num', n: Number(m[2]), mark: m[2] + m[3], head, body: line.slice(head) };
  if (m[4] !== undefined) {
    const n = HANGUL.indexOf(m[4]) + 1;
    return n ? { level: at(Math.max(gap, m[5] === ')' ? 3 : 1)), kind: 'num', n, mark: m[4] + m[5], head, body: line.slice(head) } : null;
  }
  return { level: at(Math.max(gap, MARK_LEVEL.get(m[6]) || 0)), kind: MARK_KIND.get(m[6]), n: 0, mark: m[6], head, body: line.slice(head) };
}
const headOf = (kind, level, n) => `${LIST_INDENT.repeat(level)}${markOf(kind, level, n)} `;
// '3. 2.(월) 입학식' 의 3 은 번호가 아니라 달이다. 'sure': 날짜 뒤에 글이 이어진다 · 'maybe': '3. 14.' 에서 끝났다(번호 뒤에 숫자를 치는 중일 수 있다) · '': 날짜가 아니다('1. 3. 2.(월)' 은 1번 항목이다)
function dated(line) {
  const m = /^(\d{1,2})\. +(\d{1,2})\.(.*)$/.exec(line);
  if (!m || !+m[1] || +m[1] > 12 || !+m[2] || +m[2] > 31) return '';
  return /^\s*(?:[^\s\d]|\d+\s*[^\s\d.])/.test(m[3]) ? 'sure' : m[3].trim() ? '' : 'maybe';
}
// 목록 안의 보통 줄이 '5. ' 처럼 시작하면 그 앞에 보이지 않는 글자를 두어 번호로 읽지 않게 한다. 번호인데 날짜처럼 보이면 번호 뒤를 줄이 나뉘지 않는 빈칸으로 적는다.
const GUARD = '\u200b';

/** 글의 줄들 [{ line, at(글에서의 자리), item: listLine 의 값 또는 null, skip(본문이 아닌 앞 글자 수) }]. 날짜로 시작하는 줄은 차례에 맞는 번호일 때만 항목으로 본다. */
export function listLines(text) {
  let at = 0, last;                       // last: 바로 앞 항목의 번호(첫 단계)
  return String(text ?? '').split('\n').map((line) => {
    let item = listLine(line);
    const date = item?.kind === 'num' ? dated(line) : '';
    if (date && item.n !== (last === undefined && date === 'maybe' ? 1 : last === undefined ? NaN : last + 1)) item = null;
    if (!item || !item.level) last = item?.kind === 'num' ? item.n : undefined;
    const row = { line, at, item, skip: item ? item.head : line.startsWith(GUARD) ? 1 : 0 };
    at += line.length + 1;
    return row;
  });
}
/** 목록으로 그릴 줄이 하나라도 있는가. */
export const hasListLine = (text) => listLines(text).some((row) => row.item);

// 줄들을 고치는 함수들은 모두 { text, s, e, segs, list } 를 돌려준다. s · e: 옮겨진 고른 자리. list: 목록인 줄이 남았는가.
// segs: 글의 어느 부분이 어디로 갔는가 [{ from, to, len }]. 부분 서식(runs)을 그대로 데려가는 데 쓴다(runs.js 의 carryRuns).
// 줄 하나: { kind, level, n, body, parts: [{ at(원래 글에서의 자리), off(body 에서의 자리), len }] }
const plainRow = { kind: '', level: 0, n: 0 };
function rowsOf(text, s = 0, e = s) {          // s ~ e 를 뺀 글의 줄들
  const cut = e > s ? text.slice(0, s) + text.slice(e) : text, gone = e - s;
  return listLines(cut).map(({ line, at, item, skip }) => {
    const body = line.slice(skip), from = at + line.length - body.length, before = Math.max(0, Math.min(body.length, s - from));
    const parts = !gone || from >= s ? [{ at: from + (gone && from >= s ? gone : 0), off: 0, len: body.length }]
      : [{ at: from, off: 0, len: before }, { at: from + before + gone, off: before, len: body.length - before }];
    return { ...(item ? { kind: item.kind, level: item.level, n: item.n } : plainRow), body, parts: parts.filter((p) => p.len) };
  });
}
// 아직 목록이 아닌 글의 줄들. 손으로 적은 번호는 차례가 맞을 때만 번호로 보고, 날짜나 띄엄띄엄한 수(3. 운동장, 5. 강당)는 글로 남긴다: 목록으로 바꾸다가 그 수를 잃지 않게.
function typedRows(text, kind = '') {
  const lines = listLines(text), rows = rowsOf(text), raw = lines.map(({ line }) => listLine(line));
  for (let i = 0; i < rows.length;) {
    let j = i;
    while (j < rows.length && raw[j]) j++;
    const block = raw.slice(i, j), nums = block.filter((r) => r.kind === 'num'), dates = lines.slice(i, j).map(({ line }) => dated(line));
    const real = !dates.includes('sure') && renumberRows(block).every((r, k) => r === block[k]) && (nums.length > 1 || (!dates.includes('maybe') && (kind === 'num' || nums[0]?.n === 1)));
    block.forEach((r, k) => {
      const { line, at } = lines[i + k];
      if (r.kind !== 'num') return;
      const head = real ? r.head : 0, body = line.slice(head);
      rows[i + k] = { ...(real ? { kind: r.kind, level: r.level, n: r.n } : plainRow), body, parts: body ? [{ at: at + head, off: 0, len: body.length }] : [] };
    });
    i = Math.max(j, i + 1);
  }
  return rows;
}
/** 줄의 본문에서 from ~ to 만 남긴다. */
const slicePart = (row, from, to = row.body.length) => ({ ...row, body: row.body.slice(from, to), parts: row.parts.flatMap((p) => {
  const a = Math.max(p.off, from), b = Math.min(p.off + p.len, to);
  return b > a ? [{ at: p.at + a - p.off, off: a - from, len: b - a }] : [];
}) });
const joinParts = (row, more) => ({ ...row, body: row.body + more.body, parts: [...row.parts, ...more.parts.map((p) => ({ ...p, off: p.off + row.body.length }))] });
// 고른 자리를 줄 번호(k)와 본문에서의 거리(d)로
function spots(text, ...at) {
  const rows = listLines(text);
  return at.map((v) => {
    const k = Math.max(0, rows.findLastIndex((row) => row.at <= v));
    return { k, d: Math.max(0, v - rows[k].at - rows[k].skip) };
  });
}
function assemble(rows, marks) {
  const fixed = renumberRows(rows), heads = fixed.map((r) => (r.kind ? headOf(r.kind, r.level, r.n) : '')), starts = [], segs = [];
  let at = 0;
  // 적은 글을 다시 읽어도 같은 줄이 되게 한다
  if (fixed.some((r) => r.kind)) listLines(fixed.map((r, i) => heads[i] + r.body).join('\n')).forEach(({ item }, i) => {
    if (item && !fixed[i].kind) heads[i] = GUARD;
    else if (!item && fixed[i].kind) heads[i] = `${heads[i].slice(0, -1)}\u00a0`;
  });
  fixed.forEach((r, i) => {
    starts.push(at);
    for (const p of r.parts) segs.push({ from: p.at, to: at + heads[i].length + p.off, len: p.len });
    at += heads[i].length + r.body.length + 1;
  });
  const [s, e = s] = marks.map(({ k, d }) => starts[k] + heads[k].length + Math.min(d, fixed[k].body.length));
  return { text: fixed.map((r, i) => heads[i] + r.body).join('\n'), s, e, segs, list: fixed.some((r) => r.kind) };
}
// 번호를 차례대로 다시 매긴다. 목록이 시작하는 줄은 적힌 번호부터(3 부터 시작할 수 있다), 그 아래 단계는 늘 처음부터.
function renumberRows(rows) {
  const count = [];                       // 단계마다 지금까지의 번호(목록이 끊기면 비운다)
  return rows.map((row) => {
    if (!row.kind) { count.length = 0; return row; }
    const { level } = row;
    count.length = Math.min(count.length, level + 1);
    if (row.kind !== 'num') { count[level] = undefined; return row; }
    const n = count[level] === undefined ? (level || !row.n ? 1 : row.n) : count[level] + 1;
    count[level] = n;
    return n === row.n ? row : { ...row, n };
  });
}

/**
 * 번호와 단계의 모양을 바르게 고친 글.
 * typed: 글자를 막 친 뒤이다. 보통 줄에 차례와 맞지 않는 번호를 막 쳤으면(2. 아래에 '5. ') 다른 번호로 바꾸지 않고 친 그대로 둔다.
 */
export function tidyList(text, s = 0, e = s, { typed = false } = {}) {
  const rows = rowsOf(text), at = spots(text, s, e), { k, d } = at[0], row = rows[k];
  if (typed && s === e && !d && row.kind === 'num' && renumberRows(rows)[k] !== row) {
    const { line, at: from, skip } = listLines(text)[k];
    rows[k] = { ...plainRow, body: line, parts: [{ at: from, off: 0, len: line.length }] };
    at[0] = at[1] = { k, d: skip };
  }
  return assemble(rows, at);
}

/** 저장할 때의 정리: 줄마다 겹친 빈칸을 줄이고, 마지막에 남은 빈 항목 하나와 앞뒤의 빈 줄을 뺀다. 내용이 없으면 빈 글. */
export function neatList(text) {
  const squeeze = (row) => {
    let out = { ...row, body: '', parts: [] };
    for (const m of row.body.matchAll(/[^ \t]+|[ \t]+/g)) {
      const blank = /^[ \t]/.test(m[0]), end = m.index + m[0].length;
      if (blank && (!out.body || end === row.body.length)) continue;
      const piece = slicePart(row, m.index, blank ? m.index + 1 : end);
      out = joinParts(out, blank ? { ...piece, body: ' ' } : piece);
    }
    return out;
  };
  const rows = rowsOf(text).map(squeeze), blank = (r) => !r.kind && !r.body;
  const trim = () => { while (rows.length && blank(rows.at(-1))) rows.pop(); };
  trim();
  if (rows.length && !rows.at(-1).body) { rows.pop(); trim(); }
  while (rows.length && blank(rows[0])) rows.shift();
  const kept = rows.filter((r, k) => !(blank(r) && blank(rows[k - 1] || {}) && k > 0));
  return kept.length ? assemble(kept, [{ k: 0, d: 0 }]) : { text: '', s: 0, e: 0, segs: [] };
}

/** s ~ e 에 걸친 줄들을 그 목록으로 바꾼다(kind 가 빈 글이면 목록에서 뺀다). 빈 줄은 그대로 두되, 그 줄 하나만 골랐으면 바꾼다. fresh: 아직 목록이 아닌 글이다. */
export function setList(text, s, e, kind, { fresh = false } = {}) {
  const rows = fresh ? typedRows(text, kind) : rowsOf(text), lines = listLines(text), one = spots(text, s, e).every(({ k }, _, all) => k === all[0].k);
  const at = spots(text, s, e).map(({ k, d }, i) => ({ k, d: lines[k].item && !rows[k].kind ? (i ? e : s) - lines[k].at : d }));
  for (let k = at[0].k; k <= at[1].k; k++) {
    if (!rows[k].body.trim() && !rows[k].kind && !one) continue;
    rows[k] = { ...rows[k], ...(kind ? { kind, n: kind === rows[k].kind ? rows[k].n : 1 } : plainRow) };
  }
  return assemble(rows, at);
}
/** s ~ e 에 걸친 줄들이 모두 같은 목록이면 그 이름, 섞였으면 null, 목록이 아니면 ''. */
export function listKindAt(text, s = 0, e = String(text ?? '').length) {
  const at = spots(text, s, e), rows = listLines(text).slice(at[0].k, at[1].k + 1).filter((r) => r.line.trim() || at[0].k === at[1].k);
  const kinds = new Set(rows.map((r) => r.item?.kind || ''));
  return kinds.size > 1 ? null : [...kinds][0] ?? '';
}
/** 들여쓰기(d = 1) · 내어쓰기(d = -1). 바뀐 것이 없으면 null. */
export function indentList(text, s, e, d) {
  const rows = rowsOf(text), at = spots(text, s, e);
  let moved = false;
  for (let k = at[0].k; k <= at[1].k; k++) {
    if (!rows[k].kind) continue;
    const level = Math.min(LIST_LEVELS - 1, Math.max(0, rows[k].level + d));
    if (level !== rows[k].level) { rows[k] = { ...rows[k], level, n: 1 }; moved = true; }
  }
  return moved ? assemble(rows, at) : null;
}
/**
 * 목록에서 Enter: 같은 머리표로 다음 줄을 연다. 쓴 것이 없는 줄에서는 한 단계 내어 쓰고, 첫 단계면 목록을 끝낸다.
 * 목록이 아닌 줄이면 그냥 줄을 바꾼다.
 */
export function enterList(text, s, e = s) {
  const rows = rowsOf(text, s, e), [at] = spots(text.slice(0, s) + text.slice(e), s), row = rows[at.k];
  if (row.kind && !row.body.trim()) {
    rows[at.k] = row.level ? { ...row, level: row.level - 1, n: 1 } : { ...row, ...plainRow };
    return assemble(rows, [at]);
  }
  const rest = slicePart(row, at.d), gap = row.kind ? /^ */.exec(rest.body)[0].length : 0;
  rows.splice(at.k, 1, slicePart(row, 0, at.d), { ...slicePart(rest, gap), n: row.n ? row.n + 1 : 0 });
  return assemble(rows, [{ k: at.k + 1, d: 0 }]);
}
/** 글의 s ~ e 를 지운다. 여러 줄에 걸쳤으면 뒤의 줄이 앞의 줄에 붙는다(뒤 줄의 머리표는 사라진다). */
export function cutList(text, s, e) {
  const lines = listLines(text), tail = lines.findLast((row) => row.at <= e), head = lines.findLast((row) => row.at <= s);
  const end = tail === head ? e : Math.max(e, tail.at + (tail.item?.head || 0));
  return assemble(rowsOf(text, s, end), spots(text.slice(0, s) + text.slice(end), s));
}
/** 줄의 첫 자리에서 Backspace: 한 단계 내어 쓰고, 첫 단계면 머리표를 지운다. 그럴 자리가 아니면 null(글자를 지운다). */
export function backList(text, s) {
  const rows = rowsOf(text), [at] = spots(text, s), row = rows[at.k];
  if (!row.kind || at.d > 0) return null;
  rows[at.k] = row.level ? { ...row, level: row.level - 1, n: 1 } : { ...row, ...plainRow };
  return assemble(rows, [at]);
}
/** 여러 줄을 붙여 넣는다: 목록 안이면 머리표가 없는 줄에도 같은 머리표를 단다. */
export function pasteList(text, s, e, added) {
  const rows = rowsOf(text, s, e), [at] = spots(text.slice(0, s) + text.slice(e), s), row = rows[at.k], more = String(added ?? '').replace(/\r\n?/g, '\n');
  const head = slicePart(row, 0, at.d), tail = slicePart(row, at.d), fresh = typedRows(more, row.kind).map((r) => ({ ...r, parts: [] }));
  // 문장 가운데에 한 줄을 붙이면 앞의 수를 번호로 보고 떼지 않는다('일시: ' 뒤의 '12. 25.(금)')
  const first = head.body.trim() && fresh.length === 1 && fresh[0].kind === 'num' ? { ...plainRow, body: more, parts: [] } : fresh[0];
  fresh.shift();
  // 빈 줄에 목록을 붙이면 그 목록이 되고, 글이 있는 줄에는 첫 줄의 글만 잇는다
  const own = first.kind && !row.kind && !head.body ? { ...first, body: '', parts: [] } : head;
  const made = [joinParts({ ...own, body: own === head ? head.body : '', parts: own === head ? head.parts : [] }, first),
    ...fresh.map((r) => (r.kind || !row.kind || !r.body.trim() ? r : { ...r, kind: row.kind, level: row.level, n: 1 }))];
  const last = made.length - 1, d = made[last].body.length;
  made[last] = joinParts(made[last], tail);
  rows.splice(at.k, 1, ...made);
  return assemble(rows, [{ k: at.k + last, d }]);
}
/**
 * 줄 첫머리에 '- ' · '* ' · '1. ' 을 막 쳤으면 목록으로 바꾼다. 아니면 null. s: 커서(띄어쓰기 바로 뒤).
 * 번호는 처음 것(1 · 가)만 알아본다: 글상자마다 따로 적은 '3. ' 같은 제목을 건드리지 않는다. fresh: 아직 목록이 아닌 글이다.
 */
export function autoList(text, s, { fresh = false } = {}) {
  const from = text.lastIndexOf('\n', s - 1) + 1, typed = text.slice(from, s);
  const kind = /^[-*•·]\s$/.test(typed) ? 'dot' : /^(?:1|가)[.)]\s$/.test(typed) ? 'num' : /^(?:\[ ?\]|☐)\s$/.test(typed) ? 'box' : '';
  if (!kind) return null;
  const level = { '가.': 1, '1)': 2, '가)': 3 }[typed.slice(0, 2)] || 0, rows = fresh ? typedRows(text) : rowsOf(text), k = listLines(text).findIndex((row) => row.at === from), end = text.indexOf('\n', s);
  const body = text.slice(s, end < 0 ? text.length : end);
  rows[k] = { kind, level, n: 1, body, parts: body ? [{ at: s, off: 0, len: body.length }] : [] };
  return assemble(rows, [{ k, d: 0 }]);
}
/** 머리표가 차지하는 너비(em). 번호는 가장 긴 번호에 맞춘다. */
export function markWidth(rows) {
  const longest = Math.max(0, ...rows.map(({ item }) => (item?.kind === 'num' ? item.mark.length : 0)));
  return longest ? Math.max(1.35, .58 * longest + .35) : 1.05;
}
