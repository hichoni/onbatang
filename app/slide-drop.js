// 꾸미는 화면에 그림 파일 끌어다 놓기: 장 위에 놓으면 놓은 자리에, 장 바깥에 놓으면 장 가운데에 들어간다. 올리는 길과 한도는 '내 자료'의 올리기와 같다(편집기의 dropPhotos).
// 꾸미는 동안에는 무엇을 놓아도 브라우저가 그 파일로 넘어가지 않게 막는다(하던 화면이 사라진다).
// 건드리지 않는 것: 첫 화면(app.js 의 bindHomeDrop), 다른 놓는 곳이 이미 받은 것(PPT 가져오기 화면), 화면 안에서 끄는 것(장 순서 · 조각), 파일 고르기 칸.
import { el } from './ui.js';

const isImage = (file) => /^image\//.test(file?.type || '') || /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i.test(file?.name || '');
/** 놓은 파일을 그림과 그 밖의 것으로 나눈다. */
export function sortDropped(files) {
  const list = [...(files || [])];
  return { images: list.filter(isImage), others: list.filter((f) => !isImage(f)) };
}
/** 그림이 아닌 파일을 놓았을 때 알려 줄 말: 그 파일을 어디에서 여는지까지. */
export function dropAdvice(others, { images = 0, embed = false } = {}) {
  if (!others.length) return '';
  const name = String(others[0]?.name || '').toLowerCase(), type = String(others[0]?.type || '');
  const lead = images ? `그림만 넣었어요. ${others.length}개는 그림 파일이 아니에요.` : '장에는 그림 파일(PNG · JPG)만 놓을 수 있어요.';
  if (/\.(pptx|pdf|onbatang|html?)$/.test(name) && !embed) return `${lead} 이 파일은 내 그림 화면으로 돌아가서 놓으면 열려요.`;
  if (/^(video|audio)\//.test(type) || /\.(mp4|mov|webm|m4v|avi|mp3|wav|m4a)$/.test(name)) return embed ? lead : `${lead} 영상은 자료 칸에서 넣어 주세요.`;
  return lead;
}
/** 놓은 자리(화면의 점)를 장 위의 자리(%)로. 장 바깥이면 null(가운데에 놓는다). */
export function dropSpot(x, y, box) {
  if (!box || !(box.width > 0) || !(box.height > 0) || x < box.left || y < box.top || x > box.left + box.width || y > box.top + box.height) return null;
  return { x: (x - box.left) / box.width * 100, y: (y - box.top) / box.height * 100 };
}

/**
 * 올린 HTML 이 도는 틀(iframe) 안에 함께 넣는 스크립트. 그 위에 놓은 파일은 바깥 문서가 알 수 없어서, 틀 안에서 브라우저가 파일을 여는 것을 막고 바깥에 알린다.
 * HTML 이 스스로 파일을 받으면(먼저 막으면) 손대지 않는다: 차례가 맨 뒤가 되게 신호마다 다시 단다.
 */
const DROPPED = 'onbatang:file-dropped';
function guardFileDrop(signal) {
  const guard = (e) => {
    if (e.defaultPrevented || ![...(e.dataTransfer?.types || [])].includes('Files') || e.target?.closest?.('input[type=file]')) return;
    e.preventDefault();
    if (e.type === 'drop') parent.postMessage(signal, '*');
  };
  for (const type of ['dragenter', 'dragover', 'drop']) window.addEventListener(type, () => { window.removeEventListener(type, guard); window.addEventListener(type, guard); }, true);
}
/** 올린 HTML 장({ html, … })에 위의 스크립트를 붙인 것. 저장하는 자료가 아니라 화면에 띄울 때만 쓴다. */
export const guardedHtml = (web) => typeof web?.html === 'string' ? { ...web, html: `<script>(${guardFileDrop.toString()})(${JSON.stringify(DROPPED)});</script>${web.html}` } : web;

/**
 * 문서에 한 번 단다.
 * - editing(): 꾸미는 화면이 떠 있는지 · stage(): 장(.fe-stage) 요소 · desk(): 장이 보이는 작업대(.cv-canvas). 확대하면 장이 작업대보다 커서 옆 칸 밑으로 들어간다
 * - blocked(): 지금 넣을 수 없으면 까닭(글), 넣을 수 있으면 ''
 * - place(files, at): 그림 파일을 넣는다(at 이 null 이면 가운데) · notify(글, ms)
 */
export function bindSlideDrop({ editing, stage, desk = () => null, blocked, place, notify, embed = () => false }) {
  const label = el('b');
  const hint = el('div', { class: 'cv-slide-drop', hidden: true, 'aria-hidden': 'true' }, label);
  document.body.append(hint);
  let inner = false, timer = 0, asideTimer = 0;
  // 파일을 끄는 동안에는 다른 사이트의 틀(유튜브 · 웹사이트)이 신호를 가져가지 않게 비켜 둔다(app.css 의 cv-file-drag). 올린 HTML 은 guardedHtml 이 맡는다.
  const aside = (on) => { clearTimeout(asideTimer); document.body.classList.toggle('cv-file-drag', on); if (on) asideTimer = setTimeout(aside, 1200, false); };
  const hide = () => { clearTimeout(timer); hint.hidden = true; };
  // 화면 안에서 끌기 시작한 것(장 순서 바꾸기, 화면의 그림)은 바깥 파일이 아니다. 브라우저가 화면의 그림도 'Files' 로 알리기 때문에 따로 적어 둔다.
  document.addEventListener('dragstart', () => { inner = true; }, true);
  for (const type of ['dragend', 'pointerdown', 'pointermove']) document.addEventListener(type, () => { inner = false; }, true);
  const mine = (e) => editing() && [...(e.dataTransfer?.types || [])].includes('Files') && !e.target?.closest?.('input[type=file]');
  // 다른 놓는 곳이 이미 받았는지. 글을 고치는 중에는 편집기가 장 위의 놓기를 막아 두지만(글상자에 딴것이 들어가지 않게) 파일은 여기서 받는다.
  const taken = (e) => e.defaultPrevented && !stage()?.contains(e.target);
  // 장에서 지금 눈에 보이는 부분(화면의 점)
  const shown = () => {
    const box = stage()?.getBoundingClientRect(), by = desk()?.getBoundingClientRect() || { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    if (!box?.width) return null;
    const left = Math.max(0, by.left, box.left), top = Math.max(0, by.top, box.top), right = Math.min(innerWidth, by.right, box.right), bottom = Math.min(innerHeight, by.bottom, box.bottom);
    return { box, left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
  };
  // 놓은 자리(장의 %). 장의 보이는 곳이 아니면(옆 칸 위 등) null.
  const spotAt = (e, see) => (see && !e.target?.closest?.('.fe-tabbody, .cv-properties') && dropSpot(e.clientX, e.clientY, see) ? dropSpot(e.clientX, e.clientY, see.box) : null);
  // 바깥에 놓았을 때: 장이 다 보이면 장 가운데(null), 확대했으면 보이는 곳의 가운데.
  const middle = (see) => (see?.width && see.height && (see.width < see.box.width - 1 || see.height < see.box.height - 1) ? dropSpot(see.left + see.width / 2, see.top + see.height / 2, see.box) : null);
  const over = (e) => {
    if (!mine(e)) return;
    if (taken(e)) { hide(); return; }
    e.preventDefault();
    if (!inner) aside(true);
    if (inner) { e.dataTransfer.dropEffect = 'none'; hide(); return; }
    const see = blocked() ? null : shown();
    // 넣을 수 없을 때도 놓기는 받는다: 'none' 이면 놓았다는 신호가 오지 않아 까닭을 알려 줄 수 없다.
    e.dataTransfer.dropEffect = 'copy';
    if (!see) { hide(); return; }
    // 끄는 동안 종류를 알려 주는 브라우저에서는 그림이 아닌 파일을 미리 알려 준다.
    const kinds = [...(e.dataTransfer.items || [])].filter((v) => v.kind === 'file' && v.type);
    const wrong = kinds.length > 0 && kinds.every((v) => !v.type.startsWith('image/'));
    const here = spotAt(e, see);
    label.textContent = wrong ? '그림 파일(PNG · JPG)만 놓을 수 있어요' : here ? '놓은 자리에 그림이 들어가요' : '여기에 그림을 놓아요';
    hint.classList.toggle('wrong', wrong);
    hint.classList.toggle('on', !!here && !wrong);
    // 장이 화면보다 클 때(확대)는 보이는 만큼만 덮는다.
    Object.assign(hint.style, { left: `${see.left}px`, top: `${see.top}px`, width: `${see.width}px`, height: `${see.height}px` });
    hint.hidden = false;
    // 창 밖에서 놓거나 그만두면 신호가 오지 않는 브라우저가 있다: 끄는 신호가 끊기면 걷는다.
    clearTimeout(timer); timer = setTimeout(hide, 1200);
  };
  document.addEventListener('dragenter', over);
  document.addEventListener('dragover', over);
  document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) { hide(); aside(false); } });
  document.addEventListener('drop', (e) => {
    const take = mine(e), own = inner;
    inner = false; hide(); aside(false);
    if (!take || taken(e)) return;
    e.preventDefault();
    if (own) return;
    const why = blocked();
    if (why) { notify(why, 4000); return; }
    const { images, others } = sortDropped(e.dataTransfer.files);
    const see = shown();
    if (images.length) place(images, spotAt(e, see) || middle(see));
    const advice = dropAdvice(others, { images: images.length, embed: embed() });
    if (advice) notify(advice, 5000);
    else if (!images.length) notify('놓은 파일을 읽지 못했어요. 그림 파일을 컴퓨터에 저장한 뒤 놓아 주세요.', 5000);
  });
  // 올린 HTML 위에 놓은 것(guardedHtml): 이 화면이 띄운 틀이 보낸 것만 듣는다.
  window.addEventListener('message', (e) => {
    if (e.data !== DROPPED || !editing() || ![...document.querySelectorAll('.fe-web-frame')].some((f) => f.contentWindow === e.source)) return;
    hide(); aside(false);
    notify(blocked() || '여기에는 파일을 놓을 수 없어요. 장 위에 놓아 주세요.', 4000);
  });
  window.addEventListener('blur', hide);
  return hide;
}
