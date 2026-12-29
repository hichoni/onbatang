// 글과 도형 넣기
export function shapeTool(app) {
  let fresh = '';
  const addText = () => { fresh = app.newId(); app.tell('insert', { id: fresh, tag: 'div', attrs: {}, html: '새 글을 적어 주세요', css: { 'font-size': '48px', 'line-height': '1.35', color: '#1d2433', 'white-space': 'nowrap', 'font-weight': '700' } }); app.focus(); }, text = app.button('글 넣기', addText);
  // 넣은 글이 목록에 담기면 바로 치게 한다.
  return { bar: [text], shown: (editing) => { text.disabled = !editing; }, hear: { add: (m) => { if (!fresh || m.edit?.id !== fresh) return; app.tell('type', { id: fresh }); fresh = ''; } } };
}
