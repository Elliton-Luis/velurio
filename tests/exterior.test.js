import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createExterior } from '../src/exterior.js';

test('o exterior tem terreno plano, lua e árvores com três níveis de detalhe', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  assert.equal(exterior.children[0].geometry.type, 'PlaneGeometry');
  assert.equal(exterior.children[0].rotation.x, -Math.PI / 2);
  const trees = exterior.children.filter((item) => item.isLOD);
  assert.equal(trees.length, 36);
  for (const tree of trees) assert.equal(tree.levels.length, 3);
  assert.equal(exterior.userData.colliders.length, trees.length * 4);
  assert.ok(exterior.getObjectByName('moon'));
  assert.ok(exterior.getObjectByName('moon_glow'));
});
