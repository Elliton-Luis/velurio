import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWolf, updateWolf, WOLF_HOWL_LEAD_SECONDS, WOLF_MAX_HP, wolfCanReachPlayer } from '../src/wolf.js';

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

  // Lobo não morre com um único disparo nem golpe isolado, e a boca/coração recebe muito mais dano.
  const bodyPart = wolf.children.find((c) => c.isMesh && !c.userData.isWeakpoint);
  const mouthPart = wolf.getObjectByName('wolf_mouth');
  assert.ok(bodyPart && mouthPart);

  // Simula 9 balins de 1 tiro na boca: causa dano pesado mas não mata de primeira.
  for (let p = 0; p < 9; p++) mouthPart.userData.onShot();
  assert.equal(wolf.userData.dead, false);
  assert.ok(wolf.userData.hp > 0 && wolf.userData.hp < WOLF_MAX_HP);

  // Verifica que machado/faca/marreta na boca dão muito mais dano que no corpo.
  wolf.userData.hp = WOLF_MAX_HP;
  bodyPart.userData.onAxeHit();
  const bodyAxeDmg = WOLF_MAX_HP - wolf.userData.hp;
  const beforeWeakAxe = wolf.userData.hp;
  mouthPart.userData.onAxeHit();
  const weakAxeDmg = beforeWeakAxe - wolf.userData.hp;
  assert.ok(weakAxeDmg > bodyAxeDmg * 2.4);
  assert.equal(wolf.userData.dead, false);

  // Golpe final de faca/marreta na boca abate o lobo, inicia animação de morte e impede ataque.
  mouthPart.userData.onKnifeHit();
  assert.equal(wolf.userData.dead, true);
  assert.equal(wolf.userData.deathProgress, 0);
  assert.equal(wolfCanReachPlayer(wolf, player), false);
  updateWolf(wolf, player, 0.15);
  assert.ok(wolf.userData.deathProgress > 0 && wolf.userData.deathProgress < 1);
  assert.ok(wolf.rotation.x < 0);
  for (let i = 0; i < 10; i++) updateWolf(wolf, player, 0.1);
  assert.equal(wolf.userData.deathProgress, 1);
  assert.ok(wolf.rotation.z > 1.4);

  // Após terminar a queda e aguardar o tempo de respawn, o lobo volta ativo e com vida cheia.
  for (let i = 0; i < 62; i++) updateWolf(wolf, player, 1);
  assert.equal(wolf.userData.dead, false);
  assert.equal(wolf.userData.hp, WOLF_MAX_HP);
  assert.equal(wolf.userData.phase, 'dormant');
});
