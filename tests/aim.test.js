import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { pickAimedTarget } from '../src/aim.js';

test('só coleta/interage exatamente com o objeto sob a mira direta', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, 1, .05, 50);
  camera.position.set(0, 1.5, 0);

  const axeMesh = new THREE.Mesh(new THREE.BoxGeometry(.3, .5, .1), new THREE.MeshBasicMaterial());
  axeMesh.position.set(1.2, 1.5, 0);
  const hammerMesh = new THREE.Mesh(new THREE.BoxGeometry(.3, .3, .3), new THREE.MeshBasicMaterial());
  hammerMesh.position.set(1.2, .9, .5);
  const shellMesh = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial());
  shellMesh.position.set(0, 1.5, -1.2);
  const gunMesh = new THREE.Mesh(new THREE.BoxGeometry(.8, .2, .2), new THREE.MeshBasicMaterial());
  gunMesh.position.set(.45, 1.5, -1.2);

  scene.add(camera, axeMesh, hammerMesh, shellMesh, gunMesh);
  scene.updateMatrixWorld(true);

  const entries = [
    { kind: 'hammerPickup', objects: hammerMesh, reach: 1.9 },
    { kind: 'axeMount', objects: axeMesh, reach: 1.9 },
    { kind: 'shell', objects: shellMesh, reach: 2.0 },
    { kind: 'gun', objects: gunMesh, reach: 2.0 },
  ];

  // Mirando no machado: nunca pega a marreta que está ao lado.
  camera.lookAt(axeMesh.position);
  assert.equal(pickAimedTarget(camera, entries)?.kind, 'axeMount');

  // Mirando na marreta: pega a marreta.
  camera.lookAt(hammerMesh.position);
  assert.equal(pickAimedTarget(camera, entries)?.kind, 'hammerPickup');

  // Mirando na bala: pega a bala, não a espingarda.
  camera.lookAt(shellMesh.position);
  assert.equal(pickAimedTarget(camera, entries)?.kind, 'shell');

  // Mirando para o vazio: não pega nada.
  camera.lookAt(0, 1.5, 5);
  assert.equal(pickAimedTarget(camera, entries), null);
});
