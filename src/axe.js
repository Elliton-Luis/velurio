export const AXE_MOUNT = { x: 4.84, y: 1.45, z: 1.45, reach: 2.1 };

export class Axe {
  constructor() {
    this.owned = false;
    this.mounted = true;
    this.swinging = false;
    this.swingProgress = 0;
    this.hitPending = false;
    this.cooldown = 0;
  }

  canInteractMount(player) {
    return Math.hypot(player.x - AXE_MOUNT.x, player.z - AXE_MOUNT.z) <= AXE_MOUNT.reach;
  }

  pickUp(player) {
    if (this.owned || !this.canInteractMount(player)) return false;
    this.owned = true;
    this.mounted = false;
    return true;
  }

  putDown(player) {
    if (!this.owned || !this.canInteractMount(player)) return false;
    this.owned = false;
    this.mounted = true;
    this.swinging = false;
    this.swingProgress = 0;
    this.hitPending = false;
    return true;
  }

  swing() {
    if (!this.owned || this.swinging || this.cooldown > 0) return false;
    this.swinging = true;
    this.swingProgress = 0;
    this.hitPending = true;
    this.cooldown = .42;
    return true;
  }

  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (!this.swinging) return { hitFrame: false };
    this.swingProgress = Math.min(1, this.swingProgress + dt * 3.6);
    let hitFrame = false;
    if (this.hitPending && this.swingProgress >= .38) {
      this.hitPending = false;
      hitFrame = true;
    }
    if (this.swingProgress >= 1) {
      this.swinging = false;
      this.swingProgress = 0;
    }
    return { hitFrame };
  }
}
