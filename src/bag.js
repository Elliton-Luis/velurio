import * as THREE from 'three';
import { totalWood } from './survival.js';

export class RusticBag {
  constructor() {
    this.open = false;
    this.selectedIndex = 0;
  }

  toggle(force) {
    this.open = typeof force === 'boolean' ? force : !this.open;
    if (this.open) this.selectedIndex = 0;
    return this.open;
  }

  moveSelection(delta, count) {
    if (!count || count <= 0) {
      this.selectedIndex = 0;
      return 0;
    }
    const clamped = Math.max(0, Math.min(count - 1, this.selectedIndex));
    this.selectedIndex = (clamped + delta + count * 4) % count;
    return this.selectedIndex;
  }
}

export function createBagModel(fabricMap = null, leatherMap = null) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x543e29, map: fabricMap, flatShading: true });
  const leatherMat = new THREE.MeshLambertMaterial({ color: 0x342316, map: leatherMap, flatShading: true });
  const pocketMat = new THREE.MeshLambertMaterial({ color: 0x422d1c, map: leatherMap, flatShading: true });
  const cordMat = new THREE.MeshLambertMaterial({ color: 0xa38b63, flatShading: true });
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xa88a4a, flatShading: true });
  const innerUpperMat = new THREE.MeshLambertMaterial({ color: 0x2b1e14, map: fabricMap, flatShading: true, side: THREE.BackSide });
  const innerDeepMat = new THREE.MeshLambertMaterial({ color: 0x110b07, flatShading: true, side: THREE.BackSide });
  const interiorMat = new THREE.MeshBasicMaterial({ color: 0x050302 });

  // Corpo bojo em dois segmentos para marcar o aperto do cordão e dar volume 3D.
  const lowerBody = new THREE.Mesh(new THREE.CylinderGeometry(.27, .23, .22, 7), bodyMat);
  lowerBody.scale.set(1.18, 1, .92);
  lowerBody.position.y = -.11;

  const upperBody = new THREE.Mesh(new THREE.CylinderGeometry(.215, .27, .14, 7), bodyMat);
  upperBody.scale.set(1.18, 1, .92);
  upperBody.position.y = .07;

  // Fundo reforçado em couro com espessura visível.
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.245, .215, .07, 7), leatherMat);
  base.scale.set(1.18, 1, .92);
  base.position.y = -.24;

  // Borda franzida superior e cavidade profunda em dois níveis sombreados.
  const collarMat = new THREE.MeshLambertMaterial({ color: 0x3b2819, map: leatherMap, flatShading: true, side: THREE.DoubleSide });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.245, .215, .075, 7, 1, true), collarMat);
  collar.scale.set(1.22, 1, .94);
  collar.position.y = .17;

  const innerUpper = new THREE.Mesh(new THREE.CylinderGeometry(.21, .17, .16, 7, 1, true), innerUpperMat);
  innerUpper.scale.set(1.16, 1, .88);
  innerUpper.position.y = .09;

  const innerDeep = new THREE.Mesh(new THREE.CylinderGeometry(.17, .11, .20, 7, 1, true), innerDeepMat);
  innerDeep.scale.set(1.14, 1, .86);
  innerDeep.position.y = -.08;

  const mouthFloor = new THREE.Mesh(new THREE.CircleGeometry(.115, 7), interiorMat);
  mouthFloor.rotation.x = -Math.PI / 2;
  mouthFloor.scale.set(1.14, .86, 1);
  mouthFloor.position.y = -.175;

  // Cordão franzido e bolso frontal 3D com aba e fivela.
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .024, 7), cordMat);
  cord.scale.set(1.2, 1, .93);
  cord.position.y = .13;

  const frontPocket = new THREE.Mesh(new THREE.BoxGeometry(.18, .15, .06), pocketMat);
  frontPocket.position.set(0, -.06, .235);
  const pocketFlap = new THREE.Mesh(new THREE.BoxGeometry(.19, .05, .07), leatherMat);
  pocketFlap.position.set(0, .025, .238);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(.05, .045, .022), brassMat);
  buckle.position.set(0, -.005, .275);

  // Reforços laterais e alça de couro em relevo.
  for (const side of [-1, 1]) {
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(.05, .22, .11), leatherMat);
    gusset.position.set(side * .28, -.05, 0);
    gusset.rotation.z = side * -.12;
    group.add(gusset);
  }
  const strap = new THREE.Mesh(new THREE.BoxGeometry(.045, .30, .06), leatherMat);
  strap.position.set(-.30, .03, -.02);
  strap.rotation.z = .24;

  // Aba principal dobrável na parte traseira da boca.
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, .19, -.18);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(.34, .028, .24), leatherMat);
  flap.position.set(0, 0, .12);
  flapPivot.add(flap);

  group.add(lowerBody, upperBody, base, collar, innerUpper, innerDeep, mouthFloor, cord, frontPocket, pocketFlap, buckle, strap, flapPivot);
  group.userData.flapPivot = flapPivot;
  group.userData.collar = collar;
  return group;
}

export function updateBagModel(model, openProgress) {
  if (!model) return;
  const t = Math.max(0, Math.min(1, openProgress));
  model.visible = t > 0.01;
  if (!model.visible) return;
  const ease = 1 - Math.pow(1 - t, 3);
  // Sai do lado esquerdo inferior e inclina o topo (+Y) na direção da câmera (+Z) para mostrar a boca aberta.
  model.position.set(
    THREE.MathUtils.lerp(-.44, 0, ease),
    THREE.MathUtils.lerp(-.58, -.22, ease),
    THREE.MathUtils.lerp(-.38, -.52, ease),
  );
  model.rotation.set(
    THREE.MathUtils.lerp(-.25, .86, ease),
    THREE.MathUtils.lerp(.55, .14, ease),
    THREE.MathUtils.lerp(-.28, -.04, ease),
  );
  if (model.userData.flapPivot) {
    model.userData.flapPivot.rotation.x = THREE.MathUtils.lerp(0, -1.65, ease);
  }
}

const ICONS = {
  wood: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="3" y="8" width="22" height="5" fill="#9c7b54" stroke="#16110c" stroke-width="1.5"/><rect x="5" y="15" width="19" height="5" fill="#826441" stroke="#16110c" stroke-width="1.5"/></svg>`,
  wax: `<svg viewBox="0 0 28 28" width="26" height="26"><path d="M8 19 L9 10 L14 8 L20 11 L21 19 Z" fill="#d8c896" stroke="#16110c" stroke-width="1.5"/><circle cx="13" cy="14" r="1.5" fill="#b49d62"/></svg>`,
  torch: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="12" y="11" width="4" height="14" fill="#6f5338" stroke="#16110c" stroke-width="1.5"/><polygon points="14,3 18,11 10,11" fill="#e89438" stroke="#16110c" stroke-width="1.2"/></svg>`,
  candle: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="10" y="11" width="8" height="13" fill="#dfd5b8" stroke="#16110c" stroke-width="1.5"/><polygon points="14,4 16.5,10 11.5,10" fill="#f3c55c" stroke="#16110c" stroke-width="1.1"/></svg>`,
  steel: `<svg viewBox="0 0 28 28" width="26" height="26"><polygon points="6,18 9,10 21,10 23,18" fill="#8d9699" stroke="#16110c" stroke-width="1.5"/></svg>`,
  iron: `<svg viewBox="0 0 28 28" width="26" height="26"><polygon points="5,19 8,11 20,11 23,19" fill="#5e6569" stroke="#16110c" stroke-width="1.5"/></svg>`,
  nails: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="9" y1="8" x2="9" y2="21" stroke="#aeb4b8" stroke-width="2.5"/><line x1="6" y1="8" x2="12" y2="8" stroke="#aeb4b8" stroke-width="2.5"/><line x1="17" y1="8" x2="17" y2="21" stroke="#aeb4b8" stroke-width="2.5"/><line x1="14" y1="8" x2="20" y2="8" stroke="#aeb4b8" stroke-width="2.5"/></svg>`,
  kindling: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="5" y="13" width="18" height="3.5" rx="1" fill="#8b6b4b" transform="rotate(-18 14 14)"/><rect x="6" y="16" width="16" height="3" rx="1" fill="#6b5035" transform="rotate(14 14 17)"/></svg>`,
  wolfPelt: `<svg viewBox="0 0 28 28" width="26" height="26"><path d="M6 19 L9 7 L14 10 L19 7 L22 19 L14 23 Z" fill="#2c3036" stroke="#141619" stroke-width="1.4"/><circle cx="11.5" cy="13.5" r="1.2" fill="#e03a26"/><circle cx="16.5" cy="13.5" r="1.2" fill="#e03a26"/></svg>`,
  flashlight: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="4" y="11" width="12" height="6" rx="1" fill="#464d52"/><polygon points="16,10 22,8 22,20 16,18" fill="#677077"/><line x1="23" y1="10" x2="26" y2="8" stroke="#ffe599" stroke-width="1.5"/><line x1="23" y1="14" x2="27" y2="14" stroke="#ffe599" stroke-width="1.5"/><line x1="23" y1="18" x2="26" y2="20" stroke="#ffe599" stroke-width="1.5"/></svg>`,
  battery: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="8" y="8" width="12" height="15" rx="1.5" fill="#25282c" stroke="#9ea4a8" stroke-width="1.2"/><rect x="11" y="5" width="6" height="3" fill="#c77b36"/><rect x="8" y="8" width="12" height="4" fill="#c77b36"/></svg>`,
  bearTrap: `<svg viewBox="0 0 28 28" width="26" height="26"><ellipse cx="14" cy="17" rx="9" ry="5" fill="none" stroke="#6f787d" stroke-width="2.2"/><polygon points="7,15 9,10 11,15" fill="#b4bcc0"/><polygon points="12,15 14,10 16,15" fill="#b4bcc0"/><polygon points="17,15 19,10 21,15" fill="#b4bcc0"/></svg>`,
  tinAlarm: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="4" y1="8" x2="24" y2="8" stroke="#9ea6aa" stroke-width="1.6"/><rect x="6" y="10" width="5" height="9" rx="1" fill="#8b9498"/><rect x="12" y="11" width="5" height="9" rx="1" fill="#a2abaf"/><rect x="18" y="10" width="5" height="9" rx="1" fill="#8b9498"/></svg>`,
  ammo: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="9" y="7" width="4" height="14" fill="#a43d32" stroke="#16110c" stroke-width="1.2"/><rect x="15" y="7" width="4" height="14" fill="#a43d32" stroke="#16110c" stroke-width="1.2"/><rect x="9" y="18" width="4" height="3" fill="#d1aa55"/><rect x="15" y="18" width="4" height="3" fill="#d1aa55"/></svg>`,
  shotgun: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="3" y="12" width="17" height="3.5" fill="#63686b" stroke="#16110c" stroke-width="1.2"/><polygon points="18,13 25,15 24,19 16,15.5" fill="#7a5738" stroke="#16110c" stroke-width="1.2"/></svg>`,
  axe: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="7" y1="22" x2="20" y2="8" stroke="#6f5034" stroke-width="3.2"/><polygon points="15,6 23,8 21,15 15,12" fill="#8d9599" stroke="#16110c" stroke-width="1.3"/></svg>`,
  hammer: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="8" y1="22" x2="18" y2="10" stroke="#6f5034" stroke-width="3.2"/><rect x="13" y="5" width="11" height="6" transform="rotate(35 18 8)" fill="#5c6266" stroke="#16110c" stroke-width="1.3"/></svg>`,
  knife: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="6" y1="22" x2="13" y2="15" stroke="#5b3e26" stroke-width="3.5"/><polygon points="12,14 23,5 17,17" fill="#b4bcc0" stroke="#16110c" stroke-width="1.3"/></svg>`,
  book: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="6" y="5" width="16" height="18" rx="1.5" fill="#3e4d37" stroke="#16110c" stroke-width="1.5"/><rect x="9" y="9" width="10" height="3" fill="#b8a882"/></svg>`,
};

export function collectVisibleBagItems(state) {
  if (!state) return [];
  const { inventory = {}, shotgun = {}, axe = {}, hammer = {}, book = {}, flashlight = {} } = state;
  const items = [];

  const woodCount = totalWood(inventory);
  if (woodCount > 0) items.push({ id: 'wood', icon: ICONS.wood, label: 'Madeira', value: `${woodCount}` });
  if ((inventory.wax ?? 0) > 0) items.push({ id: 'wax', icon: ICONS.wax, label: 'Cera', value: `${inventory.wax}` });
  if ((inventory.torches ?? 0) > 0) items.push({ id: 'torch', icon: ICONS.torch, label: 'Tocha', value: `${inventory.torches}` });
  if ((inventory.candles ?? 0) > 0) items.push({ id: 'candle', icon: ICONS.candle, label: 'Vela', value: `${inventory.candles}` });
  if ((inventory.steel ?? 0) > 0) items.push({ id: 'steel', icon: ICONS.steel, label: 'Aço', value: `${inventory.steel}` });
  if ((inventory.iron ?? 0) > 0) items.push({ id: 'iron', icon: ICONS.iron, label: 'Ferro', value: `${inventory.iron}` });
  if ((inventory.nails ?? 0) > 0) items.push({ id: 'nails', icon: ICONS.nails, label: 'Pregos', value: `${inventory.nails}` });
  if ((inventory.kindling ?? 0) > 0) items.push({ id: 'kindling', icon: ICONS.kindling, label: 'Filepas', value: `${inventory.kindling}` });
  if ((inventory.bearTraps ?? 0) > 0) items.push({ id: 'bearTrap', icon: ICONS.bearTrap, label: 'Armad. Ferro', value: `${inventory.bearTraps}` });
  if ((inventory.tinAlarms ?? 0) > 0) items.push({ id: 'tinAlarm', icon: ICONS.tinAlarm, label: 'Alarme Latas', value: `${inventory.tinAlarms}` });
  if (inventory.wolfPelt) items.push({ id: 'wolfPelt', icon: ICONS.wolfPelt, label: 'Pele de lobo', value: inventory.wearingWolfPelt ? 'Vestida' : 'Guardada' });
  if (flashlight.owned) items.push({ id: 'flashlight', icon: ICONS.flashlight, label: 'Lanterna', value: '[C]' });
  if ((flashlight.batteries ?? 0) > 0) items.push({ id: 'battery', icon: ICONS.battery, label: 'Pilhas', value: `${flashlight.batteries}/2 · ${Math.ceil(flashlight.batteryCharge)}%` });

  const shells = (shotgun.owned ? (shotgun.loaded ?? 0) : 0) + (shotgun.reserve ?? 0);
  if (shells > 0) items.push({ id: 'ammo', icon: ICONS.ammo, label: 'Cartuchos', value: `${shells}` });

  if (shotgun.owned) items.push({ id: 'shotgun', icon: ICONS.shotgun, label: 'Espingarda', value: '[1]' });
  if (axe.owned) items.push({ id: 'axe', icon: ICONS.axe, label: 'Machado', value: '[2]' });
  if (hammer.owned) items.push({ id: 'hammer', icon: ICONS.hammer, label: 'Marreta', value: '[3]' });
  if (inventory.knife) items.push({ id: 'knife', icon: ICONS.knife, label: 'Faca', value: '[4]' });
  if (book.owned) items.push({ id: 'book', icon: ICONS.book, label: 'Guia', value: '[Tab]' });

  return items;
}

export function createBagOverlay(bag) {
  if (typeof document === 'undefined') return { sync() {} };

  const overlay = document.createElement('div');
  overlay.id = 'rustic-bag';
  overlay.hidden = true;
  overlay.style.cssText = 'position:fixed;inset:0;display:none;align-items:flex-end;justify-content:center;padding-bottom:17vh;background:rgba(4,3,2,.18);opacity:0;transition:opacity 180ms ease-out;z-index:19;font-family:monospace;pointer-events:none;';

  // Grade compacta encaixada dentro da boca aberta do modelo 3D da bolsa.
  const mouthHud = document.createElement('div');
  mouthHud.style.cssText = 'width:min(280px,64vw);padding:6px 8px;transform:translateY(18px) scale(.9);transition:transform 220ms cubic-bezier(.18,.88,.3,1),opacity 180ms ease-out;opacity:0;';

  const grid = document.createElement('div');
  grid.style.cssText = 'width:100%;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;';

  const emptyNote = document.createElement('div');
  emptyNote.textContent = 'Bolsa vazia';
  emptyNote.style.cssText = 'color:#9b8b70;font-size:11px;letter-spacing:1px;text-shadow:0 1px 3px #000;';

  const hintNote = document.createElement('div');
  hintNote.style.cssText = 'margin-top:6px;text-align:center;color:#d6c49e;font-size:10px;text-shadow:0 1px 2px #000;';

  mouthHud.append(grid, hintNote);
  overlay.append(mouthHud);
  document.body.appendChild(overlay);

  const makeSlot = (icon, label, value, selected) => {
    const cell = document.createElement('div');
    cell.style.cssText = selected
      ? 'width:62px;background:rgba(58,42,24,.88);border:2px solid #e5b869;border-radius:4px;padding:3px 2px;display:flex;flex-direction:column;align-items:center;gap:1px;box-shadow:0 0 8px rgba(229,184,105,.35);'
      : 'width:62px;background:rgba(12,9,6,.55);border:1px solid rgba(110,85,56,.45);border-radius:4px;padding:4px 3px;display:flex;flex-direction:column;align-items:center;gap:1px;';
    const ico = document.createElement('div');
    ico.innerHTML = icon;
    const lbl = document.createElement('div');
    lbl.textContent = label;
    lbl.style.cssText = 'font-size:9.5px;color:#b8a789;text-shadow:0 1px 2px #000;';
    const val = document.createElement('div');
    val.textContent = value;
    val.style.cssText = 'font-size:11px;color:#efe2c4;font-weight:bold;text-shadow:0 1px 2px #000;';
    cell.append(ico, lbl, val);
    return cell;
  };

  let wasOpen = false;
  let hideTimer = null;
  let lastRenderKey = '';

  return {
    sync(state) {
      if (bag.open) {
        if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
        overlay.hidden = false;
        overlay.style.display = 'flex';
        if (!wasOpen) {
          wasOpen = true;
          lastRenderKey = '';
          requestAnimationFrame(() => {
            overlay.style.opacity = '1';
            mouthHud.style.opacity = '1';
            mouthHud.style.transform = 'translateY(0) scale(1)';
          });
        }
        if (state) {
          const items = collectVisibleBagItems(state);
          if (bag.selectedIndex >= items.length) bag.selectedIndex = Math.max(0, items.length - 1);
          const renderKey = `${bag.selectedIndex}|${items.map((it) => `${it.id}:${it.value}`).join(',')}`;
          if (renderKey !== lastRenderKey) {
            lastRenderKey = renderKey;
            grid.replaceChildren(...(items.length
              ? items.map((it, idx) => makeSlot(it.icon, it.label, it.value, idx === bag.selectedIndex))
              : [emptyNote]));
            const sel = items[bag.selectedIndex];
            hintNote.textContent = sel ? `[WASD] Selecionar · [E] ${sel.label}` : '';
          }
        }
      } else if (wasOpen) {
        wasOpen = false;
        overlay.style.opacity = '0';
        mouthHud.style.opacity = '0';
        mouthHud.style.transform = 'translateY(24px) scale(.92)';
        hideTimer = setTimeout(() => {
          if (!bag.open) {
            overlay.hidden = true;
            overlay.style.display = 'none';
          }
        }, 200);
      }
    },
  };
}
