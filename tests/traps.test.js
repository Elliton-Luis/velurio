import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTrapSystem, TRAP_NAILS_COST, TRAP_STUN_SECONDS, TRAP_WOOD_COST } from '../src/traps.js';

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
