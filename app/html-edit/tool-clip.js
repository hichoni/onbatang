// 복사, 붙여넣기, 그림 놓기, 모양 복사. 요소를 담고 붙이는 일은 틀 안(in-clip.js)에서 하고, 여기서는 단추를 두고 바깥에서 온 그림과 글을 거른다.
import { el } from '../ui.js';

const PICTURES = 20, LETTERS = 5000, ROW = 1200;
const WHY = { typing: '글을 치는 중에는 그림을 넣을 수 없어요. Esc를 눌러 글을 마친 뒤 놓아 주세요.', look: '지금은 눌러 보는 중이에요. 위에서 고치기를 누른 뒤 놓아 주세요.', link: '다른 곳을 여는 링크라 여기서는 열지 않아요.' };
const BRUSH = { copied: '모양을 복사했어요. 입힐 것을 고르고 Ctrl+Alt+V를 누르세요.', letters: '글의 모양은 글에만 입힐 수 있어요. 글자를 눌러 주세요.', none: '여기에는 입힐 수 있는 모양이 없어요. 다른 것을 골라 주세요.' };

export function clipTool(app) {
  const { tell, button, group, toast, newId } = app;
  let copied = false, asked = false, told = false, brush = '';      // copied: 담아 둔 것이 있는지. brush: 모양 복사를 켜 두었는지. one 은 한 번, keep 은 끌 때까지
  const take = (what) => { asked = true; tell('clip', { what }); };
  /** 모양 복사를 켜고 끈다. 빠르게 두 번 누를 때 틀의 답을 기다리지 않게 여기에 먼저 적어 둔다. */
  const paint = (to) => { brush = to; tell('brush', { on: !!to, keep: to === 'keep' }); };
  const put = () => { tell('clip', { what: 'paste', id: newId() }); app.focus(); };
  const painting = () => el('div', { class: 'cv-hx-brush' }, el('p', { text: brush === 'keep' ? '같은 모양으로 만들 것을 하나씩 눌러 주세요. 다 했으면 그만하기나 Esc를 누르세요.' : '같은 모양으로 만들 것을 화면에서 눌러 주세요.' }),
    el('div', { class: 'cv-hx-row' }, app.toggle('여러 개에 이어서', brush === 'keep', (keep) => paint(keep ? 'keep' : 'one')), button('그만하기', () => paint(''))));
  /** 고른 것의 이름 밑에 놓을 것들. tool-look.js 가 쓴다. 안내(note)는 단추 아래에 두어야 두 번째 누르기가 같은 단추에 닿는다. */
  app.clipParts = () => ({
    pair: [button('복사', () => take('copy'), { title: '담아 두었다가 다른 장에 붙여요 (Ctrl+C)' }), button('붙여넣기', put, { disabled: !copied, title: '담아 둔 것을 이 장에 붙여요 (Ctrl+V)' })],
    style: button('모양 복사', () => paint({ '': 'one', one: 'keep', keep: '' }[brush]), { 'aria-pressed': String(!!brush), title: '색, 글꼴, 크기 같은 모양을 다른 것에 똑같이 입혀요. 두 번 누르면 여러 개에 이어서 입혀요.' }), note: brush ? painting() : null,
  });
  const held = () => group('복사해 둔 것', el('p', { text: '붙일 장으로 가서 누르세요. 원래 있던 자리에 놓여요.' }), el('div', { class: 'cv-hx-row' }, button('여기에 붙여넣기', put)));

  /** 바깥에서 온 그림. 고른 그림이나 놓은 자리의 그림이 있으면(swap) 그것을 바꾸고, 아니면 놓은 자리나 화면 가운데에 넣는다. */
  async function bring({ files, swap, x, y }) {
    const all = (Array.isArray(files) ? files : []).filter((f) => f instanceof File), was = swap === true && app.many().length === 1 && app.info().image ? app.info() : null, list = []; let bad = 0, why = '';
    for (const file of all.slice(0, PICTURES)) try { list.push({ id: newId(), src: await app.readImage(file), name: file.name.replace(/\.\w+$/, '').slice(0, 80) }); } catch (error) { bad++; why = error.message; }
    if (app.closed()) return;
    if (bad) toast(list.length ? `${bad}개는 넣지 못했어요. ${why}` : why, 5000); else if (all.length > PICTURES) toast(`그림은 한 번에 ${PICTURES}개까지 넣을 수 있어요. 앞의 ${PICTURES}개만 넣었어요.`, 5000);
    if (!list.length) return; const [{ id, src, name }] = list, spot = [x, y].every(Number.isFinite);
    if (was) app.trade(was, src);
    else if (list.length > 1 || spot) tell('clip', { what: 'pictures', list, ...(spot ? { x, y } : {}) });
    else tell('insert', { id, tag: 'img', attrs: { alt: name }, src, css: { width: '480px', height: 'auto', 'max-width': 'none' } });
  }
  /** 바깥에서 복사한 글을 새 글 칸으로 넣는다. 길면 글자를 줄이고 너비를 정해 줄이 바뀌게 한다. */
  function write(text) {
    if (typeof text !== 'string' || !text.trim()) return; if (text.length > LETTERS) { toast(`글은 한 번에 ${LETTERS.toLocaleString()}자까지 붙일 수 있어요. 나누어 붙여 주세요.`, 5000); return; }
    const box = document.createElement('i'), lines = text.split('\n'), size = text.length > 400 || lines.length > 12 ? 24 : text.length > 60 ? 32 : 48, wide = Math.max(...lines.map((v) => v.length)) * size > ROW; box.textContent = text;
    tell('insert', { id: newId(), tag: 'div', attrs: {}, html: box.innerHTML.replaceAll('\n', '<br>'), css: { 'font-size': `${size}px`, 'line-height': '1.4', color: '#1d2433', ...(wide ? { width: `${ROW}px` } : { 'white-space': 'nowrap' }), 'font-weight': size === 48 ? '700' : '400' } });
  }

  const free = (e) => app.editing() && !app.typing() && !e.target.closest?.('input:not([type=color],[type=range]),textarea,select');
  /** 바깥 화면(위 막대, 오른쪽 칸)에 초점이 있을 때의 복사와 붙여넣기, 바깥 화면에 놓은 파일. 처리했으면 참 */
  function clip(e) {
    if (e.type === 'dragover' || e.type === 'drop') {
      if (![...(e.dataTransfer?.types || [])].includes('Files')) return false; if (e.type === 'drop') { if (!app.editing()) toast(WHY.look, 5000); else if (app.typing()) toast(WHY.typing, 5000); else void bring({ files: [...e.dataTransfer.files] }); } return true;
    }
    if (!free(e)) return false; if (e.type !== 'paste') { if (app.info() && !String(getSelection())) take(e.type); return false; }
    const d = e.clipboardData; tell('clip', { what: 'given', files: [...d.files], text: d.getData('text/plain'), html: d.getData('text/html') }); return true;
  }
  function keys(e) {
    if (e.key === 'Escape' && brush) { paint(''); return true; }
    const what = { c: 'copy', v: 'paste' }[app.letter(e)]; if (!what || !e.altKey || !(e.ctrlKey || e.metaKey) || !free(e)) return false;
    tell('brush', { what }); return true;
  }
  const say = {
    many: () => toast('한 번에 100개까지 복사할 수 있어요.'),
    lost: () => toast('복사해 둔 것이 이 창에는 없어요. 붙일 것을 골라 다시 복사해 주세요.', 4000),
    copied(m) {
      copied = true; app.repaint(); if (!told) toast('복사했어요. 붙일 장으로 가서 Ctrl+V나 오른쪽 칸의 붙여넣기를 누르세요.', 5000); told = true;
      // 틀 안에서 누른 Ctrl+C 는 틀이 클립보드에 적는다. 바깥 단추나 글쇠로 했을 때만 여기서 적는다.
      if (asked && typeof m.text === 'string') navigator.clipboard?.writeText(m.text.slice(0, 100000)).catch(() => {}); asked = false;
    },
    paste: () => tell('clip', { what: 'paste', id: newId() }),
    text: (m) => write(m.text),
  };
  return {
    clip, keys, overview: () => [brush && group('모양 입히기', painting()), copied && app.editing() && held()].filter(Boolean),
    hear: {
      hello: () => { copied = false; brush = ''; },      // 틀을 다시 열면 담아 둔 것이 없다
      clip: (m) => { if (Object.hasOwn(say, m.what)) say[m.what](m); },
      brush: (m) => { if (Object.hasOwn(BRUSH, m.what)) toast(BRUSH[m.what], 4000); else { brush = m.on !== true ? '' : m.keep === true ? 'keep' : 'one'; app.repaint(); } },
      dropped: (m) => { if (Object.hasOwn(WHY, m.why)) toast(WHY[m.why], 5000); else void bring(m); },
    },
  };
}
