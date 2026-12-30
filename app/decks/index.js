// 그림이 있는 벌: 주제 테마 열 벌과 행사·연수 열 벌, 벌마다 여덟 쪽. 그림은 app/plates 에 있고 tools/plates 의 장면을 직접 그린 것이다.
import { CHART } from './chart.js';
import { RECEIPT } from './receipt.js';
import { WHEELS } from './wheels.js';
import { SUNPRINT } from './sunprint.js';
import { COMIC } from './comic.js';
import { MANUAL } from './manual.js';
import { CINEMA } from './cinema.js';
import { SUBWAY } from './subway.js';
import { GALLERY } from './gallery.js';
import { SIGNS } from './signs.js';
import { BOARD } from './board.js';
import { KNIT } from './knit.js';
import { HISTORY } from './history.js';
import { SOLID } from './solid.js';
import { SEA } from './sea.js';
import { MEAL } from './meal.js';
import { SHARE } from './share.js';
import { FAREWELL } from './farewell.js';
import { FIELD } from './field.js';
import { PARENTS } from './parents.js';

/** 첫 화면과 틀 목록에 놓는 차례 */
export const THEME_DECKS = [...CHART, ...RECEIPT, ...WHEELS, ...SUNPRINT, ...COMIC, ...MANUAL, ...HISTORY, ...SEA, ...SOLID, ...MEAL];
export const OCCASION_DECKS = [...CINEMA, ...SUBWAY, ...GALLERY, ...SIGNS, ...BOARD, ...KNIT, ...FAREWELL, ...SHARE, ...FIELD, ...PARENTS];
