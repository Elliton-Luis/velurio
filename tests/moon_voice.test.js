import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoonVoice } from '../src/moon_voice.js';

test('a legenda acompanha a reprodução da fala e não sobrepõe disparos', async () => {
  let plays = 0;
  const audio = { paused: true, ended: false, currentTime: 1,
    play() { plays++; this.paused = false; return Promise.resolve(); } };
  const voice = createMoonVoice(audio);
  voice.speak();
  voice.speak();
  assert.equal(plays, 1);
  assert.equal(audio.currentTime, 0);
  assert.match(voice.caption, /Agora estarei observando você/);
  assert.match(voice.caption, /I'll be watching you now/);
  await Promise.resolve();
  audio.paused = true;
  assert.equal(voice.caption, '');
});
