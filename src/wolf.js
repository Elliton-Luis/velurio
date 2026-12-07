import * as THREE from 'three';

export const WOLF_HOWL_LEAD_SECONDS = 5;
export const WOLF_GRACE_SECONDS = 600;
export const WOLF_COOLDOWN_SECONDS = 120;
export const WOLF_MAX_HP = 70;
export const WOLF_DAMAGE = {
  pelletWeak: 5.8,
  pelletBody: 2.0,
  axeWeak: 38,
  axeBody: 14,
  hammerWeak: 42,
  hammerBody: 16,
  knifeWeak: 24,
  knifeBody: 8,
};

export function createWolf(parent, texture = null) {
  const wolf = new THREE.Group();
  wolf.name = 'wolf_monster';

  const fur = new THREE.MeshLambertMaterial({ color: 0x181a1e, flatShading: true, map: texture });
  const darkFur = new THREE.MeshLambertMaterial({ color: 0x0f1013, flatShading: true, map: texture });
  const fangMat = new THREE.MeshBasicMaterial({ color: 0xc8c0ae });
  const mawMat = new THREE.MeshBasicMaterial({ color: 0x2a0606 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2211 });

  const part = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parentObj = wolf) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.userData.attachImpact = true;
    parentObj.add(mesh);
    return mesh;
  };

  // Tronco musculoso e esguio (orientado para +Z), com cintura estreita e ombros altos.
  part(new THREE.CylinderGeometry(.32, .22, .82, 6), fur, 0, .86, .28, Math.PI / 2 - .12, 0, 0);
  part(new THREE.CylinderGeometry(.21, .24, .65, 6), darkFur, 0, .74, -.28, Math.PI / 2 + .08, 0, 0);
  part(new THREE.CylinderGeometry(.24, .31, .42, 6), darkFur, 0, .95, .64, Math.PI / 2 - .22, 0, 0); // pescoço grosso

  // Espinhos dorsais e pelo eriçado ao longo da espinha.
  for (let i = 0; i < 6; i++) {
    part(new THREE.ConeGeometry(.07, .26 - i * .02, 4), darkFur, 0, 1.15 - i * .055, .52 - i * .22, -.65, 0, 0);
  }

  // Crânio baixo e angular, sobrancelha fechada, focinho longo e mandíbula aberta com presas e coração/garganta exposto.
  const weakParts = new Set();
  part(new THREE.CylinderGeometry(.16, .24, .46, 5), fur, 0, 1.02, .94, Math.PI / 2 + .1, 0, 0);
  weakParts.add(part(new THREE.CylinderGeometry(.09, .14, .38, 5), darkFur, 0, .99, 1.24, Math.PI / 2 + .06, 0, 0)); // focinho superior
  weakParts.add(part(new THREE.BoxGeometry(.16, .08, .32), darkFur, 0, .83, 1.16, .26, 0, 0)); // mandíbula inferior aberta
  const maw = part(new THREE.BoxGeometry(.15, .1, .24), mawMat, 0, .91, 1.15, .08, 0, 0); // interior da boca
  maw.name = 'wolf_mouth';
  weakParts.add(maw);
  const heartMat = new THREE.MeshBasicMaterial({ color: 0x8f1212 });
  const throatHeart = part(new THREE.IcosahedronGeometry(.055, 0), heartMat, 0, .9, 1.08);
  throatHeart.name = 'wolf_heart';
  weakParts.add(throatHeart);

  // Presas superiores e inferiores afiadas.
  for (const side of [-1, 1]) {
    weakParts.add(part(new THREE.ConeGeometry(.024, .11, 4), fangMat, side * .055, .91, 1.35, Math.PI, 0, 0));
    weakParts.add(part(new THREE.ConeGeometry(.02, .08, 4), fangMat, side * .048, .87, 1.29, .2, 0, 0));
    weakParts.add(part(new THREE.ConeGeometry(.018, .06, 4), fangMat, side * .06, .92, 1.22, Math.PI, 0, 0));
    // Orelhas pontudas inclinadas para trás e olhos vermelhos profundos.
    part(new THREE.ConeGeometry(.075, .28, 4), darkFur, side * .13, 1.23, .82, -.45, 0, side * -.2);
    part(new THREE.BoxGeometry(.055, .032, .05), eyeMat, side * .09, 1.06, 1.11, 0, side * .25, side * -.22);
    part(new THREE.BoxGeometry(.09, .04, .12), darkFur, side * .095, 1.1, 1.10, .15, 0, side * -.25); // arcada agressiva
  }

  // Cauda longa e pontiaguda.
  part(new THREE.ConeGeometry(.09, .78, 5), darkFur, 0, .72, -.88, -1.25, 0, 0);

  // 4 patas musculosas em 2 segmentos + garras.
  const legs = [];
  for (const [lx, lz, shoulderY] of [[-.22, .44, .82], [.22, .44, .82], [-.19, -.42, .72], [.19, -.42, .72]]) {
    const legGroup = new THREE.Group();
    legGroup.position.set(lx, shoulderY, lz);
    wolf.add(legGroup);
    part(new THREE.CylinderGeometry(.09, .065, .44, 5), fur, 0, -.2, -.03, .18, 0, 0, legGroup);
    part(new THREE.CylinderGeometry(.06, .045, .44, 5), darkFur, 0, -.58, .03, -.12, 0, 0, legGroup);
    for (const c of [-.03, 0, .03]) {
      part(new THREE.ConeGeometry(.018, .11, 4), fangMat, c, -.79, .11, Math.PI / 2 - .15, 0, 0, legGroup);
    }
    legs.push(legGroup);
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
    maxHp: WOLF_MAX_HP,
    hp: WOLF_MAX_HP,
    hurtTimer: 0,
    critFlash: 0,
    heartMat,
    dead: false,
    skinned: false,
    respawnTimer: 0,
    legs,
    targetEntry: null,
    onHowl: null,
    onSound: null,
    house: null,
    skin(inventory) {
      if (!this.dead || this.skinned) return false;
      this.skinned = true;
      inventory.wolfPelt = true;
      inventory.wearingWolfPelt = true;
      wolf.scale.y = .72;
      return true;
    },
  };

  const killWolf = () => {
    if (wolf.userData.dead) return;
    wolf.userData.hp = 0;
    wolf.userData.dead = true;
    wolf.userData.phase = 'dead';
    wolf.userData.hurtTimer = 0;
    wolf.userData.critFlash = 0;
    wolf.userData.deathProgress = 0;
    wolf.userData.deathStartY = wolf.position.y;
    heartMat.color.setHex(0x2a0606);
    wolf.userData.onSound?.('wolfBite', 0);
    wolf.traverse((child) => { if (child.isMesh) child.userData.shotgunIgnore = true; });
  };

  const applyDamage = (amount, isWeakpoint = false) => {
    if (wolf.userData.dead || wolf.userData.phase === 'dormant') return false;
    wolf.userData.hp = Math.max(0, (wolf.userData.hp ?? WOLF_MAX_HP) - amount);
    wolf.userData.hurtTimer = Math.max(wolf.userData.hurtTimer ?? 0, isWeakpoint ? .35 : .15);
    wolf.userData.attackDelay = Math.max(wolf.userData.attackDelay ?? 0, isWeakpoint ? .34 : .12);
    if (isWeakpoint) {
      wolf.userData.critFlash = .25;
      heartMat.color.setHex(0xff2b22);
      wolf.userData.onSound?.('wolfBite', 0);
    } else {
      wolf.userData.onSound?.('wolfGrowl', 0);
    }
    if (wolf.userData.hp <= 0) killWolf();
    return true;
  };
  wolf.userData.takeDamage = applyDamage;

  wolf.traverse((child) => {
    if (child.isMesh) {
      const isWeak = weakParts.has(child);
      child.userData.isWeakpoint = isWeak;
      child.userData.onShot = () => applyDamage(isWeak ? WOLF_DAMAGE.pelletWeak : WOLF_DAMAGE.pelletBody, isWeak);
      child.userData.onAxeHit = (_hit, _dir, tool = 'axe') => {
        const dmg = tool === 'hammer'
          ? (isWeak ? WOLF_DAMAGE.hammerWeak : WOLF_DAMAGE.hammerBody)
          : tool === 'knife'
            ? (isWeak ? WOLF_DAMAGE.knifeWeak : WOLF_DAMAGE.knifeBody)
            : (isWeak ? WOLF_DAMAGE.axeWeak : WOLF_DAMAGE.axeBody);
        applyDamage(dmg, isWeak);
      };
      child.userData.onKnifeHit = () => applyDamage(isWeak ? WOLF_DAMAGE.knifeWeak : WOLF_DAMAGE.knifeBody, isWeak);
      child.userData.onHammerHit = () => applyDamage(isWeak ? WOLF_DAMAGE.hammerWeak : WOLF_DAMAGE.hammerBody, isWeak);
    }
  });

  parent.add(wolf);
  return wolf;
}

export function updateWolf(wolf, player, dt, angry = false, disguised = false) {
  const state = wolf.userData;
  if (state.dead || state.phase === 'dead') {
    if ((state.deathProgress ?? 1) < 1) {
      state.deathProgress = Math.min(1, (state.deathProgress ?? 0) + Math.max(0, dt) * 1.8);
      const p = state.deathProgress;
      const stagger = p < .35 ? Math.sin((p / .35) * Math.PI) : 0;
      const fallT = Math.max(0, (p - .25) / .75);
      const fallEase = fallT * fallT * (3 - 2 * fallT);
      wolf.rotation.x = -stagger * .34;
      wolf.rotation.z = fallEase * (Math.PI / 2);
      const startY = state.deathStartY ?? 0;
      const bounce = p > .82 ? Math.sin(((p - .82) / .18) * Math.PI) * .05 : 0;
      wolf.position.y = THREE.MathUtils.lerp(startY, .28, fallEase) + bounce;
      for (let i = 0; i < state.legs.length; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        state.legs[i].rotation.x = (i < 2 ? -.35 : .42) * fallEase - stagger * .25;
        state.legs[i].rotation.z = side * .28 * fallEase;
      }
    } else {
      state.respawnTimer = (state.respawnTimer ?? 0) + Math.max(0, dt);
      if (state.respawnTimer >= (angry ? 40 : 60)) {
        state.dead = false;
        state.hp = state.maxHp ?? WOLF_MAX_HP;
        state.hurtTimer = 0;
        state.critFlash = 0;
        state.skinned = false;
        state.respawnTimer = 0;
        state.phase = 'dormant';
        state.cooldown = 35;
        if (state.heartMat) state.heartMat.color.setHex(0x8f1212);
        wolf.scale.y = 1;
        wolf.rotation.set(0, 0, 0);
        for (const leg of state.legs) leg.rotation.set(0, 0, 0);
        wolf.visible = false;
        wolf.traverse((child) => { if (child.isMesh) child.userData.shotgunIgnore = false; });
      }
    }
    return;
  }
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
        state.onSound?.('wolfBite', Math.hypot(wolf.position.x - player.x, wolf.position.z - player.z));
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
      state.onSound?.('wolfBite', Math.hypot(wolf.position.x - player.x, wolf.position.z - player.z));
      return;
    }
    state.breachTimer -= dt;
    if (state.breachTimer <= 0) {
      state.breachTimer = 1.3;
      entry.breakBarricade?.();
      state.onSound?.('wolfGrowl', Math.hypot(wolf.position.x - player.x, wolf.position.z - player.z));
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

  state.hurtTimer = Math.max(0, (state.hurtTimer ?? 0) - dt);
  state.critFlash = Math.max(0, (state.critFlash ?? 0) - dt);
  if (state.heartMat) state.heartMat.color.setHex(state.critFlash > 0 ? 0xff2b22 : 0x8f1212);
  if (state.phase !== 'leaping') {
    wolf.rotation.x = state.hurtTimer > 0 ? -Math.sin(Math.min(1, state.hurtTimer / .35) * Math.PI) * .24 : 0;
  }

  if ((state.trappedTimer ?? 0) > 0) {
    state.walkTime += dt;
    for (let i = 0; i < state.legs.length; i++) {
      state.legs[i].rotation.x = Math.sin(state.walkTime * 22 + i) * .45;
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
    state.huntTimer -= dt * (disguised ? 2 : 1);
    if (state.huntTimer <= 0) {
      state.phase = 'dormant';
      state.cooldown = WOLF_COOLDOWN_SECONDS;
      wolf.visible = false;
      return;
    }
    const dx = player.x - wolf.position.x;
    const dz = player.z - wolf.position.z;
    const dist = Math.hypot(dx, dz);
    state.growlTimer = (state.growlTimer ?? 0) + dt;
    if (state.growlTimer >= 1.35) {
      state.growlTimer = 0;
      state.onSound?.('wolfGrowl', dist);
    }
    const minKeep = disguised ? 2.6 : .05;
    if (dist > minKeep) {
      const hurtSlow = (state.hurtTimer ?? 0) > 0 ? .3 : 1;
      const step = Math.min(dist - minKeep, dt * (angry ? 3.4 : 2.8) * hurtSlow);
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

export function wolfCanReachPlayer(wolf, player, disguised = false) {
  return !wolf.userData.dead && wolf.userData.phase === 'hunting' &&
    !(wolf.userData.trappedTimer > 0) &&
    Math.hypot(wolf.position.x - player.x, wolf.position.z - player.z) < (disguised ? .55 : 1.15) &&
    Math.abs(wolf.position.y - (player.y ?? 0)) < 1.8;
}
