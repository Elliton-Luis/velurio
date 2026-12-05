import test from 'node:test';
import assert from 'node:assert/strict';
import { createBakedBox } from '../src/baked_lighting.js';

test('a iluminação pré-calculada grava variação de cor na geometria', () => {
  const floor = createBakedBox(10, .2, 8, 0, -.1, 0);
  const color = floor.getAttribute('color');
  assert.equal(color.count, floor.getAttribute('position').count);
  const values = Array.from(color.array);
  assert.ok(Math.max(...values) - Math.min(...values) > .1);
});
