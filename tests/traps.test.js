import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTrapSystem, TRAP_NAILS_COST, TRAP_STUN_SECONDS, TRAP_WOOD_COST } from '../src/traps.js';
import { createForgeStation } from '../src/forge.js';
import { createWorkbench } from '../src/workbench.js';
import { createWolf, wolfCanReachPlayer } from '../src/wolf.js';

test('armadilha de estacas consome madeira e pregos e imobiliza a criatura ao pisar', () => {
  const scene = new THREE.Scene();
  let triggeredCount = 0;
  const traps = createTrapSystem(scene, null, { onTrigger: () => { triggeredCount++; } });

  const player = { x: 0, y: 0, z: 0, yaw: 0 };
  const inventory = { wood: 0, nails: 2 };
  assert.equal(traps.place(player, inventory), null);

  inventory.wood = 2;
  inventory.nails = 3;
  const trap = traps.place(player, inventory);
  assert.ok(trap);
  assert.equal(inventory.wood, 2 - TRAP_WOOD_COST);
  assert.equal(inventory.nails, 3 - TRAP_NAILS_COST);

  const monster = {
    visible: true,
    position: new THREE.Vector3(trap.x, 0, trap.z),
    userData: { dead: false, worldPosition: { x: trap.x, z: trap.z } },
  };
  assert.equal(traps.step(.1, monster), true);
  assert.equal(trap.triggered, true);
  assert.equal(triggeredCount, 1);
  assert.ok(traps.stunRemaining > TRAP_STUN_SECONDS - .2);

  traps.step(TRAP_STUN_SECONDS, monster);
  assert.equal(traps.stunRemaining, 0);
});

test('armadilha de ferro forjada na bigorna prende o lobo e alarme de latas dispara ao aproximar', () => {
  const scene = new THREE.Scene();
  const forge = createForgeStation(scene);
  forge.nextRecipe(); // faca
  forge.nextRecipe(); // bearTrap
  assert.equal(forge.currentRecipe().id, 'bearTrap');

  const inv = { iron: 2, bearTraps: 0, steel: 1, nails: 1, tinAlarms: 0 };
  for (let i = 0; i < 5; i++) forge.hitAnvil(inv);
  assert.equal(inv.bearTraps, 1);

  const bench = createWorkbench(scene);
  bench.cycleRecipe(); // candle
  bench.cycleRecipe(); // tinAlarm
  assert.equal(bench.currentRecipe().id, 'tinAlarm');
  assert.equal(bench.interact(inv), 'metal');
  assert.equal(bench.interact(inv), 'metal');
  assert.equal(bench.interact(inv), 'metal');
  assert.equal(inv.tinAlarms, 1);

  let alarmsFired = 0;
  const traps = createTrapSystem(scene, null, { onAlarm: () => { alarmsFired++; } });
  const player = { x: 0, y: 0, z: 0, yaw: 0 };
  const bTrap = traps.placeBearTrap(player, inv);
  const alarm = traps.placeTinAlarm({ x: 5, y: 0, z: 5, yaw: 0 }, inv);
  assert.ok(bTrap && alarm);

  const wolf = createWolf(scene);
  wolf.userData.phase = 'hunting';
  wolf.position.set(bTrap.x, 0, bTrap.z);
  assert.equal(wolfCanReachPlayer(wolf, { x: bTrap.x, y: 0, z: bTrap.z }), true);
  assert.equal(traps.stepWolf(.1, wolf), true);
  assert.equal(bTrap.triggered, true);
  assert.equal(wolfCanReachPlayer(wolf, { x: bTrap.x, y: 0, z: bTrap.z }), false);

  wolf.position.set(alarm.x + 1, 0, alarm.z);
  traps.stepAlarms(.1, [], [wolf]);
  assert.equal(alarmsFired, 1);
});
