// HTML 고치기를 바로 써 볼 수 있는 예시 발표. 파일은 samples/ 에 있고, 그림까지 한 파일에 들어 있다.
// 글꼴은 파일에 싣지 않고 열 때 온바탕의 글꼴을 채운다(같은 글꼴을 예시마다 되풀이해 두지 않으려고). 저장한 HTML 에는 글꼴도 함께 들어간다.
import { el, openModal, closeModal } from '../ui.js';
import { embeddedHtmlFont } from '../html-text-fonts.js';

export const HTML_SAMPLES = Object.freeze([
  { id: 'spring-walk', name: '봄 숲 산책', what: '큰 그림과 글로 된 발표 6장', tries: ['제목을 두 번 눌러 우리 학교 이야기로 바꾸기', '셋째 장의 고사리 그림을 끌어 옮기거나 모서리를 끌어 키우기', '아무것도 고르지 않고 전체 색 바꾸기'] },
  { id: 'class-numbers', name: '숫자로 본 우리 반', what: '막대와 도형이 움직이는 발표 6장', tries: ['제목을 누르고 오른쪽 칸에서 글 고치기', '둘째 장의 공을 눌러 채우기 색 바꾸기', '눌러 보기를 누르고 장을 넘기며 움직임 보기'] },
  { id: 'class-page', name: '우리 반 안내', what: '아래로 길게 내려가는 안내 페이지', tries: ['그림을 고르고 우리 반 사진으로 바꾸기', '필요 없는 칸을 골라 지우기', '글 넣기로 새 안내 더하기'] },
].map(Object.freeze));
const fileOf = (id, ext) => new URL(`./samples/${id}.${ext}`, import.meta.url).href;

/** 예시 파일 하나를 읽어 글꼴까지 채운 HTML 파일(File)로 돌려준다. */
export async function loadHtmlSample(id) {
  const sample = HTML_SAMPLES.find((s) => s.id === id), response = await fetch(fileOf(id, 'html'));
  if (!response.ok) throw Error('예시 발표를 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.');
  const html = await response.text(), ids = (/data-onba-font-ids="([\w,-]+)"/.exec(html)?.[1] || '').split(',').filter(Boolean);
  const css = (await Promise.all(ids.map(embeddedHtmlFont))).join('\n');
  return new File([html.replace(/<style data-onba-fonts><\/style>/, () => `<style data-onba-fonts>${css}</style>`)], `${sample.name}.html`, { type: 'text/html' });
}

/** 무엇을 고칠지 고르는 창: 예시 발표 셋이나 내 HTML 파일. */
export function openHtmlSource({ onSample, onFile }) {
  const pick = (job) => () => { closeModal(); job(); };
  openModal(el('section', { class: 'cv-hx-pick', role: 'dialog', 'aria-label': 'HTML 고치기' },
    el('h2', { text: 'HTML 고치기' }),
    el('p', { text: 'HTML로 만든 발표를 열어 글, 그림, 색, 위치를 화면에서 바로 고쳐요. 처음이면 예시로 먼저 써 보세요.' }),
    el('div', { class: 'cv-hx-samples' }, ...HTML_SAMPLES.map((s) => el('button', { type: 'button', dataset: { htmlSample: s.id }, onClick: pick(() => onSample(s)) },
      el('img', { src: fileOf(s.id, 'webp'), alt: '', width: 640, height: 360, loading: 'lazy' }), el('b', { text: s.name }), el('span', { text: s.what })))),
    el('div', { class: 'cv-hx-pick-foot' }, el('span', { text: '고친 것은 새 자료로 저장되고, 원래 파일은 그대로예요.' }),
      el('button', { type: 'button', class: 'btn btn-primary', dataset: { htmlOwn: '' }, onClick: pick(onFile), text: '내 HTML 파일 고르기' }))), { wide: true });
}
