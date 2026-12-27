// 포스터(A4 비율이라 A3 · A2 로 뽑아도 같다)와 현수막 · 배너 틀. 짜는 도구는 ../studio/kit.js 의 sheet. DOM 을 쓰지 않는다.
import { POSTERS } from './posters.js';
import { BANNERS } from './banners.js';

export const POSTER_KIND = '포스터·현수막';
export const POSTER_LAYOUTS = [...POSTERS, ...BANNERS];
/** 첫 화면의 빈 장(틀이 아니라 비율만 정한 새 그림). */
export const BLANK_POSTERS = [{ ratio: '500:90', name: '빈 현수막 500×90' }, { ratio: '300:90', name: '빈 현수막 300×90' }, { ratio: '60:180', name: '빈 세로 배너 60×180' }];
