import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createExterior, updateExteriorLOD } from '../src/exterior.js';
import { fellTree } from '../src/forest.js';
import { AxeEffects } from '../src/axe_effects.js';
import { ShotgunEffects } from '../src/shotgun_effects.js';
import { canSeeTreeMonster, createTreeMonster, MONSTER_GRACE_SECONDS, MONSTER_MAX_HP, monsterCanReachPlayer, updateMonsterLight, updateTreeMonster } from '../src/tree_monster.js';

test('criatura não aparece nem investiga nos primeiros 10 minutos ativos', () => {
  assert.equal(MONSTER_GRACE_SECONDS, 600);
  const monster = createTreeMonster(new THREE.Scene());
  assert.equal(monster.visible, false);
  monster.userData.worldPosition = { x: 12, z: 14 };
  monster.userData.hear({ x: 20, z: 14 });
  const player = new THREE.Vector3(20, 1.6, 14);
  updateTreeMonster(monster, player, MONSTER_GRACE_SECONDS - 1);
  assert.equal(monster.visible, false);
  assert.equal(monster.userData.worldPosition.x, 12);
  monster.position.set(20, 0, 14);
  assert.equal(monsterCanReachPlayer(monster, player), false);
  updateTreeMonster(monster, player, 2);
  assert.equal(monster.visible, true);
  monster.userData.hear({ x: 20, z: 14 });
  updateTreeMonster(monster, player, 1);
  assert.ok(monster.userData.worldPosition.x > 12);
  monster.position.set(20, 0, 14);
  assert.equal(monsterCanReachPlayer(monster, player), true);
  const quietMonster = createTreeMonster(new THREE.Scene());
  updateMonsterLight(quietMonster, true, 1);
  assert.equal(quietMonster.userData.target, undefined);
});

test('monstro investiga tiros e árvores derrubadas devagar, voltado para o jogador', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  const monster = exterior.userData.monster;
  monster.userData.graceRemaining = 0;
  monster.userData.worldPosition = { x: 12, z: 14 };
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(20, 1.6, 14);
  scene.add(camera);
  scene.updateMatrixWorld(true);
  const effects = new ShotgunEffects(scene, camera);
  effects.sound = () => {};
  effects.shoot();
  assert.deepEqual(monster.userData.target, { x: 20, z: 14 });
  const start = monster.userData.worldPosition.x;
  updateTreeMonster(monster, camera.position, 1);
  assert.ok(monster.userData.worldPosition.x > start);
  assert.ok(monster.userData.worldPosition.x - start <= .7 + 1e-9);
  assert.ok(Math.abs(monster.rotation.y - Math.PI / 2) < 1e-8);
  const tree = exterior.userData.forest.trees[0];
  fellTree(exterior.userData.forest, tree);
  assert.ok(Math.abs(monster.userData.target.x - tree.x) < 1e-9);
  assert.ok(Math.abs(monster.userData.target.z - tree.z) < 1e-9);
});

test('criatura só anda fora da visão e obstáculos bloqueiam a visão', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, 1, .05, 100);
  scene.add(camera);
  const monster = createTreeMonster(scene);
  monster.userData.graceRemaining = 0;
  monster.userData.worldPosition = { x: 0, z: -10 };
  monster.userData.hear({ x: 0, z: 0 });
  updateTreeMonster(monster, camera.position);
  assert.equal(canSeeTreeMonster(camera, monster, scene), true);
  updateTreeMonster(monster, camera.position, 1, true);
  assert.equal(monster.userData.worldPosition.z, -10);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(8, 8, .2), new THREE.MeshBasicMaterial());
  wall.position.set(0, 2, -5);
  scene.add(wall);
  assert.equal(canSeeTreeMonster(camera, monster, scene), false);
  updateTreeMonster(monster, camera.position, 1, false);
  assert.ok(monster.userData.worldPosition.z > -10);
});

test('visibilidade ignora sprites do céu sem interromper a cena', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, 1, .05, 100);
  scene.add(camera);
  const monster = createTreeMonster(scene);
  monster.userData.worldPosition = { x: 0, z: -10 };
  updateTreeMonster(monster, camera.position);
  const cloud = new THREE.Sprite(new THREE.SpriteMaterial());
  cloud.position.set(0, 1, -5);
  scene.add(cloud);
  assert.equal(canSeeTreeMonster(camera, monster, scene), true);
});

test('verificação funciona com floresta instanciada e nuvens do cenário completo', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  const camera = new THREE.PerspectiveCamera(75, 1.7, .05, 100);
  camera.position.set(0, 1.6, 0);
  scene.add(camera);
  updateExteriorLOD(exterior, camera.position, true);
  camera.lookAt(exterior.userData.monster.position.clone().add(new THREE.Vector3(0, 2, 0)));
  assert.equal(typeof canSeeTreeMonster(camera, exterior.userData.monster, scene), 'boolean');
});

test('criatura resiste ao primeiro tiro e recebe muito mais dano na boca/coração com tiro, machado, faca e marreta', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 3.08, 2.1);
  scene.add(camera);
  const monster = createTreeMonster(scene);
  monster.userData.worldPosition = { x: 0, z: 0 };
  monster.userData.graceRemaining = 0;
  updateTreeMonster(monster, camera.position);
  scene.updateMatrixWorld(true);

  const mouth = monster.getObjectByName('tree_monster_mouth');
  const heart = monster.getObjectByName('tree_monster_heart');
  assert.ok(heart);
  const bodyMesh = monster.children.find((c) => c.isMesh && !c.userData.isWeakpoint);
  assert.ok(bodyMesh);

  // Golpe de faca, machado e marreta na boca/coração dá mais que o dobro de dano comparado ao tronco.
  const hp0 = monster.userData.hp;
  bodyMesh.userData.onKnifeHit();
  const bodyKnifeDmg = hp0 - monster.userData.hp;
  const hp1 = monster.userData.hp;
  mouth.userData.onKnifeHit();
  const weakKnifeDmg = hp1 - monster.userData.hp;
  assert.ok(weakKnifeDmg >= bodyKnifeDmg * 3);

  monster.userData.hp = MONSTER_MAX_HP;
  const melee = new AxeEffects(scene, camera);
  melee.sound = () => {};
  assert.equal(melee.strike('axe'), true);
  assert.ok(monster.userData.hp <= MONSTER_MAX_HP - 40);
  assert.equal(monster.userData.dead, false);

  monster.userData.hp = MONSTER_MAX_HP;
  assert.equal(melee.strike('hammer'), true);
  assert.ok(monster.userData.hp <= MONSTER_MAX_HP - 45);
  assert.equal(monster.userData.dead, false);

  // Um único tiro de escopeta mesmo à queima-roupa na boca NÃO mata instantaneamente.
  monster.userData.hp = MONSTER_MAX_HP;
  const gun = new ShotgunEffects(scene, camera);
  gun.sound = () => {};
  gun.shoot();
  assert.equal(monster.userData.dead, false);
  assert.ok(monster.userData.hp > 0 && monster.userData.hp < MONSTER_MAX_HP);

  // Segundo tiro na boca/coração finaliza a criatura e inicia queda.
  gun.shoot();
  if (!monster.userData.dead) gun.shoot();
  assert.equal(monster.userData.dead, true);
  assert.equal(monster.userData.fallProgress, 0);
  monster.userData.hear({ x: 4, z: 4 });
  for (let i = 0; i < 12; i++) updateTreeMonster(monster, camera.position, 1 / 60);
  assert.ok(monster.rotation.x < 0);
  for (let i = 0; i < 50; i++) updateTreeMonster(monster, camera.position, 1 / 60);
  assert.equal(monster.userData.fallProgress, 1);
  assert.ok(monster.rotation.z > 1.4);
  assert.equal(monster.userData.target, null);
  assert.equal(monsterCanReachPlayer(monster, { x: 0, z: 0 }), false);

  // Machado na criatura caída continua extraindo madeira escura.
  mouth.userData.onAxeHit();
  assert.equal(monster.userData.woodAvailable, 3);
});

test('lua furiosa encerra espera inicial e deixa a criatura mais rápida e persecutória', () => {
  const scene = new THREE.Scene();
  const monster = createTreeMonster(scene);
  monster.userData.worldPosition = { x: 0, z: -15 };
  const playerPos = new THREE.Vector3(0, 1.6, 0);
  updateTreeMonster(monster, playerPos, 1, false, true);
  assert.equal(monster.userData.graceRemaining, 0);
  assert.equal(monster.visible, true);
  assert.ok(monster.userData.worldPosition.z > -15 + 1.0);
});

test('criatura entra pela janela quebrada e se aproxima até alcançar o jogador na casa', () => {
  const scene = new THREE.Scene();
  const monster = createTreeMonster(scene);
  monster.userData.graceRemaining = 0;
  monster.userData.worldPosition = { x: 3, z: -4.8 };
  let glassBroken = false;
  monster.userData.house = {
    entries: [{
      outer: { x: 3, z: -4.8 },
      inner: { x: 3, z: -3.2 },
      blocked: () => !glassBroken,
      attack: () => { glassBroken = true; },
    }],
  };
  const player = { x: 1.5, y: 0, z: 1.5 };
  const camPos = new THREE.Vector3(player.x, 1.6, player.z);
  for (let i = 0; i < 60; i++) updateTreeMonster(monster, camPos, .25, false);
  assert.equal(glassBroken, true);
  assert.equal(monsterCanReachPlayer(monster, player), true);
});

test('criatura dá respawn após morrer e cenário suporta mais de uma criatura', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  assert.ok(exterior.userData.monsters.length >= 2);
  assert.ok(exterior.userData.wolves.length >= 2);

  const monster = exterior.userData.monsters[0];
  monster.userData.graceRemaining = 0;
  monster.userData.dead = true;
  monster.userData.fallProgress = 1;
  const cam = new THREE.Vector3(0, 1.6, 0);
  for (let i = 0; i < 46; i++) updateTreeMonster(monster, cam, 1, false, false);
  assert.equal(monster.userData.dead, false);
});
