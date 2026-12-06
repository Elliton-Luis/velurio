import test from 'node:test';
import assert from 'node:assert/strict';
import { collectVisibleBagItems, createBagModel, RusticBag, updateBagModel } from '../src/bag.js';

test('bolsa rústica alterna abertura, anima modelo 3D e mostra apenas itens possuídos', () => {
  const bag = new RusticBag();
  assert.equal(bag.open, false);
  assert.equal(bag.toggle(), true);
  assert.equal(bag.open, true);
  assert.equal(bag.toggle(false), false);
  assert.equal(bag.open, false);

  const model = createBagModel(null, null);
  updateBagModel(model, 0);
  assert.equal(model.visible, false);
  updateBagModel(model, 1);
  assert.equal(model.visible, true);
  assert.ok(model.rotation.x > .5);
  assert.ok(model.userData.flapPivot.rotation.x < -1.5);

  const empty = collectVisibleBagItems({
    inventory: { wood: 0, darkWood: 0, wax: 0, torches: 0, candles: 0, steel: 0, iron: 0, nails: 0, knife: false },
    shotgun: { owned: false, loaded: 0, reserve: 0 },
    axe: { owned: false },
    hammer: { owned: false },
    book: { owned: false },
  });
  assert.equal(empty.length, 0);

  const partial = collectVisibleBagItems({
    inventory: { wood: 2, darkWood: 0, wax: 1, torches: 0, candles: 0, steel: 0, iron: 0, nails: 0, knife: true },
    shotgun: { owned: false, loaded: 0, reserve: 0 },
    axe: { owned: true },
    hammer: { owned: false },
    book: { owned: false },
  });
  assert.deepEqual(partial.map((i) => i.label), ['Madeira', 'Cera', 'Machado', 'Faca']);

  bag.toggle(true);
  assert.equal(bag.selectedIndex, 0);
  assert.equal(bag.moveSelection(1, partial.length), 1);
  assert.equal(bag.moveSelection(-1, partial.length), 0);
  assert.equal(bag.moveSelection(-1, partial.length), 3);
});
