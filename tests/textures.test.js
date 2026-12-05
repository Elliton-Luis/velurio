import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createForest } from '../src/forest.js';
import { makeTexture } from '../src/textures.js';

test('árvores compartilham atlas granulado com regiões distintas para folhas e casca', () => {
  const original = globalThis.document;
  let rectangles = 0;
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({
    fillRect() { rectangles++; },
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
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
});
