import test from 'node:test';
import assert from 'node:assert/strict';
import { RusticBag } from '../src/bag.js';

test('bolsa rústica alterna abertura e fechamento sem erro fora do DOM', () => {
  const bag = new RusticBag();
  assert.equal(bag.open, false);
  assert.equal(bag.toggle(), true);
  assert.equal(bag.open, true);
  assert.equal(bag.toggle(false), false);
  assert.equal(bag.open, false);
});
