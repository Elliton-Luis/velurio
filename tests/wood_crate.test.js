import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CRATE_CAPACITY, CRATE_COST, createWoodCrateSystem } from '../src/wood_crate.js';
import { WOOD_CAPACITY } from '../src/survival.js';

test('cria caixa de madeira e permite guardar e retirar madeira respeitando limites', () => {
  const scene = new THREE.Scene();
  const colliders = [];
  const events = [];
  const system = createWoodCrateSystem(scene, null, colliders, (action) => events.push(action));

  const player = { x: 0, y: 0, z: 0, yaw: 0 };
  const inventory = { wood: 1 };
  assert.equal(system.craft(player, inventory), null);

  inventory.wood = 4;
  const crate = system.craft(player, inventory);
  assert.ok(crate);
  assert.equal(inventory.wood, 4 - CRATE_COST);
  assert.equal(system.crates.length, 1);
  assert.equal(colliders.length, 1);
  assert.ok(crate.woodParts.length >= 9);
  assert.equal(system.nearest(player), crate);

  assert.equal(system.store(crate, inventory), true);
  assert.equal(crate.wood, 1);
  assert.equal(inventory.wood, 1);
  assert.ok(crate.storedPlanks.some((p) => p.visible));

  assert.equal(system.take(crate, inventory, WOOD_CAPACITY), true);
  assert.equal(crate.wood, 0);
  assert.equal(inventory.wood, 2);
  assert.ok(crate.storedPlanks.every((p) => !p.visible));

  crate.wood = CRATE_CAPACITY;
  assert.equal(system.store(crate, inventory), false);

  inventory.wood = WOOD_CAPACITY;
  assert.equal(system.take(crate, inventory, WOOD_CAPACITY), false);
  assert.deepEqual(events, ['craft', 'store', 'take']);

  // Não permite criar caixa dentro de outro obstáculo ou colada na parede/jogador.
  const obstacle = { minX: 1.5, maxX: 2.5, minY: 0, maxY: 1.5, minZ: -2.0, maxZ: -.5 };
  colliders.push(obstacle);
  const blockedPlayer = { x: 2.0, y: 0, z: 0.1, yaw: 0 };
  assert.equal(system.canPlace(blockedPlayer), false);
  assert.equal(system.craft(blockedPlayer, inventory), null);
  assert.equal(inventory.wood, WOOD_CAPACITY);
});
