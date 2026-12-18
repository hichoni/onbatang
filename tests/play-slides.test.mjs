import test from 'node:test';
import assert from 'node:assert/strict';
import {playSlides} from '../app/copy-link.js';

test('playSlides: every part in order, hidden pages left out, all pages when every page is hidden', () => {
  const a = {id: 'a'}, b = {id: 'b', hidden: true}, c = {id: 'c'};
  assert.deepEqual(playSlides([{slides: [a, b]}, {slides: [c]}]).map(s => s.id), ['a', 'c']);
  assert.deepEqual(playSlides([{slides: [b]}]).map(s => s.id), ['b']);
  assert.deepEqual(playSlides([{slides: [a, null]}, {}, null]).map(s => s.id), ['a']);
  assert.deepEqual(playSlides(null), []);
});
