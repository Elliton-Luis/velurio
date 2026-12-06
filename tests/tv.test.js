import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTvBroadcast, isNearTv, stepTvBroadcast, toggleTv, TV_LORE_LINES, TV_POS } from '../src/tv.js';

test('TV começa desligada, liga com áudio, exibe 5 falas e para quando quebrada', () => {
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1, .6, .04), new THREE.MeshBasicMaterial());
  const tv = createTvBroadcast(screen);
  const pos = new THREE.Vector3(TV_POS.x, TV_POS.y, TV_POS.z);

  assert.equal(tv.on, false);
  assert.equal(isNearTv({ x: TV_POS.x, z: TV_POS.z + 1 }), true);
  assert.equal(isNearTv({ x: TV_POS.x, z: TV_POS.z + 4 }), false);
  assert.equal(stepTvBroadcast(tv, .5, false, pos, pos), '');

  let beeps = 0;
  let speeches = 0;
  let humUpdates = 0;
  let stops = 0;
  tv.audio = {
    beep() { beeps++; },
    speak() { speeches++; },
    updateHum(active) { if (active) humUpdates++; },
    stop() { stops++; },
  };

  assert.equal(toggleTv(tv, false), true);
  assert.equal(tv.on, true);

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
  assert.ok(beeps > 0);
  assert.ok(speeches >= TV_LORE_LINES.length);
  assert.ok(humUpdates > 0);

  assert.equal(stepTvBroadcast(tv, .5, true, pos, pos), '');
  assert.equal(tv.on, false);
  assert.ok(stops > 0);
});
