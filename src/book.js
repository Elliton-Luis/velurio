import * as THREE from 'three';

export const BOOK_POS = { x: 2.45, y: .83, z: .18, reach: 1.8 };

export const BOOK_PAGES = [
  {
    title: 'Guia de Campo — Madeira e Caixa',
    svg: `<svg viewBox="0 0 460 120" width="100%" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="456" height="116" fill="#dfd4b8" stroke="#6d5d43" stroke-width="2" rx="4"/>
      <g stroke="#2a2219" stroke-width="2" fill="none">
        <rect x="26" y="26" width="22" height="72" fill="#7a593c"/>
        <polygon points="48,54 36,62 48,70" fill="#d9b988"/>
        <polygon points="18,18 42,10 46,20 22,26" fill="#7c8480"/>
        <line x1="34" y1="22" x2="18" y2="54" stroke="#5b3f28" stroke-width="3"/>
      </g>
      <text x="64" y="56" font-family="monospace" font-size="11" fill="#231c15">7 golpes</text>
      <text x="64" y="72" font-family="monospace" font-size="11" fill="#231c15">derrubam</text>
      <path d="M126 60 L150 60 M144 55 L150 60 L144 65" stroke="#3e4d37" stroke-width="2.5" fill="none"/>
      <g stroke="#2a2219" stroke-width="2">
        <rect x="164" y="48" width="58" height="14" fill="#9c7b54"/>
        <rect x="164" y="66" width="58" height="14" fill="#b39268"/>
      </g>
      <text x="166" y="38" font-family="monospace" font-size="11" fill="#231c15">[E] Coletar</text>
      <text x="166" y="98" font-family="monospace" font-size="11" fill="#231c15">[Q] Largar</text>
      <path d="M236 60 L260 60 M254 55 L260 60 L254 65" stroke="#3e4d37" stroke-width="2.5" fill="none"/>
      <g stroke="#2a2219" stroke-width="2">
        <rect x="276" y="34" width="66" height="58" fill="#8e724d"/>
        <line x1="276" y1="34" x2="342" y2="92"/>
        <line x1="342" y1="34" x2="276" y2="92"/>
        <rect x="274" y="30" width="70" height="8" fill="#6b5438"/>
      </g>
      <text x="354" y="48" font-family="monospace" font-size="11" fill="#231c15">[X] Caixa (2)</text>
      <text x="354" y="65" font-family="monospace" font-size="11" fill="#231c15">[E] Guardar</text>
      <text x="354" y="82" font-family="monospace" font-size="11" fill="#231c15">[N] Retirar</text>
    </svg>`,
    lines: [
      'Machado: 7 golpes derrubam uma árvore (corte dos dois lados cai para trás). Depois corte o tronco caído e pegue até 4 tábuas com [E].',
      'Caixa de madeira: com 2 madeiras em mãos, aperte [X] em espaço livre para montar uma caixa (guarda até 12 tábuas com [E] e [N]).',
      'Largar: [Q] solta suas madeiras no chão, mas cada tábua tem 10% de chance de quebrar na queda.',
    ],
  },
  {
    title: 'Kit de Acampamento — Abrigo',
    svg: `<svg viewBox="0 0 460 120" width="100%" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="456" height="116" fill="#dfd4b8" stroke="#6d5d43" stroke-width="2" rx="4"/>
      <g stroke="#2a2219" stroke-width="2">
        <rect x="28" y="20" width="76" height="80" fill="#9fb2bf"/>
        <rect x="22" y="32" width="88" height="14" fill="#9c7b54"/>
        <rect x="22" y="54" width="88" height="14" fill="#8a6a46"/>
        <rect x="22" y="76" width="88" height="14" fill="#9c7b54"/>
        <circle cx="32" cy="39" r="2" fill="#222"/>
        <circle cx="100" cy="39" r="2" fill="#222"/>
      </g>
      <text x="122" y="48" font-family="monospace" font-size="11" fill="#231c15">[B] Barricar</text>
      <text x="122" y="65" font-family="monospace" font-size="11" fill="#231c15">[N] Retirar</text>
      <text x="122" y="82" font-family="monospace" font-size="11" fill="#231c15">Pregos = 2x HP</text>
      <g stroke="#2a2219" stroke-width="2">
        <rect x="262" y="18" width="52" height="84" fill="#cdd4d6"/>
        <line x1="262" y1="48" x2="314" y2="48"/>
        <line x1="304" y1="28" x2="304" y2="42" stroke-width="3"/>
        <line x1="304" y1="56" x2="304" y2="76" stroke-width="3"/>
      </g>
      <text x="328" y="48" font-family="monospace" font-size="11" fill="#231c15">Geladeira:</text>
      <text x="328" y="65" font-family="monospace" font-size="11" fill="#231c15">[E] Abrir / Entrar</text>
      <text x="328" y="82" font-family="monospace" font-size="11" fill="#231c15">[F] Fechar</text>
    </svg>`,
    lines: [
      'Barricadas: olhe para a porta (até 3 tábuas) ou janelas (até 5 tábuas) e aperte [B] para pregar ou [N] para retirar.',
      'Esconderijo: abra a geladeira com [E] e aperte [E] novamente para entrar e se esconder da criatura.',
      'Luz e Rádio: [L] alterna a luz da cabana; [V] carrega o rádio e [T] / [E] liga ou desliga as transmissões.',
    ],
  },
  {
    title: 'Manual Técnico — Forja e Bigorna',
    svg: `<svg viewBox="0 0 460 120" width="100%" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="456" height="116" fill="#dfd4b8" stroke="#6d5d43" stroke-width="2" rx="4"/>
      <g stroke="#2a2219" stroke-width="2">
        <rect x="24" y="34" width="60" height="58" fill="#595755"/>
        <polygon points="38,84 54,50 70,84" fill="#e67e22" stroke="none"/>
        <polygon points="45,84 54,62 63,84" fill="#f7c948" stroke="none"/>
      </g>
      <text x="96" y="48" font-family="monospace" font-size="11" fill="#231c15">Forja [E]:</text>
      <text x="96" y="65" font-family="monospace" font-size="11" fill="#231c15">1 Aço + 1 Mad.</text>
      <text x="96" y="82" font-family="monospace" font-size="11" fill="#231c15">= 1 Ferro</text>
      <path d="M204 60 L228 60 M222 55 L228 60 L222 65" stroke="#3e4d37" stroke-width="2.5" fill="none"/>
      <g stroke="#2a2219" stroke-width="2">
        <polygon points="246,54 312,54 300,72 256,72" fill="#464b4e"/>
        <rect x="266" y="72" width="26" height="20" fill="#464b4e"/>
        <rect x="260" y="22" width="28" height="14" fill="#6f7578"/>
        <line x1="274" y1="36" x2="294" y2="52" stroke="#5b3f28" stroke-width="3"/>
      </g>
      <text x="326" y="44" font-family="monospace" font-size="11" fill="#231c15">Bigorna (Marreta):</text>
      <text x="326" y="61" font-family="monospace" font-size="11" fill="#231c15">[F] Trocar receita</text>
      <text x="326" y="78" font-family="monospace" font-size="11" fill="#231c15">1 Ferro -&gt; 4 Pregos</text>
      <text x="326" y="95" font-family="monospace" font-size="11" fill="#231c15">2 Ferros -&gt; Faca</text>
    </svg>`,
    lines: [
      'Aço: colete copos, pratos e talheres na prateleira ou extraia aço de postes derrubados com [E].',
      'Forja: coloque 1 Aço + 1 Madeira como combustível com [E] para derreter e obter Ferro.',
      'Bigorna: segure a Marreta, escolha a receita com [F] e bata na bigorna. Atenção: cada martelada faz barulho alto!',
    ],
  },
  {
    title: 'Alerta de Campo — A Criatura',
    svg: `<svg viewBox="0 0 460 120" width="100%" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="456" height="116" fill="#dfd4b8" stroke="#6d5d43" stroke-width="2" rx="4"/>
      <g stroke="#2a2219" stroke-width="2">
        <rect x="44" y="20" width="26" height="82" fill="#3a332b"/>
        <line x1="44" y1="38" x2="22" y2="74" stroke="#3a332b" stroke-width="5"/>
        <line x1="70" y1="38" x2="92" y2="74" stroke="#3a332b" stroke-width="5"/>
        <ellipse cx="57" cy="56" rx="7" ry="12" fill="#180d0d"/>
        <circle cx="57" cy="56" r="2.5" fill="#c94438"/>
      </g>
      <text x="114" y="42" font-family="monospace" font-size="11" fill="#231c15">Imita troncos sem cabeça.</text>
      <text x="114" y="59" font-family="monospace" font-size="11" fill="#231c15">Só se move fora da visão.</text>
      <text x="114" y="76" font-family="monospace" font-size="11" fill="#231c15">Ponto fraco: BOCA no tronco.</text>
      <text x="114" y="96" font-family="monospace" font-size="11" fill="#3e4d37">[Shift] Correr · [C/Ctrl] Agachar</text>
    </svg>`,
    lines: [
      'A criatura da mata imita árvores altas e só avança quando você não está olhando para ela.',
      'Barulhos altos (tiros, árvores caindo, bigorna) e luzes acesas atraem sua atenção; mire na boca do tronco para abatê-la.',
      'Controles: [1-4/Scroll] Troca itens · [Botão Esq.] Ataca · [Botão Dir.] Defende · [Shift] Corre · [C/Ctrl] Agacha.',
    ],
  },
];

export function createBookPickup(scene, woodMap = null) {
  const group = new THREE.Group();
  group.position.set(BOOK_POS.x, BOOK_POS.y, BOOK_POS.z);
  group.rotation.y = .35;
  const coverMat = new THREE.MeshLambertMaterial({ color: 0x3e4d37, map: woodMap, flatShading: true });
  const strapMat = new THREE.MeshLambertMaterial({ color: 0xb8a882, flatShading: true });
  const pageMat = new THREE.MeshLambertMaterial({ color: 0xd6ccb4, flatShading: true });
  const cover = new THREE.Mesh(new THREE.BoxGeometry(.28, .04, .36), coverMat);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(.25, .028, .32), pageMat);
  pages.position.x = .01;
  const strap = new THREE.Mesh(new THREE.BoxGeometry(.29, .044, .05), strapMat);
  strap.position.z = .04;
  const badge = new THREE.Mesh(new THREE.BoxGeometry(.09, .008, .09), strapMat);
  badge.position.set(-.02, .022, -.06);
  group.add(cover, pages, strap, badge);
  scene.add(group);
  return group;
}

export class CraftBook {
  constructor() {
    this.owned = false;
    this.open = false;
    this.page = 0;
  }

  canPickUp(player) {
    return !this.owned && Math.hypot(player.x - BOOK_POS.x, player.z - BOOK_POS.z) <= BOOK_POS.reach;
  }

  pickUp(player) {
    if (!this.canPickUp(player)) return false;
    this.owned = true;
    return true;
  }

  toggle() {
    if (!this.owned) return false;
    this.open = !this.open;
    return this.open;
  }

  nextPage() {
    this.page = (this.page + 1) % BOOK_PAGES.length;
    return this.page;
  }

  prevPage() {
    this.page = (this.page - 1 + BOOK_PAGES.length) % BOOK_PAGES.length;
    return this.page;
  }

  current() {
    return BOOK_PAGES[this.page];
  }
}

export function createBookOverlay(book) {
  if (typeof document === 'undefined') return { sync() {} };
  const overlay = document.createElement('div');
  overlay.id = 'craft-book';
  overlay.hidden = true;
  overlay.style.cssText = 'position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(8,10,12,.72);z-index:20;font-family:monospace;';

  const card = document.createElement('div');
  card.style.cssText = 'width:min(560px,92vw);background:#cfc3a6;color:#231c15;border:4px solid #3e4d37;padding:20px 24px;box-shadow:0 14px 40px rgba(0,0,0,.6);';

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #8a7759;padding-bottom:8px;margin-bottom:12px;';
  const title = document.createElement('h2');
  title.style.cssText = 'margin:0;font-size:18px;';
  const pageNum = document.createElement('span');
  pageNum.style.cssText = 'font-size:13px;color:#5a4936;';
  header.append(title, pageNum);

  const svgBox = document.createElement('div');
  svgBox.style.cssText = 'margin-bottom:10px;';

  const body = document.createElement('div');
  body.style.cssText = 'display:flex;flex-direction:column;gap:8px;font-size:13.5px;line-height:1.45;min-height:130px;';

  const footer = document.createElement('div');
  footer.style.cssText = 'margin-top:14px;padding-top:10px;border-top:1px solid #9d8b6e;display:flex;justify-content:space-between;font-size:12px;color:#4f4030;';
  footer.textContent = '[A / D] Mudar página  ·  [Tab / G / Esc] Fechar guia';

  card.append(header, svgBox, body, footer);
  overlay.append(card);
  document.body.append(overlay);

  return {
    sync() {
      overlay.hidden = !book.open;
      overlay.style.display = book.open ? 'flex' : 'none';
      if (!book.open) return;
      const page = book.current();
      title.textContent = page.title;
      pageNum.textContent = `Página ${book.page + 1}/${BOOK_PAGES.length}`;
      svgBox.innerHTML = page.svg ?? '';
      body.replaceChildren(...page.lines.map((line) => {
        const p = document.createElement('p');
        p.style.margin = '0';
        p.textContent = line;
        return p;
      }));
    },
  };
}
