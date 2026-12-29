// 저장과 내려받기: 치던 글을 마저 받은 뒤 새 HTML 을 만들어 온바탕에 담거나 파일로 내려받는다. 어디까지 저장했는지는 여기서만 안다.
import { el } from '../ui.js';
import { HTML_FILE_MAX_BYTES } from '../../src/html-file.js';

export function htmlEditSaving(app) {
  const { source, filename, fonts, save, tell, toast, button, closed, repaint } = app, waiting = new Map(), told = { saved: [], down: [] };
  let saved = source.edits, busy = false;
  const settle = () => new Promise((resolve) => { const request = crypto.randomUUID(), timer = setTimeout(() => { waiting.delete(request); resolve(); }, 1500); waiting.set(request, () => { clearTimeout(timer); resolve(); }); tell('finish', { request }); });
  async function result(limit = false) {
    await settle();
    const made = source.build(app.edits(), fonts);
    if (limit && new Blob([made]).size > HTML_FILE_MAX_BYTES) throw Error('고친 HTML이 50MB를 넘어 여기에는 저장할 수 없어요. HTML 내려받기로 저장해 주세요.');
    return made;
  }
  async function run(job) {
    if (busy || closed()) return false; busy = true;
    try { repaint(); return await job(); } catch (error) { console.warn(error); toast(error.message || '저장하지 못했어요.', 5000); return false; } finally { busy = false; if (!closed()) repaint(); }
  }
  const keep = () => run(async () => {
    const made = await result(!!save), at = app.edits();
    if (!save) return down(made);
    if (await save(made) === false) return false;
    saved = at; toast('고친 HTML을 저장했어요.'); told.saved.forEach((fn) => fn(at));
    return true;
  });
  const down = (made) => {
    const url = URL.createObjectURL(new Blob([made], { type: 'text/html' })), a = el('a', { href: url, download: `${filename.replace(/\.html?$/i, '')}_고침.html` });
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); saved = app.edits(); told.down.forEach((fn) => fn(saved));
    return true;
  };
  const saveBtn = button(save ? '저장' : 'HTML로 저장', keep, { class: 'btn btn-primary' });
  const downBtn = button('HTML 내려받기', () => run(async () => down(await result())));
  const state = el('span', { class: 'cv-hx-state', role: 'status' });
  return {
    run, keep, bar: [state, ...(save ? [downBtn] : []), saveBtn],
    hear: { finished: (m) => { waiting.get(m.request)?.(); waiting.delete(m.request); } },
    paint() { saveBtn.disabled = busy || (!!save && app.edits() === saved); downBtn.disabled = busy; },
    /** 위 막대의 상태 글. 빈 글이면 보이지 않는다. */
    say: (text) => { state.textContent = text; },
    /** onSaved 는 온바탕에 저장이 끝날 때마다, onDown 은 파일로 내려받을 때마다 부른다. */
    onSaved: (fn) => { told.saved.push(fn); }, onDown: (fn) => { told.down.push(fn); },
    /** 글을 치는 중에 실행 취소를 눌렀을 때 */
    cancel: () => tell('cancel'),
    /** 나가도 되는지 묻는다. */
    async leave() { await settle(); return app.edits() === saved || confirm('저장하지 않은 내용이 있어요. 그대로 나갈까요?'); },
    unload: (e) => { if (app.edits() !== saved) e.preventDefault(); },
  };
}
