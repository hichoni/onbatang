// 첫 화면 "틀로 시작하기"의 기본 틀: 분위기가 서로 다른 열여덟 벌, 벌마다 여덟 쪽. 앞의 여섯 벌은 직접 그린 그림(app/plates)을 쓴다. 짜는 도구는 kit.js.
import { TYPE } from './type.js';
import { NIGHT } from './night.js';
import { OVERLAP } from './overlap.js';
import { GRID } from './grid.js';
import { KOREAN } from './korean.js';
import { PLAY } from './play.js';
import { SOFT } from './soft.js';
import { PAPER } from './paper.js';
import { GLASS } from './glass.js';
import { GLOW } from './glow.js';
import { STILL } from './still.js';
import { DUO } from './duo.js';

export const STUDIO_KIND = '기본 틀';
const all = [...TYPE, ...NIGHT, ...OVERLAP, ...GRID, ...KOREAN, ...PLAY, ...SOFT, ...PAPER, ...GLASS, ...GLOW, ...STILL, ...DUO];
// 첫 화면에 놓는 차례: 이웃한 표지끼리 색과 분위기가 겹치지 않게 섞는다. 그림 묶음을 쓰는 표지(bento, pixel)는
// 처음 보이는 자리에 두지 않는다: 첫 화면에서 그 묶음까지 받게 된다.
const ORDER = ['paper', 'glass', 'soft', 'glow', 'still', 'duo', 'poster', 'dusk', 'riso', 'block', 'jogakbo', 'orbit', 'ink', 'blueprint', 'stage', 'bento', 'news', 'pixel'];
/** 편집기의 configure({ layouts }) 에 넘길 모양. 벌마다 첫 쪽이 표지(cover)다. */
export const STUDIO_LAYOUTS = ORDER.flatMap((id) => all.filter((l) => l.studio === id)).map(({ first, ...l }) => ({ ...l, ratio: '16:9', ...(first ? { cover: true } : {}) }));
