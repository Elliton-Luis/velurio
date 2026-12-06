import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDeathSequence } from '../src/death_anim.js';

test('animação de morte do lobo derruba a câmera no chão antes de encerrar', () => {
  const camera = new THREE.PerspectiveCamera();
  const wolf = new THREE.Group();
  wolf.position.set(2, 0, 0);
  const monster = new THREE.Group();
  const player = { x: 0, y: 0, z: 0 };

  const seq = createDeathSequence();
  seq.start('wolf', player, wolf, monster);
  assert.equal(seq.active, true);

  let finished = false;
  for (let i = 0; i < 30; i++) {
    if (seq.step(.1, camera, wolf, monster)) {
      finished = true;
      break;
    }
  }
  assert.equal(finished, true);
  assert.equal(seq.finished, true);
  assert.ok(camera.position.y < .5);
  assert.ok(Math.hypot(wolf.position.x - player.x, wolf.position.z - player.z) < .6);
});

test('animação de morte da árvore atravessa com os braços e puxa a câmera até a boca', () => {
  const camera = new THREE.PerspectiveCamera();
  const wolf = new THREE.Group();
  const monster = new THREE.Group();
  monster.position.set(0, 0, 2);
  monster.userData.arms = [new THREE.Group(), new THREE.Group()];
  const player = { x: 0, y: 0, z: 0 };

  const seq = createDeathSequence();
  seq.start('tree', player, wolf, monster);

  let finished = false;
  for (let i = 0; i < 30; i++) {
    if (seq.step(.1, camera, wolf, monster)) {
      finished = true;
      break;
    }
  }
  assert.equal(finished, true);
  assert.ok(monster.userData.arms[0].rotation.x < -1.0);
  assert.ok(Math.abs(camera.position.y - 3.13) < .05);
  assert.ok(Math.hypot(camera.position.x - monster.position.x, camera.position.z - monster.position.z) < .3);
});
