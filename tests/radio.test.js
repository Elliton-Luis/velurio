import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { carryRadio, createRadioBroadcast, dropRadio, isNearRadio, RADIO, radioVolume, stepRadioBroadcast, toggleRadio } from '../src/radio.js';
import { RADIO_LORE_LINES } from '../src/subtitles.js';

test('o rádio só pode ser alcançado nas proximidades e o som diminui com a distância', () => {
  assert.equal(isNearRadio({ x: RADIO.x, z: RADIO.z + 1 }), true);
  assert.equal(isNearRadio({ x: RADIO.x, z: RADIO.z + 2 }), false);
  assert.equal(radioVolume({ x: RADIO.x, y: RADIO.y, z: RADIO.z }), 1);
  assert.equal(radioVolume({ x: RADIO.x + RADIO.audibleRange, y: RADIO.y, z: RADIO.z }), 0);
  assert.ok(radioVolume({ x: RADIO.x + 5, y: RADIO.y, z: RADIO.z }) < 1);
});

test('rádio pode ser carregado e deixado no mundo com som relativo à nova posição', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const radio = new THREE.Group();
  scene.add(camera, radio);
  carryRadio(radio, camera);
  assert.equal(radio.parent, camera);
  camera.position.set(10, 1.6, 5);
  const held = radio.getWorldPosition(new THREE.Vector3());
  assert.equal(radioVolume(held, held), 1);
  dropRadio(radio, scene, { x: 10, z: 5, yaw: 0 });
  assert.equal(radio.parent, scene);
  assert.ok(isNearRadio({ x: 10, z: 4 }, radio.position));
  assert.equal(radioVolume(radio.position, radio.position), 1);
});

test('interagir inicia a voz e interagir novamente desliga e reinicia o áudio', async () => {
  const audio = { paused: true, currentTime: 8,
    play() { this.paused = false; return Promise.resolve(); },
    pause() { this.paused = true; } };
  assert.equal(await toggleRadio(audio), true);
  assert.equal(audio.paused, false);
  assert.equal(await toggleRadio(audio), false);
  assert.equal(audio.paused, true);
  assert.equal(audio.currentTime, 0);
});

test('rádio transmite 5 falas limpas na primeira vez e usa contador para interferência depois', () => {
  const broadcast = createRadioBroadcast();
  broadcast.enabled = true;
  const seen = new Set();
  let glitchBeforeAll = false;
  let glitchAfterAll = false;
  let staticCalls = 0;
  for (let i = 0; i < 420; i++) {
    const caption = stepRadioBroadcast(broadcast, .1, false, new THREE.Vector3(RADIO.x, RADIO.y, RADIO.z), RADIO, null, () => staticCalls++);
    if (caption.includes('interferência')) {
      if (!broadcast.heardAll) glitchBeforeAll = true;
      else glitchAfterAll = true;
    } else if (caption) {
      seen.add(caption);
    }
  }
  assert.equal(seen.size, RADIO_LORE_LINES.length);
  assert.equal(glitchBeforeAll, false);
  assert.equal(glitchAfterAll, true);
  assert.ok(staticCalls > 0);
  assert.equal(stepRadioBroadcast(broadcast, .1, true, new THREE.Vector3(RADIO.x, RADIO.y, RADIO.z)), '');
});
