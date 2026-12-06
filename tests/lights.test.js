import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createExterior, updateExteriorLOD } from '../src/exterior.js';
import { makeBreakableForest } from '../src/forest.js';
import { CANDLE_DURATION, craftCandle, craftTorch, createLightSourceSystem, TORCH_DURATION } from '../src/lights.js';

test('faca raspa cera da árvore e velas e tochas iluminam ao serem colocadas', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  const forest = exterior.userData.forest;
  const inventory = { wood: 1, wax: 0, torches: 0, candles: 0 };
  makeBreakableForest(forest, () => {}, () => { inventory.wax++; });
  updateExteriorLOD(exterior, new THREE.Vector3(0, 1.6, 0), true);

  const batch = forest.batches.flat().find((b) => b.count >= 1);
  const tree = forest.trees[batch.userData.treeIndices[0]];

  // Raspa cera da árvore 3 vezes com a faca sem derrubar a árvore; 4ª tentativa não dá mais cera.
  for (let i = 0; i < 4; i++) {
    batch.userData.onKnifeHit({ instanceId: 0, point: new THREE.Vector3(tree.x, 1.2, tree.z) }, new THREE.Vector3(0, 0, -1));
  }
  assert.equal(inventory.wax, 3);
  assert.equal(Boolean(tree.fallen), false);

  assert.equal(craftTorch(inventory), true);
  assert.equal(inventory.wood, 0);
  assert.equal(inventory.torches, 1);

  assert.equal(craftCandle(inventory), true);
  assert.equal(inventory.wax, 2);
  assert.equal(inventory.candles, 1);

  const lights = createLightSourceSystem(scene, null, { maxLights: 2 });
  const player = { x: 0, y: 0, z: 0, yaw: 0 };
  const torch = lights.placeTorch(player, inventory);
  const candle = lights.placeCandle(player, inventory);
  assert.ok(torch && torch.light.isPointLight);
  assert.ok(candle && candle.light.isPointLight);
  assert.equal(inventory.torches, 0);
  assert.equal(inventory.candles, 0);

  // Coloca mais uma vela usando cera diretamente; limite de 2 luzes ativas remove a mais antiga.
  const candle2 = lights.placeCandle(player, inventory);
  assert.ok(candle2 && candle2.light.isPointLight);
  assert.equal(torch.light, null);
  assert.equal(lights.hasLightNear(0, 0), true);
  lights.step(0.1);

  // Tocha queima mais rápido que vela e apaga quando o tempo termina.
  assert.ok(TORCH_DURATION < CANDLE_DURATION);
  lights.step(TORCH_DURATION);
  assert.equal(torch.lit, false);
  assert.equal(torch.flame.visible, false);
  assert.equal(candle2.lit, true);

  // Vento vindo de janela quebrada sem barricada apaga a vela, mas permite reacender.
  assert.equal(lights.step(3.6, [{ x: candle2.x + 1, z: candle2.z }]), true);
  assert.equal(candle2.lit, false);
  assert.ok(candle2.remaining > 0);
  assert.equal(lights.relight(candle2), true);
  assert.equal(candle2.lit, true);
});
