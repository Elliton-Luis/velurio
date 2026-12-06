import * as THREE from 'three';

export const MAX_BATTERIES = 2;

export function createFlashlightSystem(scene, camera, metalMap = null) {
  const metalMat = new THREE.MeshLambertMaterial({ color: 0x3b4044, map: metalMap, flatShading: true });
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xffe9b5 });
  const cellBodyMat = new THREE.MeshLambertMaterial({ color: 0x222629, flatShading: true });
  const cellCapMat = new THREE.MeshLambertMaterial({ color: 0xb87638, flatShading: true });

  const makeFlashlightMesh = () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.032, .028, .22, 8), metalMat);
    body.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(.044, .034, .06, 8), metalMat);
    head.rotation.x = Math.PI / 2;
    head.position.z = -.13;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.038, 8), lensMat);
    lens.rotation.y = Math.PI;
    lens.position.z = -.161;
    g.add(body, head, lens);
    return g;
  };

  const pickup = makeFlashlightMesh();
  pickup.name = 'flashlight_pickup';
  pickup.position.set(-2.15, .79, -3.35);
  pickup.rotation.y = .45;
  scene.add(pickup);

  const batterySpots = [
    { x: -.32, y: .79, z: -3.28, ry: .2 },
    { x: 4.18, y: .52, z: -2.85, ry: -.5 },
  ];
  const batteryPickups = batterySpots.map((spot, idx) => {
    const g = new THREE.Group();
    g.name = `battery_pickup_${idx + 1}`;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .075, 7), cellBodyMat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .022, 7), cellCapMat);
    cap.position.y = .045;
    const nub = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .012, 6), metalMat);
    nub.position.y = .06;
    g.add(body, cap, nub);
    g.position.set(spot.x, spot.y, spot.z);
    g.rotation.set(Math.PI / 2, spot.ry, 0);
    scene.add(g);
    return g;
  });

  const viewModel = makeFlashlightMesh();
  viewModel.position.set(-.28, -.24, -.42);
  viewModel.visible = false;
  camera.add(viewModel);

  const spotLight = new THREE.SpotLight(0xfff1d6, 0, 24, Math.PI / 4.8, .45, 1.2);
  spotLight.position.set(-.18, -.1, -.2);
  spotLight.target.position.set(0, -.05, -6);
  camera.add(spotLight);
  camera.add(spotLight.target);

  return {
    pickup,
    batteryPickups,
    viewModel,
    spotLight,
    owned: false,
    on: false,
    batteries: 0,
    batteryCharge: 100,
    batterySlot: 'none', // 'none' | 'flashlight' | 'radio'
    canPower(slot = null) {
      if (this.batteries < MAX_BATTERIES || this.batteryCharge <= 0) return false;
      return slot ? this.batterySlot === slot : true;
    },
    insertInto(slot) {
      if (this.batteries < MAX_BATTERIES || this.batteryCharge <= 0) return false;
      if (slot !== 'flashlight' && slot !== 'radio') return false;
      if (slot === 'radio') this.on = false;
      this.batterySlot = slot;
      this.syncVisuals();
      return true;
    },
    removeBatteries() {
      if (this.batterySlot === 'none') return false;
      this.batterySlot = 'none';
      this.on = false;
      this.syncVisuals();
      return true;
    },
    swapSlot(targetSlot) {
      if (this.batteries < MAX_BATTERIES || this.batteryCharge <= 0) return false;
      if (this.batterySlot === targetSlot) return this.removeBatteries();
      return this.insertInto(targetSlot);
    },
    collectFlashlight() {
      if (this.owned) return false;
      this.owned = true;
      this.pickup.visible = false;
      return true;
    },
    collectBattery(mesh) {
      const idx = this.batteryPickups.findIndex((b) => b === mesh || b.getObjectById(mesh?.id));
      if (idx < 0 || !this.batteryPickups[idx].visible || this.batteries >= MAX_BATTERIES) return false;
      this.batteryPickups[idx].visible = false;
      this.batteries++;
      return true;
    },
    toggle() {
      if (!this.owned) return false;
      if (this.on) {
        this.on = false;
        this.syncVisuals();
        return true;
      }
      if (this.batterySlot === 'none' && this.canPower()) this.batterySlot = 'flashlight';
      if (!this.canPower('flashlight')) return false;
      this.on = true;
      this.syncVisuals();
      return true;
    },
    syncVisuals() {
      this.spotLight.intensity = this.on ? 8.5 : 0;
      this.viewModel.visible = this.on;
    },
    step(dt, radioActive = false) {
      if (this.batteries >= MAX_BATTERIES && this.batteryCharge > 0) {
        const drain = (this.on && this.batterySlot === 'flashlight' ? 1.1 : 0) +
          (radioActive && this.batterySlot === 'radio' ? 1.4 : 0);
        if (drain > 0) {
          this.batteryCharge = Math.max(0, this.batteryCharge - drain * dt);
        }
      }
      if (this.batteryCharge <= 0 || this.batteries < MAX_BATTERIES || this.batterySlot !== 'flashlight') {
        this.on = false;
      }
      this.syncVisuals();
      return this.canPower();
    },
  };
}
