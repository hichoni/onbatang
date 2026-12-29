// 저장과 내려받기: 치던 글을 마저 받은 뒤 새 HTML 을 만들어 온바탕에 담거나 파일로 내려받는다. 어디까지 저장했는지는 여기서만 안다.
import { el } from '../ui.js';
import { htmlTooBig } from '../store.js';
import { HTML_FILE_MAX_BYTES } from '../../src/html-file.js';

const FAILED = '저장하지 못했어요';
/** save(html) 은 저장이 끝나면 참이나 알릴 글을, 저장하지 못했으면 거짓을 돌려주거나 오류를 던진다. save 가 없으면 내려받는 것이 저장이다. */
export function htmlEditSaving(app) {
  const { source, filename, fonts, save, tell, toast, button, closed, typing, repaint } = app, waiting = new Map(), told = { saved: [], down: [] };
  let saved = source.edits, busy = false, keeping = false, done = false, failed = null, note = '', spared = false;
  const dirty = () => app.edits() !== saved || typing();
  /** 치던 글을 마저 받는다. 글을 치는 중인데 1.5초 안에 답이 없으면 거짓 */
  const settle = () => new Promise((resolve) => {
    const request = crypto.randomUUID(), end = (ok) => { clearTimeout(timer); waiting.delete(request); resolve(ok); }, timer = setTimeout(() => end(!typing()), 1500);
    waiting.set(request, () => end(true)); tell('finish', { request });
  });
  async function result(limit = false) {
    await app.before();
    if (!await settle()) throw Error('치던 글을 마무리하지 못했어요. 잠시 뒤 다시 저장해 주세요.');
    const at = app.edits(), made = source.build(at, fonts, app.long());
    if (limit && new Blob([made]).size > HTML_FILE_MAX_BYTES) throw Error(`고친 HTML이 ${HTML_FILE_MAX_BYTES / 1024 / 1024}MB를 넘어 여기에는 저장할 수 없어요. HTML 내려받기로 저장해 주세요.`);
    return { made, at };
  }
  /** 우리가 적은 안내만 그대로 보인다. 브라우저의 영어 오류 글은 보이지 않는다. */
  const reason = (error) => (htmlTooBig(error) ? '고친 HTML이 너무 커서 이 기기에 저장할 수 없어요. 한글이 든 HTML은 60MB쯤까지 담겨요. HTML 내려받기로 저장해 주세요.' : error?.name === 'QuotaExceededError' ? '이 기기에 자리가 모자라요. HTML로 내려받아 두세요.' : /[\uac00-\ud7a3]/.test(error?.message) ? error.message : '저장하지 못했어요. 잠시 뒤 다시 저장해 주세요.');
  async function run(job) {
    if (busy || closed()) return false; busy = true;
    try { repaint(); return await job(); } catch (error) { console.warn(error); toast(reason(error), 5000); return false; } finally { busy = false; if (!closed()) repaint(); }
  }
  const keep = () => run(async () => {
    keeping = true; let ok = false;
    try {
      repaint(); const { made, at } = await result(!!save);
      if (save) {
        const answer = await save(made); if (answer === false) return false;
        const more = source.notice(at); toast([typeof answer === 'string' ? answer : '고친 HTML을 저장했어요.', more].filter(Boolean).join(' '), more ? 9000 : typeof answer === 'string' ? 6000 : undefined);
      } else { download(made, at); if (source.notice(at)) toast(source.notice(at), 9000); }
      saved = at; done = ok = true; if (save) told.saved.forEach((fn) => fn(at));
      return true;
    } finally { keeping = false; failed = ok ? null : app.edits(); }
  });
  function download(made, at) {
    const url = URL.createObjectURL(new Blob([made], { type: 'text/html' })), a = el('a', { href: url, download: `${filename.replace(/\.html?$/i, '')}_고침.html` });
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); told.down.forEach((fn) => fn(at));
  }
  /** 온바탕에 든 발표를 파일로 내려받는다. 온바탕에는 아직 저장하지 않은 것이라 저장한 것으로 치지 않는다. */
  const down = () => run(async () => {
    const { made, at } = await result(); download(made, at);
    const more = source.notice(at); if (dirty() || more) toast([dirty() && 'HTML 파일로 내려받았어요. 온바탕에도 남기려면 저장을 눌러 주세요.', more].filter(Boolean).join(' '), more ? 9000 : 5000);
    return true;
  });
  const saveBtn = button(save ? '저장' : 'HTML로 저장', keep, { class: 'btn btn-primary' }), downBtn = button('HTML 내려받기', down);
  const state = el('span', { class: 'cv-hx-state', role: 'status' });
  const words = () => (keeping ? '저장하는 중' : app.edits() === failed ? FAILED : dirty() ? '고치는 중' : done ? '저장했어요' : '');
  /** 위 막대의 상태 글: 저장한 형편과 그 옆에 밖에서 알린 것(say)을 파일 이름 밑에 보인다. */
  function tellState() {
    const text = words(), list = [text && el('span', { class: `cv-hx-kept${text === FAILED ? ' bad' : ''}`, text }), note && el('span', { class: 'cv-hx-note', text: note })].filter(Boolean);
    if (list.map((n) => n.textContent).join('\n') !== [...state.children].map((n) => n.textContent).join('\n')) state.replaceChildren(...list);      // 같은 글을 다시 읽어 주지 않게 한다
  }
  return {
    run, keep, saveBtn, bar: [state, ...(save ? [downBtn] : [])],
    hear: { finished: (m) => waiting.get(m.request)?.() },
    paint() { saveBtn.disabled = busy || (!!save && !dirty()); downBtn.disabled = busy; tellState(); },
    /** 저장한 형편 옆에 한마디를 더 보인다. 빈 글이면 뺀다. */
    say(text) { note = text; tellState(); },
    /** 고치던 것이 이 기기에 임시로 남는지. 나갈 때 묻는 말이 달라진다. 고친 것이 하나도 없으면 남지 않는다(drafts.js). */
    spare(on) { spared = on; },
    /** onSaved 는 온바탕에 저장이 끝날 때마다, onDown 은 파일로 내려받을 때마다 부른다. */
    onSaved: (fn) => { told.saved.push(fn); }, onDown: (fn) => { told.down.push(fn); },
    /** 글을 치는 중에 실행 취소를 눌렀을 때: 친 글을 먼저 받아 두고 되돌린다. 그래야 다시 실행으로 되살릴 수 있다. */
    async cancel() { const before = app.edits(); if (await settle() && app.edits() !== before) app.undo(); },
    /** 나가도 되는지 묻는다. */
    async leave() { await settle(); return !dirty() || confirm(keeping ? '아직 저장하는 중이에요. 그대로 나갈까요?' : `저장하지 않은 내용이 있어요.${spared && app.edits().length ? ' 고치던 것은 이 기기에 남아서 나중에 이어서 할 수 있어요.' : ''} 그대로 나갈까요?`); },
    unload: (e) => { if (dirty()) e.preventDefault(); },
  };
}
