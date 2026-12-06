import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createExterior } from '../src/exterior.js';
import { fellTree, makeBreakableForest, stepFallenTrees, updateForest } from '../src/forest.js';
import { collectDroppedWood, collectWood, createBarricades, dropWood, nearestDroppedWood, nearestWood, WOOD_CAPACITY } from '../src/survival.js';
import { createGenerator } from '../src/generator.js';
import { createTreeMonster, monsterCanReachPlayer, updateMonsterLight, updateTreeMonster } from '../src/tree_monster.js';

test('árvore caída precisa ser cortada e a madeira pode ser carregada e usada', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  const forest = exterior.userData.forest;
  const tree = forest.trees[0];
  const player = { x: tree.x, z: tree.z };
  updateForest(forest, new THREE.Vector3(tree.x, 1.6, tree.z), true);
  fellTree(forest, tree);
  stepFallenTrees(forest, 1);
  const trunk = tree.fallenMesh.getObjectByName('fallen_tree_trunk');
  assert.equal(nearestWood(forest, player), null);
  trunk.userData.onAxeHit();
  assert.equal(nearestWood(forest, player), tree);
  assert.equal(tree.woodAvailable, 4);
  assert.equal(trunk.visible, false);
  assert.equal(tree.fallenMesh.userData.fallArm.children.filter((part) => part.visible).length, 3);
  assert.equal(nearestWood(forest, { x: tree.x, z: tree.z + 3 * tree.scale }), tree);

  // Machado destrói o cotoco da árvore e rende madeira extra.
  let stumpWood = 0;
  makeBreakableForest(forest, () => {}, () => {}, () => { stumpWood++; });
  const stumpTree = forest.trees[1];
  fellTree(forest, stumpTree, 1.4, 0);
  const stump = stumpTree.fallenMesh.userData.stump;
  assert.equal(stump.visible, true);
  stump.userData.onAxeHit();
  assert.equal(stump.visible, false);
  assert.equal(stumpWood, 1);
  const inventory = { wood: 0 };
  for (let i = 0; i < WOOD_CAPACITY; i++) assert.equal(collectWood(inventory, tree), true);
  assert.equal(collectWood(inventory, tree), false);
  assert.equal(tree.woodAvailable, 0);
  assert.ok(tree.woodPieces.every((piece) => !piece.visible));
  let noises = 0;
  const barricades = createBarricades(scene, null, () => noises++);
  const door = { angle: 0, target: 0 };
  assert.equal(barricades.build(barricades.door, inventory, door), true);
  assert.equal(inventory.wood, 3);
  assert.equal(noises, 1);
  assert.equal(barricades.door.boards.length, 1);
  barricades.damage(barricades.door);
  assert.equal(barricades.door.boards.length, 1);
  barricades.damage(barricades.door);
  assert.equal(barricades.door.boards.length, 0);
  assert.equal(barricades.build(barricades.rear, { wood: 1, darkWood: 0, nails: 0 }, door), true);
  assert.equal(barricades.rear.boards[0].userData.durability, 2);
  const nailInv = { nails: 1 };
  assert.equal(barricades.reinforce(barricades.rear, nailInv), true);
  assert.equal(nailInv.nails, 0);
  assert.equal(barricades.rear.boards[0].userData.reinforced, true);
  assert.equal(barricades.rear.boards[0].userData.durability, 4);
  assert.equal(barricades.remove(barricades.rear, inventory), true);
  assert.equal(barricades.build(barricades.door, inventory, { angle: .3, target: 0 }), false);
  assert.equal(barricades.build(barricades.rear, inventory, door), true);
  assert.equal(barricades.remove(barricades.rear, inventory), true);
  assert.equal(barricades.build(barricades.side, inventory, door), true);
  assert.equal(barricades.build(barricades.side, inventory, door), true);
  const first = barricades.side.boards[0];
  first.userData.onAxeHit();
  first.userData.onAxeHit();
  assert.equal(barricades.side.boards.length, 1);
  assert.equal(barricades.build(barricades.side, inventory, door), true);
  assert.deepEqual(barricades.side.boards.map((board) => board.userData.slot).sort(), [0, 1]);
  inventory.wood = 4;
  assert.equal(barricades.build(barricades.side, inventory, door), true);
  assert.equal(barricades.build(barricades.side, inventory, door), true);
  assert.equal(barricades.build(barricades.side, inventory, door), true);
  assert.equal(barricades.side.boards.length, 5);
  inventory.wood = 1;
  assert.equal(barricades.build(barricades.side, inventory, door), false);
});

test('criatura investiga barulho dentro da casa e ataca entrada barricada', () => {
  const scene = new THREE.Scene();
  const monster = createTreeMonster(scene);
  monster.userData.graceRemaining = 0;
  monster.userData.worldPosition = { x: 2.9, z: 7 };
  let attacks = 0;
  let blocked = true;
  monster.userData.house = { entries: [{ outer: { x: 2.9, z: 4.8 }, inner: { x: 2.9, z: 3.2 },
    blocked: () => blocked, attack: () => { attacks++; blocked = false; } }] };
  monster.userData.hear({ x: 2.9, z: 2 });
  const player = new THREE.Vector3(2.9, 1.6, 2);
  for (let i = 0; i < 100; i++) updateTreeMonster(monster, player, .1, false);
  assert.equal(attacks, 1);
  assert.ok(monster.userData.worldPosition.z < 4);
});

test('luz acesa afasta o monstro e gerador fora da casa funciona com madeira', () => {
  const scene = new THREE.Scene();
  const monster = createTreeMonster(scene);
  monster.userData.graceRemaining = 0;
  monster.userData.worldPosition = { x: 4, z: 0 };
  monster.userData.hear({ x: 0, z: 0 });
  updateMonsterLight(monster, true, .5);
  assert.equal(monster.userData.target, null);
  assert.ok(monster.userData.worldPosition.x > 4, 'luz deve empurrar o monstro para longe');

  monster.userData.hear({ x: 8, z: 9 });
  updateMonsterLight(monster, false, 1);
  assert.deepEqual(monster.userData.target, { x: 8, z: 9 });

  const generator = createGenerator(scene, null, null);
  assert.equal(generator.running, true);
  assert.ok(generator.fireLight.intensity > 0);
  assert.equal(generator.addWood({ wood: 1 }), false);
  generator.step(3);
  assert.ok(generator.fuel > 97);
  assert.equal(generator.addWood({ wood: 1 }), false);
  generator.fuel = 97;
  const invTop = { wood: 1 };
  assert.equal(generator.addWood(invTop), true);
  assert.equal(invTop.wood, 0);

  generator.step(200);
  assert.equal(generator.running, false);
  assert.equal(generator.fireLight.intensity, 0);
  const inv = { wood: 1 };
  assert.equal(generator.addWood(inv), true);
  assert.equal(inv.wood, 0);
  assert.equal(generator.running, true);
  assert.ok(generator.fireLight.intensity > 0);

  // Madeira da criatura (darkWood) dura 3x mais na barricada e no gerador, com cor verde-escura.
  const darkInv = { wood: 0, darkWood: 2, nails: 0 };
  const barricades = createBarricades(scene, null);
  assert.equal(barricades.build(barricades.rear, darkInv, { angle: 0, target: 0 }), true);
  assert.equal(barricades.rear.boards[0].userData.durability, 6);
  assert.equal(barricades.rear.boards[0].material.color.getHex(), 0x263628);
  generator.fuel = 50;
  assert.equal(generator.addWood(darkInv), true);
  assert.equal(generator.fuel, 155);
});

test('criatura não mata através da parede ou janela ao estar do lado de fora', () => {
  const monster = createTreeMonster(new THREE.Scene());
  monster.userData.graceRemaining = 0;
  monster.position.set(3, 0, -4.5);
  assert.equal(monsterCanReachPlayer(monster, { x: 3, z: -3.5 }), false);
  monster.position.z = -3.9;
  assert.equal(monsterCanReachPlayer(monster, { x: 3, z: -3.5 }), true);
});

test('largar madeiras no chão aplica 10% de chance de quebra e permite recolher as intactas', () => {
  const scene = new THREE.Scene();
  const droppedPlanks = [];
  const player = { x: 0, y: 0, z: 0, yaw: 0 };
  const inventory = { wood: 3 };
  const rolls = [0.05, 0.5, 0.99];
  let rollIdx = 0;

  const result = dropWood(scene, droppedPlanks, player, inventory, {
    random: () => rolls[rollIdx++],
  });
  assert.deepEqual(result, { dropped: 2, broken: 1 });
  assert.equal(inventory.wood, 0);
  assert.equal(droppedPlanks.length, 2);

  const near = nearestDroppedWood(droppedPlanks, player);
  assert.ok(near);
  assert.equal(collectDroppedWood(scene, droppedPlanks, near, inventory), true);
  assert.equal(inventory.wood, 1);
  assert.equal(droppedPlanks.length, 1);
});
