import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ANVIL_POS, collectShelfItem, createForgeStation, createSteelShelf, FORGE_POS, Hammer, nearestShelfItem, SHELF_POS } from '../src/forge.js';
import { createHammerModel, createKnifeModel, createNailsModel, updateHammerModel, updateKnifeModel, updateKnifePickup, updateNailsPickup } from '../src/hammer_visual.js';
import { createBarricades } from '../src/survival.js';
import { BOOK_PAGES, BOOK_POS, CraftBook, createBookPickup } from '../src/book.js';

test('prateleira fornece itens de aço, forja derrete com madeira e bigorna forja pregos e faca com a marreta', () => {
  const scene = new THREE.Scene();
  const shelf = createSteelShelf(scene, null, null);
  assert.equal(shelf.items.length, 8);

  const inventory = { wood: 3, steel: 0, iron: 0, nails: 0, knife: false };
  const lookingAtShelf = { x: SHELF_POS.x, y: 0, z: SHELF_POS.z + 1.1, yaw: 0, pitch: -.1 };
  const awayFromShelf = { x: SHELF_POS.x, y: 0, z: SHELF_POS.z + 1.1, yaw: Math.PI, pitch: 0 };

  assert.equal(nearestShelfItem(shelf, awayFromShelf), null);
  for (let i = 0; i < 3; i++) {
    const item = nearestShelfItem(shelf, lookingAtShelf);
    assert.ok(item);
    assert.equal(collectShelfItem(item, inventory), true);
  }
  assert.equal(inventory.steel, 3);

  let noises = 0;
  assert.ok(FORGE_POS.x > 5 && ANVIL_POS.x > 5, 'forja e bigorna devem ficar na parte externa da casa');
  const forge = createForgeStation(scene, null, () => noises++);
  // Derrete 3 aços gastando 3 madeiras -> 3 ferros.
  for (let i = 0; i < 3; i++) {
    assert.equal(forge.smeltSteel(inventory), true);
    assert.ok(forge.smelting);
    forge.step(1 / 60, inventory);
    assert.equal(forge.ingotMesh.visible, true);
    for (let s = 0; s < 160; s++) forge.step(1 / 60, inventory);
    assert.equal(forge.smelting, false);
    assert.equal(forge.ingotMesh.visible, false);
  }
  assert.equal(inventory.steel, 0);
  assert.equal(inventory.wood, 0);
  assert.equal(inventory.iron, 3);
  assert.equal(forge.fireLight.intensity, 0);

  // Marreta na bigorna forja pregos (x4) e faca.
  const hammer = new Hammer();
  assert.equal(hammer.pickUp({ x: 0, z: 0 }), false);
  assert.equal(hammer.pickUp({ x: ANVIL_POS.x - .6, z: ANVIL_POS.z }), true);
  assert.equal(hammer.swing(), true);
  let hitFrame = false;
  for (let i = 0; i < 30; i++) if (hammer.update(1 / 60).hitFrame) hitFrame = true;
  assert.equal(hitFrame, true);

  // Receita 0: Pregos (1 ferro, 3 batidas).
  assert.equal(forge.currentRecipe().id, 'nails');
  forge.step(1 / 60, inventory);
  assert.equal(forge.workpiece.visible, true);
  assert.equal(forge.hitAnvil(inventory), 'hit');
  assert.equal(forge.sparks.some((s) => s.mesh.visible), true);
  assert.equal(forge.hitAnvil(inventory), 'hit');
  assert.equal(forge.hitAnvil(inventory), 'forged');
  assert.equal(inventory.nails, 4);
  assert.equal(inventory.iron, 2);

  const nm = createNailsModel(null);
  updateNailsPickup(nm, .5);
  assert.equal(nm.visible, true);
  updateNailsPickup(nm, 0);
  assert.equal(nm.visible, false);

  // Pregos reforçam tábua da barricada (durabilidade 4).
  const barricades = createBarricades(scene, null);
  inventory.wood = 1;
  assert.equal(barricades.build(barricades.rear, inventory, { angle: 0, target: 0 }), true);
  assert.equal(inventory.nails, 3);
  assert.equal(barricades.rear.boards[0].userData.durability, 4);

  // Receita 1: Faca (2 ferros, 4 batidas).
  assert.equal(forge.nextRecipe().id, 'knife');
  for (let i = 0; i < 3; i++) assert.equal(forge.hitAnvil(inventory), 'hit');
  assert.equal(forge.hitAnvil(inventory), 'forged');
  assert.equal(inventory.knife, true);
  assert.equal(inventory.iron, 0);
  assert.ok(noises >= 10);

  const hm = createHammerModel(null, null);
  updateHammerModel(hm, .4, true);
  const km = createKnifeModel(null, null);
  assert.equal(updateKnifePickup(km, .5), true);
  assert.equal(updateKnifePickup(km, 0), false);
  updateKnifeModel(km, .4, true);
  assert.equal(hammer.putDown({ x: FORGE_POS.x - .6, z: ANVIL_POS.z }), true);
});

test('guia de sobrevivência com SVGs pode ser pego na mesa e alterna páginas', () => {
  const scene = new THREE.Scene();
  const pickup = createBookPickup(scene, null);
  assert.ok(pickup);
  assert.ok(BOOK_PAGES.length >= 4);
  assert.ok(BOOK_PAGES.every((page) => page.svg && page.svg.includes('<svg')));
  const book = new CraftBook();
  assert.equal(book.pickUp({ x: 0, z: 0 }), false);
  assert.equal(book.pickUp({ x: BOOK_POS.x, z: BOOK_POS.z + .6 }), true);
  assert.equal(book.toggle(), true);
  assert.equal(book.current().title, BOOK_PAGES[0].title);
  book.nextPage();
  assert.equal(book.current().title, BOOK_PAGES[1].title);
  book.nextPage();
  assert.equal(book.current().title, BOOK_PAGES[2].title);
  book.prevPage();
  assert.equal(book.current().title, BOOK_PAGES[1].title);
  assert.equal(book.toggle(), false);
});
