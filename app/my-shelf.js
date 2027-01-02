// 우리 학교 묶음(색, 글꼴, 로고)과 내 틀을 이 기기(브라우저의 IndexedDB '<저장소 이름>-shelf')에 둔다. 서버로는 보내지 않는다.
// 그림 저장소(store.js)와 따로 둔 까닭: 그 저장소의 판 번호를 올리면 캐시에 남은 예전 화면이 저장소를 열지 못한다.
//   kits      칸: 우리 학교 묶음 하나씩(열쇠는 id)
//   templates 칸: 내 틀의 가벼운 줄 { id, name, ratio, pages, createdAt }. 목록은 이것만 읽는다.
//   pages     칸: 틀에 담긴 장 하나씩('<id>:<차례>'). 사진이 든 장을 여럿 한꺼번에 읽으면 아이폰이 죽던 일이 있어 하나씩 읽는다.
// 틀 하나의 줄과 장들은 한 번의 트랜잭션으로 적고 지운다. 도중에 멈추면 아무것도 적히지 않아 반쪽짜리 틀이 남지 않는다.
import { storageName } from './store.js';
import { migrateRecord, ratioOf, DEFAULT_RATIO, MAX_NAME } from './designs.js';
import { newId } from '../src/document.js';
import { relink } from '../src/links.js';
import { goesToPage, moveGo } from '../src/go.js';
import { formatWallCode } from '../src/wall.js';

export const MAX_KITS = 6;
export const MAX_TEMPLATES = 40;
export const MAX_TEMPLATE_PAGES = 40;
export const MAX_KIT_NAME = 24;
const MAX_LOGO = 3000000;                 // 로고 그림 주소의 글자 수(사진 한 장의 한도와 같다)
const KITS = 'kits', TEMPLATES = 'templates', PAGES = 'pages';

const oops = (code, message, cause) => Object.assign(new Error(message, cause === undefined ? undefined : { cause }), { code });
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// ---------- 우리 학교 묶음 ----------
// 조종 문자와 글의 방향을 바꾸는 문자를 빼고 한 줄로 만든다. 그림 문자가 반으로 잘리지 않게 글자 단위로 센다.
const line = (raw, max, blank) => Array.from(String(raw ?? '').replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ').replace(/[\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
  .replace(/\s+/g, ' ').trim()).slice(0, max).join('').trim() || blank;
const kitId = (v) => typeof v === 'string' && /^k[a-z0-9]{5,31}$/.test(v);
const hex = (v) => {
  if (typeof v !== 'string') return '';
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
  return /^#[0-9a-f]{3}$/i.test(v) ? `#${[...v.slice(1)].map((c) => c + c).join('')}`.toLowerCase() : '';
};
const fontId = (v) => (typeof v === 'string' && v.length <= 64 && /^[\w-]+$/.test(v) ? v : '');
const picture = (v) => (typeof v === 'string' && v.length <= MAX_LOGO && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : '');
const tall = (v) => typeof v === 'number' && v >= 0.02 && v <= 50;
function cleanLogo(raw) {
  const url = picture(raw?.url);
  if (!url || !tall(raw.ratio)) return null;
  const plate = picture(raw.plate);
  return { url, ratio: raw.ratio, plate, ...(plate && tall(raw.plateRatio) ? { plateRatio: raw.plateRatio } : {}) };
}
const CORNERS = ['auto', 'tl', 'tr', 'bl', 'br'];
const cleanPlace = (raw) => ({
  corner: CORNERS.includes(raw?.corner) ? raw.corner : 'auto',
  size: Number.isFinite(raw?.size) ? Math.min(40, Math.max(2, raw.size)) : 9,
  plate: raw?.plate === true, skipFirst: raw?.skipFirst === true,
});
/**
 * 우리 학교 묶음을 정리한다. 색(colors)과 로고(logo)는 없으면 null, 글꼴은 없으면 ''.
 * 이름표가 없으면 새로 붙인다. 색, 글꼴, 로고가 하나도 남지 않으면 쓸 수 없는 묶음이라 null 을 돌려준다.
 */
export function cleanKit(raw) {
  if (!isObject(raw)) return null;
  const main = hex(raw.colors?.main), accent = hex(raw.colors?.accent), paper = hex(raw.colors?.paper);
  const colors = main || accent ? { main: main || accent, accent: accent || main, ...(paper ? { paper } : {}) } : paper ? { paper } : null;
  const titleFont = fontId(raw.titleFont), bodyFont = fontId(raw.bodyFont), logo = cleanLogo(raw.logo);
  if (!colors && !titleFont && !bodyFont && !logo) return null;
  return {
    id: kitId(raw.id) ? raw.id : newId('k'), name: line(raw.name, MAX_KIT_NAME, '우리 학교'),
    colors, titleFont, bodyFont, logo, place: cleanPlace(raw.place),
    updatedAt: Number.isFinite(raw.updatedAt) && raw.updatedAt > 0 ? raw.updatedAt : 0,
  };
}

// ---------- 내 틀에 담을 장 ----------
// 얕은 곳까지 새 객체로 옮긴다. 사진처럼 긴 글은 그대로 함께 쓰므로 메모리가 두 배로 늘지 않는다.
const clone = (v) => (Array.isArray(v) ? v.map(clone) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && typeof x !== 'function').map(([k, x]) => [k, clone(x)])) : v);
const list = (slides) => (Array.isArray(slides) ? slides : []).filter(isObject);
const itemsOf = (slide) => (Array.isArray(slide.items) ? slide.items : []).filter(isObject);
// 모두 숨긴 장이면 발표할 것이 없는 자료가 되므로 숨김을 푼다(숨긴 장 하나만 틀로 담거나 골라 쓸 때).
const showSome = (slides) => (slides.length && slides.every((s) => s.hidden === true) ? slides.map(({ hidden, ...s }) => s) : slides);
/**
 * 내 틀에 담을 수 있게 정리한 장들(받은 장은 건드리지 않는다).
 * 빼는 것: 장의 이름표, 출처, 영상 파일, 녹음, 리허설로 잰 시간, 퀴즈와 한바탕 같은 활동의 연결.
 * 조각의 이름표는 둔다: 연결선이 잇는 두 조각을 이름표로 찾는다.
 */
export function templateSlides(slides) {
  const pages = list(slides);
  // 복제한 조각은 원본의 이름표(origin.elementId)를 지니고, 장을 넘길 때 그것으로 짝을 찾아 이어 움직인다. 짝이 이 틀 안에 있을 때만 남긴다.
  const seen = new Map(), see = (id) => { if (typeof id === 'string' && id) seen.set(id, (seen.get(id) || 0) + 1); };
  for (const page of pages) for (const it of itemsOf(page)) { see(it.id); see(it.origin?.elementId); }
  // 이 틀 안의 장으로 가는 링크는 그 장의 옛 이름표를 적어 두었다가 꺼내 쓸 때 새 이름표로 잇는다. 틀 밖의 장으로 가던 링크는 뺀다.
  const own = new Map(pages.filter((page) => page.id).map((page) => [page.id, page.id])), aims = new Set(pages.flatMap((page) => itemsOf(page).map((it) => (goesToPage(it.go) ? it.go.slice(1) : ''))));
  return showSome(pages.map((page) => {
    const { id, origin, source, assetRefs, voice, dur, video, activity, items, ...rest } = page;
    const code = activity?.kind === 'wall' ? formatWallCode(activity.code) : '';      // 한바탕 장에 크게 적힌 코드는 지난 판의 것이라 비운다
    return clone({ ...rest, ...(aims.has(id) ? { origin: { pageId: id } } : {}), items: moveGo(itemsOf(page), own, { only: true }).map((it) => {
      const { origin: from, source: file, assetRefs: refs, ...item } = it;
      return {
        ...item,
        ...(code && item.t === 'text' && item.text === code ? { text: '코드' } : {}),
        ...(file?.kind === 'pptx' ? { layout: 'slide' } : {}),      // PPT 에서 온 조각은 크기와 글의 한도가 다르다. 출처를 떼도 그대로 두게 적어 둔다
        ...(seen.get(from?.elementId) > 1 ? { origin: { elementId: from.elementId } } : {}),
      };
    }) });
  }));
}
/**
 * 틀의 장을 자료에 넣을 때 쓴다: 장과 조각에 새 이름표를 주고, 연결선과 이어 움직이는 짝도 새 이름표로 잇는다.
 * 같은 틀을 한 자료에 두 번 넣어도 이름표가 겹치지 않는다(장 복제하기, designs.js 의 copySlide 와 같은 규칙).
 */
export function freshSlides(slides) {
  const fresh = new Map(), far = new Map(), moved = new Map();
  const pages = list(slides).map((page) => {
    const ids = new Map();
    const items = itemsOf(page).map((it) => {
      const id = newId();
      if (it.id) { if (!ids.has(it.id)) ids.set(it.id, id); if (!fresh.has(it.id)) fresh.set(it.id, id); }
      return { ...clone(it), id };
    });
    const id = newId('p');
    for (const old of [page.origin?.pageId, page.id]) if (old && !moved.has(old)) moved.set(old, id);
    return { ...clone({ ...page, items: [] }), id, items: relink(items, ids) };
  });
  const root = (id) => { if (fresh.has(id)) return fresh.get(id); if (!far.has(id)) far.set(id, newId()); return far.get(id); };
  for (const page of pages) {
    delete page.origin;
    page.items = moveGo(page.items, moved, { only: true });
    if (page.activity) page.activity.id = newId('a');
    for (const it of page.items) { if (it.origin?.elementId) it.origin = { elementId: root(it.origin.elementId) }; else delete it.origin; }
  }
  return showSome(pages);
}

const templateId = (v) => typeof v === 'string' && /^t[a-z0-9]{5,31}$/.test(v);
const templateName = (raw) => line(raw, MAX_NAME, '이름 없는 틀');
const goodRatio = (v) => typeof v === 'string' && ratioOf(v).id === v;      // 모르는 비율이면 ratioOf 가 다른 것을 돌려준다
function cleanRow(raw) {
  if (!isObject(raw) || !templateId(raw.id) || !Number.isInteger(raw.pages) || raw.pages < 1 || raw.pages > MAX_TEMPLATE_PAGES) return null;
  return { id: raw.id, name: templateName(raw.name), ratio: goodRatio(raw.ratio) ? raw.ratio : DEFAULT_RATIO, pages: raw.pages, createdAt: Number.isFinite(raw.createdAt) && raw.createdAt > 0 ? raw.createdAt : 0 };
}
// 그림을 저장하고 읽을 때와 같은 정리를 거친다(모르는 값은 버리고, 열 수 없는 장이면 오류를 낸다).
function cleanPage(slide) {
  const { id, ...page } = migrateRecord({ id: 'dtemplate', ratio: DEFAULT_RATIO, slides: [slide] }).slides[0];
  return page;
}

// ---------- 이 기기의 저장소 ----------
const closed = (cause) => oops('SHELF_CLOSED', '이 브라우저에서는 내 틀과 우리 학교를 저장할 수 없어요.', cause);
let dbJob = null, dbName = '';
function open() {
  const name = `${storageName()}-shelf`;
  if (dbJob && dbName === name) return dbJob;
  dbName = name;
  const job = new Promise((resolve, reject) => {
    let late = false;
    const q = indexedDB.open(name, 1);     // 저장소가 막힌 브라우저에서는 여기서 바로 오류가 난다
    q.onupgradeneeded = () => {
      for (const store of [KITS, TEMPLATES]) if (!q.result.objectStoreNames.contains(store)) q.result.createObjectStore(store, { keyPath: 'id' });
      if (!q.result.objectStoreNames.contains(PAGES)) q.result.createObjectStore(PAGES);
    };
    q.onsuccess = () => {
      const db = q.result, forget = () => { if (dbJob === job) dbJob = null; };
      if (late) { db.close(); return; }
      db.onclose = forget;                                             // 브라우저가 연결을 끊으면 다음에 다시 연다
      db.onversionchange = () => { db.close(); forget(); };            // 다른 창이 저장소를 고치거나 지울 때 길을 막지 않는다
      resolve(db);
    };
    q.onerror = () => reject(q.error);
    q.onblocked = () => { late = true; reject(new Error('blocked')); };
  }).catch((error) => { if (dbJob === job) dbJob = null; throw closed(error); });
  return (dbJob = job);
}
const noRoom = (error) => error?.name === 'QuotaExceededError' || /quota|disk|no.?space/i.test(`${error?.name} ${error?.message}`);
/**
 * 트랜잭션 하나로 한다. work(칸을 꺼내는 함수, { on, stop, give }).
 * on(요청, 다음 일): 요청이 끝나면 이어서 한다. stop(오류): 적던 것을 모두 거두고 그 오류로 끝낸다. give(값): 돌려줄 값.
 * 다 적힌 뒤에만 끝났다고 알린다(공간이 모자라면 마지막에야 실패하기도 한다).
 */
async function run(stores, mode, work) {
  let tx;
  // 아이폰은 화면을 껐다 켜면 저장소 연결이 끊겨 있을 때가 있다. 한 번은 새로 열어 본다.
  try { tx = (await open()).transaction(stores, mode); }
  catch (error) { if (error?.code === 'SHELF_CLOSED') throw error; dbJob = null; try { tx = (await open()).transaction(stores, mode); } catch (again) { throw again?.code === 'SHELF_CLOSED' ? again : closed(again); } }
  return new Promise((resolve, reject) => {
    let value, why = null;
    const stop = (error) => { why ||= error; try { tx.abort(); } catch { /* 이미 끝났다 */ } };
    const guard = (fn) => (...args) => { try { fn(...args); } catch (error) { stop(error); } };
    const on = (q, then) => { q.onsuccess = guard(() => then(q.result)); };
    tx.oncomplete = () => resolve(value);
    tx.onabort = () => {
      const error = why || tx.error || new Error('aborted');
      reject(mode === 'readwrite' && noRoom(error) ? oops('SHELF_FULL', '이 기기의 저장 공간이 모자라요.', error) : error);
    };
    guard(work)((name) => tx.objectStore(name), { on, stop, give: (v) => { value = v; } });
  });
}

/** 저장해 둔 우리 학교 묶음들(최근에 고친 것부터). 쓸 수 없게 된 것은 뺀다. */
export async function listKits() {
  const all = await run([KITS], 'readonly', (store, { on, give }) => on(store(KITS).getAll(), give));
  return all.map((raw) => { const kit = cleanKit(raw); return kit?.id === raw?.id ? kit : null; }).filter(Boolean)
    .sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id));
}
/** 묶음을 저장하고 저장한 것을 돌려준다. 이미 있는 id 면 고쳐 적는다. 새 것이 한도를 넘으면 code 가 'KIT_LIMIT' 이다. */
export async function saveKit(kit) {
  const made = cleanKit({ ...kit, updatedAt: Date.now() });
  if (!made) throw oops('KIT_EMPTY', '색, 글꼴, 로고 가운데 하나는 있어야 해요.');
  await run([KITS], 'readwrite', (store, { on, stop }) => on(store(KITS).getAllKeys(), (keys) => {
    if (!keys.includes(made.id) && keys.length >= MAX_KITS) stop(oops('KIT_LIMIT', `우리 학교는 ${MAX_KITS}개까지 저장할 수 있어요.`));
    else store(KITS).put(made);
  }));
  return made;
}
export const removeKit = (id) => run([KITS], 'readwrite', (store) => { store(KITS).delete(String(id)); });

/**
 * 장들을 내 틀로 저장하고 그 줄을 돌려준다. 담을 수 없는 것은 templateSlides 로 여기서 뺀다.
 * 오류의 code: 'TEMPLATE_LIMIT'(틀 수), 'PAGE_LIMIT'(장 수), 'TEMPLATE_EMPTY'(담을 장이 없음), 'SHELF_FULL'(저장 공간).
 */
export async function saveTemplate({ name, ratio, slides } = {}) {
  const pages = list(slides);
  if (!pages.length) throw oops('TEMPLATE_EMPTY', '틀에 담을 장이 없어요.');
  if (pages.length > MAX_TEMPLATE_PAGES) throw oops('PAGE_LIMIT', `틀 하나에 ${MAX_TEMPLATE_PAGES}장까지 담을 수 있어요.`);
  if (!goodRatio(ratio)) throw oops('TEMPLATE_RATIO', '장의 모양을 알 수 없어요.');
  const made = templateSlides(pages).map(cleanPage);
  const row = { id: newId('t'), name: templateName(name), ratio, pages: made.length, createdAt: Date.now() };
  await run([TEMPLATES, PAGES], 'readwrite', (store, { on, stop }) => on(store(TEMPLATES).count(), (n) => {
    if (n >= MAX_TEMPLATES) { stop(oops('TEMPLATE_LIMIT', `내 틀은 ${MAX_TEMPLATES}개까지 저장할 수 있어요.`)); return; }
    store(TEMPLATES).put(row);
    made.forEach((page, i) => store(PAGES).put(page, `${row.id}:${i}`));
  }));
  return row;
}
/** 내 틀의 줄들(최근에 만든 것부터). 장은 읽지 않는다. */
export async function listTemplates() {
  const all = await run([TEMPLATES], 'readonly', (store, { on, give }) => on(store(TEMPLATES).getAll(), give));
  return all.map(cleanRow).filter(Boolean).sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
}
/** 틀에 담긴 장 하나(i: 0부터). 없으면 null. */
export async function readTemplatePage(id, i = 0) {
  const raw = await run([PAGES], 'readonly', (store, { on, give }) => on(store(PAGES).get(`${id}:${i}`), give));
  return raw ? cleanPage(raw) : null;
}
export const readTemplateCover = (id) => readTemplatePage(id, 0);
/** 틀에 담긴 장들(차례대로 하나씩 읽는다). only 를 주면 그 번호의 장만. 틀이나 장이 없으면 null. */
export async function readTemplate(id, only = null) {
  const row = cleanRow(await run([TEMPLATES], 'readonly', (store, { on, give }) => on(store(TEMPLATES).get(String(id)), give)));
  if (!row) return null;
  const out = [];
  for (let i = 0; i < row.pages; i++) {
    if (only && !only.includes(i)) continue;
    const page = await readTemplatePage(id, i);
    if (!page) return null;                // 읽는 사이에 다른 창에서 지웠다
    out.push(page);
  }
  return out;
}
/** 이름을 바꾸고 고친 줄을 돌려준다. 이미 지운 틀이면 code 가 'TEMPLATE_MISSING' 이다. */
export async function renameTemplate(id, name) {
  return run([TEMPLATES], 'readwrite', (store, { on, stop, give }) => on(store(TEMPLATES).get(String(id)), (raw) => {
    const row = cleanRow(raw);
    if (!row) { stop(oops('TEMPLATE_MISSING', '이미 지운 틀이에요.')); return; }
    row.name = templateName(name);
    store(TEMPLATES).put(row);
    give(row);
  }));
}
/** 내 틀과 우리 학교 묶음을 모두 지운다. 여럿이 돌려 쓰는 기기에서 다음 사람에게 넘기기 전에 쓴다. */
export const clearShelf = () => run([KITS, TEMPLATES, PAGES], 'readwrite', (store) => { for (const name of [KITS, TEMPLATES, PAGES]) store(name).clear(); });
/** 틀과 그 장들을 함께 지운다. */
export const removeTemplate = (id) => run([TEMPLATES, PAGES], 'readwrite', (store) => {
  store(TEMPLATES).delete(String(id));
  store(PAGES).delete(IDBKeyRange.bound(`${id}:`, `${id}:\uffff`));
});
