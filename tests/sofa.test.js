import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestSeat, sitDown, SOFA_SEATS, standUp } from '../src/sofa.js';
import { PLAYER } from '../src/movement.js';

test('os dois lados do sofá podem ser escolhidos e o jogador levanta fora do assento', () => {
  for (const seat of SOFA_SEATS) {
    const player = { x: seat.x, y: 0, z: -.5, vx: 2, vy: 0, vz: 1 };
    assert.equal(nearestSeat(player), seat);
    sitDown(player, seat);
    assert.deepEqual([player.x, player.y, player.z], [seat.x, seat.y, seat.z]);
    assert.deepEqual([player.vx, player.vy, player.vz], [0, 0, 0]);
    standUp(player, seat);
    assert.ok(player.z + PLAYER.radius < .05);
    assert.equal(player.y, 0);
  }
  assert.equal(nearestSeat({ x: 4, y: 0, z: 0 }), null);
});
