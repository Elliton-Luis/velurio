import * as THREE from 'three';

export const WOLF_HOWL_LEAD_SECONDS = 5;
export const WOLF_GRACE_SECONDS = 600;
export const WOLF_COOLDOWN_SECONDS = 120;

export function createWolf(parent, texture = null) {
  const wolf = new THREE.Group();
  wolf.name = 'wolf_monster';

  const fur = new THREE.MeshLambertMaterial({ color: 0x26292e, flatShading: true, map: texture });
  const snoutMat = new THREE.MeshLambertMaterial({ color: 0x3b3f47, flatShading: true, map: texture });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd94e34 });

  const part = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.userData.attachImpact = true;
    wolf.add(mesh);
    return mesh;
  };

  // Corpo facetado de lobo (orientado para +Z).
  part(new THREE.BoxGeometry(.46, .48, 1.05), fur, 0, .68, 0);
  part(new THREE.BoxGeometry(.52, .52, .45), fur, 0, .74, .34); // ombros
  // Cabeça, focinho, orelhas pontudas e olhos brilhantes.
  part(new THREE.BoxGeometry(.36, .34, .42), fur, 0, .88, .72);
  part(new THREE.BoxGeometry(.2, .16, .28), snoutMat, 0, .82, 1.02);
  for (const side of [-1, 1]) {
    part(new THREE.ConeGeometry(.07, .22, 4), fur, side * .12, 1.12, .68);
    part(new THREE.BoxGeometry(.05, .04, .04), eyeMat, side * .09, .93, .92);
  }
  // Cauda e 4 patas.
  part(new THREE.ConeGeometry(.1, .55, 5), fur, 0, .72, -.72, -1.15, 0, 0);
  const legs = [];
  for (const [lx, lz] of [[-.16, .36], [.16, .36], [-.16, -.36], [.16, -.36]]) {
    const leg = part(new THREE.BoxGeometry(.12, .52, .14), fur, lx, .26, lz);
    legs.push(leg);
  }

  wolf.visible = false;
  wolf.userData = {
    phase: 'dormant', // 'dormant' | 'howling' | 'breaching' | 'leaping' | 'hunting' | 'dead'
    graceRemaining: WOLF_GRACE_SECONDS,
    cooldown: 45,
    howlTimer: 0,
    breachTimer: 0,
    attackDelay: 0,
    leapProgress: 0,
    huntTimer: 0,
    walkTime: 0,
    dead: false,
    legs,
    targetEntry: null,
    onHowl: null,
    house: null,
  };

  const killWolf = () => {
    if (wolf.userData.dead || wolf.userData.phase === 'dormant') return;
    wolf.userData.dead = true;
    wolf.userData.phase = 'dead';
    wolf.rotation.z = Math.PI / 2;
    wolf.position.y = .22;
    for (const child of wolf.children) child.userData.shotgunIgnore = true;
  };
  for (const child of wolf.children) {
    child.userData.onShot = killWolf;
    child.userData.onAxeHit = killWolf;
  }

  parent.add(wolf);
  return wolf;
}

export function updateWolf(wolf, player, dt, angry = false) {
  const state = wolf.userData;
  if (state.dead || state.phase === 'dead') return;
  if (angry) state.graceRemaining = 0;

  if (state.graceRemaining > 0) {
    state.graceRemaining = Math.max(0, state.graceRemaining - dt);
    return;
  }

  if (state.phase === 'dormant') {
    state.cooldown -= dt * (angry ? 1.8 : 1);
    const entries = state.house?.windowEntries;
    if (state.cooldown <= 0 && entries?.length) {
      state.targetEntry = entries[Math.floor(Math.random() * entries.length)];
      state.phase = 'howling';
      state.howlTimer = WOLF_HOWL_LEAD_SECONDS;
      wolf.position.set(state.targetEntry.outer.x, 0, state.targetEntry.outer.z);
      wolf.rotation.set(0, Math.atan2(state.targetEntry.inner.x - state.targetEntry.outer.x, state.targetEntry.inner.z - state.targetEntry.outer.z), 0);
      wolf.visible = true;
      state.onHowl?.();
    }
    return;
  }

  if (state.phase === 'howling') {
    state.howlTimer -= dt;
    if (state.howlTimer <= 0) {
      const entry = state.targetEntry;
      if (entry?.blocked?.()) {
        state.phase = 'breaching';
        state.breachTimer = 0.4;
      } else {
        if (entry?.breakGlass) entry.breakGlass();
        state.phase = 'leaping';
        state.leapProgress = 0;
        wolf.visible = true;
        wolf.position.set(entry.outer.x, 0, entry.outer.z);
        wolf.rotation.set(0, Math.atan2(entry.inner.x - entry.outer.x, entry.inner.z - entry.outer.z), 0);
      }
    }
    return;
  }

  if (state.phase === 'breaching') {
    const entry = state.targetEntry;
    if (!entry?.blocked?.()) {
      if (entry?.breakGlass) entry.breakGlass();
      state.phase = 'leaping';
      state.leapProgress = 0;
      return;
    }
    state.breachTimer -= dt;
    if (state.breachTimer <= 0) {
      state.breachTimer = 1.3;
      entry.breakBarricade?.();
    }
    return;
  }

  if (state.phase === 'leaping') {
    const entry = state.targetEntry;
    state.leapProgress = Math.min(1, state.leapProgress + dt * 1.6);
    const t = state.leapProgress;
    wolf.position.x = entry.outer.x + (entry.inner.x - entry.outer.x) * t;
    wolf.position.z = entry.outer.z + (entry.inner.z - entry.outer.z) * t;
    wolf.position.y = Math.sin(t * Math.PI) * 1.45;
    wolf.rotation.x = (0.5 - t) * 0.55;
    if (t >= 1) {
      wolf.position.y = 0;
      wolf.rotation.x = 0;
      state.phase = 'hunting';
      state.attackDelay = 0.5;
      state.huntTimer = 18;
    }
    return;
  }

  if (state.phase === 'hunting') {
    if (state.attackDelay > 0) {
      state.attackDelay = Math.max(0, state.attackDelay - dt);
      const dx = player.x - wolf.position.x;
      const dz = player.z - wolf.position.z;
      wolf.rotation.y = Math.atan2(dx, dz);
      return;
    }
    state.huntTimer -= dt;
    if (state.huntTimer <= 0) {
      state.phase = 'dormant';
      state.cooldown = WOLF_COOLDOWN_SECONDS;
      wolf.visible = false;
      return;
    }
    const dx = player.x - wolf.position.x;
    const dz = player.z - wolf.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > .05) {
      const step = Math.min(dist, dt * (angry ? 3.4 : 2.8));
      wolf.position.x += (dx / dist) * step;
      wolf.position.z += (dz / dist) * step;
      wolf.rotation.y = Math.atan2(dx, dz);
      state.walkTime += dt;
      for (let i = 0; i < state.legs.length; i++) {
        state.legs[i].rotation.x = Math.sin(state.walkTime * 14 + (i % 2 ? Math.PI : 0)) * .55;
      }
    }
  }
}

export function wolfCanReachPlayer(wolf, player) {
  return !wolf.userData.dead && wolf.userData.phase === 'hunting' &&
    Math.hypot(wolf.position.x - player.x, wolf.position.z - player.z) < 1.15 &&
    Math.abs(wolf.position.y - (player.y ?? 0)) < 1.8;
}
