// 복사 링크(공용 온바탕): 내보내기의 "링크 공유"로 만든 링크(…/app/?copy=코드)를 열면
// 그 자료(PPT 파트 여러 개 포함)를 이 브라우저에 사본으로 내려받아 바로 고친다. 로그인은 없다. 보낸 사람의 자료는 바뀌지 않는다.
// 링크는 둘이다: GBE-AI Lab 선생님의 링크(GBE-AI Lab이 만든다)와, 누구나 공용 온바탕에서 만드는 7일 링크(createGuestLinks: 만든 때부터 7일만 열리고 그 뒤에는 서버에서 지워진다).
// 서버: GBE-AI Lab의 공개 함수 onbatang_copy_info · onbatang_copy_part · onbatang_guest_copy_*(로그인 없이 부르는 열쇠로), 바탕 영상은 onbatang-copy-videos/<코드>/<sha>.
import { cleanRecord, isDesignId, newDesignId, MAX_SLIDES } from './designs.js';
import {HTML_FILE_MAX_BYTES, htmlFits} from '../src/html-file.js';

export const COPY_PARAM = 'copy';
const GAILAB = { url: 'https://wiaciazdsnhzgwplwjpu.supabase.co', key: 'sb_publishable_uYeQYITkob0HiEHUCaUZPA_w_1GXN_Q' };
const VIDEO_REF = /^([a-f0-9]{32})-d[a-z0-9]{6,24}$/;
/** 링크의 코드(12자리 16진수)만 받는다. */
export const copyCode = (value) => { const code = String(value || '').trim().toLowerCase(); return /^[0-9a-f]{12}$/.test(code) ? code : ''; };

const MESSAGES = {
  onbatang_copy_not_found: '열 수 없는 링크예요. 보낸 사람이 링크를 껐거나 지웠어요.',
  onbatang_copy_expired: '7일이 지나 사라진 링크예요. 보낸 사람에게 새 링크나 온바탕 파일을 달라고 해 주세요.',
  onbatang_copy_not_ready: '보낸 사람이 아직 자료를 올리는 중이에요. 잠시 뒤 링크를 다시 열어 주세요.',
  onbatang_copy_changed: '보낸 사람이 그사이 자료를 새로 올렸어요. 링크를 다시 열어 주세요.',
  onbatang_copy_view_only: '보기 전용 링크예요. 재생 화면으로 열어요.',
  copy_newer: '더 새 판의 온바탕에서 만든 자료예요. 화면을 새로 고친 뒤 링크를 다시 열어 주세요.',
};
export function copyMessage(error) {
  const text = String(error?.message || error || '');
  for (const [code, message] of Object.entries(MESSAGES)) if (text.includes(code)) return message;
  if (/function .* does not exist|Could not find the function|PGRST202/i.test(text)) return '링크 서버가 아직 준비되지 않았어요. 보낸 사람에게 알려 주세요.';
  if (/fetch|network|Failed|timeout|abort/i.test(text)) return '인터넷 연결이 원활하지 않아요. 잠시 뒤 링크를 다시 열어 주세요.';
  return '링크의 자료를 받지 못했어요. 잠시 뒤 다시 열어 주세요.';
}

/** 링크의 자료 받기: { title, records(서버에 올라간 그대로), videos: Map(영상 열쇠 → Blob) }. onProgress({ completed, total, phase }) */
// GBE-AI Lab의 공개 함수 부르기(로그인 없이 부르는 열쇠만 싣는다. 쿠키 · 인증 정보는 싣지 않는다).
function publicRpc({ url, key, get, timeoutMs }) {
  const base = String(url).replace(/\/+$/, '');
  return async function rpc(name, args) {
    const response = await get(`${base}/rest/v1/rpc/${name}`, { method: 'POST', credentials: 'omit', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(timeoutMs) });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw Object.assign(Error(data?.message || `copy_http_${response.status}`), { code: data?.code });
    return data;
  };
}
export function createCopyIntake({ url = GAILAB.url, key = GAILAB.key, fetch: get = globalThis.fetch.bind(globalThis), timeoutMs = 60000 } = {}) {
  const base = String(url).replace(/\/+$/, ''), rpc = publicRpc({ url, key, get, timeoutMs });
  async function video(code, sha) {
    try {
      const response = await get(`${base}/storage/v1/object/onbatang-copy-videos/${code}/${sha}`, { credentials: 'omit', headers: { apikey: key }, signal: AbortSignal.timeout(timeoutMs * 3) });
      return response.ok ? await response.blob() : null;
    } catch (error) { console.warn(error); return null; }
  }
  return {
    // view: 보기 링크도 받는다(재생기). 아니면 보기 링크는 사본으로 받지 않는다(onbatang_copy_view_only: 받는 쪽이 재생기로 보낸다).
    async take(code, { onProgress = () => {}, view = false } = {}) {
      const info = await rpc('onbatang_copy_info', { p_code: code });
      if (info?.expired) throw Error('onbatang_copy_expired');      // 7일이 지난 7일 링크
      if (info?.mode === 'view' && !view) throw Error('onbatang_copy_view_only');
      const total = Number(info?.parts) || 0, parts = [];
      onProgress({ phase: 'part', completed: 0, total });
      for (let n = 0; n < total; n++) {
        parts.push(await rpc('onbatang_copy_part', { p_code: code, p_n: n, p_version: info.version }));
        onProgress({ phase: 'part', completed: n + 1, total });
      }
      const records = joinParts(parts);   // 조각으로 나눠 올린 큰 그림은 다시 한 그림으로
      const refs = [...new Set(records.flatMap((r) => (r?.slides || []).map((s) => s?.video?.src)).filter((src) => VIDEO_REF.test(src || '')))];
      const videos = new Map();
      for (const [i, src] of refs.entries()) {
        onProgress({ phase: 'video', completed: i, total: refs.length });
        const blob = await video(code, VIDEO_REF.exec(src)[1]);
        if (blob?.size) videos.set(src, blob);
      }
      return { title: String(info?.title || ''), records, videos, mode: info?.mode === 'view' ? 'view' : 'edit', expiresAt: info?.expiresAt || null };
    },
  };
}

// ---------- 7일 링크: 누구나(GBE-AI Lab 회원이 아니어도) 공용 온바탕에서 만드는 복사 링크 ----------
// 만든 때부터 7일만 열리고, 그 뒤에는 자료가 서버에서 지워진다. 사진 포함 60MB까지, HTML 한 장은 100MiB까지(큰 그림은 조각 파트로 나눠 올린다 · 파트 20개,
// 파트 하나 30MB까지), 바탕 영상은 싣지 않는다.
// 한 곳(접속 주소)에서 하루 5개까지(서버가 센다). 다시 올리기 · 지우기는 만들 때 받은 비밀 열쇠(token)로만 하고, 열쇠는 이 브라우저에만 둔다.
// 링크 주소는 GBE-AI Lab의 복사 링크 페이지다: 카카오톡 · 메신저에 붙이면 그 자료의 제목 · 첫 장이 보이고, 열면 곧바로 공용 온바탕(?copy=코드)으로 간다.
export const GUEST_DAYS = 7, GUEST_PER_DAY = 5, GUEST_MAX_PARTS = 20, GUEST_PART_MAX_BYTES = 30000000, GUEST_MAX_BYTES = 60000000;
// 주소는 짧게(카톡 · 칠판 · QR): 고치기 링크 gbe.ai.kr/c/코드 = onbatang-copy.html?c=코드, 보기 링크 gbe.ai.kr/p/코드 = onbatang-play.html?c=코드.
// GBE-AI Lab이 짧은 주소에서 원래 페이지를 그대로 열고 미리보기도 붙인다(netlify/edge-functions/onbatang-card.js). 예전 긴 주소도 계속 열린다.
export const LINK_ORIGIN = 'https://gbe.ai.kr';
export const guestUrl = (code) => `${LINK_ORIGIN}/c/${copyCode(code)}`;
// 보기 링크(받은 사람이 발표처럼 그대로 본다 · 고칠 수 없다)의 재생 페이지(GBE-AI Lab). 회원 링크 · 7일 링크가 함께 쓴다.
export const playUrl = (code) => `${LINK_ORIGIN}/p/${copyCode(code)}`;
export const linkUrl = (code, mode) => (mode === 'view' ? playUrl(code) : guestUrl(code));
const bytesOf = (value) => new TextEncoder().encode(JSON.stringify(value)).length;

// ---------- 큰 그림은 조각 파트로 나눠 싣는다(7일 링크 · GBE-AI Lab 회원 링크가 함께 쓴다) ----------
// 링크 서버(GBE-AI Lab의 작은 DB)는 파트 하나를 받을 때 그 본문을 통째로 풀어서, 파트가 클수록 아주 느려진다.
// 운영에서 잰 값(2026-11-11): 파트 5MB 0.5초 · 10MB 6초 · 25MB는 20초를 넘겨 시간 초과. 그래서 그림 하나가 PART_TARGET_BYTES 를 넘으면
// 장을 차례대로 나눠 여러 파트로 올리고(조각마다 piece: { i, n }), 받는 쪽(createCopyIntake.take → joinParts)이 이어 붙여 한 그림으로 되돌린다.
// 장 하나가 목표보다 크면 그 장만으로 한 파트다. 파트 수가 maxParts 를 넘으면 목표를 키워(cap 까지) 다시 나눈다.
export const PART_TARGET_BYTES = 4000000;
// HTML 한 장은 원문을 나눠 전송한다. JSON 이스케이프·한글 바이트까지 세고 서로게이트 쌍은 나누지 않는다.
function htmlRanges(html, budget) {
  const ranges = [];
  let from = 0, bytes = 2; // two JSON string quotes
  for (let i = 0; i < html.length;) {
    const c = html.codePointAt(i);
    let added;
    if (c > 0xffff) added = 4;
    else if (c >= 0xd800 && c <= 0xdfff) added = 6; // JSON escapes lone surrogates
    else if (c > 0x7ff) added = 3;
    else if (c > 127 || c === 34 || c === 92) added = 2;
    else if (c < 32) added = (c >= 8 && c <= 13 && c !== 11) ? 2 : 6;
    else added = 1;
    if (bytes + added > budget) {
      if (i === from || added + 2 > budget) throw Error('onbatang_copy_invalid');
      ranges.push({from, to: i, bytes});
      from = i;
      bytes = 2;
    }
    bytes += added;
    i += c > 0xffff ? 2 : 1;
  }
  if (from < html.length) ranges.push({from, to: html.length, bytes});
  return ranges.map((range, i) => ({...range, i, n: ranges.length, length: html.length}));
}
// Avoid serializing a large presentation again just to count bytes.
function slideBytes(slide) {
  const html = slide?.web?.html;
  if (typeof html !== 'string' || html.length < 262144) return bytesOf(slide);
  if (!htmlFits(html)) throw Error('onbatang_copy_invalid');
  return bytesOf({...slide, web: {...slide.web, html: ''}}) + htmlRanges(html, Infinity)[0].bytes - 2;
}
export function recordBytes(record) {
  if (!Array.isArray(record?.slides) || !record.slides.some(s => typeof s?.web?.html === 'string')) return bytesOf(record);
  return bytesOf({...record, slides: []}) + Math.max(0, record.slides.length - 1)
    + record.slides.reduce((sum, slide) => sum + slideBytes(slide), 0);
}
/** 나눌 자리: [{ r(그림 차례), from, to(장 범위), i, n(그 그림의 조각 수), bytes(파트의 대략 크기) }]. 크기는 JSON 바이트(서버와 같다). */
export function pieceRanges(records, { target = PART_TARGET_BYTES, maxParts = Infinity, cap = 30000000 } = {}) {
  const list = Array.isArray(records) ? records : [];
  const sizes = list.map((record) => (Array.isArray(record?.slides) ? record.slides : []).map((slide) => slideBytes(slide) + 1));
  const heads = list.map((record) => { const { slides, ...meta } = record || {}; return bytesOf({ ...meta, slides: [], piece: { i: 0, n: 0 } }) + 8; });
  const plan = (goal) => {
    const out = [];
    list.forEach((record, r) => {
      if ((record.slides || []).some((slide, k) => typeof slide?.web?.html === 'string' && sizes[r][k] + heads[r] > goal)) {
        const cuts = []; let from = 0, used = heads[r];
        const flush = to => { if (to > from) cuts.push({r, from, to, bytes: used}); from = to; used = heads[r]; };
        record.slides.forEach((slide, k) => {
          const html = slide?.web?.html;
          const overhead = heads[r] + bytesOf({...slide, web: {...slide.web, html: ''}}) + 512;
          if (typeof html === 'string' && sizes[r][k] + heads[r] > goal && overhead < goal - 16) {
            if (!htmlFits(html)) throw Error('onbatang_copy_invalid');
            flush(k);
            for (const fragment of htmlRanges(html, goal - overhead)) cuts.push({r, from:k, to:k+1, html:fragment, bytes:overhead + fragment.bytes});
            from = k + 1;
          } else { if (k > from && used + sizes[r][k] > goal) flush(k); used += sizes[r][k]; }
        });
        flush(record.slides.length);
        cuts.forEach((cut, i) => out.push({...cut, i, n:cuts.length}));
        return;
      }
      const all = heads[r] + sizes[r].reduce((a, b) => a + b, 0);
      if (all <= goal || sizes[r].length < 2) { out.push({ r, from: 0, to: sizes[r].length, i: 0, n: 1, bytes: all }); return; }
      const cuts = [];
      let from = 0, used = heads[r];
      sizes[r].forEach((size, k) => { if (k > from && used + size > goal) { cuts.push([from, k, used]); from = k; used = heads[r]; } used += size; });
      cuts.push([from, sizes[r].length, used]);
      cuts.forEach(([a, b, bytes], i) => out.push({ r, from: a, to: b, i, n: cuts.length, bytes }));
    });
    return out;
  };
  let goal = target, ranges = plan(goal);
  while (ranges.length > maxParts && goal < cap) { goal = Math.min(cap, Math.ceil(goal * 1.25)); ranges = plan(goal); }
  return ranges;
}
/** 나눈 자리대로 파트를 만든다(조각이 하나뿐인 그림은 그대로 한 파트). */
export function takeRanges(records, ranges) {
  return ranges.map(({ r, from, to, i, n, html }) => {
    if (html) {
      const slide = records[r].slides[from];
      return {...records[r], slides:[{...slide, web:{...slide.web, html:slide.web.html.slice(html.from, html.to)}}],
        piece:{i,n,html:{i:html.i,n:html.n,length:html.length}}};
    }
    return n === 1 ? records[r] : { ...records[r], slides: records[r].slides.slice(from, to), piece: { i, n } };
  });
}
export const splitParts = (records, options) => takeRanges(records, pieceRanges(records, options));
/** 받은 파트를 그림으로: 같은 그림의 조각(piece)을 차례대로 이어 붙이고 조각 표시는 뗀다. 조각이 아닌 파트는 그대로다. */
export function joinParts(parts) {
  // 조각 원문은 전부 받은 다음에만 공개한다. 빠짐·뒤섞임·중복은 손상된 링크로 처리한다.
  const assembled = []; let htmlOpen = null;
  for (const part of Array.isArray(parts) ? parts : []) {
    const fragment = part?.piece?.html;
    if (!fragment) { if (htmlOpen) throw Error('onbatang_copy_invalid'); assembled.push(part); continue; }
    const slide = part.slides?.[0], text = slide?.web?.html;
    if (part.slides?.length !== 1 || typeof text !== 'string' || !Number.isInteger(fragment.i) || !Number.isInteger(fragment.n)
      || fragment.n < 2 || fragment.n > 40 || fragment.i < 0 || fragment.i >= fragment.n
      || !Number.isInteger(fragment.length) || fragment.length < 1 || fragment.length > HTML_FILE_MAX_BYTES) throw Error('onbatang_copy_invalid');
    if (fragment.i === 0) {
      if (htmlOpen) throw Error('onbatang_copy_invalid');
      htmlOpen = {part, chunks:[], length:0, bytes:0, next:0, start:part.piece.i};
    }
    if (!htmlOpen || htmlOpen.part.id !== part.id || htmlOpen.part.slides[0].id !== slide.id || fragment.i !== htmlOpen.next
      || fragment.n !== htmlOpen.part.piece.html.n || fragment.length !== htmlOpen.part.piece.html.length
      || part.piece.i !== htmlOpen.start + fragment.i || part.piece.n !== htmlOpen.part.piece.n) throw Error('onbatang_copy_invalid');
    htmlOpen.chunks.push(text); htmlOpen.length += text.length; htmlOpen.bytes += new TextEncoder().encode(text).length; htmlOpen.next++;
    if (htmlOpen.length > fragment.length || htmlOpen.bytes > HTML_FILE_MAX_BYTES) throw Error('onbatang_copy_invalid');
    if (htmlOpen.next === fragment.n) {
      if (htmlOpen.length !== fragment.length) throw Error('onbatang_copy_invalid');
      const first = htmlOpen.part, original = first.slides[0];
      assembled.push({...first, slides:[{...original, web:{...original.web, html:htmlOpen.chunks.join('')}}],piece:{i:first.piece.i,n:part.piece.n,end:part.piece.i}});
      htmlOpen = null;
    }
  }
  if (htmlOpen) throw Error('onbatang_copy_invalid');
  const out = [];
  let open = null;   // 이어 붙이는 중인 그림
  for (const part of assembled) {
    const piece = part && typeof part === 'object' ? part.piece : null;
    if (!piece || typeof piece !== 'object') { out.push(part); open = null; continue; }
    const { piece: _, ...rest } = part, slides = Array.isArray(rest.slides) ? rest.slides : [];
    if (open && Number(piece.i) > 0 && open.id === rest.id) open.slides.push(...slides);
    else { open = { ...rest, slides: [...slides] }; out.push(open); }
    if (!(Number(piece.end ?? piece.i) < Number(piece.n) - 1)) open = null;
  }
  return out;
}

/**
 * 7일 링크에 실을 것: 올려 두기만 한 사진 목록(uploads)과 바탕 영상은 뺀다.
 * { records, parts(올릴 파트: 큰 그림은 조각), bytes, videos(영상을 뺀 장 수), big(파트 하나가 너무 큰가: 장 하나가 30MB 넘음) }
 */
export function guestRecords(records) {
  let videos = 0;
  const out = (Array.isArray(records) ? records : []).map((record) => {
    const { uploads, story, ...rest } = record || {};
    return { ...rest, slides: (rest.slides || []).map((slide) => { if (!slide?.video) return slide; videos++; const { video, ...plain } = slide; return plain; }) };
  });
  const ranges = pieceRanges(out, { maxParts: GUEST_MAX_PARTS, cap: GUEST_PART_MAX_BYTES });
  return { records: out, parts: takeRanges(out, ranges), bytes: out.map(recordBytes).reduce((a, b) => a + b, 0), videos, big: ranges.some((p) => p.bytes > GUEST_PART_MAX_BYTES) };
}
/** 보기 링크로 틀 장: 모든 파트의 장을 차례로 잇고 빈 값과 숨긴 장을 뺀다. 하나도 안 남으면 숨긴 장까지 모두. */
export function playSlides(records) {
  const all = (Array.isArray(records) ? records : []).flatMap((record) => (Array.isArray(record?.slides) ? record.slides : [])).filter(Boolean);
  const shown = all.filter((slide) => slide.hidden !== true);
  return shown.length ? shown : all;
}
const GUEST_MESSAGES = {
  onbatang_guest_limit: `링크는 하루에 ${GUEST_PER_DAY}개까지 만들 수 있어요. 내일 다시 하거나, 내려받기의 "온바탕 파일"로 보내 주세요.`,
  onbatang_guest_busy: '지금은 7일 링크가 너무 많아 새로 만들 수 없어요. 내려받기의 "온바탕 파일"로 보내 주세요.',
  onbatang_guest_too_large: `7일 링크는 전체 ${GUEST_MAX_BYTES / 1e6}MB까지 보낼 수 있어요(HTML 한 장은 100MB까지, 다른 한 장은 ${GUEST_PART_MAX_BYTES / 1e6}MB까지). 큰 자료는 "온바탕 파일"로 보내 주세요.`,
  onbatang_copy_invalid: `자료를 확인해 주세요(파트는 ${GUEST_MAX_PARTS}개, 한 파트는 1~${MAX_SLIDES}장, 이름은 60자까지).`,
  onbatang_copy_not_found: '이 링크는 지워졌거나 7일이 지났어요. 새 링크를 만들어 주세요.',
  new_names: '그사이에 학생 이름이 새로 들어왔어요. 알림을 확인하고 한 번 더 눌러 주세요.',      // 서버가 아니라 창(app.js openGuestLink)이 멈춘 것
};
/** 7일 링크를 만들거나 고칠 때의 알림 글. */
export function guestMessage(error) {
  const text = String(error?.message || error || '');
  for (const [code, message] of Object.entries(GUEST_MESSAGES)) if (text.includes(code)) return message;
  if (/function .* does not exist|Could not find the function|PGRST202/i.test(text)) return '링크 서버가 아직 준비되지 않았어요. 잠시 뒤 다시 해 주세요. 그동안은 "온바탕 파일"로 보낼 수 있어요.';
  if (/fetch|network|Failed|timeout|abort/i.test(text)) return '인터넷 연결이 원활하지 않아요. 잠시 뒤 다시 해 주세요.';
  return '링크를 만들지 못했어요. 잠시 뒤 다시 해 주세요.';
}
/**
 * 7일 링크 만들기 · 다시 올리기 · 지우기. link: 이 브라우저가 만든 링크({ code, token }) — 있으면 같은 링크에 다시 올린다(기간은 그대로).
 * publish({ title, records, link?, onProgress?, card? }) → { code, token, title, parts, version, expiresAt, … }. card(): 미리보기 그림(base64 JPEG)을 주는 함수(없거나 실패하면 넘어간다).
 */
export function createGuestLinks({ url = GAILAB.url, key = GAILAB.key, fetch: get = globalThis.fetch.bind(globalThis), timeoutMs = 60000 } = {}) {
  const rpc = publicRpc({ url, key, get, timeoutMs });
  return {
    // mode: 'view'(보기 링크) · 'edit'(고치기 링크). 만들 때만 정한다(다시 올리기는 그 링크의 종류 그대로).
    async publish({ title, records, link = null, mode = 'edit', onProgress = () => {}, card = null }) {
      const plain = guestRecords(records);
      if (!plain.records.length || plain.parts.length > GUEST_MAX_PARTS) throw Error('onbatang_copy_invalid');
      // Only a single HTML slide needs extra space for JSON and repeated metadata.
      const oneHtml = plain.records.length === 1 && plain.records[0].slides.length === 1
        && typeof plain.records[0].slides[0]?.web?.html === 'string';
      if (plain.big || plain.bytes > (oneHtml ? 120000000 : GUEST_MAX_BYTES)) throw Error('onbatang_guest_too_large');
      const started = await rpc('onbatang_guest_copy_publish', { p_title: title, p_parts: plain.parts.length, ...(link ? { p_code: link.code, p_token: link.token } : mode === 'view' ? { p_mode: 'view' } : {}) });
      const token = link?.token || started.token, code = started.code;
      let last = started;
      for (const [n, part] of plain.parts.entries()) {
        onProgress({ phase: 'part', completed: n, total: plain.parts.length });
        last = await rpc('onbatang_guest_copy_put', { p_code: code, p_token: token, p_n: n, p_record: part });
      }
      if (card) {
        onProgress({ phase: 'card' });
        try { const picture = await card(); if (picture) await rpc('onbatang_guest_copy_card', { p_code: code, p_token: token, p_card: picture }); }
        catch (error) { console.warn(error); }
      }
      return { ...last, token, videos: plain.videos };
    },
    get: (link) => rpc('onbatang_guest_copy_get', { p_code: link.code, p_token: link.token }),
    remove: (link) => rpc('onbatang_guest_copy_remove', { p_code: link.code, p_token: link.token }),
  };
}
// 링크에 올린 자료의 지문: 고친 때(updatedAt) · 올려 두기만 한 사진(uploads)은 빼고 내용만 본다.
// 링크를 만든 뒤 자료가 바뀌었는지(온바탕 파일로 새로 바꿔 넣은 때 포함) 링크 창이 알려 주는 데 쓴다.
export function linkSig(records) {
  const text = JSON.stringify((Array.isArray(records) ? records : []).map((record) => { const { uploads, updatedAt, ...rest } = record || {}; return rest; }));
  let a = 0x811c9dc5, b = 0x9747b28c ^ text.length;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 15; }
  return `${(a >>> 0).toString(16).padStart(8, '0')}${(b >>> 0).toString(16).padStart(8, '0')}${text.length.toString(36)}`;
}
/**
 * 링크를 올린 뒤 자료가 바뀌었나. sig: 이 브라우저가 올릴 때 적어 둔 지문(있으면 그것과 견준다).
 * 없으면(다른 기기에서 올렸거나 예전 링크) 자료를 마지막으로 고친 때가 올린 때(sentAt, ms)보다 뒤인지 본다.
 */
export function linkChanged(records, { sig = '', sentAt = 0 } = {}) {
  if (sig) return linkSig(records) !== sig;
  const edited = Math.max(0, ...(Array.isArray(records) ? records : []).map((record) => Number(record?.updatedAt) || 0));
  return sentAt > 0 && edited > sentAt + 1000;
}
// 회원 링크(GBE-AI Lab)의 지문은 서버가 아니라 이 브라우저에 둔다: 코드 → { sig, at(서버가 적은 올린 때) }. 100개까지.
const SIG_KEY = 'onbatang.link-sigs';
export function keepLinkSig(code, sig, at) {
  try {
    const all = JSON.parse(localStorage.getItem(SIG_KEY) || '{}');
    delete all[code]; all[code] = { sig, at };
    const keys = Object.keys(all);
    for (const key of keys.slice(0, Math.max(0, keys.length - 100))) delete all[key];
    localStorage.setItem(SIG_KEY, JSON.stringify(all));
  } catch { /* 적지 못하면 고친 때로 견준다 */ }
}
export function linkSigOf(code) {
  try { const one = JSON.parse(localStorage.getItem(SIG_KEY) || '{}')[code]; return one && typeof one.sig === 'string' ? one : null; } catch { return null; }
}
// 이 브라우저가 만든 7일 링크(자료 이름표 → { code, token, expiresAt, title, sig(올린 자료의 지문), sentAt(올린 때) }, 보기 링크는 '자료 이름표:view'). 기간이 지난 것은 읽을 때 버린다.
const GUEST_KEY = 'onbatang.guest-links';
const guestKey = (designId, mode) => (mode === 'view' ? `${designId}:view` : designId);
export function guestLink(designId, mode = 'edit', now = Date.now()) {
  try {
    const link = JSON.parse(localStorage.getItem(GUEST_KEY) || '{}')[guestKey(designId, mode)];
    return link && copyCode(link.code) && /^[0-9a-f]{64}$/.test(link.token || '') && Date.parse(link.expiresAt) > now ? link : null;
  } catch { return null; }
}
export function keepGuestLink(designId, link, mode = 'edit', now = Date.now()) {
  try {
    const all = JSON.parse(localStorage.getItem(GUEST_KEY) || '{}'), key = guestKey(designId, mode);
    for (const [id, value] of Object.entries(all)) if (!(Date.parse(value?.expiresAt) > now)) delete all[id];
    if (link) all[key] = { code: link.code, token: link.token, expiresAt: link.expiresAt, title: link.title, ...(link.sig ? { sig: link.sig } : {}), ...(link.sentAt ? { sentAt: link.sentAt } : {}) }; else delete all[key];
    localStorage.setItem(GUEST_KEY, JSON.stringify(all));
  } catch { /* 기억하지 못하면 다음에는 새 링크를 만든다(지난 링크는 7일 뒤 저절로 지워진다) */ }
}

/**
 * 받은 기록을 이 기기의 새 그림으로: 새 이름표(받은 사람 것이라 보낸 사람의 그림과 섞이지 않는다),
 * 같은 PPT 의 파트끼리만 한 칸으로 묶이게 새 원본 번호. 영상 열쇠는 그대로 두고 placeVideos 가 바꾼다.
 */
export function copyRecords(raw, { now = Date.now(), rand = Math.random } = {}) {
  const sources = new Map();
  const sourceId = (old) => { if (!sources.has(old)) sources.set(old, `c${now.toString(36)}${Math.floor(rand() * 36 ** 6).toString(36).padStart(6, '0')}`.slice(0, 32)); return sources.get(old); };
  const records = [];
  for (const [i, input] of (Array.isArray(raw) ? raw : []).entries()) {
    if (!input || typeof input !== 'object' || !Array.isArray(input.slides)) continue;
    const { uploads, ...rest } = input;
    const old = rest.source?.sourceDocumentId, fresh = old ? sourceId(old) : null;
    const slides = rest.slides.map((slide) => fresh && slide?.source?.sourceDocumentId === old ? { ...slide, source: { ...slide.source, sourceDocumentId: fresh } } : slide);
    let id = newDesignId(now + i, rand());
    while (!isDesignId(id) || records.some((r) => r.id === id)) id = newDesignId(now + i, rand());
    let record = null;
    try { record = cleanRecord({ ...rest, id, slides, updatedAt: now, ...(fresh ? { source: { ...rest.source, sourceDocumentId: fresh } } : {}) }); }
    catch (error) {
      // 더 새 판에서 만든 자료: 그 파트만 빼고 받으면 빠진 줄 모른다. 모두 멈추고 알린다.
      if (['UNSUPPORTED_SCHEMA', 'UNSUPPORTED_ELEMENT', 'TABLE_LIMIT'].includes(error?.code)) throw Error('copy_newer', { cause: error });
      console.warn(error);
    }
    if (record) records.push(record);
  }
  return records;
}
/** 받은 영상을 이 기기에 저장하고(save({ blob, design }) → 열쇠) 그림의 영상 열쇠를 바꾼다. 받지 못한 영상은 그 장에서 뺀다. { records, dropped } */
export async function placeVideos(records, videos, save) {
  let dropped = 0;
  const out = [];
  for (const record of records) {
    const keys = new Map();
    const slides = [];
    for (const slide of record.slides) {
      if (!slide?.video) { slides.push(slide); continue; }
      const src = slide.video.src, blob = videos.get(src);
      if (blob && !keys.has(src)) { try { keys.set(src, await save({ blob, design: record.id })); } catch (error) { console.warn(error); keys.set(src, null); } }
      const local = keys.get(src);
      if (local) slides.push({ ...slide, video: { ...slide.video, src: local } });
      else { const { video, ...plain } = slide; slides.push(plain); dropped++; }
    }
    out.push({ ...record, slides });
  }
  return { records: out, dropped };
}

// 같은 링크를 이 브라우저에서 다시 열면 새로 받지 않고 받아 둔 사본을 연다(코드 → 그림 이름표).
const TAKEN_KEY = 'onbatang.copies';
export function takenCopy(code) {
  try { const ids = JSON.parse(localStorage.getItem(TAKEN_KEY) || '{}')[code]; return Array.isArray(ids) ? ids.filter(isDesignId) : []; } catch { return []; }
}
export function rememberCopy(code, ids) {
  try { const all = JSON.parse(localStorage.getItem(TAKEN_KEY) || '{}'); all[code] = ids; localStorage.setItem(TAKEN_KEY, JSON.stringify(all)); } catch { /* 기억하지 못해도 받은 사본은 그대로다 */ }
}
