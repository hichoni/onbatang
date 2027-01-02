// QR 코드 창: 주소를 붙이면 바로 그려 보이고, 색을 골라 넣는다. 넣은 뒤에 다시 열면 주소와 색을 고친다.
// 적용하면 창을 닫고 onApply({ text, color, file, least }): file 은 둘레 여백까지 든 그림 { blob, ext, type, ratio }, least 는 잘 읽히는 한 변(cm). 편집기가 저장하고 장에 놓는다.
import { el } from './dom.js';
import { QR_COLORS, isLink, isShareLink, leastSide, qrFile, qrPicture, readable, tidyLink } from './qr.js';

/** text · color: 지금 담긴 글과 색(없으면 새로 넣기) · onApply(내용) · onClose() → { dialog, close() } */
export function openQrDialog({ text = '', color = '', onApply, onClose } = {}) {
  let hue = /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : QR_COLORS[0][0], made = null;
  const input = el('input', { class: 'fe-qr-input', type: 'text', inputmode: 'url', enterkeyhint: 'done', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: text, placeholder: '예) 학교 누리집이나 설문 주소', dataset: { qrText: '' } });
  const preview = el('div', { class: 'fe-qr-preview' });
  const says = el('p', { class: 'fe-note fe-qr-says' });
  const warns = el('div', { class: 'fe-qr-warns', role: 'status' });
  const tip = el('p', { class: 'fe-note' });
  const apply = el('button', { class: 'fe-btn primary', type: 'submit', disabled: true, dataset: { qrApply: '' } }, text ? '바꾸기' : '넣기');

  const draw = () => {
    const said = tidyLink(input.value), lines = [];
    made = said ? qrPicture(said, hue) : null;
    apply.disabled = !made;
    if (!said) {
      preview.replaceChildren(el('span', { class: 'fe-qr-empty', text: '주소를 붙이면 여기에 바로 보여요.' }));
      says.textContent = '설문, 영상, 공유 문서의 주소를 넣어요. 짧은 글도 담을 수 있어요.';
    } else if (!made) {
      preview.replaceChildren(el('span', { class: 'fe-qr-empty', text: '너무 길어 담지 못했어요.' }));
      says.textContent = '';
      lines.push('너무 길어서 담을 수 없어요. 짧은 주소로 바꿔 주세요.');
    } else {
      preview.replaceChildren(el('img', { src: made.url, alt: 'QR 코드 미리 보기' }));
      says.textContent = !isLink(said) ? '글을 그대로 담아요. 휴대폰으로 비추면 이 글이 보여요.'
        : said === input.value.trim() ? '휴대폰으로 비추면 이 주소가 열려요.' : `앞에 https:// 를 붙여 담아요: ${said}`;
      if (!readable(hue)) lines.push('색이 옅어 읽히지 않을 수 있어요. 더 진한 색을 골라 주세요.');
      if (leastSide(made.n) > 2) lines.push('주소가 길어 작게 인쇄하면 읽기 어려워요.');
      if (/^https?:\/\//i.test(said) && /\s/.test(said)) lines.push('주소 가운데에 빈칸이 있어요. 주소가 끊기지 않았는지 확인해 주세요.');
      if (isShareLink(said)) lines.push('7일 링크는 만든 뒤 7일 동안만 열려요. 오래 쓸 안내문에는 끄기 전까지 열리는 주소를 넣어 주세요.');
    }
    tip.textContent = `인쇄할 때 한 변이 ${made ? leastSide(made.n) : 2}cm보다 작으면 잘 읽히지 않아요. 넣기 전에 휴대폰 카메라로 한 번 비춰 보세요.`;      // 칸이 촘촘할수록 더 크게
    const now = lines.join('\n');
    if (warns.dataset.now !== now) { warns.dataset.now = now; warns.replaceChildren(...lines.map((line) => el('p', { text: line }))); }      // 글자를 칠 때마다 같은 말을 다시 읽어 주지 않게
  };
  input.addEventListener('input', draw);

  const own = el('input', { class: 'fe-qr-own', type: 'color', value: hue, 'aria-label': 'QR 코드 색 직접 고르기', title: '다른 색 고르기', dataset: { qrOwn: '' }, onInput: () => { hue = own.value.toLowerCase(); mark(); draw(); } });
  const chips = QR_COLORS.map(([hex, name]) => {
    const chip = el('button', { class: 'fe-sw', type: 'button', title: name, 'aria-label': name, dataset: { qrColor: hex }, onClick: () => { hue = hex; own.value = hex; mark(); draw(); } });
    chip.style.background = hex;
    return chip;
  });
  const mark = () => {
    for (const chip of chips) { const on = chip.dataset.qrColor === hue; chip.classList.toggle('on', on); chip.setAttribute('aria-pressed', String(on)); }
    own.classList.toggle('on', !chips.some((chip) => chip.dataset.qrColor === hue));
  };

  const dialog = el('dialog', { class: 'fe-qr-dlg', 'aria-labelledby': 'fe-qr-dlg-title' });
  let done = false;
  const close = () => { if (done) return; done = true; try { dialog.close(); } catch { /* 이미 닫힘 */ } dialog.remove(); onClose?.(); };
  dialog.append(el('form', { method: 'dialog', class: 'fe-math-form', onSubmit: (e) => {
    e.preventDefault();
    if (!made) { input.focus(); return; }
    const out = { text: tidyLink(input.value), color: hue, file: qrFile(made), least: leastSide(made.n) };
    close();
    onApply?.(out);
  } },
    el('header', { class: 'fe-chart-head' }, el('h2', { id: 'fe-qr-dlg-title', text: text ? 'QR 코드 고치기' : 'QR 코드' }), el('button', { class: 'fe-chart-close', type: 'button', 'aria-label': '닫기', onClick: close }, '✕')),
    el('div', { class: 'fe-qr-main' },
      preview,
      el('div', { class: 'fe-qr-side' },
        el('label', { class: 'fe-chart-field' }, el('span', { text: '주소' }), input),
        says,
        el('div', { class: 'fe-chart-field' }, el('span', { text: '색' }), el('div', { class: 'fe-swatches', role: 'group', 'aria-label': 'QR 코드 색' }, ...chips, own)),
        warns,
        tip)),
    el('footer', { class: 'fe-chart-foot' }, el('button', { class: 'fe-btn', type: 'button', onClick: close }, '취소'), apply)));
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  mark();
  draw();
  document.body.append(dialog);
  dialog.showModal();
  input.focus();
  input.select();
  return { dialog, close };
}
