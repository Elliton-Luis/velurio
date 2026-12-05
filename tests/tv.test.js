import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTvBroadcast, stepTvBroadcast, TV_LORE_LINES } from '../src/tv.js';

test('TV exibe 5 falas sem falha na primeira vez e aplica interferência pelo contador depois', () => {
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1, .6, .04), new THREE.MeshBasicMaterial());
  const tv = createTvBroadcast(screen);
  const pos = new THREE.Vector3(0, 1, -3);
  const seen = new Set();
  let glitchBeforeAll = false;
  let glitchAfterAll = false;
  let staticCalls = 0;

  for (let i = 0; i < 420; i++) {
    const caption = stepTvBroadcast(tv, .1, false, pos, pos, () => staticCalls++);
    if (caption.includes('interferência')) {
      if (!tv.heardAll) glitchBeforeAll = true;
      else glitchAfterAll = true;
    } else if (caption) {
      seen.add(caption);
    }
  }

  assert.equal(seen.size, TV_LORE_LINES.length);
  assert.equal(glitchBeforeAll, false);
  assert.equal(glitchAfterAll, true);
  assert.ok(staticCalls > 0);
  assert.equal(stepTvBroadcast(tv, .5, true, pos, pos), '');
});
