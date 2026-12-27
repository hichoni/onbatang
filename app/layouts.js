// 온바탕의 틀 목록: 기본 틀 12벌(48장), 단순한 짜임 6종, 주제 테마 9종의 표지·내용, 행사·연수용 30종, 학교 문서(A4) 8종.
// DOM 을 쓰지 않는 자료만 둔다(node 에서 그대로 읽힌다).
import { BASIC_LAYOUTS } from './templates.js';
import { STUDIO_LAYOUTS, STUDIO_KIND } from './studio/index.js';
import { THEME_LAYOUTS } from './themes.js';
import { OCCASION_LAYOUTS } from './occasion-layouts.js';
import { COLLECTION_LAYOUTS } from './design-collections.js';
import { DOC_LAYOUTS, DOC_KIND } from './doc-layouts.js';

export { STUDIO_KIND };
/** 예전 기본 틀 6종의 묶음 이름. 첫 화면에는 놓지 않고 꾸미는 화면의 틀 목록 맨 뒤에 둔다. */
export const BASIC_GROUP = '단순한 짜임';
/** 편집기의 configure({ layouts }) 에 넘기는 목록. */
// kind: 틀 크게 보기 창의 종류(첫 화면 "틀로 시작하기"의 칸 이름과 같다). set: 한 벌로 이어 쓰는 틀(표지 · 내용 …)이라 창에서 표지 하나로 보여 준다.
export const SHARED_LAYOUTS = [
  ...STUDIO_LAYOUTS.map((l) => ({ ...l, kind: STUDIO_KIND, set: true })),
  ...THEME_LAYOUTS.map((l) => ({ ...l, kind: '주제 테마', set: true })),
  ...OCCASION_LAYOUTS.map((l) => ({ ...l, kind: '행사·연수' })),
  ...DOC_LAYOUTS.map((l) => ({ ...l, kind: DOC_KIND })),
  ...COLLECTION_LAYOUTS.map((l) => ({ ...l, kind: '디자인 세트', set: true })),
  ...BASIC_LAYOUTS.map((l) => ({ ...l, group: BASIC_GROUP, kind: BASIC_GROUP, plain: true })),
];
/** 한 장에 놓는 요소 수. 주제 테마의 표지는 그림 묶음까지 서른 개쯤이라, 그 위에 더 놓을 수 있게 넉넉히 둔다. */
export const MAX_CARD_ITEMS = 40;
