import * as THREE from 'three';
import { PLAYER } from './movement.js';

export const DOOR = { hingeX: 2.2, hingeZ: 3.9, width: 1.4, height: 2.45, thickness: .12, openAngle: Math.PI / 2 };

export function doorBounds(angle) {
  const { hingeX, hingeZ, width, height, thickness } = DOOR;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const cx = hingeX + cos * width / 2, cz = hingeZ - sin * width / 2;
  const hx = (Math.abs(cos) * width + Math.abs(sin) * thickness) / 2;
  const hz = (Math.abs(sin) * width + Math.abs(cos) * thickness) / 2;
  return { minX: cx - hx, maxX: cx + hx, minY: 0, maxY: height, minZ: cz - hz, maxZ: cz + hz };
}

export function createDoor(scene, texture, metalTexture = null) {
  const pivot = new THREE.Group();
  pivot.position.set(DOOR.hingeX, 0, DOOR.hingeZ);
  const wood = new THREE.MeshLambertMaterial({ map: texture, color: 0xa4937c, flatShading: true });
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR.width, DOOR.height, DOOR.thickness), wood);
  leaf.position.set(DOOR.width / 2, DOOR.height / 2, 0);
  pivot.add(leaf);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(.08, .1, .1), new THREE.MeshLambertMaterial({ color: 0xb3a27b, map: metalTexture }));
  handle.position.set(DOOR.width - .17, 1.05, -.09);
  pivot.add(handle);
  scene.add(pivot);
  return { pivot, angle: 0, target: 0, collider: doorBounds(0) };
}

export function toggleDoor(door, player) {
  if (Math.hypot(player.x - (DOOR.hingeX + DOOR.width / 2), player.z - DOOR.hingeZ) > 2.4) return false;
  door.target = door.target > 0 ? 0 : DOOR.openAngle;
  return true;
}

export function stepDoor(door, player, dt) {
  const change = THREE.MathUtils.clamp(door.target - door.angle, -1.8 * dt, 1.8 * dt);
  if (!change) return;
  const nextAngle = door.angle + change;
  const next = doorBounds(nextAngle);
  const intersects = player.y < next.maxY && player.y + PLAYER.height > next.minY &&
    player.x + PLAYER.radius > next.minX && player.x - PLAYER.radius < next.maxX &&
    player.z + PLAYER.radius > next.minZ && player.z - PLAYER.radius < next.maxZ;
  if (intersects) return;
  door.angle = nextAngle;
  door.pivot.rotation.y = nextAngle;
  Object.assign(door.collider, next);
}
