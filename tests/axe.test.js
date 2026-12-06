import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Axe, AXE_MOUNT } from '../src/axe.js';
import { createAxeModel, createAxeMount, updateAxeModel } from '../src/axe_visual.js';
import { createShotgunModel, updateShotgunModel } from '../src/shotgun_visual.js';
import { AxeEffects } from '../src/axe_effects.js';
import { makeBreakableGlass, makeBreakableSofa, makeBreakableWood, stepFallingShards } from '../src/breakables.js';
import { createExterior, updateExteriorLOD } from '../src/exterior.js';
import { makeBreakableForest } from '../src/forest.js';

test('machado pode ser pego na parede, golpear e ser guardado de volta na parede', () => {
  const axe = new Axe();
  const lookingAtMount = { x: AXE_MOUNT.x - .8, y: 0, z: AXE_MOUNT.z, yaw: -Math.PI / 2, pitch: 0 };
  const backTurned = { x: AXE_MOUNT.x - .8, y: 0, z: AXE_MOUNT.z, yaw: Math.PI / 2, pitch: 0 };
  const tooFar = { x: AXE_MOUNT.x - 1.8, y: 0, z: AXE_MOUNT.z, yaw: -Math.PI / 2, pitch: 0 };

  assert.equal(axe.pickUp(tooFar), false);
  assert.equal(axe.pickUp(backTurned), false);
  assert.equal(axe.pickUp(lookingAtMount), true);
  assert.equal(axe.owned, true);
  assert.equal(axe.mounted, false);

  assert.equal(axe.swing(), true);
  assert.equal(axe.putDown(lookingAtMount), false);
  let hitTriggered = false;
  for (let i = 0; i < 40; i++) {
    if (axe.update(1 / 60).hitFrame) hitTriggered = true;
  }
  assert.equal(hitTriggered, true);

  assert.equal(axe.putDown(backTurned), false);
  assert.equal(axe.putDown(tooFar), false);
  assert.equal(axe.putDown(lookingAtMount), true);
  assert.equal(axe.owned, false);
  assert.equal(axe.mounted, true);

  const model = createAxeModel(null, null);
  const mount = createAxeMount(null, null);
  assert.ok(mount.userData.axeMesh);
  assert.equal(mount.userData.axeMesh.rotation.x, -Math.PI / 2);
  updateAxeModel(model, 0, false, true);
  assert.equal(model.rotation.x, -Math.PI / 2);
  assert.ok(Math.abs(model.rotation.z - (Math.PI / 2 - .15)) < 1e-6);
  updateAxeModel(model, .35, true);
  assert.notEqual(model.rotation.x, .18);

  const sg = createShotgunModel(null, null);
  updateShotgunModel(sg, 0, false, 0, false, [0, 1], true);
  assert.equal(sg.rotation.y, 1.05);
});

test('machado deixa listra de corte e interage com objetos destrutíveis', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const axeView = createAxeModel(null, null);
  camera.add(axeView);
  scene.add(camera);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial());
  glow.name = 'moon_glow';
  glow.position.z = -4;
  scene.add(glow);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 4, .2), new THREE.MeshBasicMaterial());
  wall.position.z = -1.5;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2, 2, .1), new THREE.MeshBasicMaterial());
  glass.position.z = -1.2;
  const glassCollider = {};
  glass.userData.collider = glassCollider;
  scene.add(wall, glass);
  const colliders = [glassCollider];
  const glassState = makeBreakableGlass(glass, scene, colliders);

  const sofaMesh = new THREE.Mesh(new THREE.BoxGeometry(2, .5, 1), new THREE.MeshBasicMaterial());
  sofaMesh.position.set(0, -2, 0);
  scene.add(sofaMesh);
  const sofa = makeBreakableSofa([sofaMesh], scene);

  scene.updateMatrixWorld(true);
  const effects = new AxeEffects(scene, camera);

  // Primeiro golpe quebra o vidro.
  assert.equal(effects.strike(), true);
  assert.equal(glassState.broken, true);
  assert.equal(colliders.length, 0);

  // Segundo golpe atinge a parede atrás e deixa listra de corte.
  assert.equal(effects.strike(), true);
  assert.equal(effects.marks.length, 1);
  assert.equal(effects.marks[0].mesh.userData.axeImpact, true);

  // Golpe no sofá abre buraco e deixa listra.
  camera.lookAt(0, -2, 0);
  scene.updateMatrixWorld(true);
  assert.equal(effects.strike(), true);
  assert.equal(sofa.hits, 1);
});

test('corte na árvore cria buraco visível em 6 estágios e derruba no 7º golpe', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  const forest = exterior.userData.forest;
  makeBreakableForest(forest);
  updateExteriorLOD(exterior, new THREE.Vector3(0, 1.6, 0), true);

  const batch = forest.batches.flat().find((b) => b.count >= 2);
  const treeA = forest.trees[batch.userData.treeIndices[0]];
  const treeB = forest.trees[batch.userData.treeIndices[1]];

  // Árvore A: golpes 1..6 progridem por estágios visuais distintos sem derrubar; 7º golpe derruba em ângulo de 90°.
  batch.userData.onAxeHit({ instanceId: 0, point: new THREE.Vector3(treeA.x, 1.2, treeA.z) }, new THREE.Vector3(0, 0, -1));
  assert.equal(treeA.chopped, true);
  assert.equal(treeA.chop.variant, 1);
  assert.ok(!treeA.fallen);

  const seenGeometries = new Set([treeA.choppedMesh.userData.trunk.geometry]);
  for (let hit = 2; hit <= 6; hit++) {
    treeA.choppedMesh.userData.fallArm.children[0].userData.onAxeHit(
      { point: new THREE.Vector3(treeA.x, 1.2, treeA.z) },
      new THREE.Vector3(0, 0, -1),
    );
    assert.equal(treeA.chop.variant, hit);
    assert.ok(!treeA.fallen);
    seenGeometries.add(treeA.choppedMesh.userData.trunk.geometry);
  }
  assert.equal(seenGeometries.size, 6);

  treeA.choppedMesh.userData.fallArm.children[0].userData.onAxeHit(
    { point: new THREE.Vector3(treeA.x, 1.2, treeA.z) },
    new THREE.Vector3(0, 0, -1),
  );
  assert.equal(treeA.fallen, true);
  assert.ok(treeA.chop.variant >= 2 && treeA.chop.variant <= 5);
  // Corte foi na frente (+Z), então cai para o lado oposto (-Z -> fallAngle = Math.PI).
  assert.ok(Math.abs(Math.abs(treeA.fallAngle) - Math.PI) < 1e-5);

  // Árvore B: 7 golpes distribuídos dos dois lados derrubam para trás.
  treeB.chop = null;
  const idxB = batch.userData.treeIndices.indexOf(forest.trees.indexOf(treeB));
  batch.userData.onAxeHit({ instanceId: idxB, point: new THREE.Vector3(treeB.x, 1.2, treeB.z) }, new THREE.Vector3(0, 0, -1));
  assert.ok(!treeB.fallen);
  for (let hit = 2; hit <= 6; hit++) {
    treeB.choppedMesh.userData.fallArm.children[0].userData.onAxeHit(
      { point: new THREE.Vector3(treeB.x, 1.2, treeB.z) },
      new THREE.Vector3(0, 0, 1),
    );
    assert.ok(!treeB.fallen);
  }
  treeB.choppedMesh.userData.fallArm.children[0].userData.onAxeHit(
    { point: new THREE.Vector3(treeB.x, 1.2, treeB.z) },
    new THREE.Vector3(0, 0, 1),
  );
  assert.equal(treeB.fallen, true);
  assert.ok(Math.abs(Math.abs(treeB.fallAngle) - Math.PI) < 1e-5);
});

test('elemento padrão madeira abre buraco no tiro e solta lasca leve no machado', () => {
  const scene = new THREE.Scene();
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.6, .12, 1.4), new THREE.MeshBasicMaterial());
  table.position.set(0, .75, 0);
  scene.add(table);
  const wood = makeBreakableWood([table], scene);

  table.userData.onShot({ point: new THREE.Vector3(0, .81, 0), object: table }, new THREE.Vector3(0, -1, 0));
  assert.equal(wood.holes.length, 1);
  assert.equal(wood.holes[0].children.length, 2);

  table.userData.onAxeHit({ point: new THREE.Vector3(.2, .81, 0), object: table }, new THREE.Vector3(0, -1, 0));
  assert.equal(wood.chips.length, 1);
  assert.equal(wood.chips[0].geometry.getAttribute('position').count, 3);
  for (let i = 0; i < 60; i++) stepFallingShards(1 / 60);
  assert.equal(wood.chips[0].position.y, .02);
});
