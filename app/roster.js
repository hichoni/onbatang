// 명단으로 여러 장: 장에서 바꿀 글 자리를 찾아 학생마다 한 장씩 만들거나 표의 칸을 채운다(화면을 모르는 순수한 함수). 명단 읽기는 roster-read.js.
// 명단에서 넣은 글상자와 칸에는 표시(who)만 남긴다(src/document.js nameTexts).
//   links: 명단의 칸마다 이어진 자리들 [[{ key, start, end }]]. key 는 글상자면 'items 의 차례', 표의 칸이면 '차례:줄:칸'.
import { newId } from '../src/document.js';
import { relink } from '../src/links.js';
import { listLines } from '../src/lists.js';
import { cleanItem, roomyText } from '../src/model.js';
import { shiftRuns } from '../src/runs.js';
import { cellAt, isHeadCell, setCellText, tableOwners } from '../src/table.js';
import { ROOM, ROSTER_LIMITS, SEAT_WORD, flat, kindOf, label, looksName, nameColumn, readRoster, tidy } from './roster-read.js';
export { ROSTER_LIMITS, looksName, nameColumn, readRoster };

const NAME_MARK = /^(?:[○◯〇●]{2,4}|[Oo]{3}|[\uac00-\ud7a3][○◯〇]{1,3}|홍길동)$/;
const NAME_LABEL = /^(?:이름|성명)$/;
// 번호, 반, 등수처럼 그것만으로는 누구인지 알 수 없는 글
const COUNT = /^(?:\d{1,2}(?:학년|반|번|호|모둠|조|등|점|세|살)?[-.]?)+$/;

// ---------- 장에서 바꿀 글 자리 ----------
/** 글의 낱말들. 한 글자씩 띄어 쓴 이름('홍 길 동', '○ ○ ○')은 한 낱말로 묶는다('성 명  홍 길 동' 은 둘). */
export function wordsOf(text) {
  const out = [];
  for (const m of text.matchAll(/\S+/g)) {
    const word = { start: m.index, end: m.index + m[0].length, text: m[0], one: /^[\uac00-\ud7a3○◯〇●Oo]$/.test(m[0]) && !(/^[반번명조호]$/.test(m[0]) && /\d$/.test(out.at(-1)?.text || '')) }, last = out.at(-1);
    // 마지막 글자에는 토씨가 붙어 있을 수 있다('홍 길 동에게')
    const tail = last?.one && /\s/.test(last.text) && /^[\uac00-\ud7a3](?:에게|의|은|는|이|가|을|를|님)$/.test(word.text);
    if (last?.one && !NAME_LABEL.test(flat(last.text)) && (word.one || tail) && !text.slice(last.end, word.start).includes('\n')) Object.assign(last, { end: word.end, text: text.slice(last.start, word.end), one: word.one }); else out.push(word);
  }
  return out.map(({ one, ...word }) => word);
}
/** 글의 줄마다 목록의 머리표와 번호가 놓인 자리 [[start, end]]. 목록이 아니면 빈 목록. */
const markersOf = (text, list) => (list ? listLines(text).filter((row) => row.item).map((row) => [row.at, row.at + row.item.head]) : []);
/** wordsOf 와 같되, 목록이면 머리표와 번호를 뺀다. */
export const bodyWords = (text, list) => { const marks = markersOf(text, list), words = wordsOf(text); return marks.length ? words.filter((w) => !marks.some(([s, e]) => w.start < e && w.end > s)) : words; };
/**
 * 바꿀 수 있는 글 자리 모두: 글상자와 표의 칸(빈칸도). { key, item(items 의 차례), cell?: { r, c }, text, words: [{ start, end, text }] }
 * 잠긴 조각도 넣는다: 잠금은 실수로 밀리지 않게 하는 것이고, 여기서는 새로 만든 장의 글만 바뀐다. 쪽 번호와 모든 장의 짧은 글(foot)은 뺀다.
 * 목록의 머리표와 번호는 낱말로 치지 않는다. 첫 줄에 머리표가 있으면 from 이 그 뒤의 자리다.
 */
export function spotsOf(slide) {
  const out = [];
  (slide?.items || []).forEach((it, item) => {
    if (it?.t === 'text') {
      if (it.foot) return;
      const text = it.text || '', first = markersOf(text, it.list)[0];
      out.push({ key: String(item), item, text, words: bodyWords(text, it.list), ...(it.who ? { who: true } : {}), ...(first?.[0] === 0 ? { from: first[1] } : {}) });
    }
    else if (it?.t === 'table') {
      const C = it.cols.length, owners = tableOwners(it);
      it.cells.forEach((cell, at) => {
        if (owners[at] !== at) return;
        const r = Math.floor(at / C), c = at % C, text = cell.text || '';
        out.push({ key: `${item}:${r}:${c}`, item, cell: { r, c }, text, words: wordsOf(text) });
      });
    }
  });
  return out;
}
const sameRef = (a, b) => a.key === b.key && a.start === b.start && a.end === b.end;
/** 같은 본으로 만든 장인가: 조각의 다섯에 셋은 같은 종류가 같은 곳에 있다(한 장만 꾸며 두어도 알아본다). */
export function alike(a, b) {
  const marks = (s) => (s?.items || []).map((it) => `${it.t} ${Math.round(it.x)}`), list = marks(b), most = Math.max(marks(a).length, list.length);
  const both = marks(a).filter((v) => { const k = list.indexOf(v); if (k >= 0) list.splice(k, 1); return k >= 0; }).length;
  return most > 0 && both * 5 >= most * 3;
}
export const crosses = (a, b) => a.key === b.key && (sameRef(a, b) || (a.start < b.end && a.end > b.start));
const AFTER = /^(?:$|[^0-9A-Za-z\uac00-\ud7a3]|(?:은|는|이|가|을|를|의|에게|께|와|과|도|님|이랑|랑|이의|이가|이는|입니다|이다)(?:$|[^0-9A-Za-z\uac00-\ud7a3]))/;
/** 그 자리와 같은 낱말이 놓인 곳 모두(그 자리가 맨 앞). 수나 한 글자처럼 여기저기 나오는 짧은 글은 그 자리만. */
export function sameWords(slide, ref, spots = spotsOf(slide)) {
  const word = spots.find((s) => s.key === ref.key)?.text.slice(ref.start, ref.end) || '', out = [{ key: ref.key, start: ref.start, end: ref.end }];
  if (word.trim().length < 2 || /^[\d\s.,-]+$/.test(word)) return out;
  for (const spot of spots) {
    for (let at = spot.text.indexOf(word); at >= 0; at = spot.text.indexOf(word, at + word.length)) {
      const one = { key: spot.key, start: at, end: at + word.length };
      if (!out.some((o) => crosses(o, one)) && !/[0-9A-Za-z\uac00-\ud7a3]/.test(spot.text[at - 1] || '') && AFTER.test(spot.text.slice(one.end))) out.push(one);
    }
  }
  return out;
}
// 칸 이름만 적힌 표의 칸이면 그 옆(두 줄짜리 표의 제목이면 아래)의 빈칸이 쓸 자리다
function besideLabel(slide, spot, spots) {
  if (!spot.cell) return null;
  const t = slide.items[spot.item], own = cellAt(t, spot.cell.r, spot.cell.c);
  const near = [cellAt(t, own.r, own.c + own.cs), t.rows.length === 2 && own.r === 0 ? cellAt(t, 1, own.c) : null].find((v) => v && !(v.cell.text || '').trim());
  return near ? spots.find((s) => s.key === `${spot.item}:${near.r}:${near.c}`) : null;
}
const NAME_CELL = /^(?:학생)?(?:이름|성명)$/, SAMPLE = '김나래';      // 틀의 보기 이름
const ROLE = /(?:교장|교감|원장|담임|교사|선생|강사|작가|지은이|회장|위원장|보호자)/;
/** 낱말 둘레의 괄호와 문장부호, 이름에 붙은 토씨와 앞의 '이름:' 을 뗀 자리. wide: 사람이 누른 낱말이라 이름이 틀림없을 때는 더 많은 말('와', '입니다', '(3학년)', '♡')을 뗀다 */
export function bare(word, wide = false) {
  const lead = word.text.match(/^(?:(?:이름|성명)[:：](?=.))?[([{<'"“‘「『]*/)[0].length;
  let text = word.text.slice(lead).replace(/[)\]}>'"”’」』.,!?:;~]+$/, '');
  const cut = text.match(/^(.+?)\s*(?:에게|이의|의|은|는|이|가|님|아|야)$/)?.[1];
  // 세 글자('이가을', '김사랑')는 그대로 이름일 수 있으므로 '의', '와' 만 뗀다
  if (wide && (/[의와]$/.test(text) || !(looksName(text) || (flat(text).length < 4 && looksName(text, true))))) { const own = text.match(/^(.+?)\s*(?:[([{（［<].*|[^0-9A-Za-z\uac00-\ud7a3○◯〇●]+.*|에게|이의|의|은|는|이|가|을|를|와|과|랑|이랑|도|네|님|아|야|입니다|이에요|예요)$/)?.[1]; if (own && flat(own).length > 1 && (looksName(own, true) || NAME_MARK.test(flat(own)))) text = own; }
  else if (!looksName(text) && !NAME_MARK.test(flat(text)) && flat(cut).length > 2 && (looksName(cut, true) || NAME_MARK.test(flat(cut)))) text = cut;
  return { start: word.start + lead, end: word.start + lead + text.length, text };
}
// 이름이 들어갈 자리의 후보마다 점수를 매긴다: 둘레를 보고(반 번호 뒤, 홀로 놓인 글) 가리고, 교장이나 담임의 이름은 뺀다
function nameSpot(slide, spots) {
  let best = null, top = 44;
  const seats = new Set(slide.items.map((_, i) => i).filter((i) => seatsOf(slide, i).named));      // 이름을 죽 적는 표(자리표)는 표 칸에 차례로 넣는 것이 맞다
  const give = (score, spot, start, end) => { if (score > top) { top = score; best = { key: spot.key, start, end }; } };
  for (const spot of spots) {
    if (spot.cell && seats.has(spot.item)) continue;
    const head = !!spot.cell && isHeadCell(slide.items[spot.item], spot.cell.r, spot.cell.c);
    if (spot.cell && NAME_CELL.test(label(spot.text))) { const blank = besideLabel(slide, spot, spots); if (blank) { give(58, blank, 0, blank.text.length); continue; } }
    if (head) continue;
    for (const line of spot.text.matchAll(/[^\n]+/g)) {
      if (ROLE.test(line[0])) continue;
      const words = wordsOf(line[0]);
      if (words.length > 10) continue;                 // 긴 문장 속의 낱말은 보지 않는다
      const alone = words.length === 1, whole = alone && line[0].trim() === spot.text.trim();
      words.forEach((word, i) => {
        const { start, end, text } = bare(word), before = words.slice(0, i).reverse().find((w) => /[0-9A-Za-z\uac00-\ud7a3]/.test(w.text))?.text || '', after = words[i + 1]?.text || '';
        // '3학년 2반 김나래' 와 '소망반 김나래' 의 뒤다. '우리 반 지킴이', '3학년 구구단 외우기 대회에서' 는 아니다
        const two = words.slice(0, i).reverse().find((w) => w.text !== before && /[0-9A-Za-z\uac00-\ud7a3]/.test(w.text))?.text || '', last = i === words.length - 1 || /^[^0-9A-Za-z\uac00-\ud7a3]/.test(after);
        const placed = (last || words.length < 4 || /번$/.test(before) || /^(?:어린이|학생|친구|유아|군|양|님|귀하)/.test(after)) && (/^(?:학년|반|번)$/.test(before) ? /\d$/.test(two) : /(?:학년|반|번)$/.test(before) && before !== '우리반') || NAME_LABEL.test(label(before)), called = /^(?:어린이|학생|친구|유아|군|양|님|귀하)/.test(after);
        let score = 0;
        if (NAME_MARK.test(flat(text))) score = 90;
        else if (NAME_LABEL.test(flat(text))) score = (placed ? 40 : 0) + (!whole ? 20 : spot.cell ? 50 : 60);
        // 표의 칸에 홀로 놓인 낱말은 이름이 아닐 때가 많다
        else if (looksName(text, placed)) score = (flat(text).length > 2 ? 40 : 15) + (placed ? 40 : 0) + (called ? 25 : 0) + (spot.cell ? 0 : whole ? 25 : alone ? 12 : 0) - (words.length > 5 && !placed && !called ? 40 : 0);
        if (flat(text) === SAMPLE || (spot.who && whole)) score = Math.max(score, 88);      // 보기 이름이나 앞서 명단으로 넣은 이름이 그대로 있으면 거기다
        give(score, spot, line.index + start, line.index + end);
      });
    }
  }
  return best;
}
// 정해진 모양의 글('3학년 2반', '12번')이 놓인 곳. 이름과 같은 글상자에 있는 것을 먼저 쓰고, 긴 글 속에 섞인 것은 쓰지 않는다.
function shaped(spots, pattern, near) {
  const found = spots.flatMap((spot) => [...spot.text.matchAll(pattern)].map((m) => ({ key: spot.key, start: m.index, end: m.index + m[0].length, text: spot.text })));
  return found.find((f) => f.key === near?.key) || found.find((f) => f.text.length < 30) || null;
}
const SHAPES = {
  room: /(?<!\d)\d{1,2}\s*학년\s*\d{1,2}\s*반/g, grade: /(?<!\d)\d{1,2}\s*학년(?!도)/g, class: /(?<!\d)\d{1,2}\s*반(?!복|대|드)/g,
  number: /(?<!\d)\d{1,2}\s*번(?!째|호|길)/g, team: /(?<!\d)\d{1,2}\s*(?:모둠|조)(?![\uac00-\ud7a3])/g,
};
/** 명단의 칸마다 넣을 자리를 짐작한다 → links. 알 수 없는 칸은 빈 목록이다. */
export function guessSpots(slide, roster) {
  const spots = spotsOf(slide), links = roster.head.map(() => []), kinds = roster.head.map((_, c) => kindOf(roster, c));
  const taken = (ref) => links.flat().some((o) => crosses(o, ref));
  const give = (c, ref) => { if (!ref || links[c].length || taken(ref)) return; links[c] = sameWords(slide, ref, spots).filter((one) => !taken(one)); };
  const each = (fn, only = () => true) => kinds.forEach((kind, c) => { if (!links[c].length && only(kind)) give(c, fn(c, kind)); });
  // {칸 이름} 이라고 적어 둔 곳이 가장 먼저다
  each((c) => { for (const spot of spots) { const m = [...spot.text.matchAll(/\{\s*([^{}\n]+?)\s*\}/g)].find((v) => label(v[1]) === label(roster.head[c])); if (m) return { key: spot.key, start: m.index, end: m.index + m[0].length }; } return null; });
  each(() => nameSpot(slide, spots), (kind) => kind === 'name');
  const name = links[kinds.indexOf('name')]?.[0];
  each((c, kind) => shaped(spots, SHAPES[kind], name), (kind) => !!SHAPES[kind]);
  // 번호만 크게 적은 글상자(사물함 이름표)
  each(() => { const only = spots.filter((s) => /^\s*\d{1,2}\s*$/.test(s.text)); return only.length === 1 ? { key: only[0].key, start: only[0].words[0].start, end: only[0].words[0].end } : null; }, (kind) => kind === 'number');
  each(() => { const day = spots.find((s) => /^\s*\d{1,2}월\s*\d{1,2}일\s*$/.test(s.text)); return day && { key: day.key, start: 0, end: day.text.length }; }, (kind) => kind === 'birthday');
  // '금상', '대상' 처럼 짧은 것은 상 이름이 틀림없는 것과 명단에 똑같이 적힌 것만
  each((c) => { const mine = new Set(roster.rows.map((row) => flat(row[c]))), prizes = [...mine].some((v) => /대상$/.test(v)), list = spots.filter((s) => !s.cell && /^[^\n]{1,30}상$/.test(s.text.trim()) && (/^[금은동특]상$/.test(flat(s.text)) || mine.has(flat(s.text)) || (prizes && /(?:^|\s)대상$/.test(s.text.trim())) || (flat(s.text).length > 2 && !/(?:^|\s)(?:세|항|일|이|대|현|상|예|증|영|책|의|인)상$/.test(s.text.trim())))); return new Set(list.map((s) => s.text.trim())).size === 1 ? { key: list[0].key, start: list[0].from || 0, end: list[0].text.length } : null; }, (kind) => kind === 'prize');
  // 그 밖에는 칸 이름과 똑같이 적힌 글상자. 표의 칸이면 그 글은 제목이므로 옆의 빈칸을 쓴다.
  each((c, kind) => {
    const same = kind === 'name' ? [] : spots.filter((s) => label(s.text) === label(roster.head[c]));
    for (const spot of same) { const blank = besideLabel(slide, spot, spots); if (blank) return { key: blank.key, start: 0, end: blank.text.length }; }
    const plain = same.find((s) => !s.cell);
    return plain ? { key: plain.key, start: plain.from || 0, end: plain.text.length } : null;
  });
  return links;
}

// ---------- 장 만들기 ----------
const UNIT = /^([\s\S]*?)(\d+)(\s*)(번|학년|반|호|모둠|조|등|점|세|살)$/;
/** 그 자리에 넣을 글. 자리에는 '12번' 이라고 적혀 있는데 명단에는 12 만 있으면 '번' 을 지킨다('3학년 2반' 자리의 3-2 도 같게). */
export function valueFor(old, value) {
  const v = tidy(value), room = ROOM.exec(v), shape = /^(\d+)(\s*학년\s*)(\d+)(\s*반)$/.exec(old);
  if (!v) return '';
  if (room && shape) return `${room[1]}${shape[2]}${room[2]}${shape[4]}`;
  if (room && flat(old) === '학년반') return `${room[1]}학년 ${room[2]}반`;
  // 본의 이름을 '홍 길 동' 처럼 띄어 적었으면 넣는 이름도 그만큼 띄운다
  const gap = /^\S( +)\S(?:\1\S){0,2}$/.exec(old)?.[1];
  if (gap && /^[\uac00-\ud7a3]{2,4}$/.test(v)) return [...v].join(gap);
  const unit = /^\d+$/.test(v) && UNIT.exec(old);
  return unit ? `${unit[1]}${v}${unit[3]}${unit[4]}` : v;
}
// 넣은 이름 바로 뒤의 토씨를 받침에 맞춘다('김나래가' → '강하늘이'). 본의 토씨가 본의 이름과 맞던 것만.
const PARTICLES = [['은', '는'], ['이', '가'], ['을', '를'], ['과', '와'], ['아', '야']];
function particle(old, value, rest) {
  const tail = (s) => { const code = (s.at(-1) || '').charCodeAt(0); return code >= 0xac00 && code <= 0xd7a3 ? ((code - 0xac00) % 28 ? 0 : 1) : -1; }, was = tail(old), now = tail(value);
  const pair = was < 0 || now < 0 || was === now || !/^.(?:$|[\s.,!?)\]])/.test(rest) ? null : PARTICLES.find((p) => p[was] === rest[0]);
  return pair ? pair[now] : '';
}
const clone = (v) => (Array.isArray(v) ? v.map(clone) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, clone(x)])) : v);
/** 장 하나를 새 이름표로 복제한다(designs.js 의 copySlide 와 같은 규칙). 사진 주소처럼 긴 글은 함께 써서 200장을 만들어도 메모리가 그만큼 늘지 않는다. */
export function copyPage(slide) {
  const { origin, ...rest } = slide, page = { ...clone({ ...rest, items: [] }), id: newId('p'), ...(slide.id ? { origin: { pageId: slide.id } } : {}) }, ids = new Map();
  if (page.activity) page.activity.id = newId('a');
  page.items = relink(slide.items.map((it) => { const id = newId(); if (it.id) ids.set(it.id, id); return { ...clone(it), id, ...(it.id ? { origin: { elementId: it.id, ...(slide.id ? { pageId: slide.id } : {}) } } : {}) }; }), ids);
  return page;
}
// 이름 표시(who)를 할 글인가. 번호와 반, 상과 모둠과 맡은 일, 꿈과 취미와 칭찬만으로는 누구인지 알 수 없다. 생일과 별명은 알 수 있고, '김나래 팀'처럼 명단의 이름이 든 값도 알 수 있다
const PLAIN = /^(?:역할|역할이름|맡은역할|맡은일|하는일|할일|1인1역|부서|직책|직급|직위|동아리|모둠이름|모둠명|팀|팀명|팀이름|등급|훈격|수상|상훈|부문|꿈|장래희망|과정|과정명|강좌|강좌명|프로그램|종목|악기|덕목|특기|취미|장점|강점|좋아하는(?:것|음식|색|동물|놀이|과목|운동|책|계절)|한마디|칭찬|칭찬한마디|칭찬글|칭찬문구|문구)$/;
function ownWords(roster, col, value) {
  const by = nameColumn(roster); if (col === by) return true;
  if (!COUNT.test(flat(value)) && !/^[\uac00-\ud7a3]{1,6}반$/.test(flat(value)) && !['prize', 'team', 'room', 'class'].includes(kindOf(roster, col)) && !PLAIN.test(label(roster.head[col]))) return true;
  return by >= 0 && roster.rows.some((row) => { const name = flat(row[by]); return name.length > 1 && flat(value).includes(name); });
}
/**
 * 명단의 한 줄(r)로 만든 장: { page, marks: [{ key, start, end, col, from, to }] }.
 * marks 는 넣은 글이 놓인 자리다(start, end 는 새 글에서, from, to 는 본의 글에서). 크게 보기의 테두리와 누른 곳 찾기에 쓴다.
 */
export function makeSlide(slide, roster, r, links) {
  const page = copyPage(slide), marks = [], edits = new Map();
  links.forEach((refs, col) => refs.forEach((ref) => { if (!edits.has(ref.key)) edits.set(ref.key, []); edits.get(ref.key).push({ ...ref, col }); }));
  for (const [key, list] of edits) {
    const [i, row, cell] = key.split(':').map(Number), it = page.items[i], before = it?.t === 'table' ? cellAt(it, row, cell)?.cell.text || '' : it?.text;
    if (typeof before !== 'string') continue;
    let text = before, runs = it.runs, table = it, shift = 0, who = false;
    const changes = list.sort((a, b) => a.start - b.start).map((e) => {
      const old = before.slice(e.start, e.end), value = valueFor(old, roster.rows[r]?.[e.col]), tail = particle(old, value, before.slice(e.end));
      marks.push({ key, col: e.col, start: e.start + shift, end: e.start + shift + value.length, from: e.start, to: e.end });
      shift += value.length - (e.end - e.start);
      if (value && ownWords(roster, e.col, value)) who = true;
      return { start: e.start, end: e.end + tail.length, value: value + tail };
    });
    // 뒤에서부터 하나씩 바꾸며 부분 서식의 구간을 맞춘다(바꾼 글은 그 자리 첫 글자의 서식을 따른다)
    for (const { start, end, value } of changes.reverse()) {
      const next = text.slice(0, start) + value + text.slice(end);
      if (it.t === 'table') table = setCellText(table, row, cell, next);
      else runs = shiftRuns(text, next, runs, { ...it, text });
      text = next;
    }
    if (who && it.t === 'table') { const own = cellAt(table, row, cell), at = own.r * table.cols.length + own.c; table = { ...table, cells: table.cells.map((c, k) => (k === at ? { ...c, who } : c)) }; }
    page.items[i] = cleanItem(it.t === 'table' ? table : roomyText({ ...it, text, runs, ...(who ? { who } : {}) }, text), { keepSpaces: true }) || { ...it, text: '' };
  }
  return { page, marks };
}
/** 명단의 줄마다 한 장. 주제(topic)는 첫 장에만 둔다: 장마다 적으면 학생 수만큼 주제가 생긴다. */
export function makeSlides(slide, roster, links) {
  return roster.rows.map((_, r) => { const { page } = makeSlide(slide, roster, r, links); if (r) delete page.topic; return page; });
}

// ---------- 표의 칸에 차례로 ----------
/**
 * 표에서 이름을 넣을 칸: { cells: [칸 번호], named }. items 의 tableIndex 번째가 표가 아니면 칸이 없다.
 * named: 그 칸에 지금 보기 글('이름' 이나 지어낸 이름)이 적혀 있다. 자리표처럼 이름을 죽 적는 표라는 뜻이라, 이름이 모자라면 남은 칸을 비운다.
 * '이름' 이 적힌 칸이 여럿이면 그 칸들이고(칸마다 왼쪽에 번호가 적혀 있으면 번호 차례로), 칸 이름으로 한두 번 적힌 것이면 그 아래나 옆으로 이어진 빈칸(과 보기 이름)이다. 이름을 채워 둔 자리표면 그 칸들, 모두 아니면 표의 빈칸이다.
 */
export function seatsOf(slide, tableIndex) {
  const t = slide?.items?.[tableIndex];
  if (t?.t !== 'table') return { cells: [], named: false };
  const { cells, named } = findSeats(t), C = t.cols.length, owners = tableOwners(t);
  // 번호와 이름을 옆으로 두 벌 늘어놓은 명렬표는 번호 차례로 채운다
  const number = (at) => { for (let n = at - 1; n >= 0 && n % C < at % C; n--) { const v = flat(t.cells[owners[n]].text); if (v) return /^\d{1,3}번?$/.test(v) ? parseInt(v, 10) : NaN; } return NaN; };
  const nums = cells.map(number), order = nums.every((n) => n >= 0) && new Set(nums).size === nums.length;
  return { cells: order ? cells.map((at, i) => [nums[i], at]).sort((a, b) => a[0] - b[0]).map(([, at]) => at) : cells, named };
}
function findSeats(t) {
  const C = t.cols.length, owners = tableOwners(t), own = t.cells.map((_, at) => at).filter((at) => owners[at] === at);
  // 전에 이름을 넣은 표: 그때 쓴 칸을 그대로 다시 쓴다(책상 사이의 틈이나 통로에 이름이 들어가지 않게)
  const seats = own.filter((at) => t.cells[at].seat && !SEAT_WORD.test(flat(t.cells[at].text)));      // 그 뒤에 '교탁' 이나 '빈자리' 라고 적은 칸은 뺀다
  if (seats.length) return { cells: seats, named: true };
  const text = (at) => (t.cells[at].text || '').trim(), head = (at) => isHeadCell(t, Math.floor(at / C), at % C), blank = (at) => !text(at);
  const says = own.filter((at) => NAME_CELL.test(flat(text(at)))), rowOf = (at) => Math.floor(at / C);
  // 머리 줄에도 '이름' 이 둘 이상이고 그 바로 아래도 '이름' 이면 머리 줄부터 자리다(첫 줄을 색칠해 둔 자리표)
  const top = says.filter((at) => head(at)), seatTop = top.length > 1 && says.length > top.length && top.every((at) => says.includes(at + C) || says.includes(at - C)), labels = (r) => own.some((at) => rowOf(at) === r && text(at) && !says.includes(at) && !/^\d/.test(text(at)) && !SEAT_WORD.test(flat(text(at))));
  // '번호, 이름, 번호, 이름' 처럼 다른 칸 이름과 한 줄에 있고 그 아래가 비었으면 머리 줄 표시가 없어도(엑셀에서 붙인 표) 칸 이름이다
  const title = says.every((at) => rowOf(at) === rowOf(says[0]) && t.cells[at + C] && blank(at + C)) && says.length && labels(rowOf(says[0]));
  const body = title ? [] : says.filter((at) => seatTop || !head(at));
  // 이름 칸마다 오른쪽이 비어 있으면 이름을 적는 칸은 그 옆이다(신청서)
  const beside = (at) => { const c = cellAt(t, Math.floor(at / C), at % C + (t.cells[at].cs || 1)); return !!c && blank(c.r * C + c.c); };
  const apart = body.length > 2 && own.every((at) => blank(at) || says.includes(at) || SEAT_WORD.test(flat(text(at))));      // 한 칸씩 띄어 앉는 자리표
  if (body.length > 1 && (apart || !body.every(beside))) {
    // 그 아래에 더한 빈 줄도 같은 세로줄이면 자리다(칸이 모자라 표에 줄을 더한 것)
    const last = rowOf(body.at(-1)), lane = body.filter((at) => rowOf(at) === last).map((at) => at % C), more = [];
    for (let r = last + 1; r < t.rows.length && t.cells.slice(r * C, r * C + C).every((c) => !c.text); r++) more.push(...lane.map((c) => r * C + c).filter((at) => owners[at] === at));
    return { cells: [...body, ...more], named: true };
  }
  const run = (at, step) => { const out = []; for (let n = at + step; n < t.cells.length && (step > 1 || n % C); n += step) { if (owners[n] !== n) continue; if (!blank(n) && !looksName(text(n), true)) break; out.push(n); } return out; };
  const under = says.flatMap((at) => run(at, C)), right = C > 1 ? says.flatMap((at) => run(at, 1)) : [], list = (right.length > under.length ? right : under).filter((at) => !head(at)).sort((a, b) => a - b);
  if (list.length) return { cells: list, named: list.filter((at) => !blank(at)).length > 2 };
  // 이미 이름을 채운 자리표(다음 달에 자리를 다시 섞을 때): 이름이 적힌 세로줄의 칸을 다시 쓴다
  const rest = own.filter((at) => !head(at)), filled = rest.filter((at) => !blank(at)), full = (at) => text(at).length > 2 && looksName(text(at));
  if (filled.filter(full).length > 3 && filled.filter(full).length * 2 > filled.length) {
    const lanes = new Set(filled.filter(full).map((at) => at % C));
    return { cells: rest.filter((at) => lanes.has(at % C) && (blank(at) || looksName(text(at), true))), named: true };
  }
  return { cells: rest.filter(blank), named: false };
}
/**
 * 표의 칸에 이름을 왼쪽 위부터 차례로 넣는다: { slide, filled(넣은 수), left(남은 이름 수), empty(남은 칸 수) }. 장과 조각의 이름표는 그대로다.
 * shuffle: 순서를 섞는다(random 은 시험에서 바꿔 낄 수 있다). 보기 글이 적힌 칸이 남으면 비운다(찍은 종이에 '이름' 이 남지 않게).
 */
export function fillTable(slide, tableIndex, values, { shuffle = false, random = Math.random } = {}) {
  const { cells, named } = seatsOf(slide, tableIndex), list = values.map(tidy).filter(Boolean);
  if (shuffle) for (let i = list.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [list[i], list[k]] = [list[k], list[i]]; }
  const filled = Math.min(cells.length, list.length);
  if (!filled) return { slide, filled: 0, left: list.length, empty: cells.length };
  let table = slide.items[tableIndex];
  const C = table.cols.length;
  cells.forEach((at, i) => {
    table = setCellText(table, Math.floor(at / C), at % C, list[i] || '');
    // 이름을 넣는 칸마다(비운 칸도) 표시와 처음의 글자 배수를 남긴다. 긴 이름 때문에 줄었던 칸은 그 배수로 돌려놓고 새 이름에 다시 맞춘다
    const { z = 1, seat = 1, ...cell } = table.cells[at], first = Math.max(z, seat); table.cells[at] = { ...cell, ...(first === 1 ? {} : { z: first }), seat: first };
  });
  return { slide: { ...slide, items: slide.items.map((it, i) => (i === tableIndex ? cleanItem(table, { keepSpaces: true }) || it : it)) }, filled, left: list.length - filled, empty: cells.length - filled };
}
