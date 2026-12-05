import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYER, roomBoundaries, stepMovement } from '../src/movement.js';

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
    stepMovement(player, { ...idle, forward: i < 2 ? 1 : 0, jump: i === 1 }, [sofa], 1 / 60);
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

test('paredes sobrepostas impedem atravessar em qualquer ordem', () => {
  const near = { minX: -1, maxX: 1, minY: 0, maxY: 3.4, minZ: -2, maxZ: -1.8 };
  const far = { minX: -1, maxX: 1, minY: 0, maxY: 3.4, minZ: -2.15, maxZ: -1.95 };
  for (const boxes of [[near, far], [far, near]]) {
    const player = makePlayer();
    for (let i = 0; i < 240; i++) stepMovement(player, { ...idle, forward: 1 }, boxes, 1 / 60);
    assert.ok(player.z >= near.maxZ + PLAYER.radius - 1e-8);
  }
});

test('movimento rápido não atravessa parede fina', () => {
  const wall = { minX: -5, maxX: 5, minY: 0, maxY: 3.4, minZ: -1.1, maxZ: -1 };
  const player = makePlayer();
  stepMovement(player, { ...idle, forward: 1 }, [wall], 1);
  assert.ok(player.z >= wall.maxZ + PLAYER.radius - 1e-8);
});

test('movimento diagonal e saltos não atravessam os cantos da sala', () => {
  const ceiling = { minX: -5, maxX: 5, minY: 3.35, maxY: 3.55, minZ: -4, maxZ: 4 };
  for (const [forward, strafe] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const player = makePlayer();
    for (let i = 0; i < 1800; i++) {
      stepMovement(player, { forward, strafe, jump: i % 50 === 0 }, [...roomBoundaries(), ceiling], 1 / 60);
      assert.ok(Math.abs(player.x) <= 4.9 - PLAYER.radius + 1e-7, `x: ${player.x}`);
      assert.ok(Math.abs(player.z) <= 3.9 - PLAYER.radius + 1e-7, `z: ${player.z}`);
    }
  }
});

test('agachar abaixa a câmera, reduz a velocidade e respeita teto baixo', () => {
  const standing = makePlayer();
  const crouching = makePlayer();
  for (let i = 0; i < 60; i++) {
    stepMovement(standing, { ...idle, forward: 1, crouch: false }, [], 1 / 60);
    stepMovement(crouching, { ...idle, forward: 1, crouch: true }, [], 1 / 60);
  }
  assert.equal(crouching.crouching, true);
  assert.ok(crouching.eyeHeight < 1.1);
  assert.ok(Math.abs(crouching.z) < Math.abs(standing.z) * .6);

  const lowCeiling = { minX: -2, maxX: 2, minY: 1.25, maxY: 1.5, minZ: -10, maxZ: 10 };
  stepMovement(crouching, { ...idle, crouch: false }, [lowCeiling], 1 / 60);
  assert.equal(crouching.crouching, true);
});

test('correr com sprint aumenta a velocidade sem sobrepor o agachamento', () => {
  const walking = makePlayer();
  const sprinting = makePlayer();
  const crouchSprinting = makePlayer();
  for (let i = 0; i < 60; i++) {
    stepMovement(walking, { ...idle, forward: 1, sprint: false }, [], 1 / 60);
    stepMovement(sprinting, { ...idle, forward: 1, sprint: true }, [], 1 / 60);
    stepMovement(crouchSprinting, { ...idle, forward: 1, crouch: true, sprint: true }, [], 1 / 60);
  }
  assert.ok(Math.abs(sprinting.z) > Math.abs(walking.z) * 1.4);
  assert.ok(Math.abs(crouchSprinting.z) < Math.abs(walking.z) * .6);
});
