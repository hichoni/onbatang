// QR 코드: 만든 칸을 여기서 스스로 풀어(형식 정보 → 마스크 → 지그재그 → 묶음 → 바이트) 담은 글이 그대로 나오는지 본다.
// 오류 보정 묶음도 함께 셈해 본다(나머지가 모두 0 이어야 한다). 휴대폰 카메라로 읽히는지는 손으로 따로 확인했다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { qrCells, tidyLink, isLink, isShareLink, readable, leastSide, QR_COLORS } from '../src/qr.js';
import { cleanItem, itemLabel, applyStyle, styleOf } from '../src/model.js';
import { setFrame } from '../src/resize.js';
import { cleanRecord, newRecord, deckPhotos } from '../app/designs.js';
import { linkUrl } from '../app/copy-link.js';

// 크기 번호 → [맞춤 무늬 자리, M 묶음들의 글자 수, Q 묶음들의 글자 수] (QR 규격의 표에서 이 시험에 나오는 것)
const times = (n, v) => Array(n).fill(v);
const TABLE = {
  1: [[], [16], [13]], 2: [[6, 18], [28], [22]], 3: [[6, 22], [44], [17, 17]], 4: [[6, 26], [32, 32], [24, 24]], 5: [[6, 30], [43, 43], [15, 15, 16, 16]],
  6: [[6, 34], times(4, 27), times(4, 19)], 7: [[6, 22, 38], times(4, 31), [14, 14, ...times(4, 15)]], 8: [[6, 24, 42], [38, 38, 39, 39], [...times(4, 18), 19, 19]],
  13: [[6, 34, 62], [...times(8, 37), 38], null], 17: [[6, 30, 54, 78], [...times(10, 46), 47], null],
};
const MASKS = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2,
  (r, c) => (r * c) % 2 + (r * c) % 3, (r, c) => ((r * c) % 2 + (r * c) % 3) % 2, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2];
const EXP = [], LOG = [];
for (let i = 0, v = 1; i < 255; i++) { EXP[i] = v; LOG[v] = i; v <<= 1; if (v > 255) v ^= 0x11d; }

function decode({ n, dark }) {
  const version = (n - 17) / 4, [spots, M, Q] = TABLE[version] || [];
  assert.ok(spots, `이 시험의 표에 없는 크기: ${version}`);
  const format = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  const info = (format.reduce((v, [r, c]) => v * 2 + Number(dark(r, c)), 0) ^ 0x5412) >> 10, level = { 0: 'M', 3: 'Q' }[info >> 3], mask = MASKS[info & 7];
  // 무늬가 놓인 칸(글이 담기지 않는 칸)
  const fixed = Array.from({ length: n }, () => Array(n).fill(false)), fill = (r, c, h, w) => { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) fixed[y][x] = true; };
  fill(0, 0, 9, 9); fill(0, n - 8, 9, 8); fill(n - 8, 0, 8, 9); fill(6, 0, 1, n); fill(0, 6, n, 1);
  for (const r of spots) for (const c of spots) if (!(r === 6 && (c === 6 || c > n - 9)) && !(c === 6 && r > n - 9)) fill(r - 2, c - 2, 5, 5);
  if (version >= 7) { fill(0, n - 11, 6, 3); fill(n - 11, 0, 3, 6); }
  const bits = [];
  for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) {
    if (c === 6) c--;
    for (let k = 0; k < n; k++) for (const x of [c, c - 1]) { const r = up ? n - 1 - k : k; if (!fixed[r][x]) bits.push(Number(dark(r, x)) ^ (mask(r, x) === 0 ? 1 : 0)); }
  }
  const words = Array.from({ length: Math.floor(bits.length / 8) }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2));
  const sizes = level === 'M' ? M : Q, blocks = sizes.map(() => []), check = (words.length - sizes.reduce((a, b) => a + b)) / sizes.length;
  let at = 0;
  for (let i = 0; i < Math.max(...sizes); i++) sizes.forEach((size, b) => { if (i < size) blocks[b].push(words[at++]); });
  const data = blocks.flat();
  for (let i = 0; i < check; i++) for (const b of blocks) b.push(words[at++]);
  for (const b of blocks) for (let i = 0; i < check; i++) assert.equal(b.reduce((v, w) => (v ? EXP[(LOG[v] + i) % 255] : 0) ^ w, 0), 0, '오류 보정 글자가 맞는다');
  const stream = data.map((w) => w.toString(2).padStart(8, '0')).join(''), long = version >= 10 ? 16 : 8, size = parseInt(stream.slice(4, 4 + long), 2);
  assert.equal(stream.slice(0, 4), '0100', '바이트로 담는다');
  const bytes = Uint8Array.from({ length: size }, (_, i) => parseInt(stream.slice(4 + long + i * 8, 12 + long + i * 8), 2));
  return { level, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) };
}

test('만든 칸을 풀면 담은 글이 그대로 나온다: 짧은 주소 · 긴 주소 · 한글 · 그림 글자', () => {
  const long = (n) => `https://example.com/${'k9Zq'.repeat(200)}`.slice(0, n);
  for (const text of ['A', 'https://example.com/a1', '봄 소풍은 정문 앞에서 모여요', '환영해요 🌸', '5학년 2반 학부모 상담은 3월 둘째 주에 해요. 시간은 담임에게 알려 주세요!', long(60), long(90), long(110), long(140), long(300), long(500)]) {
    const cells = qrCells(text), got = decode(cells);
    assert.equal(got.text, text);
    assert.equal(got.level, cells.level);
  }
  assert.equal(decode(qrCells('https://example.com/안내/새 학기')).text, 'https://example.com/안내/새 학기', '칸을 띈 글은 주소로 보지 않고 그대로 담는다');
  assert.equal(decode(qrCells('https://example.com/안내?반=2')).text, 'https://example.com/%EC%95%88%EB%82%B4?%EB%B0%98=2', '한글 주소는 어느 휴대폰에서나 열리는 모양으로 담는다');
});

test('같은 크기에 자리가 남으면 오류 보정을 높이고, 너무 길거나 비었으면 만들지 않는다', () => {
  assert.deepEqual([qrCells('https://a.kr').n, qrCells('https://a.kr').level], [21, 'M']);
  assert.deepEqual([qrCells('a.kr').n, qrCells('a.kr').level], [21, 'Q']);
  assert.deepEqual([qrCells('가'.repeat(14)).n, qrCells('가'.repeat(14)).level], [29, 'M']);
  for (const bad of ['', '   ', null, 7, 'x'.repeat(501)]) assert.equal(qrCells(bad), null);
  assert.deepEqual([21, 25, 49, 53, 69, 85].map(leastSide), [2, 2, 2, 2.5, 3, 3.5], '칸이 촘촘할수록 크게 찍어야 읽힌다');
});

test('주소 다듬기: https 를 빼먹은 주소에만 붙이고 글과 파일 이름은 그대로 둔다', () => {
  for (const [text, want] of [['naver.com/abc', 'https://naver.com/abc'], ['  www.example.co.kr  ', 'https://www.example.co.kr'], ['example.com:8080/x?a=1#b', 'https://example.com:8080/x?a=1#b'], ['한글.한국/안내', 'https://한글.한국/안내'],
    ['http://example.com', 'http://example.com'], ['안녕하세요', '안녕하세요'], ['국어.수학', '국어.수학'], ['naver.com 에 들어가요', 'naver.com 에 들어가요'], ['안내문.hwp', '안내문.hwp'], ['a@example.com', 'a@example.com'], ['1.5', '1.5'], ['', ''], [undefined, '']]) assert.equal(tidyLink(text), want);
  assert.deepEqual(['https://example.com', 'example.com', '그냥 글', 'https://', 'javascript:alert(1)'].map(isLink), [true, false, false, false, false]);
});

test('온바탕에서 나눈 링크(7일 링크일 수 있다)를 알아본다', () => {
  const code = '0123456789ab';
  for (const url of [linkUrl(code, 'edit'), linkUrl(code, 'view'), `https://example.com/app/?copy=${code}`, `https://example.com/app/?x=1&view=${code}#a`]) assert.equal(isShareLink(url), true, url);
  for (const url of ['https://example.com/c/hello', `https://example.com/${code}`, `https://example.com/?copy=${code}cd`, code]) assert.equal(isShareLink(url), false, url);
});

test('색: 고를 수 있는 여섯 색은 모두 진하고, 옅은 색은 알린다', () => {
  assert.equal(QR_COLORS.length, 6);
  for (const [hex, name] of QR_COLORS) assert.equal(readable(hex), true, name);
  for (const hex of ['#ffffff', '#ffd400', '#7fb7e6', '#777777', '', null, 'red']) assert.equal(readable(hex), false, String(hex));
});

test('QR 조각: 이름 · 정사각형 · 저장 · 올린 파일 목록', () => {
  const url = 'data:image/png;base64,iVBORw0KGgo=', qr = cleanItem({ t: 'image', url, x: 80, y: 80, w: 13.5, h: 24, qr: 'https://example.com/a1', qc: '#1D3A8A', alt: 'QR 코드: https://example.com/a1' }), photo = cleanItem({ t: 'image', url: url.replace('iVB', 'iVC'), x: 50, y: 50, w: 40, h: 40 });
  assert.equal(itemLabel(qr), 'QR 코드');
  assert.equal(itemLabel(photo), '사진');
  // 크기를 숫자로 적어도 비율을 지킨다
  const wide = setFrame(qr, 'w', 27, { w: 13.5, h: 24 });
  assert.deepEqual([wide.w, wide.h], [27, 48]);
  assert.equal(setFrame(photo, 'w', 27, { w: 40, h: 40 }).h, 40, '사진은 한쪽만 바꿀 수 있다');
  // 디자인으로 저장해도 주소와 색이 남고, 올린 파일로 세지 않는다
  const record = cleanRecord({ ...newRecord('16:9'), slides: [{ bg: 'white', items: [qr, photo] }] }), [slide] = record.slides;
  assert.deepEqual([slide.items[0].qr, slide.items[0].qc], ['https://example.com/a1', '#1d3a8a']);
  assert.deepEqual(deckPhotos([slide]), [photo.url]);
  assert.deepEqual(record.uploads, [photo.url]);
  assert.equal(applyStyle(photo, styleOf(qr))?.qr, undefined, '스타일을 옮겨도 사진이 QR 이 되지 않는다');
});

test('라이브러리는 출처와 사용 조건을 함께 싣고 바깥으로 요청하지 않는다', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8'), code = read('../src/vendor/qrcode.js');
  assert.match(code.split('\n')[0], /Kazuhiko Arase[\s\S]*qrcode-LICENSE\.txt/);
  assert.match(read('../src/vendor/qrcode-LICENSE.txt'), /MIT License[\s\S]*Permission is hereby granted/);
  assert.match(read('../NOTICE'), /src\/vendor\/qrcode\.js[\s\S]*Kazuhiko Arase[\s\S]*src\/vendor\/qrcode-LICENSE\.txt/);
  assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|import\(|localStorage|eval\(/);
});
