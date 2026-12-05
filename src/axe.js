export const AXE_MOUNT = { x: 4.84, y: 1.45, z: 1.45, reach: 1.45, minDot: .85 };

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
    if (!player) return false;
    const dist = Math.hypot(player.x - AXE_MOUNT.x, player.z - AXE_MOUNT.z);
    if (dist > AXE_MOUNT.reach) return false;
    if (player.yaw === undefined) return true;
    const pitch = player.pitch ?? 0;
    const cosP = Math.cos(pitch);
    const vx = -Math.sin(player.yaw) * cosP;
    const vy = Math.sin(pitch);
    const vz = -Math.cos(player.yaw) * cosP;
    const dx = AXE_MOUNT.x - player.x;
    const dy = AXE_MOUNT.y - ((player.y ?? 0) + (player.eyeHeight ?? 1.6));
    const dz = AXE_MOUNT.z - player.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    return (vx * dx + vy * dy + vz * dz) / len >= AXE_MOUNT.minDot;
  }

  pickUp(player) {
    if (this.owned || !this.canInteractMount(player)) return false;
    this.owned = true;
    this.mounted = false;
    return true;
  }

  putDown(player) {
    if (!this.owned || this.swinging || !this.canInteractMount(player)) return false;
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
