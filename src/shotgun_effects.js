import * as THREE from 'three';

export class ShotgunEffects {
  constructor(scene, camera, options = {}) {
    this.scene = scene;
    this.camera = camera;
    this.impactLifetime = options.impactLifetime ?? 8;
    this.maxImpacts = options.maxImpacts ?? 54;
    this.ray = new THREE.Raycaster();
    this.ray.far = 65;
    this.impactGeometry = new THREE.PlaneGeometry(.09, .09);
    this.impactMaterial = new THREE.MeshBasicMaterial({ color: 0x25231f, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    this.impacts = [];
    this.audio = null;
  }

  shoot() {
    this.camera.updateMatrixWorld(true);
    this.ray.camera = this.camera;
    const origin = this.camera.getWorldPosition(new THREE.Vector3());
    const direction = this.camera.getWorldDirection(new THREE.Vector3());
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const targets = this.scene.children.filter((child) => child !== this.camera);
    for (const target of targets) target.traverse((object) => {
      if (object.isInstancedMesh && object.count > 0) object.computeBoundingSphere();
    });
    for (let i = 0; i < 9; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = i === 0 ? 0 : Math.sqrt(Math.random()) * .035;
      const pellet = direction.clone().addScaledVector(right, Math.cos(angle) * radius)
        .addScaledVector(up, Math.sin(angle) * radius).normalize();
      this.ray.set(origin, pellet);
      const hit = this.ray.intersectObjects(targets, true).find((item) =>
        !item.object.userData.shotgunIgnore && !item.object.userData.shotgunImpact &&
        item.object.visible && item.object.name !== 'moon' && item.object.name !== 'moon_glow');
      if (!hit) continue;
      hit.object.userData.onShot?.(hit, pellet);
      if (hit.object.userData.shotgunIgnore || hit.object.userData.skipDefaultImpact) continue;
      const mark = new THREE.Mesh(this.impactGeometry, this.impactMaterial);
      mark.userData.shotgunImpact = true;
      const normal = hit.face?.normal.clone().transformDirection(hit.object.matrixWorld) || pellet.clone().negate();
      const worldPos = hit.point.clone().addScaledVector(normal, .006);
      const worldTarget = worldPos.clone().add(normal);
      if (hit.object.userData.attachImpact) {
        hit.object.worldToLocal(worldPos);
        hit.object.worldToLocal(worldTarget);
        mark.position.copy(worldPos);
        mark.lookAt(worldTarget);
        hit.object.add(mark);
      } else {
        mark.position.copy(worldPos);
        mark.lookAt(worldTarget);
        this.scene.add(mark);
      }
      this.impacts.push({ mesh: mark, parent: mark.parent, remaining: this.impactLifetime });
      if (this.impacts.length > this.maxImpacts) {
        const oldest = this.impacts.shift();
        oldest.parent?.remove(oldest.mesh);
      }
    }
    this.sound('shot');
  }

  sound(kind) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.audio ||= new AudioContext();
    if (this.audio.state === 'suspended') this.audio.resume().catch(() => {});
    const duration = kind === 'shot' ? .24 : kind === 'glass' ? .18 : kind === 'wood' ? .16 : kind === 'metal' ? .15 : .07;
    const buffer = this.audio.createBuffer(1, Math.floor(this.audio.sampleRate * duration), this.audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (samples.length * .2));
    const source = this.audio.createBufferSource();
    const filter = this.audio.createBiquadFilter();
    const gain = this.audio.createGain();
    source.buffer = buffer;
    filter.type = kind === 'glass' ? 'highpass' : kind === 'metal' ? 'bandpass' : 'lowpass';
    filter.frequency.value = kind === 'shot' ? 1100 : kind === 'glass' ? 3200 : kind === 'wood' ? 680 : kind === 'metal' ? 1900 : 2600;
    gain.gain.value = kind === 'shot' ? .6 : kind === 'glass' ? .22 : kind === 'wood' ? .28 : kind === 'metal' ? .24 : .16;
    source.connect(filter).connect(gain).connect(this.audio.destination);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    source.start();
  }

  update(dt) {
    if (!Number.isFinite(this.impactLifetime)) return;
    for (let i = this.impacts.length - 1; i >= 0; i--) {
      this.impacts[i].remaining -= dt;
      if (this.impacts[i].remaining <= 0) {
        const expired = this.impacts.splice(i, 1)[0];
        expired.parent?.remove(expired.mesh);
      }
    }
  }
}
