import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createExterior, stepClouds, updateExteriorLOD, updateMoon } from '../src/exterior.js';
import { nearestWrappedPosition, treeLodWeights, wrapPlayer, WORLD_SIZE } from '../src/forest.js';

test('lua atingida gira para mostrar o rosto furioso', () => {
  const exterior = createExterior(new THREE.Scene());
  const moon = exterior.getObjectByName('moon');
  const initial = moon.rotation.y;
  updateMoon(exterior, 1);
  assert.equal(moon.rotation.y, initial);
  moon.userData.onShot();
  updateMoon(exterior, 1);
  assert.ok(moon.rotation.y > -.47);
  assert.equal(moon.scale.x, 1);
  updateMoon(exterior, 1);
  assert.ok(Math.abs(moon.rotation.y + .47) < 1e-10);
  assert.equal(moon.scale.x, 1);
  assert.equal(updateMoon(exterior, .6), true);
  assert.ok(moon.scale.x > 1 && moon.scale.x < 1.2);
  assert.equal(updateMoon(exterior, 1), false);
  const eyes = moon.children.filter((child) => child.name === 'moon_eye');
  assert.equal(eyes.length, 1);
  assert.ok(eyes[0].getObjectByName('moon_veins').geometry.attributes.position.count > 100);
  assert.ok(eyes[0].getObjectByName('moon_sclera').position.z > 2.4);
});

test('floresta densa agrupa árvores variadas em seis níveis de detalhe', () => {
  const exterior = createExterior(new THREE.Scene());
  const forest = exterior.userData.forest;
  assert.ok(forest.trees.length > 1000);
  assert.ok(forest.trees.filter(({ x, z }) => Math.abs(x) <= 53 && Math.abs(z) <= 53).length > 400);
  assert.ok(forest.trees.every(({ x, z }) => (Math.abs(x) >= 9 || Math.abs(z) >= 9) && Math.abs(z - 10) >= 3.4));
  assert.ok(forest.trees.filter(({ x, z }) => Math.abs(x) > 53 || Math.abs(z) > 53).length > 400);
  assert.ok(forest.trees.filter((tree) => tree.type < 2).length > forest.trees.length * .8);
  assert.equal(new Set(forest.trees.map((tree) => tree.type)).size, 3);
  assert.equal(forest.batches.flat().length, 18);
  assert.ok(forest.batches.flat().every((mesh) => mesh.isInstancedMesh));
  const pineHeights = forest.batches[0].map((batch) => {
    batch.geometry.computeBoundingBox();
    return batch.geometry.boundingBox.max.y;
  });
  assert.ok(Math.max(...pineHeights) - Math.min(...pineHeights) < .5);
  assert.deepEqual(treeLodWeights(10).slice(0, 2), [.5, .5]);
  assert.equal(treeLodWeights(50)[5], .25);
  assert.equal(treeLodWeights(52).reduce((sum, weight) => sum + weight, 0), 0);
  updateExteriorLOD(exterior, new THREE.Vector3(0, 1.6, 0));
  assert.ok(forest.batches.flat().reduce((sum, batch) => sum + batch.count, 0) > 0);
  assert.ok(exterior.getObjectByName('moon'));
  assert.ok(exterior.userData.clouds.children.length >= 20);
  assert.ok(exterior.userData.clouds.children.every((c) => c.isSprite && c.userData.shotgunIgnore));
  const cloudX = exterior.userData.clouds.children[0].position.x;
  stepClouds(exterior, 1);
  assert.ok(exterior.userData.clouds.children[0].position.x > cloudX);
  assert.equal(exterior.userData.streetlights.length, 16);
  const shader = { vertexShader: '#include <begin_vertex>', fragmentShader: '#include <clipping_planes_fragment>' };
  forest.batches[0][0].material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader, /gl_FragCoord/);
  assert.match(shader.vertexShader, /lodWeight/);
});

test('o monstro sem cabeça mantém sua posição no mundo em loop', () => {
  const exterior = createExterior(new THREE.Scene());
  const monster = exterior.getObjectByName('tree_monster');
  assert.ok(monster.getObjectByName('tree_monster_mouth'));
  const camera = new THREE.Vector3(80.01, 1.6, -13);
  updateExteriorLOD(exterior, camera, true);
  const offset = monster.position.clone().sub(camera);
  camera.x -= WORLD_SIZE;
  updateExteriorLOD(exterior, camera, true);
  assert.ok(monster.position.clone().sub(camera).distanceTo(offset) < 1e-8);
});

test('nuvens são visuais e não participam de colisões de raio', () => {
  const exterior = createExterior(new THREE.Scene());
  const clouds = exterior.userData.clouds;
  exterior.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(0, 15, 0), new THREE.Vector3(1, 0, 0), 0, 100);
  assert.deepEqual(ray.intersectObject(clouds, true), []);
});

test('atravessar qualquer borda preserva posição relativa das árvores e velocidade', () => {
  const exterior = createExterior(new THREE.Scene());
  const trees = exterior.userData.forest.trees;
  for (const [x, z] of [[80.01, 15], [-80.01, -15], [15, 80.01], [-15, -80.01], [80.01, 80.01]]) {
    const player = { x, z, vx: 2, vy: 1, vz: -3, yaw: .7 };
    const before = trees.map((tree) => {
      const pos = nearestWrappedPosition(tree, player);
      return [pos.x - player.x, pos.z - player.z];
    });
    const offset = wrapPlayer(player);
    assert.ok(Math.abs(offset.x) === WORLD_SIZE || Math.abs(offset.z) === WORLD_SIZE);
    assert.deepEqual([player.vx, player.vy, player.vz, player.yaw], [2, 1, -3, .7]);
    for (let i = 0; i < trees.length; i++) {
      const pos = nearestWrappedPosition(trees[i], player);
      assert.ok(Math.abs(pos.x - player.x - before[i][0]) < 1e-8);
      assert.ok(Math.abs(pos.z - player.z - before[i][1]) < 1e-8);
    }
  }
});

test('as árvores desenhadas, a lua e a estrada mantêm a posição relativa ao atravessar a borda', () => {
  const exterior = createExterior(new THREE.Scene());
  const forest = exterior.userData.forest;
  const camera = new THREE.Vector3(80.01, 1.6, 10);
  const matrix = new THREE.Matrix4();
  const capture = () => forest.batches.flat().map((batch) => {
    const positions = [];
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i, matrix);
      positions.push([matrix.elements[12] - camera.x, matrix.elements[14] - camera.z]);
    }
    return positions;
  });
  updateExteriorLOD(exterior, camera, true);
  const before = capture();
  const beforeMoon = exterior.getObjectByName('moon').position.clone().sub(camera);
  const roadZ = exterior.userData.road.position.z - camera.z;
  const posts = exterior.userData.streetlights.map((post) => [post.position.x - camera.x, post.position.z - camera.z, post.visible]);
  const player = { x: camera.x, z: camera.z };
  const offset = wrapPlayer(player);
  camera.x += offset.x; camera.z += offset.z;
  updateExteriorLOD(exterior, camera, true);
  const after = capture();
  assert.deepEqual(after.map((positions) => positions.length), before.map((positions) => positions.length));
  for (let b = 0; b < before.length; b++) for (let i = 0; i < before[b].length; i++) {
    assert.ok(Math.abs(after[b][i][0] - before[b][i][0]) < .0001);
    assert.ok(Math.abs(after[b][i][1] - before[b][i][1]) < .0001);
  }
  assert.ok(exterior.getObjectByName('moon').position.clone().sub(camera).distanceTo(beforeMoon) < 1e-8);
  assert.ok(Math.abs(exterior.userData.road.position.z - camera.z - roadZ) < 1e-8);
  for (let i = 0; i < posts.length; i++) {
    const post = exterior.userData.streetlights[i];
    assert.ok(Math.abs(post.position.x - camera.x - posts[i][0]) < 1e-8);
    assert.ok(Math.abs(post.position.z - camera.z - posts[i][1]) < 1e-8);
    assert.equal(post.visible, posts[i][2]);
    assert.equal(post.userData.collider.minX, post.position.x - .11);
    assert.equal(post.userData.collider.minZ, post.position.z - .11);
  }
});

test('as colisões próximas acompanham o teletransporte da borda', () => {
  const exterior = createExterior(new THREE.Scene());
  const forest = exterior.userData.forest;
  const tree = forest.trees.find(({ x, z }) => x < -76 && Math.abs(z) > 30);
  assert.ok(tree);
  const camera = new THREE.Vector3(80.01, 1.6, tree.z);
  updateExteriorLOD(exterior, camera, true);
  const before = forest.colliders.map((box) => [box.minX - camera.x, box.maxX - camera.x, box.minZ - camera.z, box.maxZ - camera.z]);
  assert.ok(before.length > 0);
  const player = { x: camera.x, z: camera.z };
  const offset = wrapPlayer(player);
  camera.x += offset.x; camera.z += offset.z;
  updateExteriorLOD(exterior, camera, true);
  const after = forest.colliders.map((box) => [box.minX - camera.x, box.maxX - camera.x, box.minZ - camera.z, box.maxZ - camera.z]);
  assert.equal(after.length, before.length);
  for (let i = 0; i < before.length; i++) for (let j = 0; j < 4; j++) {
    assert.ok(Math.abs(after[i][j] - before[i][j]) < 1e-8);
  }
});
