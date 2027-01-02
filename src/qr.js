// QR 코드 만들기: 글(주소) → 칸 → 그림. 서버나 인터넷 없이 이 기기에서 만든다. 칸을 놓고 오류 보정을 셈하는 일은 vendor/qrcode.js 가 한다.
// 화면을 모르는 순수 함수이고, 그림으로 만드는 qrPicture 만 캔버스를 쓴다. 창(qr-dialog.js)을 처음 열 때 함께 받는다.
import qrcode from './vendor/qrcode.js';
import { cleanQrText, QR_LIMIT } from './document.js';

// 이 라이브러리는 글자마다 뒤쪽 한 바이트만 담아서 한글이 깨진다. UTF-8 로 담으면 휴대폰이 한글로 읽는다.
qrcode.stringToBytes = (text) => [...new TextEncoder().encode(text)];

const EDGE = 800;            // 그림 한 변의 한도(px). 사진 한도보다 크면 저장하며 다시 줄여 칸이 흐려진다
const QUIET = 4;             // 둘레 여백(칸). 이만큼 비어 있어야 카메라가 QR 을 찾는다
/** 고를 수 있는 진한 색 [색, 이름]. 모두 흰 바탕에서 잘 읽힌다. */
export const QR_COLORS = Object.freeze([['#111111', '검정'], ['#1d3a8a', '남색'], ['#0b5d3b', '초록'], ['#8c1d40', '자주'], ['#5b2a86', '보라'], ['#6b3a12', '갈색']]);

// ---------- 글과 주소 ----------
const DOMAIN = /^(?:[a-z0-9\uac00-\ud7a3](?:[a-z0-9\uac00-\ud7a3-]{0,61}[a-z0-9\uac00-\ud7a3])?\.)+(?:[a-z]{2,24}|한국|닷컴|닷넷)(?::\d{1,5})?(?:[/?#]\S*)?$/i;
const FILE = /^[^/?#]+\.(?:pdf|hwpx?|docx?|pptx?|xlsx?|txt|png|jpe?g|gif|mp[34])$/i;
/** https:// 를 빼먹은 주소(naver.com/abc)에 붙인다. 주소가 아닌 글과 파일 이름은 그대로 둔다. */
export function tidyLink(text) {
  const said = typeof text === 'string' ? text.trim() : '';
  return DOMAIN.test(said) && !FILE.test(said) ? `https://${said}` : said;
}
/** 찍으면 웹 페이지가 열리는 주소인가. */
export function isLink(text) {
  try { return /^https?:\/\/[^\s/]+\S*$/i.test(text) && !!new URL(text).hostname; } catch { return false; }
}
/** 온바탕에서 나눈 링크인가(고치기 링크 · 보기 링크). 누구나 만드는 7일 링크는 7일 뒤에 닫히므로 창에서 알린다. */
export const isShareLink = (text) => isLink(text) && (/[?&](?:copy|view|c)=[0-9a-f]{12}(?![0-9a-z])/i.test(text) || /\/[cp]\/[0-9a-f]{12}\/?(?:[?#]|$)/i.test(text));
// 한글이 든 주소는 %EB… 로 바꿔 담는다(한글 그대로 담으면 주소로 알아보지 못하는 휴대폰이 있다). 그냥 글은 한글 그대로 담는다.
const payload = (said) => (/[^\x21-\x7e]/.test(said) && isLink(said) ? new URL(said).href : said);

// ---------- 칸 ----------
// 담을 자리가 모자라면 라이브러리가 던진다.
function build(text, level, version = 0) {
  try {
    const code = qrcode(version, level);
    code.addData(text, 'Byte');
    code.make();
    return code;
  } catch { return null; }
}
/** 글 → { n(한 줄의 칸 수), level, dark(줄, 칸) }. 비었거나 너무 길면 null. 둘레 여백은 들어 있지 않다. */
export function qrCells(text) {
  const raw = typeof text === 'string' ? text.trim() : '';
  if (!raw || raw.length > QR_LIMIT) return null;        // 잘라 담으면 다른 주소가 된다
  const said = payload(cleanQrText(raw));
  let code = build(said, 'M'), level = 'M';
  if (!code) return null;
  const n = code.getModuleCount();
  // 같은 크기에서 더 튼튼하게 할 자리가 남으면 오류 보정을 높인다(구겨지거나 얼룩져도 읽힌다)
  const strong = build(said, 'Q', (n - 17) / 4);
  if (strong) { code = strong; level = 'Q'; }
  return { n, level, dark: (r, c) => code.isDark(r, c) };
}
/** 잘 읽히는 한 변(cm). 한 칸이 0.33mm 보다 작게 찍히면 휴대폰이 읽기 어렵다. */
export const leastSide = (n) => Math.max(2, Math.ceil((n + QUIET * 2) / 30 * 2) / 2);

// ---------- 그림 ----------
/** 흰 바탕과 둘레 여백까지 든 그림 { url(data:image/png), ratio: 1, n }. 만들 수 없으면 null. 칸마다 픽셀 수가 같아 가장자리가 또렷하다. */
export function qrPicture(text, color = QR_COLORS[0][0]) {
  const cells = qrCells(text);
  if (!cells) return null;
  const { n, dark } = cells, side = n + QUIET * 2, px = Math.max(1, Math.floor(EDGE / side));
  const canvas = Object.assign(document.createElement('canvas'), { width: side * px, height: side * px }), g = canvas.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = color;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (dark(r, c)) g.fillRect((c + QUIET) * px, (r + QUIET) * px, px, px);
  return { url: canvas.toDataURL('image/png'), ratio: 1, n };
}
/** 그림을 편집기의 저장 길에 넘길 모양으로: { blob, ext, type, ratio }. */
export function qrFile({ url, ratio }) {
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (ch) => ch.charCodeAt(0));
  return { blob: new Blob([bytes], { type: 'image/png' }), ext: 'png', type: 'image/png', ratio };
}
/** 흰 바탕에서 카메라가 읽을 만큼 진한 색인가(밝기 대비 4.5 이상). */
export function readable(color) {
  if (!/^#[0-9a-f]{6}$/i.test(color || '')) return false;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 4.5;
}
