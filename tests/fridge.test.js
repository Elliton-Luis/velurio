import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { canUseFridge, createFridge, enterFridge, exitFridge, FRIDGE, stepFridge } from '../src/fridge.js';

test('geladeira só permite esconder de frente, perto e olhando, e devolve o jogador fora ao sair', () => {
  const scene = new THREE.Scene();
  const fridge = createFridge(scene, null);
  const frontZ = FRIDGE.z + FRIDGE.depth / 2;

  const behind = { x: FRIDGE.x, y: 0, z: FRIDGE.z - .6, yaw: 0, pitch: 0 };
  const tooFar = { x: FRIDGE.x, y: 0, z: frontZ + 2.2, yaw: 0, pitch: 0 };
  const backTurned = { x: FRIDGE.x, y: 0, z: frontZ + .7, yaw: Math.PI, pitch: 0 };
  const inFrontLooking = { x: FRIDGE.x, y: 0, z: frontZ + .7, yaw: 0, pitch: -.2 };

  assert.equal(canUseFridge(fridge, behind), false);
  assert.equal(canUseFridge(fridge, tooFar), false);
  assert.equal(canUseFridge(fridge, backTurned), false);
  assert.equal(canUseFridge(fridge, inFrontLooking), true);

  assert.equal(enterFridge(fridge, inFrontLooking), true);
  assert.equal(fridge.occupied, true);
  assert.equal(inFrontLooking.hidden, true);
  for (let i = 0; i < 60; i++) stepFridge(fridge, 1 / 60);
  assert.ok(fridge.doorPivot.rotation.y < -.1);

  assert.equal(exitFridge(fridge, inFrontLooking), true);
  assert.equal(fridge.occupied, false);
  assert.equal(inFrontLooking.hidden, false);
  assert.ok(inFrontLooking.z > fridge.collider.maxZ);
  for (let i = 0; i < 60; i++) stepFridge(fridge, 1 / 60);
  assert.ok(Math.abs(fridge.doorPivot.rotation.y) < .01);
});
