// 첫 화면 "틀로 시작하기"의 기본 틀: 분위기가 서로 다른 열두 벌, 벌마다 네 쪽. 짜는 도구는 kit.js.
import { TYPE } from './type.js';
import { NIGHT } from './night.js';
import { OVERLAP } from './overlap.js';
import { GRID } from './grid.js';
import { KOREAN } from './korean.js';
import { PLAY } from './play.js';

export const STUDIO_KIND = '기본 틀';
const all = [...TYPE, ...NIGHT, ...OVERLAP, ...GRID, ...KOREAN, ...PLAY];
// 첫 화면에 놓는 차례: 이웃한 표지끼리 색과 분위기가 겹치지 않게 섞는다. 그림 묶음을 쓰는 표지(bento, pixel)는
// 처음 보이는 자리에 두지 않는다: 첫 화면에서 그 묶음까지 받게 된다.
const ORDER = ['poster', 'dusk', 'riso', 'block', 'jogakbo', 'orbit', 'ink', 'blueprint', 'stage', 'bento', 'news', 'pixel'];
/** 편집기의 configure({ layouts }) 에 넘길 모양. 벌마다 첫 쪽이 표지(cover)다. */
export const STUDIO_LAYOUTS = ORDER.flatMap((id) => all.filter((l) => l.studio === id)).map(({ first, ...l }) => ({ ...l, ratio: '16:9', ...(first ? { cover: true } : {}) }));
