import * as THREE from 'three';

export class ShotgunEffects {
  constructor(scene, camera, options = {}) {
    this.scene = scene;
    this.camera = camera;
    this.impactLifetime = options.impactLifetime ?? 8;
    this.maxImpacts = options.maxImpacts ?? 54;
    this.onMoonShot = options.onMoonShot;
    this.ray = new THREE.Raycaster();
    this.ray.far = 65;
    this.impactGeometry = new THREE.PlaneGeometry(.048, .048);
    this.impactMaterial = new THREE.MeshBasicMaterial({ color: 0x090807, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    this.impacts = [];
    this.audio = null;
  }

  shoot() {
    this.camera.updateMatrixWorld(true);
    this.ray.camera = this.camera;
    const origin = this.camera.getWorldPosition(new THREE.Vector3());
    this.scene.getObjectByName('tree_monster')?.userData.hear?.(origin);
    const direction = this.camera.getWorldDirection(new THREE.Vector3());
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const targets = this.scene.children.filter((child) => child !== this.camera);
    const reacted = new Set();
    for (const target of targets) target.traverse((object) => {
      if (object.isInstancedMesh && object.count > 0) object.computeBoundingSphere();
    });
    for (let i = 0; i < 9; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = i === 0 ? 0 : (.22 + .78 * Math.sqrt(Math.random())) * .095;
      const pellet = direction.clone().addScaledVector(right, Math.cos(angle) * radius)
        .addScaledVector(up, Math.sin(angle) * radius).normalize();
      this.ray.set(origin, pellet);
      const hit = this.ray.intersectObjects(targets, true).find((item) =>
        !item.object.userData.shotgunIgnore && !item.object.userData.shotgunImpact &&
        item.object.visible && item.object.name !== 'moon_glow');
      if (!hit) continue;
      if (hit.object.name === 'moon') {
        if (!reacted.has(hit.object)) {
          reacted.add(hit.object);
          hit.object.userData.onShot?.(hit, pellet);
          this.sound('moon');
          this.onMoonShot?.();
        }
        continue;
      }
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
      mark.rotateZ(Math.random() * Math.PI * 2);
      mark.scale.setScalar(.8 + Math.random() * .45);
      this.impacts.push({ mesh: mark, parent: mark.parent, remaining: this.impactLifetime });
      if (this.impacts.length > this.maxImpacts) {
        const oldest = this.impacts.shift();
        oldest.parent?.remove(oldest.mesh);
      }
    }
    this.sound('shot');
  }

  sound(kind, volume = 1) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.audio ||= new AudioContext();
    if (this.audio.state === 'suspended') this.audio.resume().catch(() => {});
    if (kind === 'glass') {
      this.playGlassBreak();
      return;
    }
    if (kind === 'moon') {
      this.playMoonGrowl();
      return;
    }
    if (kind === 'howl') {
      this.playWolfHowl();
      return;
    }
    if (kind === 'treeStep' || kind === 'treeGrowl' || kind === 'wolfGrowl' || kind === 'wolfBite') {
      this.playMonsterSound(kind, volume);
      return;
    }
    const duration = kind === 'shot' ? .24 : kind === 'static' ? .14 : kind === 'wood' ? .16 : kind === 'metal' ? .15 : .07;
    const buffer = this.audio.createBuffer(1, Math.floor(this.audio.sampleRate * duration), this.audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (samples.length * (kind === 'static' ? .6 : .2)));
    const source = this.audio.createBufferSource();
    const filter = this.audio.createBiquadFilter();
    const gain = this.audio.createGain();
    source.buffer = buffer;
    filter.type = kind === 'metal' || kind === 'static' ? 'bandpass' : 'lowpass';
    filter.frequency.value = kind === 'shot' ? 1100 : kind === 'static' ? 2400 : kind === 'wood' ? 680 : kind === 'metal' ? 1900 : 2600;
    gain.gain.value = kind === 'shot' ? .6 : kind === 'static' ? .07 : kind === 'wood' ? .28 : kind === 'metal' ? .24 : .16;
    source.connect(filter).connect(gain).connect(this.audio.destination);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    source.start();
  }

  playMonsterSound(kind, volume = 1) {
    const ctx = this.audio;
    const vol = Math.max(0, Math.min(1, volume));
    if (vol <= .02) return;
    const duration = kind === 'treeStep' ? .28 : kind === 'wolfBite' ? .32 : .75;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / ctx.sampleRate;
      const env = Math.min(1, t * 14) * Math.exp(-t * (kind === 'treeStep' ? 9 : kind === 'wolfBite' ? 8 : 3.2));
      if (kind === 'treeStep') {
        const thud = Math.sin(Math.PI * 2 * (58 - t * 28) * t);
        const creak = Math.sin(Math.PI * 2 * (145 + Math.sin(t * 28) * 35) * t) * .35;
        samples[i] = (thud * .75 + creak + (Math.random() * 2 - 1) * .18) * env * .42 * vol;
      } else if (kind === 'treeGrowl') {
        const bass = Math.sin(Math.PI * 2 * (52 + Math.sin(t * 9) * 8) * t);
        const rasp = Math.sin(Math.PI * 2 * 104 * t) * .45 + (Math.random() * 2 - 1) * .35;
        samples[i] = (bass * .7 + rasp * .5) * env * .36 * vol;
      } else if (kind === 'wolfGrowl') {
        const snarl = Math.sin(Math.PI * 2 * (86 + Math.sin(t * 32) * 14) * t);
        const grit = (Math.random() * 2 - 1) * .55 * Math.abs(Math.sin(t * 24));
        samples[i] = (snarl * .55 + grit) * env * .35 * vol;
      } else {
        const snap = Math.sin(Math.PI * 2 * (170 - t * 220) * t);
        samples[i] = (snap * .55 + (Math.random() * 2 - 1) * .65) * env * .48 * vol;
      }
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = kind === 'treeStep' ? 420 : kind === 'treeGrowl' ? 520 : kind === 'wolfGrowl' ? 950 : 1800;
    source.connect(filter).connect(ctx.destination);
    source.onended = () => { source.disconnect(); filter.disconnect(); };
    source.start();
  }

  playWolfHowl() {
    const ctx = this.audio;
    const duration = 2.6;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    let phase = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / ctx.sampleRate;
      const env = Math.min(1, t * 2.5) * Math.min(1, (duration - t) * 1.4);
      const pitch = (t < .7 ? 240 + (t / .7) * 260 : 500 - ((t - .7) / (duration - .7)) * 270) + Math.sin(t * 26) * 12;
      phase += (Math.PI * 2 * pitch) / ctx.sampleRate;
      samples[i] = (Math.sin(phase) * .7 + Math.sin(phase * 2) * .22 + (Math.random() * 2 - 1) * .08) * env * .35;
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = 650;
    filter.Q.value = 1.4;
    source.connect(filter).connect(ctx.destination);
    source.onended = () => { source.disconnect(); filter.disconnect(); };
    source.start();
  }

  playMoonGrowl() {
    const ctx = this.audio;
    const duration = 1.5;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / ctx.sampleRate;
      const envelope = Math.min(1, t * 9) * Math.min(1, (duration - t) * 2);
      const pulse = Math.sin(t * 2 * Math.PI * 47 + 2 * Math.sin(t * 13));
      samples[i] = Math.tanh((pulse + .55 * Math.sin(t * 2 * Math.PI * 71) + (Math.random() * 2 - 1) * .65) * 2) * envelope;
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = 550;
    gain.gain.value = .35;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    source.start();
  }

  playGlassBreak() {
    const ctx = this.audio;
    const now = ctx.currentTime;

    // Estalo inicial agudo do vidro rompendo.
    const crackLen = Math.floor(ctx.sampleRate * .14);
    const crackBuf = ctx.createBuffer(1, crackLen, ctx.sampleRate);
    const crackData = crackBuf.getChannelData(0);
    for (let i = 0; i < crackLen; i++) crackData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (crackLen * .18));
    const crackSrc = ctx.createBufferSource();
    const crackFilter = ctx.createBiquadFilter();
    const crackGain = ctx.createGain();
    crackSrc.buffer = crackBuf;
    crackFilter.type = 'highpass';
    crackFilter.frequency.value = 2400;
    crackGain.gain.setValueAtTime(.46, now);
    crackGain.gain.exponentialRampToValueAtTime(.001, now + .14);
    crackSrc.connect(crackFilter).connect(crackGain).connect(ctx.destination);
    crackSrc.onended = () => { crackSrc.disconnect(); crackFilter.disconnect(); crackGain.disconnect(); };
    crackSrc.start(now);

    // Cascata de tilintares cristalinos dos cacos caindo.
    const freqs = [3120, 4480, 2740, 5310, 3890, 6120, 3420, 4870, 2950];
    for (let i = 0; i < freqs.length; i++) {
      const start = now + .025 + i * .045 + Math.random() * .025;
      const dur = .065 + Math.random() * .05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqs[i] * (.94 + Math.random() * .12), start);
      gain.gain.setValueAtTime(.15 - i * .009, start);
      gain.gain.exponentialRampToValueAtTime(.001, start + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(start);
      osc.stop(start + dur);
    }

    // Chiado seco de estilhaços no chão após o impacto.
    const tailLen = Math.floor(ctx.sampleRate * .38);
    const tailBuf = ctx.createBuffer(1, tailLen, ctx.sampleRate);
    const tailData = tailBuf.getChannelData(0);
    for (let i = 0; i < tailLen; i++) {
      tailData[i] = (Math.random() < .35 ? Math.random() * 2 - 1 : 0) * Math.exp(-i / (tailLen * .32));
    }
    const tailSrc = ctx.createBufferSource();
    const tailFilter = ctx.createBiquadFilter();
    const tailGain = ctx.createGain();
    tailSrc.buffer = tailBuf;
    tailFilter.type = 'bandpass';
    tailFilter.frequency.value = 4800;
    tailFilter.Q.value = 1.4;
    tailGain.gain.setValueAtTime(.25, now + .04);
    tailGain.gain.exponentialRampToValueAtTime(.001, now + .42);
    tailSrc.connect(tailFilter).connect(tailGain).connect(ctx.destination);
    tailSrc.onended = () => { tailSrc.disconnect(); tailFilter.disconnect(); tailGain.disconnect(); };
    tailSrc.start(now + .04);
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
