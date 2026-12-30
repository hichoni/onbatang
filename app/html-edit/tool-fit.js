// 고친 글이 길어져 다 보이지 않을 때 알리고, 한 번 눌러 글자를 줄이는 묶음. 재고 줄이는 일은 틀 안(in-fit.js)이 한다.
// 남이 만든 발표의 짜임을 말없이 바꾸지 않으려고 저절로 줄이지는 않는다.
import { el } from '../ui.js';

export function fitTool(app) {
  const { tell, button } = app, said = el('p', { role: 'status' }), help = el('p', { class: 'muted' });
  const shrink = button('다 보이게 글자 줄이기', () => { tell('shrink'); app.focus(); }, { class: 'btn btn-primary', title: '실행 취소를 누르면 한 번에 돌아와요' }), leave = button('그냥 두기', () => { tell('leave'); app.focus(); });
  // 글을 적는 동안에는 고치는 칸을 새로 그리지 않는다(index.js 의 paint). 그때도 보이게, 하나를 만들어 두고 글만 바꾼다.
  const box = el('div', { class: 'cv-hx-group cv-hx-over', hidden: true }, said, help, el('div', { class: 'cv-hx-row' }, shrink, leave));
  function overflow({ list }) {
    const all = (Array.isArray(list) ? list : []).slice(0, 50).filter((v) => typeof v?.words === 'string').map((v) => ({ words: v.words.slice(0, 60), can: v.can === true })), names = all.slice(0, 3).map((v) => `‘${v.words}’`).join(', ');
    said.textContent = !all.length ? '' : all.length === 1 ? `${names} 글이 길어서 다 보이지 않아요.` : `글 ${all.length}개가 길어서 다 보이지 않아요: ${names}${all.length > 3 ? ' 등' : ''}`;
    help.textContent = all.every((v) => v.can) ? '' : `${all.length > 1 ? '몇 개는 ' : ''}글자를 줄여도 다 보이지 않아요. 글을 짧게 하거나 둘로 나눠 주세요.`; help.hidden = !help.textContent;
    shrink.hidden = !all.some((v) => v.can); box.hidden = !all.length;
  }
  app.over = () => (app.editing() ? [box] : []);      // 무엇을 고르고 있어도 이 장의 것을 보인다(tool-look.js)
  return { overview: app.over, hear: { ready: () => overflow({}), overflow } };
}
