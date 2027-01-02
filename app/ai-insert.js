import { samePages } from './ai-edits.js';
import { isMark } from './page-marks.js';
// A generated proposal always targets the captured document state, never a later edit.
export const emptyAiPage = page => !!page && !(page.items?.some(it => !isMark(it)) || page.notes || page.video || page.web || page.activity || page.voice || page.topic || page.hidden);
/** 내용이 같으면 같은 장으로 본다. 저장했다 다시 연 장은 속성의 차례나 빈 속성이 다를 수 있다(ai-edits.js pageStamp). */
export function insertAiPages(current, base, at, pages, max = 100) {
  if (!samePages(current, base)) throw Error('생성을 부탁한 뒤 발표가 바뀌었어요. 그 뒤에 고치거나 넣은 것을 되돌리면 넣을 수 있어요. 지금 내용을 그대로 두려면 다시 생성해 주세요.');
  if (!Number.isInteger(at) || !current[at] || !Array.isArray(pages) || !pages.length) throw Error('장을 넣을 위치를 다시 확인해 주세요.');
  const replace = emptyAiPage(current[at]);
  if (current.length + pages.length - (replace ? 1 : 0) > max) throw Error(`한 발표에는 ${max}장까지 넣을 수 있어요. 장 수를 줄여 주세요.`);
  const index = at + (replace ? 0 : 1), slides = current.slice();
  slides.splice(index, replace ? 1 : 0, ...structuredClone(pages));
  return { slides, at: index };
}
