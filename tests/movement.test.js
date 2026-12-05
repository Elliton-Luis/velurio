import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYER, stepMovement } from '../src/movement.js';

const makePlayer = () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, grounded: true });
const idle = { forward: 0, strafe: 0, jump: false };

test('o jogador caminha sem atravessar a parede', () => {
  const player = makePlayer();
  const wall = { minX: -5, maxX: 5, minY: 0, maxY: 3.4, minZ: -2.1, maxZ: -1.9 };
  for (let i = 0; i < 180; i++) stepMovement(player, { ...idle, forward: 1 }, [wall], 1 / 60);
  assert.ok(player.z >= wall.maxZ + PLAYER.radius - 0.001);
  assert.equal(player.grounded, true);
});

test('o jogador pula e volta ao chão', () => {
  const player = makePlayer();
  stepMovement(player, { ...idle, jump: true }, [], 1 / 60);
  assert.ok(player.y > 0 && !player.grounded);
  for (let i = 0; i < 120; i++) stepMovement(player, idle, [], 1 / 60);
  assert.equal(player.y, 0);
  assert.equal(player.grounded, true);
});

test('o jogador pousa sobre o sofá', () => {
  const player = makePlayer();
  const sofa = { minX: -1, maxX: 1, minY: 0, maxY: .5, minZ: -1.7, maxZ: -.7 };
  for (let i = 0; i < 100; i++) {
    stepMovement(player, { ...idle, forward: 1, jump: i === 10 }, [sofa], 1 / 60);
    if (player.grounded && player.y === .5) return;
  }
  assert.fail('não pousou no sofá');
});

test('o vidro impede atravessar as janelas e o teto limita o pulo', () => {
  const window = { minX: 1.7, maxX: 4.3, minY: 1.1, maxY: 2.8, minZ: -4.06, maxZ: -3.94 };
  const ceiling = { minX: -5, maxX: 5, minY: 3.35, maxY: 3.55, minZ: -4, maxZ: 4 };
  const player = { ...makePlayer(), x: 3, z: -3 };
  for (let i = 0; i < 120; i++) stepMovement(player, { ...idle, forward: 1 }, [window, ceiling], 1 / 60);
  assert.ok(player.z >= window.maxZ + PLAYER.radius - 0.001);
  player.y = 1;
  player.grounded = true;
  stepMovement(player, { ...idle, jump: true }, [window, ceiling], 1 / 60);
  for (let i = 0; i < 120; i++) {
    stepMovement(player, idle, [window, ceiling], 1 / 60);
    assert.ok(player.y + PLAYER.height <= ceiling.minY + 0.001);
  }
});
