import * as THREE from 'three';

export const TRAP_WOOD_COST = 1;
export const TRAP_NAILS_COST = 2;
export const TRAP_STUN_SECONDS = 4.5;
export const BEAR_TRAP_STUN_SECONDS = 6.5;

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

function buildBearTrapMesh(x, z, yaw, metalMap = null) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const ironMat = new THREE.MeshLambertMaterial({ color: 0x3b4043, map: metalMap, flatShading: true });
  const toothMat = new THREE.MeshLambertMaterial({ color: 0x8d9599, flatShading: true });

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .022, 8), ironMat);
  plate.position.y = .012;
  plate.userData.shotgunIgnore = true;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(.56, .025, .1), ironMat);
  frame.position.y = .012;
  frame.userData.shotgunIgnore = true;
  group.add(plate, frame);

  const jaws = [];
  for (const side of [-1, 1]) {
    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, .02, 0);
    const arc = new THREE.Mesh(new THREE.BoxGeometry(.44, .035, .18), ironMat);
    arc.position.set(0, .018, side * .13);
    arc.userData.shotgunIgnore = true;
    jawPivot.add(arc);
    for (let i = -2; i <= 2; i++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(.018, .075, 4), toothMat);
      tooth.position.set(i * .085, .055, side * .20);
      tooth.userData.shotgunIgnore = true;
      jawPivot.add(tooth);
    }
    group.add(jawPivot);
    jaws.push({ pivot: jawPivot, side });
  }

  return { group, jaws };
}

function buildTinAlarmMesh(x, z, yaw, woodMap = null, metalMap = null) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const woodMat = new THREE.MeshLambertMaterial({ color: 0x6a5036, map: woodMap, flatShading: true });
  const tinMat = new THREE.MeshLambertMaterial({ color: 0x9aa2a6, map: metalMap, flatShading: true });

  for (const sx of [-.42, .42]) {
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(.022, .026, .62, 5), woodMat);
    stake.position.set(sx, .31, 0);
    stake.userData.shotgunIgnore = true;
    group.add(stake);
  }
  const cord = new THREE.Mesh(new THREE.BoxGeometry(.84, .01, .01), tinMat);
  cord.position.set(0, .54, 0);
  cord.userData.shotgunIgnore = true;
  group.add(cord);

  const cans = [];
  for (const cx of [-.22, 0, .22]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(.034, .03, .085, 6), tinMat);
    can.position.set(cx, .46, 0);
    can.userData.shotgunIgnore = true;
    group.add(can);
    cans.push(can);
  }

  return { group, cans };
}

function targetSpotInFront(player) {
  const yaw = player.yaw ?? 0;
  let x = player.x - Math.sin(yaw) * .95;
  let z = player.z - Math.cos(yaw) * .95;
  if (Math.abs(player.x) < 4.9 && Math.abs(player.z) < 3.9) {
    x = Math.max(-4.45, Math.min(4.45, x));
    z = Math.max(-3.45, Math.min(3.45, z));
  }
  return { x, z, yaw };
}

export function createTrapSystem(scene, texture = null, { metalMap = null, onTrigger = () => {}, onAlarm = () => {} } = {}) {
  const traps = [];
  const bearTraps = [];
  const alarms = [];
  let lastStunRemaining = 0;

  const place = (player, inventory) => {
    if (!player || !inventory || (inventory.wood ?? 0) < TRAP_WOOD_COST || (inventory.nails ?? 0) < TRAP_NAILS_COST) {
      return null;
    }
    const { x, z, yaw } = targetSpotInFront(player);
    const { group, stakes } = buildTrapMesh(x, z, yaw, texture);
    scene.add(group);
    inventory.wood -= TRAP_WOOD_COST;
    inventory.nails -= TRAP_NAILS_COST;

    const trap = { kind: 'stake', x, z, triggered: false, mesh: group, stakes };
    traps.push(trap);
    return trap;
  };

  const placeBearTrap = (player, inventory) => {
    if (!player || !inventory || (inventory.bearTraps ?? 0) < 1) return null;
    const { x, z, yaw } = targetSpotInFront(player);
    const { group, jaws } = buildBearTrapMesh(x, z, yaw, metalMap);
    scene.add(group);
    inventory.bearTraps--;

    const trap = { kind: 'bear', x, z, triggered: false, mesh: group, jaws };
    bearTraps.push(trap);
    return trap;
  };

  const placeTinAlarm = (player, inventory) => {
    if (!player || !inventory || (inventory.tinAlarms ?? 0) < 1) return null;
    const { x, z, yaw } = targetSpotInFront(player);
    const { group, cans } = buildTinAlarmMesh(x, z, yaw, texture, metalMap);
    scene.add(group);
    inventory.tinAlarms--;

    const alarm = { x, z, cooldown: 0, rattleTime: 0, mesh: group, cans };
    alarms.push(alarm);
    return alarm;
  };

  const snapBearTrap = (trap) => {
    trap.triggered = true;
    for (const j of trap.jaws) {
      j.pivot.rotation.x = j.side * 1.15;
    }
    onTrigger(trap, 'bear');
  };

  const step = (dt, monster) => {
    if (!monster) return false;
    const ud = (monster.userData ||= {});
    if ((ud.trappedTimer ?? 0) > 0) {
      ud.trappedTimer = Math.max(0, ud.trappedTimer - dt);
      lastStunRemaining = ud.trappedTimer;
    }
    if (ud.dead || !monster.visible) return (ud.trappedTimer ?? 0) > 0;
    const mx = ud.worldPosition?.x ?? monster.position.x;
    const mz = ud.worldPosition?.z ?? monster.position.z;

    for (const trap of traps) {
      if (trap.triggered) continue;
      if (Math.hypot(mx - trap.x, mz - trap.z) <= 1.2) {
        trap.triggered = true;
        for (const stake of trap.stakes) {
          stake.rotation.x += .75;
          stake.position.y = .07;
        }
        ud.trappedTimer = TRAP_STUN_SECONDS;
        lastStunRemaining = ud.trappedTimer;
        onTrigger(trap, 'stake');
        break;
      }
    }

    for (const bTrap of bearTraps) {
      if (bTrap.triggered) continue;
      if (Math.hypot(mx - bTrap.x, mz - bTrap.z) <= 1.25) {
        snapBearTrap(bTrap);
        ud.trappedTimer = BEAR_TRAP_STUN_SECONDS;
        lastStunRemaining = ud.trappedTimer;
        break;
      }
    }

    return (ud.trappedTimer ?? 0) > 0;
  };

  const stepWolf = (dt, wolf) => {
    if (!wolf || wolf.userData?.dead) return false;
    const ud = wolf.userData;
    if ((ud.trappedTimer ?? 0) > 0) {
      ud.trappedTimer = Math.max(0, ud.trappedTimer - dt);
    }
    if (ud.phase !== 'leaping' && ud.phase !== 'hunting') return (ud.trappedTimer ?? 0) > 0;

    for (const bTrap of bearTraps) {
      if (bTrap.triggered) continue;
      if (Math.hypot(wolf.position.x - bTrap.x, wolf.position.z - bTrap.z) <= 1.3) {
        snapBearTrap(bTrap);
        ud.trappedTimer = BEAR_TRAP_STUN_SECONDS;
        wolf.position.y = 0;
        wolf.rotation.x = 0;
        ud.phase = 'hunting';
        break;
      }
    }
    return (ud.trappedTimer ?? 0) > 0;
  };

  const stepAlarms = (dt, monsters = [], wolves = []) => {
    for (const alarm of alarms) {
      alarm.cooldown = Math.max(0, alarm.cooldown - dt);
      if (alarm.rattleTime > 0) {
        alarm.rattleTime = Math.max(0, alarm.rattleTime - dt);
        for (let i = 0; i < alarm.cans.length; i++) {
          alarm.cans[i].rotation.z = Math.sin(alarm.rattleTime * 42 + i) * .35;
        }
      } else {
        for (const can of alarm.cans) can.rotation.z = 0;
      }
      if (alarm.cooldown > 0) continue;

      let tripped = false;
      for (const m of monsters) {
        if (!m || m.userData?.dead || !m.visible) continue;
        const mx = m.userData?.worldPosition?.x ?? m.position.x;
        const mz = m.userData?.worldPosition?.z ?? m.position.z;
        if (Math.hypot(mx - alarm.x, mz - alarm.z) <= 3.4) { tripped = true; break; }
      }
      if (!tripped) {
        for (const w of wolves) {
          if (!w || w.userData?.dead || w.userData?.phase === 'dormant') continue;
          if (Math.hypot(w.position.x - alarm.x, w.position.z - alarm.z) <= 3.4) { tripped = true; break; }
        }
      }
      if (tripped) {
        alarm.cooldown = 8;
        alarm.rattleTime = 1.6;
        onAlarm(alarm);
      }
    }
  };

  return {
    traps,
    bearTraps,
    alarms,
    get stunRemaining() { return lastStunRemaining; },
    place,
    placeBearTrap,
    placeTinAlarm,
    step,
    stepWolf,
    stepAlarms,
  };
}
