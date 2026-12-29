// 글과 도형 넣기
export function shapeTool(app) {
  const addText = () => app.tell('insert', { id: app.newId(), tag: 'div', attrs: {}, html: '새 글을 적어 주세요', css: { 'font-size': '48px', 'line-height': '1.35', color: '#1d2433', 'white-space': 'nowrap', 'font-weight': '700' } });
  return { bar: [app.button('글 넣기', addText)] };
}
