import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCheats } from '../src/cheats.js';
import { Shotgun } from '../src/shotgun.js';
import { WOOD_CAPACITY } from '../src/survival.js';

test('menu de cheats entrega todos os itens, permite voar e ativa modo invencível', () => {
  const player = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, grounded: true };
  const shotgun = new Shotgun();
  const shotgunPickup = { visible: true };
  const axe = { owned: false };
  const axeMount = { userData: { axeMesh: { visible: true } } };
  const hammer = { owned: false };
  const hammerPickup = { visible: true };
  const book = { owned: false };
  const bookPickup = { visible: true };
  const inventory = { wood: 0, darkWood: 0, wax: 0, torches: 0, candles: 0, steel: 0, iron: 0, nails: 0, knife: false };
  const weaponHud = { hidden: true };
  let active = null;
  let heard = false;
  const monster = { userData: { dead: true, graceRemaining: 600, hear: () => { heard = true; } }, visible: false };

  const cheats = setupCheats({
    player, shotgun, shotgunPickup, axe, axeMount, hammer, hammerPickup,
    book, bookPickup, inventory, weaponHud,
    setActiveWeapon: (w) => { active = w; },
    getMonster: () => monster,
  });

  cheats.giveAllItems();
  assert.equal(shotgun.owned, true);
  assert.deepEqual(shotgun.chambers, [true, true]);
  assert.equal(shotgun.reserve, 999);
  assert.equal(shotgunPickup.visible, false);
  assert.equal(axe.owned, true);
  assert.equal(axeMount.userData.axeMesh.visible, false);
  assert.equal(hammer.owned, true);
  assert.equal(hammerPickup.visible, false);
  assert.equal(book.owned, true);
  assert.equal(bookPickup.visible, false);
  assert.equal(inventory.knife, true);
  assert.equal(inventory.wood, 999);
  assert.equal(inventory.darkWood, 999);
  assert.equal(inventory.wax, 999);
  assert.equal(inventory.torches, 999);
  assert.equal(inventory.candles, 999);
  assert.equal(inventory.steel, 999);
  assert.equal(inventory.iron, 999);
  assert.equal(inventory.nails, 999);
  assert.equal(weaponHud.hidden, false);
  assert.equal(active, 'shotgun');

  assert.equal(cheats.toggleFly(), true);
  const keys = new Set(['KeyW', 'Space', 'ShiftLeft']);
  cheats.stepFly(player, keys, 1);
  assert.ok(player.y > 1);
  assert.ok(player.z < -1);

  assert.equal(cheats.toggleGodMode(), true);
  assert.equal(cheats.godMode, true);

  assert.equal(cheats.summonMonster(), true);
  assert.equal(monster.userData.graceRemaining, 0);
  assert.equal(monster.userData.dead, false);
  assert.equal(heard, true);

  // Tiros infinitos e sem cooldown com cheats ativo.
  assert.equal(cheats.infiniteAmmo, true);
  for (let i = 0; i < 6; i++) {
    const shot = shotgun.fire();
    assert.equal(shot.fired, true);
    assert.equal(shotgun.cooldown, 0);
  }
  assert.deepEqual(shotgun.chambers, [true, true]);

  // Desativando tiro infinito volta ao comportamento normal com cooldown e consumo.
  assert.equal(cheats.toggleInfiniteAmmo(false), false);
  const normalShot = shotgun.fire();
  assert.equal(normalShot.fired, true);
  assert.ok(shotgun.cooldown > 0);
});
