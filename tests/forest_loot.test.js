import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createForestLoot, createWallPainting } from '../src/forest_loot.js';
import { createBarricades } from '../src/survival.js';
import { createGenerator } from '../src/generator.js';
import { createWolf, wolfCanReachPlayer } from '../src/wolf.js';
import { createTreeMonster, monsterCanReachPlayer } from '../src/tree_monster.js';

test('tiro na barricada quebra a madeira imediatamente e deixa de proteger', () => {
  const scene = new THREE.Scene();
  const barricades = createBarricades(scene, null);
  const inv = { wood: 1, darkWood: 0, nails: 2 };
  assert.equal(barricades.build(barricades.rear, inv, { angle: 0, target: 0 }), true);
  assert.equal(barricades.rear.boards.length, 1);
  barricades.rear.boards[0].userData.onShot();
  assert.equal(barricades.rear.boards.length, 0);
});

test('pele do lobo aumenta tolerância dos monstros quando vestida', () => {
  const scene = new THREE.Scene();
  const wolf = createWolf(scene);
  wolf.userData.phase = 'hunting';
  wolf.position.set(0, 0, 0);
  const player = { x: .9, y: 0, z: 0 };
  assert.equal(wolfCanReachPlayer(wolf, player, false), true);
  assert.equal(wolfCanReachPlayer(wolf, player, true), false);

  wolf.getObjectByName('wolf_mouth').userData.onHammerHit();
  wolf.getObjectByName('wolf_mouth').userData.onHammerHit();
  const inv = {};
  assert.equal(wolf.userData.skin(inv), true);
  assert.equal(inv.wearingWolfPelt, true);

  const monster = createTreeMonster(scene);
  monster.userData.graceRemaining = 0;
  monster.position.set(0, 0, 0);
  assert.equal(monsterCanReachPlayer(monster, player, false), true);
  assert.equal(monsterCanReachPlayer(monster, player, true), false);
});

test('floresta gera facas, machados, copos, talheres e flechas cravadas coletáveis', () => {
  const exterior = new THREE.Group();
  const forest = { trees: [{ x: 15, z: 15, scale: 1 }, { x: -18, z: 12, scale: 1.1 }] };
  const loot = createForestLoot(exterior, forest);

  const kinds = new Set(loot.items.map((i) => i.kind));
  assert.ok(kinds.has('knife'));
  assert.ok(kinds.has('axe'));
  assert.ok(kinds.has('cup'));
  assert.ok(kinds.has('cutlery'));
  assert.ok(kinds.has('arrow'));

  const inv = { steel: 0, kindling: 0, knife: false };
  const axe = { owned: false };
  assert.equal(loot.collect(loot.items.find((i) => i.kind === 'knife'), inv, axe), true);
  assert.equal(inv.knife, true);
  assert.equal(loot.collect(loot.items.find((i) => i.kind === 'axe'), inv, axe), true);
  assert.equal(axe.owned, true);
  assert.equal(loot.collect(loot.items.find((i) => i.kind === 'cup'), inv, axe), true);
  assert.equal(loot.collect(loot.items.find((i) => i.kind === 'arrow'), inv, axe), true);
  assert.equal(inv.steel, 2);
  assert.equal(inv.kindling, 1);
});

test('pintura na parede pode ser derrubada para pegar 2 pregos e 4 filepas que queimam menos', () => {
  const scene = new THREE.Scene();
  const painting = createWallPainting(scene);
  const inv = { nails: 0, kindling: 0, wood: 0, darkWood: 0 };

  assert.equal(painting.loot(inv), false);
  painting.group.children[0].userData.onShot();
  assert.equal(painting.fallen, true);
  assert.equal(painting.loot(inv), true);
  assert.equal(inv.nails, 2);
  assert.equal(inv.kindling, 4);

  const gen = createGenerator(scene);
  gen.fuel = 50;
  assert.equal(gen.addWood(inv), true);
  assert.equal(inv.kindling, 3);
  assert.equal(gen.fuel, 62);
});
