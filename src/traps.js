import * as THREE from 'three';

export const TRAP_WOOD_COST = 1;
export const TRAP_NAILS_COST = 2;
export const TRAP_STUN_SECONDS = 4.5;

function buildTrapMesh(x, z, yaw, texture) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const woodMat = new THREE.MeshLambertMaterial({ color: 0x7d6142, map: texture, flatShading: true });
  const nailMat = new THREE.MeshLambertMaterial({ color: 0x9fa6aa, flatShading: true });

  const baseA = new THREE.Mesh(new THREE.BoxGeometry(.78, .05, .12), woodMat);
  baseA.position.y = .025;
  baseA.rotation.y = .45;
  const baseB = new THREE.Mesh(new THREE.BoxGeometry(.78, .05, .12), woodMat);
  baseB.position.y = .025;
  baseB.rotation.y = -.45;
  baseA.userData.shotgunIgnore = true;
  baseB.userData.shotgunIgnore = true;
  group.add(baseA, baseB);

  const stakes = [];
  for (const [sx, sz, rz] of [[-.22, -.14, .28], [.22, -.14, -.28], [-.22, .14, .28], [.22, .14, -.28]]) {
    const stake = new THREE.Mesh(new THREE.ConeGeometry(.04, .34, 5), woodMat);
    stake.position.set(sx, .16, sz);
    stake.rotation.z = rz;
    stake.userData.shotgunIgnore = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.016, .08, 4), nailMat);
    tip.position.y = .18;
    tip.userData.shotgunIgnore = true;
    stake.add(tip);
    group.add(stake);
    stakes.push(stake);
  }

  return { group, stakes };
}

export function createTrapSystem(scene, texture = null, { onTrigger = () => {} } = {}) {
  const traps = [];
  let stunRemaining = 0;

  const place = (player, inventory) => {
    if (!player || !inventory || (inventory.wood ?? 0) < TRAP_WOOD_COST || (inventory.nails ?? 0) < TRAP_NAILS_COST) {
      return null;
    }
    const yaw = player.yaw ?? 0;
    let x = player.x - Math.sin(yaw) * .95;
    let z = player.z - Math.cos(yaw) * .95;
    if (Math.abs(player.x) < 4.9 && Math.abs(player.z) < 3.9) {
      x = Math.max(-4.45, Math.min(4.45, x));
      z = Math.max(-3.45, Math.min(3.45, z));
    }

    const { group, stakes } = buildTrapMesh(x, z, yaw, texture);
    scene.add(group);
    inventory.wood -= TRAP_WOOD_COST;
    inventory.nails -= TRAP_NAILS_COST;

    const trap = { x, z, triggered: false, mesh: group, stakes };
    traps.push(trap);
    return trap;
  };

  const step = (dt, monster) => {
    if (stunRemaining > 0) {
      stunRemaining = Math.max(0, stunRemaining - dt);
    }
    if (!monster || monster.userData?.dead || !monster.visible) return stunRemaining > 0;
    const mx = monster.userData?.worldPosition?.x ?? monster.position.x;
    const mz = monster.userData?.worldPosition?.z ?? monster.position.z;

    for (const trap of traps) {
      if (trap.triggered) continue;
      if (Math.hypot(mx - trap.x, mz - trap.z) <= 1.2) {
        trap.triggered = true;
        for (const stake of trap.stakes) {
          stake.rotation.x += .75;
          stake.position.y = .07;
        }
        stunRemaining = TRAP_STUN_SECONDS;
        onTrigger(trap);
        break;
      }
    }
    return stunRemaining > 0;
  };

  return {
    traps,
    get stunRemaining() { return stunRemaining; },
    place,
    step,
  };
}
