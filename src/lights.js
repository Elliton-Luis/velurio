import * as THREE from 'three';

export const TORCH_COST = 1;
export const CANDLE_COST = 1;
export const TORCH_DURATION = 90;
export const CANDLE_DURATION = 240;

export function craftTorch(inventory) {
  if (!inventory || (inventory.wood ?? 0) < TORCH_COST) return false;
  inventory.wood -= TORCH_COST;
  inventory.torches = (inventory.torches ?? 0) + 1;
  return true;
}

export function craftCandle(inventory) {
  if (!inventory || (inventory.wax ?? 0) < CANDLE_COST) return false;
  inventory.wax -= CANDLE_COST;
  inventory.candles = (inventory.candles ?? 0) + 1;
  return true;
}

function buildTorchMesh(texture) {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x6f5338, map: texture, flatShading: true });
  const charMat = new THREE.MeshLambertMaterial({ color: 0x2a1f18, flatShading: true });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa63d });

  const stick = new THREE.Mesh(new THREE.CylinderGeometry(.032, .024, .88, 6), woodMat);
  stick.position.y = .44;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(.048, .036, .14, 6), charMat);
  head.position.y = .88;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.045, .14, 5), flameMat);
  flame.position.y = 1.0;

  for (const part of [stick, head, flame]) part.userData.shotgunIgnore = true;
  group.add(stick, head, flame);
  return { group, flame };
}

function buildCandleMesh() {
  const group = new THREE.Group();
  const waxMat = new THREE.MeshLambertMaterial({ color: 0xe6dcc0, flatShading: true });
  const wickMat = new THREE.MeshBasicMaterial({ color: 0x1b1714 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffcf6e });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(.038, .044, .18, 7), waxMat);
  body.position.y = .09;
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .03, 5), wickMat);
  wick.position.y = .195;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.022, .075, 5), flameMat);
  flame.position.y = .235;

  for (const part of [body, wick, flame]) part.userData.shotgunIgnore = true;
  group.add(body, wick, flame);
  return { group, flame };
}

export function createLightSourceSystem(scene, texture = null, { maxLights = 12 } = {}) {
  const items = [];
  let elapsed = 0;

  const placeItem = (kind, player, inventory) => {
    if (!player || !inventory) return null;
    if (kind === 'torch') {
      if ((inventory.torches ?? 0) > 0) inventory.torches--;
      else if ((inventory.wood ?? 0) >= TORCH_COST) inventory.wood -= TORCH_COST;
      else return null;
    } else {
      if ((inventory.candles ?? 0) > 0) inventory.candles--;
      else if ((inventory.wax ?? 0) >= CANDLE_COST) inventory.wax -= CANDLE_COST;
      else return null;
    }

    const yaw = player.yaw ?? 0;
    const dist = kind === 'torch' ? 1.0 : .9;
    let x = player.x - Math.sin(yaw) * dist;
    let z = player.z - Math.cos(yaw) * dist;
    if (Math.abs(player.x) < 4.9 && Math.abs(player.z) < 3.9) {
      x = Math.max(-4.55, Math.min(4.55, x));
      z = Math.max(-3.55, Math.min(3.55, z));
    }

    const { group, flame } = kind === 'torch' ? buildTorchMesh(texture) : buildCandleMesh();
    group.position.set(x, 0, z);

    const baseIntensity = kind === 'torch' ? 5.5 : 3.2;
    const light = new THREE.PointLight(kind === 'torch' ? 0xff9b3d : 0xffc978, baseIntensity, kind === 'torch' ? 9 : 6);
    light.position.y = kind === 'torch' ? 1.05 : .28;
    group.add(light);
    scene.add(group);

    const maxDuration = kind === 'torch' ? TORCH_DURATION : CANDLE_DURATION;
    const entry = {
      kind,
      x,
      z,
      group,
      flame,
      light,
      baseIntensity,
      remaining: maxDuration,
      maxDuration,
      lit: true,
      windExposure: 0,
      phase: items.length * 1.37,
    };
    items.push(entry);

    // Mantém o limite de luzes dinâmicas ativas para preservar desempenho.
    const activeLights = items.filter((it) => it.light);
    if (activeLights.length > maxLights) {
      const oldest = activeLights[0];
      oldest.group.remove(oldest.light);
      oldest.light = null;
    }
    return entry;
  };

  const relight = (item) => {
    if (!item || item.lit || item.remaining <= 0) return false;
    item.lit = true;
    item.windExposure = 0;
    item.flame.visible = true;
    if (item.light) item.light.intensity = item.baseIntensity;
    return true;
  };

  const step = (dt, openWindows = []) => {
    elapsed += dt;
    let extinguishedByWind = false;
    for (const item of items) {
      if (!item.lit) continue;
      if (item.kind === 'candle' && openWindows.length > 0) {
        const nearDraft = openWindows.some((w) => Math.hypot(item.x - w.x, item.z - w.z) <= 3.6);
        if (nearDraft) {
          item.windExposure = (item.windExposure ?? 0) + dt;
          if (item.windExposure >= 3.5) {
            item.lit = false;
            item.windExposure = 0;
            item.flame.visible = false;
            if (item.light) item.light.intensity = 0;
            extinguishedByWind = true;
            continue;
          }
        } else {
          item.windExposure = Math.max(0, (item.windExposure ?? 0) - dt);
        }
      }
      item.remaining = Math.max(0, item.remaining - dt);
      if (item.remaining <= 0) {
        item.lit = false;
        item.flame.visible = false;
        if (item.light) item.light.intensity = 0;
        continue;
      }
      const fade = Math.min(1, item.remaining / (item.maxDuration * .15));
      const wave = 1 + Math.sin(elapsed * 9 + item.phase) * .08 + Math.sin(elapsed * 15 + item.phase) * .04;
      item.flame.scale.set(1, wave * (.45 + .55 * fade), 1);
      if (item.light) item.light.intensity = item.baseIntensity * wave * fade;
    }
    return extinguishedByWind;
  };

  const hasLightNear = (x, z, radius = 6.5) => items.some(
    (item) => item.lit && Math.hypot(item.x - x, item.z - z) <= radius,
  );

  return {
    items,
    placeTorch: (player, inventory) => placeItem('torch', player, inventory),
    placeCandle: (player, inventory) => placeItem('candle', player, inventory),
    relight,
    hasLightNear,
    step,
  };
}
