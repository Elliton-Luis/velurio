import test from 'node:test';
import assert from 'node:assert/strict';
import { createBakedBox } from '../src/baked_lighting.js';

test('a iluminação pré-calculada grava variação de cor na geometria', () => {
  const floor = createBakedBox(10, .2, 8, 0, -.1, 0);
  const color = floor.getAttribute('color');
  assert.equal(color.count, floor.getAttribute('position').count);
  const values = Array.from(color.array);
  assert.ok(Math.max(...values) - Math.min(...values) > .1);

  // Fachada externa (+Z) recebe claridade adicional da rua para não sumir na noite.
  const frontWall = createBakedBox(7.2, 3.4, .2, -1.4, 1.7, 4);
  const pos = frontWall.getAttribute('position');
  const norm = frontWall.getAttribute('normal');
  const wallColors = frontWall.getAttribute('color');
  let maxExteriorR = 0;
  for (let i = 0; i < pos.count; i++) {
    if (norm.getZ(i) > .5 && 4 + pos.getZ(i) > 4.05) {
      maxExteriorR = Math.max(maxExteriorR, wallColors.getX(i));
    }
  }
  assert.ok(maxExteriorR > .8);
});
