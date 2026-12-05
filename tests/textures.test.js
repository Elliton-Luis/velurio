import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createForest, fellTree } from '../src/forest.js';
import { makeTexture } from '../src/textures.js';

test('árvores compartilham atlas granulado com regiões distintas para folhas e casca', () => {
  const original = globalThis.document;
  let rectangles = 0;
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({
    fillRect() { rectangles++; },
    beginPath() {},
    arc() {},
    fill() {},
    stroke() {},
    createLinearGradient() { return { addColorStop() {} }; },
    getImageData() { return { data: new Uint8ClampedArray(128 * 128 * 4) }; },
    putImageData() {},
  }) }) };
  try {
    const forest = createForest(new THREE.Group());
    const material = forest.batches[0][0].material;
    assert.ok(material.map?.isCanvasTexture);
    assert.equal(material.map.magFilter, THREE.NearestFilter);
    assert.equal(material.map.minFilter, THREE.LinearMipmapLinearFilter);
    assert.ok(rectangles > 1000);
    for (const batch of forest.batches.flat()) assert.equal(batch.material, material);
    const uv = forest.batches[0][0].geometry.getAttribute('uv');
    const values = Array.from({ length: uv.count }, (_, i) => uv.getY(i));
    assert.ok(values.some((v) => v < .5));
    assert.ok(values.some((v) => v > .5));
    assert.ok(makeTexture('ground').isCanvasTexture);
    assert.ok(makeTexture('asphalt').isCanvasTexture);
    assert.ok(makeTexture('metal').isCanvasTexture);
    assert.ok(makeTexture('moon').isCanvasTexture);

    const tree = forest.trees[0];
    fellTree(forest, tree, 1.4, 0);
    const trunk = tree.fallenMesh.userData.fallArm.children[0];
    const barkMaterial = Array.isArray(trunk.material) ? trunk.material[0] : trunk.material;
    assert.equal(barkMaterial.map, material.map);
    assert.ok(trunk.material[1].color.getHex() > barkMaterial.color.getHex(), 'miolo do corte deve ser mais claro que a casca');
    const trunkUvs = Array.from({ length: trunk.geometry.getAttribute('uv').count }, (_, i) => trunk.geometry.getAttribute('uv').getY(i));
    assert.ok(trunkUvs.every((v) => v < .5));
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
});
