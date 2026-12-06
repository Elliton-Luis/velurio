import * as THREE from 'three';
import { totalWood } from './survival.js';

export class RusticBag {
  constructor() {
    this.open = false;
  }

  toggle(force) {
    this.open = typeof force === 'boolean' ? force : !this.open;
    return this.open;
  }
}

export function createBagModel(fabricMap = null, leatherMap = null) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x4e3926, map: fabricMap, flatShading: true });
  const leatherMat = new THREE.MeshLambertMaterial({ color: 0x332215, map: leatherMap, flatShading: true });
  const cordMat = new THREE.MeshLambertMaterial({ color: 0x9b835d, flatShading: true });
  const brassMat = new THREE.MeshLambertMaterial({ color: 0x9e8247, flatShading: true });
  const interiorMat = new THREE.MeshBasicMaterial({ color: 0x080604 });

  // Corpo facetado da bolsa de lona/couro.
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.21, .26, .34, 7), bodyMat);
  body.scale.set(1.18, 1, .88);
  body.position.y = -.04;

  // Fundo reforçado em couro.
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.265, .24, .07, 7), leatherMat);
  base.scale.set(1.18, 1, .88);
  base.position.y = -.21;

  // Borda franzida superior e boca escura com profundidade interna.
  const collarMat = new THREE.MeshLambertMaterial({ color: 0x332215, map: leatherMap, flatShading: true, side: THREE.DoubleSide });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.235, .205, .07, 7, 1, true), collarMat);
  collar.scale.set(1.22, 1, .92);
  collar.position.y = .15;

  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x070504, side: THREE.BackSide });
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(.205, .13, .22, 7, 1, true), mouthMat);
  mouth.scale.set(1.16, 1, .86);
  mouth.position.y = .06;

  const mouthFloor = new THREE.Mesh(new THREE.CircleGeometry(.13, 7), interiorMat);
  mouthFloor.rotation.x = -Math.PI / 2;
  mouthFloor.scale.set(1.16, .86, 1);
  mouthFloor.position.y = -.045;

  // Cordão e fivela frontal.
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.215, .215, .022, 7), cordMat);
  cord.scale.set(1.2, 1, .9);
  cord.position.y = .12;

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(.06, .045, .02), brassMat);
  buckle.position.set(0, .06, .225);

  // Alça lateral de couro.
  const strap = new THREE.Mesh(new THREE.BoxGeometry(.04, .28, .05), leatherMat);
  strap.position.set(-.26, .02, 0);
  strap.rotation.z = .22;

  // Aba dobrável na parte traseira da boca que abre ao olhar dentro.
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, .17, -.16);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(.34, .025, .22), leatherMat);
  flap.position.set(0, 0, .11);
  flapPivot.add(flap);

  group.add(body, base, collar, mouth, mouthFloor, cord, buckle, strap, flapPivot);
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
    THREE.MathUtils.lerp(-.25, .94, ease),
    THREE.MathUtils.lerp(.55, .03, ease),
    THREE.MathUtils.lerp(-.28, 0, ease),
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
  ammo: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="9" y="7" width="4" height="14" fill="#a43d32" stroke="#16110c" stroke-width="1.2"/><rect x="15" y="7" width="4" height="14" fill="#a43d32" stroke="#16110c" stroke-width="1.2"/><rect x="9" y="18" width="4" height="3" fill="#d1aa55"/><rect x="15" y="18" width="4" height="3" fill="#d1aa55"/></svg>`,
  shotgun: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="3" y="12" width="17" height="3.5" fill="#63686b" stroke="#16110c" stroke-width="1.2"/><polygon points="18,13 25,15 24,19 16,15.5" fill="#7a5738" stroke="#16110c" stroke-width="1.2"/></svg>`,
  axe: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="7" y1="22" x2="20" y2="8" stroke="#6f5034" stroke-width="3.2"/><polygon points="15,6 23,8 21,15 15,12" fill="#8d9599" stroke="#16110c" stroke-width="1.3"/></svg>`,
  hammer: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="8" y1="22" x2="18" y2="10" stroke="#6f5034" stroke-width="3.2"/><rect x="13" y="5" width="11" height="6" transform="rotate(35 18 8)" fill="#5c6266" stroke="#16110c" stroke-width="1.3"/></svg>`,
  knife: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="6" y1="22" x2="13" y2="15" stroke="#5b3e26" stroke-width="3.5"/><polygon points="12,14 23,5 17,17" fill="#b4bcc0" stroke="#16110c" stroke-width="1.3"/></svg>`,
  book: `<svg viewBox="0 0 28 28" width="26" height="26"><rect x="6" y="5" width="16" height="18" rx="1.5" fill="#3e4d37" stroke="#16110c" stroke-width="1.5"/><rect x="9" y="9" width="10" height="3" fill="#b8a882"/></svg>`,
};

export function collectVisibleBagItems(state) {
  if (!state) return [];
  const { inventory = {}, shotgun = {}, axe = {}, hammer = {}, book = {} } = state;
  const items = [];

  const woodCount = totalWood(inventory);
  if (woodCount > 0) items.push({ icon: ICONS.wood, label: 'Madeira', value: `${woodCount}` });
  if ((inventory.wax ?? 0) > 0) items.push({ icon: ICONS.wax, label: 'Cera', value: `${inventory.wax}` });
  if ((inventory.torches ?? 0) > 0) items.push({ icon: ICONS.torch, label: 'Tocha', value: `${inventory.torches}` });
  if ((inventory.candles ?? 0) > 0) items.push({ icon: ICONS.candle, label: 'Vela', value: `${inventory.candles}` });
  if ((inventory.steel ?? 0) > 0) items.push({ icon: ICONS.steel, label: 'Aço', value: `${inventory.steel}` });
  if ((inventory.iron ?? 0) > 0) items.push({ icon: ICONS.iron, label: 'Ferro', value: `${inventory.iron}` });
  if ((inventory.nails ?? 0) > 0) items.push({ icon: ICONS.nails, label: 'Pregos', value: `${inventory.nails}` });

  const shells = (shotgun.owned ? (shotgun.loaded ?? 0) : 0) + (shotgun.reserve ?? 0);
  if (shells > 0) items.push({ icon: ICONS.ammo, label: 'Cartuchos', value: `${shells}` });

  if (shotgun.owned) items.push({ icon: ICONS.shotgun, label: 'Espingarda', value: '[1]' });
  if (axe.owned) items.push({ icon: ICONS.axe, label: 'Machado', value: '[2]' });
  if (hammer.owned) items.push({ icon: ICONS.hammer, label: 'Marreta', value: '[3]' });
  if (inventory.knife) items.push({ icon: ICONS.knife, label: 'Faca', value: '[4]' });
  if (book.owned) items.push({ icon: ICONS.book, label: 'Guia', value: '[Tab]' });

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

  mouthHud.append(grid);
  overlay.append(mouthHud);
  document.body.appendChild(overlay);

  const makeSlot = (icon, label, value) => {
    const cell = document.createElement('div');
    cell.style.cssText = 'width:62px;background:rgba(12,9,6,.55);border:1px solid rgba(110,85,56,.45);border-radius:4px;padding:4px 3px;display:flex;flex-direction:column;align-items:center;gap:1px;';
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

  return {
    sync(state) {
      if (bag.open) {
        if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
        overlay.hidden = false;
        overlay.style.display = 'flex';
        if (!wasOpen) {
          wasOpen = true;
          requestAnimationFrame(() => {
            overlay.style.opacity = '1';
            mouthHud.style.opacity = '1';
            mouthHud.style.transform = 'translateY(0) scale(1)';
          });
        }
        if (state) {
          const items = collectVisibleBagItems(state);
          grid.replaceChildren(...(items.length
            ? items.map((it) => makeSlot(it.icon, it.label, it.value))
            : [emptyNote]));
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
