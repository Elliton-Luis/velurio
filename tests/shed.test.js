import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAbandonedShed, SHED_POS, SHED_WALL_HITS } from '../src/shed.js';
import { Shotgun } from '../src/shotgun.js';

test('galpão abandonado exige 4 marretadas barulhentas para abrir a parede e entrega suprimentos', () => {
  const exterior = new THREE.Group();
  const forest = { trees: [{ x: SHED_POS.x + 1, z: SHED_POS.z, scale: 1 }, { x: 40, z: 40, scale: 1 }] };
  let noises = 0;
  const shed = createAbandonedShed(exterior, forest, null, null, () => noises++);

  // Árvore que ficava em cima do galpão foi removida da clareira.
  assert.equal(forest.trees.length, 1);
  const initialColliders = shed.colliders.length;
  assert.equal(shed.breached, false);

  for (let i = 0; i < SHED_WALL_HITS - 1; i++) {
    assert.equal(shed.hitWall(), true);
    assert.equal(shed.breached, false);
  }
  assert.equal(shed.hitWall(), true);
  assert.equal(shed.breached, true);
  assert.equal(noises, SHED_WALL_HITS);
  assert.equal(shed.colliders.length, initialColliders - 1);

  const inv = { iron: 0, nails: 0, steel: 0 };
  const gun = new Shotgun();
  for (const item of shed.lootItems) {
    assert.equal(shed.collectLoot(item, inv, gun), true);
  }
  assert.equal(inv.iron, 2);
  assert.equal(inv.nails, 6);
  assert.equal(inv.steel, 3);
  assert.equal(gun.reserve, 4);

  // Verifica estrutura completa da cabana velha (telhado, oitões, varanda, trilha e parede frágil).
  assert.ok(shed.group.children.length >= 25);
  assert.ok(Math.abs(SHED_POS.z - 10) < 10);

  // Verifica atualização no mundo em loop.
  shed.update(new THREE.Vector3(200, 1.6, 200));
  assert.ok(Math.hypot(shed.group.position.x - 200, shed.group.position.z - 200) < 180);
});
