// 그림이 있는 벌: 주제 테마 네 벌과 행사·연수 네 벌, 벌마다 여덟 쪽. 그림은 app/plates 에 있고 tools/plates 의 장면을 직접 그린 것이다.
import { HISTORY } from './history.js';
import { SOLID } from './solid.js';
import { SEA } from './sea.js';
import { MEAL } from './meal.js';
import { SHARE } from './share.js';
import { FAREWELL } from './farewell.js';
import { FIELD } from './field.js';
import { PARENTS } from './parents.js';

/** 첫 화면과 틀 목록에 놓는 차례 */
export const THEME_DECKS = [...HISTORY, ...SEA, ...SOLID, ...MEAL];
export const OCCASION_DECKS = [...FAREWELL, ...SHARE, ...FIELD, ...PARENTS];
