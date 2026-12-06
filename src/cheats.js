import { WOOD_CAPACITY } from './survival.js';

// Menu de cheats isolado para testes rápidos; pode ser removido sem afetar o jogo.
export function setupCheats(ctx = {}) {
  const state = {
    open: false,
    flying: false,
    godMode: false,
    infiniteAmmo: false,
  };

  if (ctx.shotgun && typeof ctx.shotgun.fire === 'function') {
    const shotgun = ctx.shotgun;
    const origFire = shotgun.fire.bind(shotgun);
    let nextChamber = 0;
    shotgun.fire = () => {
      if (state.infiniteAmmo && shotgun.owned && !shotgun.reloading) {
        shotgun.cooldown = 0;
        shotgun.chambers = [true, true];
        const chamber = nextChamber;
        nextChamber = 1 - nextChamber;
        return { fired: true, chamber };
      }
      return origFire();
    };
  }

  const giveAllItems = () => {
    const {
      shotgun, shotgunPickup, axe, axeMount, hammer, hammerPickup,
      book, bookPickup, inventory, weaponHud, setActiveWeapon,
    } = ctx;

    if (shotgun) {
      shotgun.owned = true;
      shotgun.chambers = [true, true];
      shotgun.reserve = 20;
      if (shotgunPickup) shotgunPickup.visible = false;
    }
    if (axe) {
      axe.owned = true;
      if (axeMount?.userData?.axeMesh) axeMount.userData.axeMesh.visible = false;
    }
    if (hammer) {
      hammer.owned = true;
      if (hammerPickup) hammerPickup.visible = false;
    }
    if (book) {
      book.owned = true;
      if (bookPickup) bookPickup.visible = false;
    }
    if (inventory) {
      inventory.knife = true;
      inventory.wood = WOOD_CAPACITY;
      inventory.wax = Math.max(inventory.wax ?? 0, 10);
      inventory.torches = Math.max(inventory.torches ?? 0, 5);
      inventory.candles = Math.max(inventory.candles ?? 0, 5);
      inventory.steel = Math.max(inventory.steel ?? 0, 10);
      inventory.iron = Math.max(inventory.iron ?? 0, 10);
      inventory.nails = Math.max(inventory.nails ?? 0, 20);
    }
    if (weaponHud) weaponHud.hidden = false;
    state.infiniteAmmo = true;
    syncUi();
    setActiveWeapon?.('shotgun');
  };

  const refillResources = () => {
    const { shotgun, inventory } = ctx;
    if (shotgun?.owned) {
      shotgun.chambers = [true, true];
      shotgun.reserve = 20;
    }
    if (inventory) {
      inventory.wood = WOOD_CAPACITY;
      inventory.wax = (inventory.wax ?? 0) + 5;
      inventory.torches = (inventory.torches ?? 0) + 3;
      inventory.candles = (inventory.candles ?? 0) + 3;
      inventory.steel = (inventory.steel ?? 0) + 5;
      inventory.iron = (inventory.iron ?? 0) + 5;
      inventory.nails = (inventory.nails ?? 0) + 10;
    }
  };

  const toggleFly = (value = !state.flying) => {
    state.flying = Boolean(value);
    if (ctx.player) {
      ctx.player.vx = 0;
      ctx.player.vy = 0;
      ctx.player.vz = 0;
      ctx.player.grounded = false;
    }
    syncUi();
    return state.flying;
  };

  const toggleGodMode = (value = !state.godMode) => {
    state.godMode = Boolean(value);
    syncUi();
    return state.godMode;
  };

  const toggleInfiniteAmmo = (value = !state.infiniteAmmo) => {
    state.infiniteAmmo = Boolean(value);
    syncUi();
    return state.infiniteAmmo;
  };

  const summonMonster = () => {
    const monster = ctx.getMonster?.();
    if (!monster) return false;
    monster.userData.dead = false;
    monster.userData.graceRemaining = 0;
    monster.visible = true;
    const p = ctx.player ?? { x: 0, z: 0 };
    monster.userData.hear?.({ x: p.x, z: p.z }, 'shot');
    return true;
  };

  const teleport = (x, y, z) => {
    if (!ctx.player) return;
    ctx.player.x = x;
    ctx.player.y = y;
    ctx.player.z = z;
    ctx.player.vx = 0;
    ctx.player.vy = 0;
    ctx.player.vz = 0;
  };

  const stepFly = (player, keys, dt) => {
    if (!state.flying || !player) return false;
    const forward = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
    const strafe = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    const vertical = (keys.has('Space') ? 1 : 0) - ((keys.has('KeyC') || keys.has('ControlLeft') || keys.has('ControlRight')) ? 1 : 0);
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 24 : 11;

    const pitch = player.pitch ?? 0;
    const yaw = player.yaw ?? 0;
    const cosPitch = Math.cos(pitch);
    const fx = -Math.sin(yaw) * cosPitch;
    const fy = Math.sin(pitch);
    const fz = -Math.cos(yaw) * cosPitch;
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);

    let dx = fx * forward + rx * strafe;
    let dy = fy * forward + vertical;
    let dz = fz * forward + rz * strafe;
    const len = Math.hypot(dx, dy, dz);
    if (len > 1e-6) {
      dx /= len; dy /= len; dz /= len;
      player.x += dx * speed * dt;
      player.y = Math.max(-1, player.y + dy * speed * dt);
      player.z += dz * speed * dt;
    }
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    player.grounded = false;
    return true;
  };

  let panel = null;
  let flyBtn = null;
  let godBtn = null;
  let ammoBtn = null;

  function syncUi() {
    if (!panel) return;
    panel.hidden = !state.open;
    panel.style.display = state.open ? 'flex' : 'none';
    if (flyBtn) flyBtn.textContent = `Voar (Noclip) [F3]: ${state.flying ? 'ON' : 'OFF'}`;
    if (godBtn) godBtn.textContent = `Invencível: ${state.godMode ? 'ON' : 'OFF'}`;
    if (ammoBtn) ammoBtn.textContent = `Tiro infinito / Sem cooldown: ${state.infiniteAmmo ? 'ON' : 'OFF'}`;
  }

  const toggleMenu = (force) => {
    state.open = typeof force === 'boolean' ? force : !state.open;
    if (state.open && typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    syncUi();
  };

  if (typeof document !== 'undefined' && document.body) {
    panel = document.createElement('div');
    panel.id = 'cheat-menu';
    panel.hidden = true;
    Object.assign(panel.style, {
      position: 'fixed',
      top: '16px',
      right: '16px',
      zIndex: '9999',
      width: '260px',
      padding: '12px',
      background: 'rgba(12, 16, 20, 0.92)',
      border: '1px solid #5c685e',
      color: '#e5eadf',
      fontFamily: 'monospace',
      fontSize: '12px',
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
    });

    const title = document.createElement('div');
    title.textContent = 'MENU DE CHEATS [F2]';
    title.style.fontWeight = 'bold';
    title.style.marginBottom = '4px';
    panel.appendChild(title);

    const addButton = (label, onClick) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      Object.assign(btn.style, {
        padding: '6px 8px',
        background: '#222a26',
        color: '#e5eadf',
        border: '1px solid #4d5a52',
        cursor: 'pointer',
        textAlign: 'left',
        fontFamily: 'monospace',
        fontSize: '12px',
      });
      btn.addEventListener('click', onClick);
      panel.appendChild(btn);
      return btn;
    };

    addButton('Pegar todos os itens + recursos', giveAllItems);
    addButton('Encher munição e materiais', refillResources);
    flyBtn = addButton('Voar (Noclip) [F3]: OFF', () => toggleFly());
    godBtn = addButton('Invencível: OFF', () => toggleGodMode());
    ammoBtn = addButton('Tiro infinito / Sem cooldown: OFF', () => toggleInfiniteAmmo());
    addButton('Chamar criatura agora', summonMonster);
    addButton('Ir para dentro da casa', () => teleport(0, 0, 2));
    addButton('Ir para fora da casa', () => teleport(2.9, 0, 6));
    addButton('Fechar [F2]', () => toggleMenu(false));

    document.body.appendChild(panel);
    syncUi();

    document.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      if (event.code === 'F2' || event.code === 'Backquote') {
        event.preventDefault();
        toggleMenu();
      } else if (event.code === 'F3') {
        event.preventDefault();
        toggleFly();
      }
    });
  }

  return {
    get open() { return state.open; },
    get flying() { return state.flying; },
    get godMode() { return state.godMode; },
    get infiniteAmmo() { return state.infiniteAmmo; },
    giveAllItems,
    refillResources,
    toggleFly,
    toggleGodMode,
    toggleInfiniteAmmo,
    summonMonster,
    teleport,
    stepFly,
    toggleMenu,
  };
}
