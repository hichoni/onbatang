// 그림 넣기, 바꾸기, 맞추기
import { el } from '../ui.js';

const FITS = [['cover', '채우기', '틀을 꽉 채우고 남는 쪽은 잘라요'], ['contain', '다 보이기', '그림을 자르지 않고 다 보여요'], ['fill', '늘이기', '틀의 모양대로 그림을 늘이거나 눌러요']];
const SPOTS = [['x', '가로로 보일 곳', '왼쪽', '오른쪽'], ['y', '세로로 보일 곳', '위', '아래']];

export function pictureTool(app) {
  let seen = null;      // 고른 그림의 지금 모습. 틀 안(in-picture.js)이 달라질 때마다 알려 준다
  const asks = new Map(), count = (v, max) => (typeof v === 'number' && v >= 0 ? Math.min(max, v) : 0);
  const picker = (use) => el('input', { type: 'file', hidden: true, accept: 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif', onChange: async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; try { use(await app.readImage(file), file); } catch (error) { app.toast(error.message, 4000); } } });
  // 새 그림의 비율이 달라도 놓인 틀의 크기는 그대로이게, 함께 적을 모양을 틀 안에 물어보고 한 번에 담는다.
  const swapInput = picker((src) => { const i = app.info(); if (!i?.image) return; const request = app.newId(); asks.set(request, ({ css, sig }) => app.patch(i.id, i.meta, css, { src, ...(sig ? { sig } : {}) })); app.tell('swap', { request, id: i.id, src }); });
  const addInput = picker((src, file) => { app.tell('insert', { id: app.newId(), tag: 'img', attrs: { alt: file.name.replace(/\.\w+$/, '') }, src, css: { width: '480px', height: 'auto', 'max-width': 'none' } }); app.focus(); }), addBtn = app.button('그림 넣기', () => addInput.click());
  app.swap = () => swapInput.click();      // 오른쪽 칸의 '그림 바꾸기'도 이것을 쓴다
  const picture = (m) => { seen = { id: m.id, fit: FITS.find(([fit]) => fit === m.fit)?.[0] || '', cut: m.cut === 'x' || m.cut === 'y' ? m.cut : '', x: count(m.x, 100), y: count(m.y, 100), width: count(m.width, 9999), height: count(m.height, 9999) }; app.repaint(); };
  const swapped = (m) => { asks.get(m.request)?.(m); asks.delete(m.request); };

  function details(i, many) {
    if (many.length > 1 || i.tag !== 'img' || seen?.id !== i.id) return [];
    const { fit, cut } = seen, spot = {};
    const says = fit === 'cover' ? (cut ? '틀을 꽉 채우고 남는 쪽을 잘랐어요. 어디를 보일지 골라 주세요.' : '틀을 꽉 채웠어요. 지금은 잘린 곳이 없어요.') : fit === 'contain' ? '그림을 다 보여요. 틀과 모양이 다르면 빈 곳이 생겨요.' : fit === 'fill' ? '틀의 모양대로 그림을 늘이거나 눌러요.' : '옆이나 아래의 네모 손잡이를 끌면 그림이 눌리지 않고 남는 쪽이 잘려요.';
    const slide = ([axis, name, from, to]) => { spot[axis] = el('input', { type: 'range', min: 0, max: 100, value: seen[axis], disabled: cut !== axis, 'aria-label': name, onInput: () => app.style({ 'object-position': `${spot.x.value}% ${spot.y.value}%` }, 'spot') }); return [el('span', { text: from }), spot[axis], el('span', { text: to })]; };
    const side = (name, key) => app.number(name, seen[key], (n) => app.tell('picture', { [key]: n }), { min: 10, max: 5000, step: 10, unit: 'px' });
    return [
      app.group('그림 맞추기', el('div', { class: 'cv-hx-row', role: 'group', 'aria-label': '그림 맞추기' }, ...FITS.map(([name, text, title]) => el('button', { type: 'button', class: 'btn', title, 'aria-pressed': String(fit === name), onClick: () => app.tell('picture', { fit: name }) }, text))),
        el('p', { class: 'muted', text: says }), el('div', { class: 'cv-hx-spot' }, ...SPOTS.flatMap(slide))),
      app.group('그림 틀의 크기', el('div', { class: 'cv-hx-two' }, side('너비', 'width'), side('높이', 'height'))),
    ];
  }
  /** 밀대는 글을 적는 칸이 아니다. 거기서 누른 Ctrl+Z 와 Ctrl+Y 도 고친 것을 되돌리게 바깥에서 누른 것처럼 넘긴다. */
  function keys(e) {
    if (e.target.type !== 'range' || !(e.ctrlKey || e.metaKey) || !['z', 'y'].includes(app.letter(e))) return false;
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, code: e.code, ctrlKey: true, shiftKey: e.shiftKey, bubbles: true })); return true;
  }
  return { bar: [addBtn, addInput, swapInput], details, keys, shown: (editing) => { addBtn.disabled = !editing; }, hear: { 'need-image': app.swap, picture, swapped } };
}
