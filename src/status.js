export function createPlayerStatus() {
  const state = {
    stamina: 100,
    exhausted: false,
    fear: 0,
    elapsed: 0,
  };

  const step = (dt, { sprinting = false, moving = false, inLight = true, monsterDistance = Infinity } = {}) => {
    state.elapsed += dt;
    if (sprinting && moving && !state.exhausted) {
      state.stamina = Math.max(0, state.stamina - 26 * dt);
      if (state.stamina <= 0) state.exhausted = true;
    } else {
      state.stamina = Math.min(100, state.stamina + (moving ? 12 : 20) * dt);
      if (state.exhausted && state.stamina >= 25) state.exhausted = false;
    }

    let fearDelta = 0;
    if (!inLight) fearDelta += 5.5;
    if (monsterDistance < 14) fearDelta += 12 * (1 - monsterDistance / 14);
    if (inLight && monsterDistance >= 14) fearDelta -= 9;
    state.fear = Math.max(0, Math.min(100, state.fear + fearDelta * dt));

    const tremorStrength = state.fear > 45 ? ((state.fear - 45) / 55) * .009 : 0;
    const tremorX = tremorStrength * Math.sin(state.elapsed * 19);
    const tremorY = tremorStrength * Math.cos(state.elapsed * 23);

    return {
      canSprint: !state.exhausted && state.stamina > 0,
      tremorX,
      tremorY,
    };
  };

  const rest = () => {
    state.stamina = 100;
    state.exhausted = false;
    state.fear = Math.max(0, state.fear - 60);
  };

  return {
    get stamina() { return state.stamina; },
    get exhausted() { return state.exhausted; },
    get fear() { return state.fear; },
    step,
    rest,
  };
}

export function createStatusOverlay() {
  if (typeof document === 'undefined') return { sync() {} };

  const vignette = document.createElement('div');
  vignette.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:12;opacity:0;transition:opacity 250ms ease;background:radial-gradient(circle,transparent 52%,rgba(12,4,4,.85) 100%);';

  const barWrap = document.createElement('div');
  barWrap.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);width:150px;height:4px;background:rgba(15,12,10,.65);border:1px solid rgba(110,95,75,.4);pointer-events:none;z-index:13;opacity:0;transition:opacity 220ms ease;';
  const barFill = document.createElement('div');
  barFill.style.cssText = 'width:100%;height:100%;background:#c9bc9c;transition:width 80ms linear;';
  barWrap.appendChild(barFill);

  document.body.append(vignette, barWrap);

  return {
    sync(status) {
      if (!status) return;
      const showBar = status.stamina < 96;
      barWrap.style.opacity = showBar ? '1' : '0';
      barFill.style.width = `${Math.max(0, Math.min(100, status.stamina))}%`;
      barFill.style.background = status.exhausted ? '#9e4338' : '#c9bc9c';

      const fearOpacity = status.fear > 40 ? Math.min(.85, (status.fear - 40) / 60) : 0;
      vignette.style.opacity = `${fearOpacity}`;
    },
  };
}
