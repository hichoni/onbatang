// 온바탕의 틀 목록: 기본 틀 18벌, 주제 테마 13벌, 행사·연수용 네 벌과 낱장 30종, 학교 문서(A4), 포스터와 현수막, 디자인 세트, 단순한 짜임 6종.
// DOM 을 쓰지 않는 자료만 둔다(node 에서 그대로 읽힌다).
import { BASIC_LAYOUTS } from './templates.js';
import { STUDIO_LAYOUTS, STUDIO_KIND } from './studio/index.js';
import { THEME_LAYOUTS } from './themes.js';
import { OCCASION_LAYOUTS } from './occasion-layouts.js';
import { COLLECTION_LAYOUTS } from './design-collections.js';
import { DOC_LAYOUTS, DOC_KIND } from './doc-layouts.js';
import { POSTER_LAYOUTS, POSTER_KIND, BLANK_POSTERS } from './posters/index.js';
import { THEME_DECKS, OCCASION_DECKS } from './decks/index.js';
import { fitExtreme } from './fit-page.js';

export { STUDIO_KIND, POSTER_KIND, BLANK_POSTERS };
/** 예전 기본 틀 6종의 묶음 이름. 첫 화면에는 놓지 않고 꾸미는 화면의 틀 목록 맨 뒤에 둔다. */
export const BASIC_GROUP = '단순한 짜임';
/** 편집기의 configure({ layouts }) 에 넘기는 목록. */
// kind: 틀 크게 보기 창의 종류(첫 화면 "틀로 시작하기"의 칸 이름과 같다). set: 한 벌로 이어 쓰는 틀(표지 · 내용 …)이라 창에서 표지 하나로 보여 준다.
export const SHARED_LAYOUTS = [
  ...STUDIO_LAYOUTS.map((l) => ({ ...l, kind: STUDIO_KIND, set: true })),
  ...THEME_DECKS,
  ...THEME_LAYOUTS.map((l) => ({ ...l, kind: '주제 테마', set: true })),
  ...OCCASION_DECKS,
  ...OCCASION_LAYOUTS.map((l) => ({ ...l, kind: '행사·연수' })),
  ...DOC_LAYOUTS.map((l) => ({ ...l, kind: DOC_KIND })),
  ...POSTER_LAYOUTS.map((l) => ({ ...l, kind: POSTER_KIND })),
  ...COLLECTION_LAYOUTS.map((l) => ({ ...l, kind: '디자인 세트', set: true })),
  ...BASIC_LAYOUTS.map((l) => ({ ...l, group: BASIC_GROUP, kind: BASIC_GROUP, plain: true })),
].map((l) => (l.paper || l.poster || typeof l.items !== 'function' ? l : { ...l, items: fitExtreme(l.items) }));
/** 그 표지로 시작할 때 함께 들어가는 장들(표지, 내용 …). 한 벌이 아닌 틀이면 그 한 장. 빈 내용 장은 뺀다. */
export const deckOf = (layout, list = SHARED_LAYOUTS) => (layout.set && layout.cover ? list.filter((l) => l.set && l.kind === layout.kind && l.group === layout.group && !l.blank) : [layout]);
/** 한 장에 놓는 요소 수. 주제 테마의 표지는 그림 묶음까지 서른 개쯤이라, 그 위에 더 놓을 수 있게 넉넉히 둔다. */
export const MAX_CARD_ITEMS = 40;
