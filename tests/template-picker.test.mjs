// 틀 크게 보기(src/template-picker.js)가 쓰는 표시: 틀마다 종류(kind)가 있고, 한 벌(set)인 묶음에는 표지가 하나 있다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHARED_LAYOUTS, BASIC_GROUP } from '../app/layouts.js';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('every template has a kind named like the home tabs, and the kinds come in one run each', () => {
  const app = read('../app/app.js');
  // '내 틀'은 이 기기에 저장한 것이라 틀 목록에는 없다
  const tabs = [...app.match(/const STARTS = \[(.+)\];/)[1].matchAll(/\['[a-z]+', '([^']+)'\]/g)].map((m) => m[1]).filter((name) => name !== '내 틀');
  const kinds = [...new Set(SHARED_LAYOUTS.map((l) => l.kind))];
  // 단순한 짜임은 첫 화면에 놓지 않고 꾸미는 화면의 틀 목록 맨 뒤에만 둔다
  assert.equal(kinds.at(-1), BASIC_GROUP);
  assert.deepEqual(kinds.slice(0, -1).sort(), [...tabs].sort());
  assert.equal(kinds[0], tabs[0]);
  // 같은 종류는 이어서 놓인다(창의 종류 차례가 목록의 차례다)
  const runs = SHARED_LAYOUTS.map((l) => l.kind).filter((kind, i, list) => kind !== list[i - 1]);
  assert.deepEqual(runs, kinds);
});

test('a set is a group of two or more pages with exactly one cover; the other templates stand alone', () => {
  const groups = new Map();
  for (const l of SHARED_LAYOUTS) groups.set(l.group, [...(groups.get(l.group) || []), l]);
  let sets = 0;
  for (const [name, list] of groups) {
    const marked = list.filter((l) => l.set === true).length;
    assert.ok(marked === 0 || marked === list.length, `${name}: all or none`);
    if (!marked) continue;
    sets++;
    assert.ok(list.length >= 2, name);
    assert.equal(list.filter((l) => l.cover === true).length, 1, name);
    assert.equal(list[0].cover, true, `${name}: the cover comes first`);
    assert.equal(new Set(list.map((l) => l.kind)).size, 1, name);
  }
  assert.ok(sets >= 10);
  assert.ok(SHARED_LAYOUTS.filter((l) => l.kind === BASIC_GROUP || l.occasion).every((l) => l.set !== true));
});

test('the editor opens the window from the template strip and applies the pick without a second press', () => {
  const editor = read('../src/editor.js');
  assert.match(editor, /import \{ openTemplatePicker \} from '\.\/template-picker\.js';/);
  assert.match(editor, /dataset: \{ templatePicker: '' \}, onClick: openPicker \}, icon\('template'\), '크게 보기'\)/);
  assert.match(editor, /onPick: \(l\) => applyLayout\(l\.id, true\)/);
  assert.match(editor, /if \(had && armed !== id && !sure\) \{/);
  assert.match(editor, /destroy: \(\) => \{\n      closePicker\?\.\(\);/);
});
