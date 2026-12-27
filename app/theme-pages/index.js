// 주제 테마의 내용 장들. 테마 id → [[장 id, 장 이름, (s, t) => 그리기, 바탕색(없으면 테마의 바탕)], …]. 표지 다음에 이 차례로 이어진다.
// s 는 studio/kit.js 의 sheet(배경 꾸밈이 이미 깔려 있다), t 는 themes.js 의 테마(색 · 아이콘)다.
import { SAFE_PAGES } from './safe.js';
import { DREAM_PAGES } from './dream.js';
import { WORLD_PAGES } from './world.js';

export const THEME_PAGES = Object.freeze({ ...SAFE_PAGES, ...DREAM_PAGES, ...WORLD_PAGES });
