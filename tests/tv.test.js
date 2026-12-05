import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTvBroadcast, stepTvBroadcast, TV_LORE_LINES } from '../src/tv.js';

test('TV exibe 5 falas/quadros em loop com interferência periódica e para quando quebrada', () => {
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1, .6, .04), new THREE.MeshBasicMaterial());
  const tv = createTvBroadcast(screen);
  const pos = new THREE.Vector3(0, 1, -3);
  const seen = new Set();
  let sawGlitch = false;
  let staticCalls = 0;

  for (let i = 0; i < 260; i++) {
    const caption = stepTvBroadcast(tv, .1, false, pos, pos, () => staticCalls++);
    if (caption.includes('interferência')) sawGlitch = true;
    else if (caption) seen.add(caption);
  }

  assert.equal(seen.size, TV_LORE_LINES.length);
  assert.equal(sawGlitch, true);
  assert.ok(staticCalls > 0);
  assert.equal(stepTvBroadcast(tv, .5, true, pos, pos), '');
});
