import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createBed } from '../src/bed.js';
import { makeBreakableSofa, makeBreakableWood } from '../src/breakables.js';

test('cama no canto aplica dinâmica do sofá na parte fofa e de madeira na estrutura', () => {
  const scene = new THREE.Scene();
  const colliders = [];
  const materials = {
    fabric: new THREE.MeshBasicMaterial(),
    pillow: new THREE.MeshBasicMaterial(),
    blanket: new THREE.MeshBasicMaterial(),
    wood: new THREE.MeshBasicMaterial(),
    trim: new THREE.MeshBasicMaterial(),
  };

  function box(x, y, z, w, h, d, mat, solid = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    if (solid) {
      colliders.push({ minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    }
    return mesh;
  }

  const bed = createBed(box, materials);
  assert.ok(bed.softParts.length >= 3);
  assert.ok(bed.woodParts.length >= 5);
  assert.ok(colliders.every((c) => c.minX >= -4.9 && c.maxX <= -3.5 && c.minZ >= 1.7 && c.maxZ <= 3.9));

  const sounds = [];
  const softState = makeBreakableSofa(bed.softParts, scene, (s) => sounds.push(s));
  const woodState = makeBreakableWood(bed.woodParts, scene, (s) => sounds.push(s));

  const mattress = bed.softParts[0];
  mattress.userData.onShot({ point: new THREE.Vector3(-4.22, .51, 2.8), object: mattress }, new THREE.Vector3(0, -1, 0));
  assert.equal(softState.hits, 1);
  assert.equal(softState.holes.length, 1);
  assert.equal(sounds[0], 'reload');

  const frame = bed.woodParts[0];
  frame.userData.onShot({ point: new THREE.Vector3(-4.22, .26, 1.87), object: frame }, new THREE.Vector3(0, 0, 1));
  frame.userData.onAxeHit({ point: new THREE.Vector3(-4.22, .26, 1.87), object: frame }, new THREE.Vector3(0, 0, 1));
  assert.equal(woodState.hits, 2);
  assert.equal(woodState.holes.length, 1);
  assert.equal(woodState.chips.length, 1);
  assert.equal(sounds[1], 'wood');
  assert.equal(sounds[2], 'wood');
});
