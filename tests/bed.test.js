import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BED_POS, canRestOnBed, createBed, restOnBed } from '../src/bed.js';
import { makeBreakableSofa, makeBreakableWood } from '../src/breakables.js';
import { createPlayerStatus } from '../src/status.js';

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

  // Descansar na cama restaura fôlego e reduz medo, mas consome combustível do gerador.
  const status = createPlayerStatus();
  for (let i = 0; i < 40 && !status.exhausted; i++) status.step(.1, { sprinting: true, moving: true, inLight: false });
  assert.equal(status.stamina, 0);
  const generator = { running: true, fuel: 50 };
  let heard = false;
  const monster = { userData: { graceRemaining: 0, hear: () => { heard = true; } } };
  assert.equal(canRestOnBed({ x: 0, y: 0, z: 0 }), false);
  const nearBed = { x: BED_POS.x + 1.1, y: 0, z: BED_POS.z };
  assert.equal(canRestOnBed(nearBed), true);
  assert.equal(restOnBed(nearBed, { status, generator, monster }), true);
  assert.equal(status.stamina, 100);
  assert.equal(generator.fuel, 38);
  assert.equal(heard, true);
});
