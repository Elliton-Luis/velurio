export function createDeathSequence() {
  return {
    active: false,
    finished: false,
    kind: null,
    t: 0,
    duration: 2.1,
    startCam: { x: 0, y: 1.6, z: 0 },
    startWolf: { x: 0, y: 0, z: 0 },
    startMonster: { x: 0, z: 0 },

    start(kind, player, wolf, monster) {
      if (this.active || this.finished) return;
      this.active = true;
      this.finished = false;
      this.kind = kind;
      this.t = 0;
      this.duration = kind === 'wolf' ? 2.1 : 2.3;
      this.startCam = { x: player.x, y: (player.y ?? 0) + 1.6, z: player.z };
      this.startWolf = { x: wolf.position.x, y: wolf.position.y, z: wolf.position.z };
      this.startMonster = { x: monster.position.x, z: monster.position.z };
    },

    step(dt, camera, wolf, monster) {
      if (!this.active) return false;
      this.t = Math.min(1, this.t + dt / this.duration);
      const t = this.t;

      if (this.kind === 'wolf') {
        const dx = this.startCam.x - this.startWolf.x;
        const dz = this.startCam.z - this.startWolf.z;
        const dist = Math.hypot(dx, dz) || 1;
        const nx = dx / dist, nz = dz / dist;
        const p = Math.min(1, t / .35);
        const targetDist = t > .66 ? .42 : .65;
        const curDist = dist + (targetDist - dist) * p;

        wolf.visible = true;
        wolf.position.x = this.startCam.x - nx * curDist;
        wolf.position.z = this.startCam.z - nz * curDist;
        wolf.rotation.y = Math.atan2(nx, nz);

        if (t <= .35) {
          wolf.position.y = Math.sin(p * Math.PI) * .95;
          wolf.rotation.x = -.25 * Math.sin(p * Math.PI);
        } else if (t > .66) {
          const bite = Math.abs(Math.sin((t - .66) * 28));
          wolf.position.y = (1 - bite) * .18;
          wolf.rotation.x = bite * .34;
        } else {
          wolf.position.y = 0;
          wolf.rotation.x = 0;
        }

        const fall = Math.max(0, Math.min(1, (t - .25) / .4));
        const shake = t > .66 ? Math.sin(t * 70) * .045 : 0;
        camera.position.set(this.startCam.x + shake, this.startCam.y - fall * 1.26, this.startCam.z + shake);
        camera.lookAt(wolf.position.x, .82, wolf.position.z);
        camera.rotation.z = fall * .78 + (t > .66 ? Math.cos(t * 60) * .06 : 0);
      } else {
        const dx = this.startCam.x - this.startMonster.x;
        const dz = this.startCam.z - this.startMonster.z;
        const dist = Math.hypot(dx, dz) || 1;
        const nx = dx / dist, nz = dz / dist;
        const impale = Math.min(1, t / .35);

        monster.visible = true;
        const mDist = dist + (.75 - dist) * impale;
        monster.position.set(this.startCam.x - nx * mDist, 0, this.startCam.z - nz * mDist);
        monster.rotation.y = Math.atan2(nx, nz);
        if (monster.userData.arms?.[0]) monster.userData.arms[0].rotation.x = -1.45 * impale;
        if (monster.userData.arms?.[1]) monster.userData.arms[1].rotation.x = -1.2 * impale;

        const lift = Math.max(0, Math.min(1, (t - .35) / .65));
        const camY = this.startCam.y + impale * .55 + lift * (3.13 - (this.startCam.y + .55));
        const pullDist = .75 - lift * .56;
        camera.position.set(monster.position.x + nx * pullDist, camY, monster.position.z + nz * pullDist);
        camera.lookAt(monster.position.x, 3.13, monster.position.z);
      }

      if (t >= 1) {
        this.active = false;
        this.finished = true;
        return true;
      }
      return false;
    },
  };
}
