import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDoor, DOOR, stepDoor, toggleDoor } from '../src/door.js';
import { roomBoundaries, stepMovement } from '../src/movement.js';

const player = (x, z, yaw = Math.PI) => ({ x, y: 0, z, yaw, vx: 0, vy: 0, vz: 0, grounded: true });
const move = { forward: 1, strafe: 0, jump: false };

test('a porta fechada bloqueia passagem e aberta permite sair e voltar', () => {
  const door = createDoor(new THREE.Scene(), null);
  const p = player(2.9, 2);
  const colliders = [...roomBoundaries(), door.collider];
  for (let i = 0; i < 100; i++) stepMovement(p, move, colliders, 1 / 60);
  assert.ok(p.z < 3.7);
  p.z = 2;
  assert.equal(toggleDoor(door, p), true);
  for (let i = 0; i < 90; i++) stepDoor(door, p, 1 / 60);
  assert.ok(Math.abs(door.angle - DOOR.openAngle) < 1e-6);
  for (let i = 0; i < 100; i++) stepMovement(p, move, colliders, 1 / 60);
  assert.ok(p.z > 4.2);
  p.yaw = 0;
  for (let i = 0; i < 100; i++) stepMovement(p, move, colliders, 1 / 60);
  assert.ok(p.z < 3.6);
});

test('a porta não atravessa o jogador ao se mover', () => {
  const door = createDoor(new THREE.Scene(), null);
  door.target = DOOR.openAngle;
  const p = player(2.9, 3.5);
  for (let i = 0; i < 90; i++) stepDoor(door, p, 1 / 60);
  assert.ok(door.angle < DOOR.openAngle);
  assert.equal(toggleDoor(door, player(-4, -3)), false);
});
