export const SHOTGUN = { x: -1.8, y: 1.48, z: 3.84, pickupRange: 1.85, capacity: 2, totalAmmo: 20, reloadTime: 2.7, fireInterval: .38 };

export class Shotgun {
  constructor() {
    this.owned = false;
    this.chambers = [false, false];
    this.reserve = 0;
    this.collected = 0;
    this.cooldown = 0;
    this.reloadElapsed = null;
    this.reloadInserted = 0;
    this.reloadNeeded = 0;
    this.reloadTargets = [];
  }

  get loaded() { return this.chambers.filter(Boolean).length; }
  get reloading() { return this.reloadElapsed !== null; }
  get reloadProgress() { return this.reloading ? Math.min(1, this.reloadElapsed / SHOTGUN.reloadTime) : 0; }

  canPickUp(player) {
    return !this.owned && Math.hypot(player.x - SHOTGUN.x, player.z - SHOTGUN.z) <= SHOTGUN.pickupRange;
  }

  pickUp(player) {
    if (!this.canPickUp(player)) return false;
    this.owned = true;
    return true;
  }

  collectShell() {
    if (this.collected >= SHOTGUN.totalAmmo) return false;
    this.collected++;
    this.reserve++;
    return true;
  }

  fire() {
    if (!this.owned || this.reloading || this.cooldown > 0) return { fired: false };
    const chamber = this.chambers.indexOf(true);
    if (chamber < 0) return { fired: false, empty: true };
    this.chambers[chamber] = false;
    this.cooldown = SHOTGUN.fireInterval;
    return { fired: true, chamber };
  }

  startReload() {
    if (!this.owned || this.reloading || this.loaded === SHOTGUN.capacity || this.reserve <= 0) return false;
    this.reloadElapsed = 0;
    this.reloadInserted = 0;
    this.reloadNeeded = Math.min(SHOTGUN.capacity - this.loaded, this.reserve);
    this.reloadTargets = this.chambers.map((loaded, index) => loaded ? -1 : index).filter((index) => index >= 0).slice(0, this.reloadNeeded);
    return true;
  }

  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (!this.reloading) return;
    this.reloadElapsed += dt;
    const progress = this.reloadProgress;
    while (this.reloadInserted < this.reloadNeeded && progress >= (this.reloadInserted === 0 ? .48 : .7)) {
      const chamber = this.reloadTargets[this.reloadInserted];
      if (chamber >= 0 && this.reserve > 0) {
        this.chambers[chamber] = true;
        this.reserve--;
      }
      this.reloadInserted++;
    }
    if (this.reloadElapsed >= SHOTGUN.reloadTime) this.reloadElapsed = null;
  }
}
