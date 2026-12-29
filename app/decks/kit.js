// 그림이 있는 주제 테마와 행사·연수 벌(app/decks/)을 짜는 도구. 자리를 잡는 일은 기본 틀의 도구(studio/kit.js)를 그대로 쓴다.
export * from '../studio/kit.js';

/** 한 벌: id(영문) · name(화면 이름) · kind('주제 테마' · '행사·연수') · hint(언제 쓰는지 한 줄) · words(틀 찾기에서 걸릴 낱말, 띄어 쓴다) · pages [[쪽 id, 쪽 이름, 바탕색, (a) => items], …]. 첫 쪽이 표지다. */
export const deck = (id, name, kind, hint, words, pages) => pages.map(([page, label, bg, items], i) => Object.freeze({
  id: `deck-${id}-${page}`, name: label, group: name, deck: id, kind, set: true, hint, tags: words.split(' '), bg, items, ratio: '16:9', ...(i === 0 ? { cover: true } : {}),
}));
