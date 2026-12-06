import { totalWood, WOOD_CAPACITY } from './survival.js';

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
  wood: `<svg viewBox="0 0 28 28" width="24" height="24"><rect x="3" y="8" width="22" height="5" fill="#9c7b54" stroke="#16110c" stroke-width="1.5"/><rect x="5" y="15" width="19" height="5" fill="#826441" stroke="#16110c" stroke-width="1.5"/></svg>`,
  wax: `<svg viewBox="0 0 28 28" width="24" height="24"><path d="M8 19 L9 10 L14 8 L20 11 L21 19 Z" fill="#d8c896" stroke="#16110c" stroke-width="1.5"/><circle cx="13" cy="14" r="1.5" fill="#b49d62"/></svg>`,
  torch: `<svg viewBox="0 0 28 28" width="24" height="24"><rect x="12" y="11" width="4" height="14" fill="#6f5338" stroke="#16110c" stroke-width="1.5"/><polygon points="14,3 18,11 10,11" fill="#e89438" stroke="#16110c" stroke-width="1.2"/></svg>`,
  candle: `<svg viewBox="0 0 28 28" width="24" height="24"><rect x="10" y="11" width="8" height="13" fill="#dfd5b8" stroke="#16110c" stroke-width="1.5"/><polygon points="14,4 16.5,10 11.5,10" fill="#f3c55c" stroke="#16110c" stroke-width="1.1"/></svg>`,
  steel: `<svg viewBox="0 0 28 28" width="24" height="24"><polygon points="6,18 9,10 21,10 23,18" fill="#8d9699" stroke="#16110c" stroke-width="1.5"/></svg>`,
  iron: `<svg viewBox="0 0 28 28" width="24" height="24"><polygon points="5,19 8,11 20,11 23,19" fill="#5e6569" stroke="#16110c" stroke-width="1.5"/></svg>`,
  nails: `<svg viewBox="0 0 28 28" width="24" height="24"><line x1="9" y1="8" x2="9" y2="21" stroke="#aeb4b8" stroke-width="2.5"/><line x1="6" y1="8" x2="12" y2="8" stroke="#aeb4b8" stroke-width="2.5"/><line x1="17" y1="8" x2="17" y2="21" stroke="#aeb4b8" stroke-width="2.5"/><line x1="14" y1="8" x2="20" y2="8" stroke="#aeb4b8" stroke-width="2.5"/></svg>`,
  ammo: `<svg viewBox="0 0 28 28" width="24" height="24"><rect x="9" y="7" width="4" height="14" fill="#a43d32" stroke="#16110c" stroke-width="1.2"/><rect x="15" y="7" width="4" height="14" fill="#a43d32" stroke="#16110c" stroke-width="1.2"/><rect x="9" y="18" width="4" height="3" fill="#d1aa55"/><rect x="15" y="18" width="4" height="3" fill="#d1aa55"/></svg>`,
};

export function createBagOverlay(bag) {
  if (typeof document === 'undefined') return { sync() {} };

  const overlay = document.createElement('div');
  overlay.id = 'rustic-bag';
  overlay.hidden = true;
  overlay.style.cssText = 'position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(6,5,4,.68);z-index:19;font-family:monospace;';

  // Saco de lona e couro gasto, com costura e fivela de latão envelhecido.
  const pouch = document.createElement('div');
  pouch.style.cssText = 'width:min(460px,90vw);background:linear-gradient(165deg,#271f17 0%,#1a140f 100%);color:#d2c4a6;border:3px solid #4c3825;outline:2px dashed #6a5136;outline-offset:-8px;padding:20px 22px;box-shadow:0 18px 46px rgba(0,0,0,.8);';

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #4c3825;padding-bottom:8px;margin-bottom:12px;';
  const title = document.createElement('div');
  title.textContent = 'BOLSA DE LONA';
  title.style.cssText = 'font-size:15px;letter-spacing:1.5px;color:#c9b182;font-weight:bold;';
  const buckle = document.createElement('span');
  buckle.textContent = '[I] Fechar';
  buckle.style.cssText = 'font-size:11px;color:#8e7b5b;';
  header.append(title, buckle);

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;';

  const toolsLine = document.createElement('div');
  toolsLine.style.cssText = 'font-size:12px;color:#a9997b;padding:8px 0;border-top:1px solid #3a2b1d;border-bottom:1px solid #3a2b1d;line-height:1.5;';

  const actionsLine = document.createElement('div');
  actionsLine.style.cssText = 'font-size:11.5px;color:#8c7b60;margin-top:10px;line-height:1.5;';
  actionsLine.textContent = '[X] Caixa (2 madeiras) · [Z] Tocha (1 madeira) · [H] Vela (1 cera) · [Q] Largar madeiras';

  pouch.append(header, grid, toolsLine, actionsLine);
  overlay.append(pouch);
  document.body.appendChild(overlay);

  const makeSlot = (icon, label, value) => {
    const cell = document.createElement('div');
    cell.style.cssText = 'background:rgba(15,11,8,.72);border:1px solid #3f2f20;padding:7px 6px;display:flex;flex-direction:column;align-items:center;gap:3px;';
    const ico = document.createElement('div');
    ico.innerHTML = icon;
    const lbl = document.createElement('div');
    lbl.textContent = label;
    lbl.style.cssText = 'font-size:10.5px;color:#938368;';
    const val = document.createElement('div');
    val.textContent = value;
    val.style.cssText = 'font-size:12.5px;color:#dfd2b4;font-weight:bold;';
    cell.append(ico, lbl, val);
    return cell;
  };

  return {
    sync(state) {
      overlay.hidden = !bag.open;
      overlay.style.display = bag.open ? 'flex' : 'none';
      if (!bag.open || !state) return;
      const { inventory, shotgun, axe, hammer, book, generator, lightOn, lampBroken } = state;
      const woodCount = totalWood(inventory);
      const shellsTotal = shotgun.owned ? `${shotgun.loaded}/${shotgun.reserve}` : `${shotgun.reserve}`;

      grid.replaceChildren(
        makeSlot(ICONS.wood, 'Madeira', `${woodCount}/${WOOD_CAPACITY}`),
        makeSlot(ICONS.wax, 'Cera', `${inventory.wax ?? 0}`),
        makeSlot(ICONS.torch, 'Tochas', `${inventory.torches ?? 0}`),
        makeSlot(ICONS.candle, 'Velas', `${inventory.candles ?? 0}`),
        makeSlot(ICONS.steel, 'Aço', `${inventory.steel ?? 0}`),
        makeSlot(ICONS.iron, 'Ferro', `${inventory.iron ?? 0}`),
        makeSlot(ICONS.nails, 'Pregos', `${inventory.nails ?? 0}`),
        makeSlot(ICONS.ammo, 'Cartuchos', shellsTotal),
      );

      const tools = [
        shotgun.owned && 'Espingarda [1]',
        axe.owned && 'Machado [2]',
        hammer.owned && 'Marreta [3]',
        inventory.knife && 'Faca [4]',
        book.owned && 'Guia [Tab]',
      ].filter(Boolean);
      const lightStatus = generator.running && lightOn && !lampBroken ? 'Luz acesa' : 'Luz apagada';
      toolsLine.textContent = `Equipado: ${tools.length ? tools.join(' · ') : 'Nenhum'}\nCabana: Gerador ${Math.ceil(generator.fuel)}% · ${lightStatus}`;
      toolsLine.style.whiteSpace = 'pre-line';
    },
  };
}
