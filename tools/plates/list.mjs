// app/plates/*.webp 의 크기를 읽어 app/plates/list.js 를 다시 만든다: node tools/plates/list.mjs
import { readdir, readFile, writeFile } from 'node:fs/promises';
const dir = new URL('../../app/plates/', import.meta.url);
/** webp 머리에서 가로 · 세로를 읽는다(손실 VP8, 무손실 VP8L, 투명이 있는 VP8X). */
export function webpSize(b) {
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >>> 14) & 0x3fff)]; }
  throw Error('webp 가 아니다');
}
const names = (await readdir(dir)).filter((n) => n.endsWith('.webp')).sort();
const lines = await Promise.all(names.map(async (n) => `  '${n.slice(0, -5)}': [${webpSize(await readFile(new URL(n, dir))).join(', ')}],\n`));
await writeFile(new URL('list.js', dir), `// 틀 그림의 크기(px). tools/plates/list.mjs 가 만든다. 손으로 고치지 않는다.\nexport const PLATE_SIZES = Object.freeze({\n${lines.join('')}});\n`);
console.log(`${names.length}장`);
