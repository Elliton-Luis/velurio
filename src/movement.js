export const PLAYER = { radius: 0.28, height: 1.7, eyeHeight: 1.6, speed: 3.8, jump: 5.2, gravity: 16 };

export function stepMovement(player, input, boxes, dt) {
  let x = -Math.sin(player.yaw) * input.forward + Math.cos(player.yaw) * input.strafe;
  let z = -Math.cos(player.yaw) * input.forward - Math.sin(player.yaw) * input.strafe;
  const length = Math.hypot(x, z);
  if (length) { x /= length; z /= length; }
  const blend = Math.min(1, (player.grounded ? 15 : 5) * dt);
  player.vx += (x * PLAYER.speed - player.vx) * blend;
  player.vz += (z * PLAYER.speed - player.vz) * blend;
  if (input.jump && player.grounded) { player.vy = PLAYER.jump; player.grounded = false; }
  player.vy -= PLAYER.gravity * dt;

  for (const axis of ['x', 'z']) {
    player[axis] += player[`v${axis}`] * dt;
    for (const box of boxes) {
      if (player.y >= box.maxY || player.y + PLAYER.height <= box.minY) continue;
      if (player.x + PLAYER.radius <= box.minX || player.x - PLAYER.radius >= box.maxX ||
          player.z + PLAYER.radius <= box.minZ || player.z - PLAYER.radius >= box.maxZ) continue;
      const velocity = player[`v${axis}`];
      if (velocity > 0) player[axis] = box[axis === 'x' ? 'minX' : 'minZ'] - PLAYER.radius;
      else if (velocity < 0) player[axis] = box[axis === 'x' ? 'maxX' : 'maxZ'] + PLAYER.radius;
      player[`v${axis}`] = 0;
    }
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
    } else if (player.vy > 0 && previousY + PLAYER.height <= box.minY && player.y + PLAYER.height >= box.minY) {
      player.y = box.minY - PLAYER.height; player.vy = 0;
    }
  }
}
