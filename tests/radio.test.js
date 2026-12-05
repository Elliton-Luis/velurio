import test from 'node:test';
import assert from 'node:assert/strict';
import { isNearRadio, RADIO, radioVolume, toggleRadio } from '../src/radio.js';

test('o rádio só pode ser alcançado nas proximidades e o som diminui com a distância', () => {
  assert.equal(isNearRadio({ x: RADIO.x, z: RADIO.z + 1 }), true);
  assert.equal(isNearRadio({ x: RADIO.x, z: RADIO.z + 2 }), false);
  assert.equal(radioVolume({ x: RADIO.x, y: RADIO.y, z: RADIO.z }), 1);
  assert.equal(radioVolume({ x: RADIO.x + RADIO.audibleRange, y: RADIO.y, z: RADIO.z }), 0);
  assert.ok(radioVolume({ x: RADIO.x + 5, y: RADIO.y, z: RADIO.z }) < 1);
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
