import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createExterior } from '../src/exterior.js';

test('a paisagem é visível a partir das duas janelas', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  scene.updateMatrixWorld(true);
  for (const [origin, direction] of [
    [[3, 1.95, -4.1], [0, 0, -1]],
    [[-5.1, 1.95, -.6], [-1, 0, 0]],
  ]) {
    const ray = new THREE.Raycaster(new THREE.Vector3(...origin), new THREE.Vector3(...direction), 0, 60);
    assert.ok(ray.intersectObject(exterior, true).length > 0);
  }
});
