// 찾아 바꾸기: 모든 장의 글상자 · 연결선 위의 글(과 고르면 발표자 노트)에서 글을 찾고 바꾼다(화면을 모르는 순수한 함수).
// 잠긴 요소는 건너뛴다(캔바와 같다). 바꾼 글이 그 요소의 글자 한도를 넘으면 그 요소는 바꾸지 않고 센다.
import { cleanNotes } from '../src/document.js';
import { LINK_LABEL_MAX } from '../src/links.js';
import { listLines, tidyList } from '../src/lists.js';
import { carryRuns, shiftRuns } from '../src/runs.js';
import { TABLE_LIMITS, setCellText, tableLength, tableTexts } from '../src/table.js';

// 요소에서 찾을 글이 든 칸: 글상자(글을 담은 도형도)는 text, 연결선은 선 위의 글(label). 쪽 번호와 모든 장의 짧은 글(foot)은 놓는 곳에서 한꺼번에 바꾸므로 찾지 않는다.
const fieldOf = (it) => (it?.lock || it?.foot ? null : it?.t === 'text' ? 'text' : it?.t === 'link' && typeof it.label === 'string' ? 'label' : null);

// 빈칸은 어떤 빈칸과도 맞는다(줄바꿈은 빼고). 틀의 제목에는 모양을 맞추려 좁은 빈칸을 쓴 곳이 있다.
const pattern = (find, caseSensitive) => new RegExp(String(find).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[^\\S\\n]'), caseSensitive ? 'g' : 'gi');
const countIn = (text, re) => (typeof text === 'string' && text ? (text.match(re) || []).length : 0);
// 그 칸에서 찾은 곳들. 목록의 머리표와 번호는 저절로 붙는 것이라 거기에 걸친 곳은 뺀다.
function hitsIn(it, key, re) {
  const hits = [...String(it[key] || '').matchAll(re)], heads = key === 'text' && it.list ? listLines(it.text).filter((row) => row.item).map((row) => [row.at, row.at + row.item.head]) : [];
  return heads.length ? hits.filter((m) => !heads.some(([s, e]) => m.index < e && m.index + m[0].length > s)) : hits;
}

/** 찾은 곳: { total, slides: [{ index, count }] } (찾을 글이 비면 0). */
export function findText(slides, { find = '', caseSensitive = false, notes = true } = {}) {
  if (!find) return { total: 0, slides: [] };
  const re = pattern(find, caseSensitive), out = [];
  (Array.isArray(slides) ? slides : []).forEach((slide, index) => {
    let count = 0;
    for (const it of slide?.items || []) { const key = fieldOf(it); if (key) count += hitsIn(it, key, re).length; else if (it?.t === 'table' && !it.lock) for (const text of tableTexts(it)) count += countIn(text, re); }
    if (notes) count += countIn(slide?.notes, re);
    if (count) out.push({ index, count });
  });
  return { total: out.reduce((n, v) => n + v.count, 0), slides: out };
}

/**
 * 모두 바꾼다. limit(item) 은 그 글상자에 넣을 수 있는 글자 수.
 * 돌려주는 것: { slides(새 목록, 바뀌지 않은 장은 같은 객체), count(바꾼 곳), skipped(한도를 넘어 바꾸지 않은 글상자 수) }
 */
export function replaceText(slides, { find = '', replace = '', caseSensitive = false, notes = true, limit = () => Infinity } = {}) {
  const list = Array.isArray(slides) ? slides : [];
  if (!find) return { slides: list, count: 0, skipped: 0 };
  const re = pattern(find, caseSensitive);
  let count = 0, skipped = 0;
  const next = list.map((slide) => {
    let changed = false;
    const items = (slide?.items || []).map((it) => {
      const key = fieldOf(it);
      // 표: 칸마다 바꾼다. 한 칸이나 표 전체의 한도를 넘게 되는 칸은 그대로 두고 센다.
      if (it?.t === 'table' && !it.lock) {
        let table = it;
        it.cells.forEach((cell, at) => {
          const hits = countIn(cell.text, re), C = it.cols.length;
          if (!hits) return;
          const text = cell.text.replace(re, () => replace);
          if (text.length > TABLE_LIMITS.text || tableLength(table) - cell.text.length + text.length > TABLE_LIMITS.total) { skipped++; return; }
          count += hits; changed = true;
          table = setCellText(table, Math.floor(at / C), at % C, text);
        });
        return table;
      }
      if (!key) return it;
      const found = hitsIn(it, key, re), hits = found.length;
      if (!hits) return it;
      let text = it[key];
      for (const m of found.slice().reverse()) text = text.slice(0, m.index) + replace + text.slice(m.index + m[0].length);
      // 선 위의 글은 한 줄 · LINK_LABEL_MAX 자. 비면 글을 뗀다.
      if (key === 'label') {
        const label = text.replace(/\s+/g, ' ').trim();
        if (Array.from(label).length > LINK_LABEL_MAX) { skipped++; return it; }
        count += hits; changed = true;
        const { label: _, ...rest } = it;
        return label ? { ...it, label } : rest;
      }
      const neat = it.list ? tidyList(text) : null;            // 목록: 바꾼 뒤에도 번호와 머리표가 가지런하게
      if ((neat?.text || text).length > limit(it)) { skipped++; return it; }
      count += hits; changed = true;
      if (!it.runs?.length) return { ...it, text: neat?.text ?? text };
      // 부분 서식: 찾은 곳을 뒤에서부터 하나씩 바꾸며 구간을 맞춘다(바꾼 글은 찾은 글의 첫 글자 서식을 따른다).
      let now = it[key], runs = it.runs;
      for (const m of found.reverse()) {
        const after = now.slice(0, m.index) + replace + now.slice(m.index + m[0].length);
        runs = shiftRuns(now, after, runs, { ...it, text: now });
        now = after;
      }
      return neat ? { ...it, text: neat.text, runs: carryRuns(runs, neat.segs, neat.text, it) } : { ...it, text, runs };
    });
    let out = changed ? { ...slide, items } : slide;
    const hits = notes ? countIn(slide?.notes, re) : 0;
    if (hits) {
      const text = cleanNotes(slide.notes.replace(re, () => replace));
      count += hits;
      out = { ...out };
      if (text) out.notes = text; else delete out.notes;
    }
    return out;
  });
  return { slides: next, count, skipped };
}
