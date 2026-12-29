// 그림 넣기, 바꾸기, 맞추기
import { el } from '../ui.js';

export function pictureTool(app) {
  const picker = (use) => el('input', { type: 'file', hidden: true, accept: 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif', onChange: async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; try { use(await app.readImage(file), file); } catch (error) { app.toast(error.message, 4000); } } });
  const swapInput = picker((src) => { const i = app.info(); if (i?.image) app.patch(i.id, i.meta, {}, { src }); });
  const addInput = picker((src, file) => { app.tell('insert', { id: app.newId(), tag: 'img', attrs: { alt: file.name.replace(/\.\w+$/, '') }, src, css: { width: '480px', height: 'auto', 'max-width': 'none' } }); app.focus(); }), addBtn = app.button('그림 넣기', () => addInput.click());
  app.swap = () => swapInput.click();      // 오른쪽 칸의 '그림 바꾸기'도 이것을 쓴다
  return { bar: [addBtn, addInput, swapInput], shown: (editing) => { addBtn.disabled = !editing; }, hear: { 'need-image': app.swap } };
}
