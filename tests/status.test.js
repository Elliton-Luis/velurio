import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayerStatus } from '../src/status.js';

test('fôlego reduz ao correr e recupera parado; medo sobe no escuro e cai na luz', () => {
  const status = createPlayerStatus();
  for (let i = 0; i < 40 && !status.exhausted; i++) {
    status.step(.1, { sprinting: true, moving: true, inLight: true });
  }
  assert.equal(status.stamina, 0);
  assert.equal(status.exhausted, true);

  const resExhausted = status.step(.1, { sprinting: false, moving: false, inLight: true });
  assert.equal(resExhausted.canSprint, false);

  for (let i = 0; i < 45; i++) {
    status.step(.1, { sprinting: false, moving: false, inLight: false, monsterDistance: 5 });
  }
  assert.equal(status.exhausted, false);
  assert.ok(status.fear > 50);

  const trem = status.step(.1, { sprinting: false, moving: false, inLight: false, monsterDistance: 5 });
  assert.ok(Math.abs(trem.tremorX) > 0 || Math.abs(trem.tremorY) > 0);
  assert.ok(Math.abs(trem.tremorX) <= .0025 && Math.abs(trem.tremorY) <= .0025);

  status.rest();
  assert.equal(status.stamina, 100);
  assert.ok(status.fear < 40);
});
