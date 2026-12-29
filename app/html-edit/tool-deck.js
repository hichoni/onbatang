// 장 목록과 '고친 곳' 목록
import { el } from '../ui.js';

const WHOLE = { root: '전체 색', 'all-play': '장 차례와 숨기기', 'all-notes': '발표 메모', 'all-fonts': '글꼴 바꾸기' };
const drawn = (e) => /^(img|image)\|/.test(e.sig || '');      // 그림의 sig 는 글이 아니라 주소의 끝이라 보여 주지 않는다
const describe = (e) => WHOLE[e.id] || (e.add ? (e.add.tag === 'img' ? '넣은 그림' : '넣은 글이나 칸') : e.css?.display === 'none' ? '지운 것' : e.html !== undefined ? '글' : e.src !== undefined || drawn(e) ? '그림' : '모양') + (e.html ? `: ${new DOMParser().parseFromString(e.html, 'text/html').body.textContent.trim().slice(0, 18)}` : e.sig && !drawn(e) ? `: ${e.sig.slice(e.sig.indexOf('|') + 1).slice(0, 18)}` : '');

export function deckTool(app) {
  return {};
}
/** 아무것도 고르지 않았을 때 오른쪽 칸 끝에 보이는 '고친 곳' */
export function editedList({ edits, commit, button, group }) {
  const all = edits(); if (!all.length) return [];
  return [group(`고친 곳 ${all.length}개`, el('ul', { class: 'cv-hx-list' }, ...all.slice(-60).reverse().map((e) => el('li', {}, el('span', { text: describe(e) }), button('되돌리기', () => commit(edits().filter((v) => v !== e)), { class: 'btn btn-ghost' })))))];
}
