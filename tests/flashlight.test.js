import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFlashlightSystem, MAX_BATTERIES } from '../src/flashlight.js';

test('lanterna e rádio exigem as 2 pilhas únicas e descarregam com o uso', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const flashlight = createFlashlightSystem(scene, camera);

  assert.equal(flashlight.batteryPickups.length, MAX_BATTERIES);
  assert.equal(MAX_BATTERIES, 2);
  assert.equal(flashlight.toggle(), false);

  assert.equal(flashlight.collectFlashlight(), true);
  assert.equal(flashlight.toggle(), false);

  assert.equal(flashlight.collectBattery(flashlight.batteryPickups[0]), true);
  assert.equal(flashlight.batteries, 1);
  assert.equal(flashlight.canPower(), false);
  assert.equal(flashlight.toggle(), false);

  assert.equal(flashlight.collectBattery(flashlight.batteryPickups[1]), true);
  assert.equal(flashlight.batteries, 2);
  assert.equal(flashlight.canPower(), true);
  assert.equal(flashlight.toggle(), true);
  assert.equal(flashlight.on, true);
  assert.ok(flashlight.spotLight.intensity > 0);

  // Lanterna + rádio drenam a carga até zerar e desligar.
  flashlight.step(20, true);
  assert.ok(flashlight.batteryCharge < 100 && flashlight.batteryCharge > 0);
  flashlight.step(100, true);
  assert.equal(flashlight.batteryCharge, 0);
  assert.equal(flashlight.canPower(), false);
  assert.equal(flashlight.on, false);
  assert.equal(flashlight.spotLight.intensity, 0);
});
