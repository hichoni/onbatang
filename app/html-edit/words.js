// 낱말 찾기와 바꾸기, 글꼴 이름 바꾸기의 셈. 화면은 tool-words.js 가 맡는다.
// 틀에 묻지 않고, 원본의 사본에 지금까지 고친 것을 적어 놓고 글 조각마다 찾는다. 찾은 글이 든 요소마다 고친 것 하나를 만든다.
const MARK = 'data-oe', LONG = 200000, QUIET = 'script,style,template,noscript,title,desc,metadata';
const INLINE = new Set('a abbr b bdi bdo big cite code em font i kbd label mark q ruby s samp small span strong sub sup time tspan u var wbr'.split(' '));
const flat = (text) => text.replace(/\s+/g, ''), tidyLine = (text) => text.replace(/\s+/g, ' ').trim(), plainText = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const parts = (word) => word.trim().split(/\s+/), times = (text, find) => (text.match(find) || []).length;
/** 파일에서 줄을 바꿔 적은 글도 찾게, 띄어쓰기는 빈칸이 몇 개든 같은 것으로 본다. */
const patternOf = (word) => new RegExp(parts(word).map(plainText).join('\\s+'), 'g');
/** 줄바꿈(\u0001)이나 꾸민 글자의 사이에 걸친 낱말까지 찾는다. */
const acrossOf = (word) => new RegExp(parts(word).map((v) => [...v].map(plainText).join('\\u0001?')).join('[\\s\\u0001]+'), 'g');
/** 스크립트 안의 말. 영어 낱말은 변수 이름의 한 토막을 세지 않는다. */
const codeOf = (word) => new RegExp(`${/^\w/.test(word.trim()) ? '(?<![\\w$])' : ''}${patternOf(word).source}${/\w$/.test(word.trim()) ? '(?![\\w$])' : ''}`, 'g');
const isVector = (node) => node.namespaceURI === 'http://www.w3.org/2000/svg' && node.localName !== 'svg';
const linesOf = (node) => (node.localName === 'text' ? [...node.children].filter((c) => c.localName === 'tspan') : []);
const vectorText = (node) => { const rows = linesOf(node); return rows.length > 1 ? rows.map((n) => n.textContent).join('\n') : node.textContent; };
/** 한 줄로 이은 글. 줄바꿈과 칸의 사이는 띄운다. */
const spoken = (node) => [...node.childNodes].map((c) => (c.nodeType === 3 ? c.data : c.nodeType !== 1 || c.matches(QUIET) ? '' : c.localName === 'br' ? ' ' : INLINE.has(c.localName) ? spoken(c) : ` ${spoken(c)} `)).join('');
const hasWords = (e) => e.html !== undefined || e.text !== undefined;
/** 칸 안에 따로 넣은 것들과, 그것을 뺀 그 칸만의 사본 */
const aparts = (node) => [...node.querySelectorAll(`[${MARK}]`)].filter((n) => /^n[^-]+$/.test(n.getAttribute(MARK))), own = (node) => { const c = node.cloneNode(true); aparts(c).forEach((n) => n.remove()); return c; };

/** 지금까지 고친 모습의 사본. 원본에 바로 적지 않는 것(스크립트가 만든 요소에서 고친 글, 여러 줄 벡터 글)도 목록의 글로 채운다. */
function copyNow({ inside: { doc, bake, at } }, edits) {
  const ids = new Set([...doc.querySelectorAll(`[${MARK}]`)].map((n) => n.getAttribute(MARK))); for (const e of edits) ids.add(e.id);
  const now = bake(doc.cloneNode(true), edits, ids);
  for (const e of edits) {
    if (!hasWords(e)) continue; let node = at(now, e.id);
    if (!node) {
      const tag = e.add?.tag || e.path?.steps.at(-1)?.[0]; if (!tag) continue;
      node = e.svg ? now.createElementNS('http://www.w3.org/2000/svg', tag) : now.createElement(tag); node.setAttribute(MARK, e.id); now.body.append(node);
    }
    if (e.text === undefined) { const box = now.createElement('template'); box.innerHTML = e.html; if (flat(own(box.content).textContent) !== flat(own(node).textContent)) { const put = aparts(node); node.innerHTML = e.html; aparts(node).forEach((n) => n.remove()); node.append(...put); } continue; }
    const rows = linesOf(node); if (rows.length < 2) { node.textContent = e.text; continue; }
    const list = e.text.split('\n'); while (rows.length < list.length) { const more = rows.at(-1).cloneNode(false); rows.at(-1).after(more); rows.push(more); }
    rows.forEach((row, i) => { row.textContent = list[i] ?? ''; });
  }
  return now;
}
function lookWords(source, word, edits) {
  const now = copyNow(source, edits), find = patternOf(word), found = new Map(), byId = new Map(edits.map((e) => [e.id, e]));
  const editOf = (n) => byId.get(n.getAttribute(MARK)), gone = (n) => editOf(n)?.css.display === 'none';      // 지운 것 안의 글은 찾지 않는다
  let line = '', whole = 0, stuck = 0;
  /** 이미 글을 고친 바깥 칸이나 새로 넣은 칸이 있으면 그 칸의 글로 적는다. 없으면 글이 든 요소. */
  const homeOf = (t) => {
    let home = null; for (let p = t.parentElement; p && p !== now.body && !(home && editOf(home).add); p = p.parentElement) { const e = editOf(p); if (e && (e.add || hasWords(e))) home = p; }
    home ||= t.parentElement.closest(`[${MARK}]`); if (!home || !isVector(home) || editOf(home)?.html !== undefined) return home;
    return !home.children.length || (linesOf(home).length > 1 && t.parentElement !== home) ? home : null;      // 꾸민 글자가 섞인 벡터 글은 글만 바꿀 수 없다
  };
  (function walk(node) {
    for (const c of node.childNodes) {
      if (c.nodeType === 3) {
        line += c.data; const count = times(c.data, find); if (!count) continue; whole += count;
        const home = homeOf(c); if (!home) { stuck += count; continue; }
        const at = found.get(home) || { texts: [], count: 0 }; at.texts.push(c); at.count += count; found.set(home, at);
      } else if (c.nodeType !== 1 || c.matches(QUIET) || gone(c)) continue;
      else if (c.localName === 'br') line += '\u0001';
      else { const wall = INLINE.has(c.localName) ? '' : '\u0002'; line += wall; walk(c); line += wall; }
    }
  })(now.body);
  // 고칠 곳끼리 안팎이면 바깥 하나로 합친다. 새로 넣은 것은 바깥 칸과 따로 적혀 있어 합치지 않는다.
  const places = new Map();
  for (const [node, v] of found) {
    let top = node; for (let p = node; p && !editOf(top)?.add; p = p.parentElement) if (found.has(p)) top = p;
    const at = places.get(top) || { texts: [], count: 0 }; at.texts.push(...v.texts); at.count += v.count; places.set(top, at);
  }
  return { places, broken: stuck + Math.max(0, times(line.replace(/\s*\u0001\s*/g, '\u0001'), acrossOf(word)) - whole), code: [...source.inside.doc.scripts].reduce((n, s) => n + times(s.textContent, codeOf(word)), 0) };
}
/** 찾은 곳들과, 글이 나뉘어 있거나(broken) 스크립트 안에 있어(code) 바꿀 수 없는 수. words 는 낱말의 앞뒤 글 */
export function findWords(source, word, edits) {
  if (!word.trim()) return { places: [], broken: 0, code: 0 };
  const { places, broken, code } = lookWords(source, word, edits);
  return { broken, code, places: [...places].map(([node, { count }]) => {
    const text = tidyLine(isVector(node) ? vectorText(node) : spoken(own(node))), from = Math.max(0, text.search(patternOf(word)) - 10);
    return { id: node.getAttribute(MARK), count, words: `${from ? '…' : ''}${text.slice(from, from + 70)}${text.length > from + 70 ? '…' : ''}` };
  }) };
}
/** 낱말을 바꾼 다음 목록. only 가 있으면 그 번호의 곳만 바꾼다. skipped 는 글이 너무 길어 건너뛴 곳 */
export function replaceWords(source, word, to, edits, only = null) {
  const { places } = lookWords(source, word, edits), find = patternOf(word), skipped = []; let next = edits, count = 0;
  for (const [node, v] of places) {
    const id = node.getAttribute(MARK); if (only && !only.includes(id)) continue;
    for (const t of v.texts) t.data = t.data.replace(find, () => to);
    const from = source.inside.at(source.inside.doc, id), old = next.find((e) => e.id === id), more = isVector(node) && old?.html === undefined ? { svg: true, text: vectorText(node) } : { html: own(node).innerHTML };
    if (more.html?.length > LONG) { skipped.push(id); continue; }
    const inner = new Set([...own(node).querySelectorAll(`[${MARK}]`)].map((n) => n.getAttribute(MARK)));      // 안쪽에서 따로 고친 글은 이 글에 함께 들어 있다
    next = next.map((e) => { if (!inner.has(e.id) || !hasWords(e)) return e; const { html, text, split, orig, ...rest } = e; return rest; }).filter((e) => !inner.has(e.id) || Object.keys(e.css).length || e.src !== undefined);
    const box = from?.cloneNode(true); box?.querySelectorAll('script,style,template,noscript').forEach((n) => n.remove());
    const made = { ...(from ? { sig: `${from.localName}|${flat(box.textContent).slice(0, 60)}` } : {}), css: {}, ...old, id, ...more };
    next = old ? next.map((e) => (e.id === id ? made : e)) : [...next, made]; count += v.count;
  }
  return { edits: next, count, skipped };
}
/** 온바탕 글꼴의 자료(embeddedHtmlFont)를 원본이 쓰는 글꼴 이름으로 적는다. */
export const fontAs = (css, name) => css.replace(/@font-face\{font-family:"[^"]*"/, () => `@font-face{font-family:"${name}"`);
