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
  overlay.style.cssText = 'position:fixed;inset:0;display:none;align-items:flex-end;justify-content:center;padding-bottom:6vh;background:rgba(4,3,2,.62);opacity:0;transition:opacity 200ms ease-out;z-index:19;font-family:monospace;';

  // Pano/couro da bolsa estendido no chão ao abrir (estilo The Forest).
  const pouch = document.createElement('div');
  pouch.style.cssText = 'width:min(480px,90vw);background:linear-gradient(170deg,#2b2218 0%,#19130e 100%);color:#d2c4a6;border:3px solid #4c3825;outline:2px dashed #6a5136;outline-offset:-8px;padding:18px 20px;box-shadow:0 22px 50px rgba(0,0,0,.85);transform:translateY(48px) scale(.92);transition:transform 240ms cubic-bezier(.2,.85,.3,1),opacity 220ms ease-out;opacity:0;';

  const flap = document.createElement('div');
  flap.style.cssText = 'width:72px;height:8px;margin:0 auto 12px;background:#4e3924;border:1px solid #1c140d;border-radius:3px;';

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;min-height:74px;';

  const emptyNote = document.createElement('div');
  emptyNote.textContent = 'Bolsa vazia';
  emptyNote.style.cssText = 'grid-column:1/-1;text-align:center;padding:22px 0;color:#857459;font-size:12px;';

  pouch.append(flap, grid);
  overlay.append(pouch);
  document.body.appendChild(overlay);

  const makeSlot = (icon, label, value) => {
    const cell = document.createElement('div');
    cell.style.cssText = 'background:rgba(14,10,7,.72);border:1px solid #3f2f20;padding:8px 6px;display:flex;flex-direction:column;align-items:center;gap:4px;';
    const ico = document.createElement('div');
    ico.innerHTML = icon;
    const lbl = document.createElement('div');
    lbl.textContent = label;
    lbl.style.cssText = 'font-size:10.5px;color:#9b8b70;';
    const val = document.createElement('div');
    val.textContent = value;
    val.style.cssText = 'font-size:12px;color:#e3d6b8;font-weight:bold;';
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
            pouch.style.opacity = '1';
            pouch.style.transform = 'translateY(0) scale(1)';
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
        pouch.style.opacity = '0';
        pouch.style.transform = 'translateY(48px) scale(.92)';
        hideTimer = setTimeout(() => {
          if (!bag.open) {
            overlay.hidden = true;
            overlay.style.display = 'none';
          }
        }, 220);
      }
    },
  };
}
