import * as THREE from 'three';

export const GENERATOR_POS = { x: 5.75, z: 1.8 };

export function createGenerator(scene, woodMap = null, metalMap = null) {
  const group = new THREE.Group();
  group.position.set(GENERATOR_POS.x, 0, GENERATOR_POS.z);

  const metalMat = new THREE.MeshLambertMaterial({ color: 0x4b504e, map: metalMap, flatShading: true });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x2a2d2b, flatShading: true });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x6b533e, map: woodMap, flatShading: true });
  const indicatorMat = new THREE.MeshBasicMaterial({ color: 0x6be072 });
  const fireboxMat = new THREE.MeshBasicMaterial({ color: 0xff8432 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(.9, .78, .66), metalMat);
  body.position.y = .39;
  const hopper = new THREE.Mesh(new THREE.BoxGeometry(.42, .34, .46), woodMat);
  hopper.position.set(.12, .92, 0);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(.055, .07, .55, 6), darkMat);
  exhaust.position.set(-.24, 1.02, -.12);
  const cable = new THREE.Mesh(new THREE.BoxGeometry(.75, .04, .04), darkMat);
  cable.position.set(-.52, .12, 0);
  const indicator = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .03), indicatorMat);
  indicator.position.set(0, .62, .34);
  const firebox = new THREE.Mesh(new THREE.BoxGeometry(.26, .16, .04), fireboxMat);
  firebox.position.set(.12, .34, .34);
  const fireLight = new THREE.PointLight(0xff8432, 2.2, 4.8, 2);
  fireLight.position.set(.18, .48, .56);

  group.add(body, hopper, exhaust, cable, indicator, firebox, fireLight);
  scene.add(group);

  const collider = {
    minX: GENERATOR_POS.x - .48,
    maxX: GENERATOR_POS.x + .48,
    minY: 0,
    maxY: 1.25,
    minZ: GENERATOR_POS.z - .36,
    maxZ: GENERATOR_POS.z + .36,
  };

  return {
    group,
    indicator,
    firebox,
    fireLight,
    collider,
    fuel: 100,
    running: true,
    burnRate: .55,
    time: 0,
    addWood(inventory) {
      const hasKindling = (inventory.kindling ?? 0) > 0;
      const hasDark = (inventory.darkWood ?? 0) > 0;
      const hasNormal = (inventory.wood ?? 0) > 0;
      if ((!hasKindling && !hasDark && !hasNormal) || this.fuel > 97) return false;
      if (hasKindling) {
        inventory.kindling--;
        this.fuel = Math.min(100, this.fuel + 12);
      } else if (hasDark) {
        inventory.darkWood--;
        this.fuel = Math.min(300, this.fuel + 105);
      } else {
        inventory.wood--;
        this.fuel = Math.min(100, this.fuel + 35);
      }
      this.running = this.fuel > 0;
      this.indicator.material.color.setHex(this.running ? 0x6be072 : 0x522320);
      this.firebox.material.color.setHex(this.running ? 0xff8432 : 0x1c1410);
      this.fireLight.intensity = this.running ? 2.2 : 0;
      return true;
    },
    step(dt) {
      this.time += dt;
      if (this.fuel > 0) {
        this.fuel = Math.max(0, this.fuel - this.burnRate * dt);
      }
      this.running = this.fuel > 0;
      this.indicator.material.color.setHex(this.running ? 0x6be072 : 0x522320);
      this.firebox.material.color.setHex(this.running ? 0xff8432 : 0x1c1410);
      this.fireLight.intensity = this.running ? 2.0 + Math.sin(this.time * 14) * .25 : 0;
      return this.running;
    },
  };
}
