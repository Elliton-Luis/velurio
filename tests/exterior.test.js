import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createExterior } from '../src/exterior.js';

test('o exterior contém apenas um terreno plano', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  assert.equal(exterior.children.length, 1);
  assert.equal(exterior.children[0].geometry.type, 'PlaneGeometry');
  assert.equal(exterior.children[0].rotation.x, -Math.PI / 2);
});
