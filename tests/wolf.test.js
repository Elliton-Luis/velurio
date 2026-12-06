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
  let boards = 2;
  wolf.userData.onHowl = () => { howls++; };
  wolf.userData.house = {
    windowEntries: [{
      outer: { x: 3, z: -4.8 },
      inner: { x: 3, z: -2.9 },
      blocked: () => boards > 0,
      breakGlass: () => { glassBroken = true; },
      breakBarricade: () => { boards = Math.max(0, boards - 1); },
    }],
  };

  const player = { x: 2.5, y: 0, z: 0.5 };
  updateWolf(wolf, player, 0.2);
  assert.equal(howls, 1);
  assert.equal(wolf.userData.phase, 'howling');
  assert.equal(wolf.userData.howlTimer, WOLF_HOWL_LEAD_SECONDS);
  assert.equal(wolf.visible, true);
  assert.equal(glassBroken, false);

  // Após 4s ainda está uivando e não pulou.
  updateWolf(wolf, player, 4.0);
  assert.equal(wolf.userData.phase, 'howling');
  assert.equal(glassBroken, false);

  // Ao completar 5s, precisa destruir as barricas antes de pular pela janela.
  updateWolf(wolf, player, 1.1);
  assert.equal(wolf.userData.phase, 'breaching');
  assert.equal(glassBroken, false);
  for (let i = 0; i < 10; i++) updateWolf(wolf, player, 0.2);
  assert.equal(boards, 0);
  assert.equal(glassBroken, true);
  assert.ok(['leaping', 'hunting'].includes(wolf.userData.phase));

  for (let i = 0; i < 40; i++) updateWolf(wolf, player, 0.1);
  assert.equal(wolf.userData.phase, 'hunting');
  assert.equal(wolfCanReachPlayer(wolf, player), true);

  // Tiro mata o lobo, inicia animação de morte e impede ataque.
  wolf.children[0].userData.onShot();
  assert.equal(wolf.userData.dead, true);
  assert.equal(wolf.userData.deathProgress, 0);
  assert.equal(wolfCanReachPlayer(wolf, player), false);
  updateWolf(wolf, player, 0.15);
  assert.ok(wolf.userData.deathProgress > 0 && wolf.userData.deathProgress < 1);
  assert.ok(wolf.rotation.x < 0);
  for (let i = 0; i < 10; i++) updateWolf(wolf, player, 0.1);
  assert.equal(wolf.userData.deathProgress, 1);
  assert.ok(wolf.rotation.z > 1.4);

  // Após terminar a queda e aguardar o tempo de respawn, o lobo volta a ficar ativo.
  for (let i = 0; i < 62; i++) updateWolf(wolf, player, 1);
  assert.equal(wolf.userData.dead, false);
  assert.equal(wolf.userData.phase, 'dormant');
});
