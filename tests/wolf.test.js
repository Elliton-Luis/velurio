import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWolf, updateWolf, WOLF_HOWL_LEAD_SECONDS, wolfCanReachPlayer } from '../src/wolf.js';

test('lobo uiva exatamente 5s antes de pular pela janela, quebra vidro e ataca na casa', () => {
  const scene = new THREE.Scene();
  const wolf = createWolf(scene);
  wolf.userData.graceRemaining = 0;
  wolf.userData.cooldown = 0.1;

  let howls = 0;
  let glassBroken = false;
  wolf.userData.onHowl = () => { howls++; };
  wolf.userData.house = {
    windowEntries: [{
      outer: { x: 3, z: -4.8 },
      inner: { x: 3, z: -2.9 },
      breakGlass: () => { glassBroken = true; },
      breakBarricade: () => {},
    }],
  };

  const player = { x: 2.5, y: 0, z: 0.5 };
  updateWolf(wolf, player, 0.2);
  assert.equal(howls, 1);
  assert.equal(wolf.userData.phase, 'howling');
  assert.equal(wolf.userData.howlTimer, WOLF_HOWL_LEAD_SECONDS);
  assert.equal(glassBroken, false);

  // Após 4s ainda está uivando e não pulou.
  updateWolf(wolf, player, 4.0);
  assert.equal(wolf.userData.phase, 'howling');
  assert.equal(glassBroken, false);

  // Ao completar 5s, quebra o vidro e pula pela janela.
  updateWolf(wolf, player, 1.1);
  assert.equal(glassBroken, true);
  assert.equal(wolf.userData.phase, 'leaping');
  assert.equal(wolf.visible, true);

  for (let i = 0; i < 30; i++) updateWolf(wolf, player, 0.1);
  assert.equal(wolf.userData.phase, 'hunting');
  assert.equal(wolfCanReachPlayer(wolf, player), true);

  // Tiro mata o lobo e impede ataque.
  wolf.children[0].userData.onShot();
  assert.equal(wolf.userData.dead, true);
  assert.equal(wolfCanReachPlayer(wolf, player), false);
});
