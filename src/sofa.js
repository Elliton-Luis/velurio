export const SOFA_SEATS = [
  { x: -1.82, y: .615, z: .48, label: 'esquerdo' },
  { x: -.58, y: .615, z: .48, label: 'direito' },
];

export function nearestSeat(player) {
  if (player.z > .15 || player.y > .85) return null;
  const seat = SOFA_SEATS.reduce((best, candidate) =>
    Math.hypot(candidate.x - player.x, candidate.z - player.z) < Math.hypot(best.x - player.x, best.z - player.z) ? candidate : best);
  return Math.hypot(seat.x - player.x, seat.z - player.z) <= 1.55 ? seat : null;
}

export function sitDown(player, seat) {
  player.x = seat.x; player.y = seat.y; player.z = seat.z;
  player.vx = player.vy = player.vz = 0;
  player.grounded = true;
}

export function standUp(player, seat) {
  player.x = seat.x; player.y = 0; player.z = -.4;
  player.vx = player.vy = player.vz = 0;
  player.grounded = true;
}
