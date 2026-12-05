// Velocidade aumentada temporariamente para testar o mapa.
export const PLAYER = {
  radius: 0.28,
  height: 1.7,
  crouchHeight: 1.05,
  eyeHeight: 1.6,
  crouchEyeHeight: 0.95,
  speed: 8,
  sprintSpeed: 13,
  crouchSpeed: 3.6,
  jump: 5.2,
  gravity: 16,
};

function canStandUp(player, boxes) {
  for (const box of boxes) {
    if (player.x + PLAYER.radius <= box.minX || player.x - PLAYER.radius >= box.maxX ||
        player.z + PLAYER.radius <= box.minZ || player.z - PLAYER.radius >= box.maxZ) continue;
    if (player.y + PLAYER.height > box.minY && player.y + PLAYER.crouchHeight < box.maxY) return false;
  }
  return true;
}

// Limite contínuo da sala, independente das peças e caixilhos visuais.
export function roomBoundaries() {
  return [
    { minX: -5.1, maxX: -4.9, minY: 0, maxY: 3.4, minZ: -4.1, maxZ: 4.1 },
    { minX: 4.9, maxX: 5.1, minY: 0, maxY: 3.4, minZ: -4.1, maxZ: 4.1 },
    { minX: -5.1, maxX: 5.1, minY: 0, maxY: 3.4, minZ: -4.1, maxZ: -3.9 },
    { minX: -5.1, maxX: 2.2, minY: 0, maxY: 3.4, minZ: 3.9, maxZ: 4.1 },
    { minX: 3.6, maxX: 5.1, minY: 0, maxY: 3.4, minZ: 3.9, maxZ: 4.1 },
  ];
}

export function stepMovement(player, input, boxes, dt) {
  if (input.crouch) player.crouching = true;
  else if (player.crouching && canStandUp(player, boxes)) player.crouching = false;
  const activeHeight = player.crouching ? PLAYER.crouchHeight : PLAYER.height;
  const activeSpeed = player.crouching ? PLAYER.crouchSpeed : input.sprint ? PLAYER.sprintSpeed : PLAYER.speed;
  const targetEye = player.crouching ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight;
  player.eyeHeight = (player.eyeHeight ?? PLAYER.eyeHeight) + (targetEye - (player.eyeHeight ?? PLAYER.eyeHeight)) * Math.min(1, 14 * dt);

  let x = -Math.sin(player.yaw) * input.forward + Math.cos(player.yaw) * input.strafe;
  let z = -Math.cos(player.yaw) * input.forward - Math.sin(player.yaw) * input.strafe;
  const length = Math.hypot(x, z);
  if (length) { x /= length; z /= length; }
  const blend = Math.min(1, (player.grounded ? 15 : 5) * dt);
  player.vx += (x * activeSpeed - player.vx) * blend;
  player.vz += (z * activeSpeed - player.vz) * blend;
  if (input.jump && player.grounded && !player.crouching) { player.vy = PLAYER.jump; player.grounded = false; }
  player.vy -= PLAYER.gravity * dt;

  for (const axis of ['x', 'z']) {
    const start = player[axis];
    const velocity = player[`v${axis}`];
    let end = start + velocity * dt;
    const other = axis === 'x' ? 'z' : 'x';
    const min = axis === 'x' ? 'minX' : 'minZ';
    const max = axis === 'x' ? 'maxX' : 'maxZ';
    const otherMin = other === 'x' ? 'minX' : 'minZ';
    const otherMax = other === 'x' ? 'maxX' : 'maxZ';
    for (const box of boxes) {
      if (player.y >= box.maxY || player.y + activeHeight <= box.minY) continue;
      if (player[other] + PLAYER.radius <= box[otherMin] || player[other] - PLAYER.radius >= box[otherMax]) continue;
      const near = box[min] - PLAYER.radius;
      const far = box[max] + PLAYER.radius;
      if (velocity > 0 && start <= near && end > near) end = near;
      else if (velocity < 0 && start >= far && end < far) end = far;
    }
    player[axis] = end;
    if (Math.abs(end - (start + velocity * dt)) > 1e-9) player[`v${axis}`] = 0;
  }

  const previousY = player.y;
  player.y += player.vy * dt;
  player.grounded = false;
  if (player.y <= 0) { player.y = 0; player.vy = 0; player.grounded = true; }
  for (const box of boxes) {
    if (player.x + PLAYER.radius <= box.minX || player.x - PLAYER.radius >= box.maxX ||
        player.z + PLAYER.radius <= box.minZ || player.z - PLAYER.radius >= box.maxZ) continue;
    if (player.vy <= 0 && previousY >= box.maxY && player.y <= box.maxY) {
      player.y = box.maxY; player.vy = 0; player.grounded = true;
    } else if (player.vy > 0 && previousY + activeHeight <= box.minY && player.y + activeHeight >= box.minY) {
      player.y = box.minY - activeHeight; player.vy = 0;
    }
  }
}
