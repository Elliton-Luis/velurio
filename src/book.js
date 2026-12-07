import * as THREE from 'three';

export const BOOK_POS = { x: 2.45, y: .83, z: .18, reach: 1.8 };

export const BOOK_PAGES = [
  {
    title: 'Guia de Campo — Madeira, Cera e Luz',
    svg: `<svg viewBox="0 0 520 165" width="100%" height="165" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <polygon points="54,18 28,64 80,64" fill="#3a523c" stroke="#000" stroke-width="1.8"/>
      <polygon points="54,42 22,90 86,90" fill="#2f4531" stroke="#000" stroke-width="1.8"/>
      <rect x="46" y="90" width="16" height="36" fill="#6f4f33" stroke="#000" stroke-width="1.8"/>
      <polygon points="62,102 52,108 62,114" fill="#e6c896" stroke="#000" stroke-width="1.2"/>
      <line x1="88" y1="88" x2="66" y2="106" stroke="#4d3420" stroke-width="3.5"/>
      <polygon points="60,100 72,96 74,108 62,110" fill="#8b9396" stroke="#000" stroke-width="1.5"/>
      <text x="14" y="142" font-family="monospace" font-size="11" font-weight="bold" fill="#000">7 golpes: derruba</text>
      <text x="14" y="155" font-family="monospace" font-size="10.5" fill="#000">[E] Coleta 4 tábuas</text>

      <rect x="180" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <rect x="200" y="24" width="22" height="92" fill="#6f4f33" stroke="#000" stroke-width="1.8"/>
      <path d="M222,64 Q234,68 228,80 Q222,82 222,72 Z" fill="#e3c356" stroke="#000" stroke-width="1.4"/>
      <line x1="252" y1="54" x2="230" y2="68" stroke="#4d3420" stroke-width="3"/>
      <polygon points="222,70 236,62 239,69 224,74" fill="#b4bcc0" stroke="#000" stroke-width="1.4"/>
      <rect x="274" y="64" width="16" height="38" fill="#efe6ca" stroke="#000" stroke-width="1.6"/>
      <polygon points="282,46 287,62 277,62" fill="#f5b841" stroke="#000" stroke-width="1.2"/>
      <rect x="308" y="48" width="8" height="54" fill="#6b4b30" stroke="#000" stroke-width="1.6"/>
      <polygon points="312,26 320,46 304,46" fill="#eb822d" stroke="#000" stroke-width="1.3"/>
      <text x="190" y="132" font-family="monospace" font-size="11" font-weight="bold" fill="#000">Faca: raspa Cera</text>
      <text x="190" y="146" font-family="monospace" font-size="10.5" fill="#000">[H] Vela (1 cera)</text>
      <text x="190" y="158" font-family="monospace" font-size="10.5" fill="#000">[Z] Tocha (1 mad.)</text>

      <rect x="356" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <rect x="394" y="26" width="84" height="72" fill="#9b7a52" stroke="#000" stroke-width="2"/>
      <rect x="390" y="22" width="92" height="10" fill="#735737" stroke="#000" stroke-width="1.8"/>
      <rect x="390" y="92" width="92" height="10" fill="#735737" stroke="#000" stroke-width="1.8"/>
      <line x1="398" y1="32" x2="474" y2="92" stroke="#5a4329" stroke-width="4"/>
      <line x1="474" y1="32" x2="398" y2="92" stroke="#5a4329" stroke-width="4"/>
      <text x="366" y="124" font-family="monospace" font-size="11" font-weight="bold" fill="#000">[X] Criar Caixa (2)</text>
      <text x="366" y="140" font-family="monospace" font-size="10.5" fill="#000">[E] Guardar (até 12)</text>
      <text x="366" y="155" font-family="monospace" font-size="10.5" fill="#000">[N] Retirar · [Q] Largar</text>
    </svg>`,
    lines: [
      'Machado: 7 golpes derrubam uma árvore (e quebram o cotoco para +1 madeira). Corte o tronco caído e pegue tábuas com [E].',
      'Bancada na mesa: use [F] para escolher Tocha, Vela (molde de aço reutilizável!) ou Alarme de Latas e monte etapa por etapa em 3D. [Z] coloca tocha, [H] coloca vela.',
      'Caixa de madeira: com 2 madeiras, aperte [X] em espaço livre (guarda até 12 tábuas com [E] e [N]). [Q] larga madeiras.',
    ],
  },
  {
    title: 'Kit de Acampamento — Abrigo',
    svg: `<svg viewBox="0 0 520 165" width="100%" height="165" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <rect x="38" y="18" width="92" height="92" fill="#9fb5c4" stroke="#000" stroke-width="2"/>
      <line x1="84" y1="18" x2="84" y2="110" stroke="#4d3926" stroke-width="3"/>
      <rect x="30" y="30" width="108" height="16" fill="#9c7b54" stroke="#000" stroke-width="1.6"/>
      <rect x="30" y="56" width="108" height="16" fill="#856542" stroke="#000" stroke-width="1.6"/>
      <rect x="30" y="82" width="108" height="16" fill="#9c7b54" stroke="#000" stroke-width="1.6"/>
      <circle cx="38" cy="38" r="2.2" fill="#000"/><circle cx="130" cy="38" r="2.2" fill="#000"/>
      <circle cx="38" cy="64" r="2.2" fill="#000"/><circle cx="130" cy="64" r="2.2" fill="#000"/>
      <text x="14" y="130" font-family="monospace" font-size="11" font-weight="bold" fill="#000">[B] Barricar janela</text>
      <text x="14" y="145" font-family="monospace" font-size="10.5" fill="#000">[N] Retirar tábua</text>
      <text x="14" y="158" font-family="monospace" font-size="10.5" fill="#000">Pregos = 2x resist.</text>

      <rect x="180" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <rect x="226" y="18" width="68" height="96" rx="3" fill="#cdd6d8" stroke="#000" stroke-width="2"/>
      <line x1="226" y1="52" x2="294" y2="52" stroke="#000" stroke-width="2"/>
      <rect x="282" y="28" width="5" height="16" fill="#555" stroke="#000" stroke-width="1"/>
      <rect x="282" y="62" width="5" height="24" fill="#555" stroke="#000" stroke-width="1"/>
      <text x="190" y="130" font-family="monospace" font-size="11" font-weight="bold" fill="#000">Geladeira (Esconder)</text>
      <text x="190" y="145" font-family="monospace" font-size="10.5" fill="#000">[E] Abrir / Entrar</text>
      <text x="190" y="158" font-family="monospace" font-size="10.5" fill="#000">[F] Fechar porta</text>

      <rect x="356" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <line x1="402" y1="16" x2="402" y2="34" stroke="#000" stroke-width="2.5"/>
      <circle cx="402" cy="44" r="12" fill="#f7d26a" stroke="#000" stroke-width="1.8"/>
      <rect x="434" y="34" width="52" height="38" rx="3" fill="#6f7572" stroke="#000" stroke-width="1.8"/>
      <rect x="440" y="40" width="24" height="16" fill="#9fb09c" stroke="#000" stroke-width="1.2"/>
      <line x1="442" y1="34" x2="442" y2="18" stroke="#000" stroke-width="2"/>
      <text x="366" y="108" font-family="monospace" font-size="11" font-weight="bold" fill="#000">[L] Luz da cabana</text>
      <text x="366" y="126" font-family="monospace" font-size="10.5" fill="#000">[V] Carregar rádio</text>
      <text x="366" y="142" font-family="monospace" font-size="10.5" fill="#000">[T] / [E] Ligar rádio</text>
      <text x="366" y="157" font-family="monospace" font-size="10.5" fill="#000">[I] Abrir bolsa</text>
    </svg>`,
    lines: [
      'Barricadas: aperte [B] na porta/janela para colocar tábuas e olhe para a tábua com a Marreta [3] para pregar e dobrar a resistência! Janelas sem vidro e sem tábua deixam o vento apagar velas próximas.',
      'Lanterna e Pilhas: só existem 2 pilhas no mapa! Use [U] para transferir as pilhas entre a Lanterna ([C]) e o Rádio ([T]/[E]).',
      'Bolsa [I] (selecionável com WASD + [E]) · Cabana Velha: siga a rua para a direita ao sair da porta (oeste) até a trilha de tábuas e arrombe a parede lateral com a Marreta [3]!',
    ],
  },
  {
    title: 'Manual Técnico — Forja e Bigorna',
    svg: `<svg viewBox="0 0 520 165" width="100%" height="165" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <rect x="34" y="36" width="38" height="44" rx="4" fill="#9aa3a6" stroke="#000" stroke-width="1.8"/>
      <ellipse cx="53" cy="36" rx="19" ry="6" fill="#bcc4c7" stroke="#000" stroke-width="1.5"/>
      <rect x="96" y="20" width="12" height="78" fill="#5b6164" stroke="#000" stroke-width="1.8"/>
      <rect x="92" y="92" width="20" height="10" fill="#464b4e" stroke="#000" stroke-width="1.6"/>
      <text x="14" y="126" font-family="monospace" font-size="11" font-weight="bold" fill="#000">Coletar Aço [E]</text>
      <text x="14" y="142" font-family="monospace" font-size="10.5" fill="#000">Prateleira: +1 aço</text>
      <text x="14" y="156" font-family="monospace" font-size="10.5" fill="#000">Poste caído: +2 aço</text>

      <rect x="180" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <rect x="218" y="24" width="84" height="76" rx="4" fill="#63615e" stroke="#000" stroke-width="2"/>
      <path d="M236,100 L236,64 Q260,44 284,64 L284,100 Z" fill="#1e1712" stroke="#000" stroke-width="1.8"/>
      <polygon points="246,98 260,64 274,98" fill="#eb7d23"/>
      <polygon points="252,98 260,76 268,98" fill="#f9d048"/>
      <text x="190" y="124" font-family="monospace" font-size="11" font-weight="bold" fill="#000">Forja [E]</text>
      <text x="190" y="140" font-family="monospace" font-size="10.5" fill="#000">1 Aço + 1 Madeira</text>
      <text x="190" y="155" font-family="monospace" font-size="10.5" fill="#000">= 1 Barra de Ferro</text>

      <rect x="356" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <polygon points="384,66 488,66 472,84 402,84" fill="#464b4e" stroke="#000" stroke-width="1.8"/>
      <rect x="422" y="84" width="32" height="22" fill="#464b4e" stroke="#000" stroke-width="1.8"/>
      <rect x="412" y="24" width="34" height="18" fill="#7c8285" stroke="#000" stroke-width="1.8"/>
      <line x1="429" y1="42" x2="454" y2="62" stroke="#5b3f28" stroke-width="4"/>
      <text x="366" y="124" font-family="monospace" font-size="11" font-weight="bold" fill="#000">Bigorna (Marreta)</text>
      <text x="366" y="140" font-family="monospace" font-size="10.5" fill="#000">[F] Trocar receita</text>
      <text x="366" y="155" font-family="monospace" font-size="10.5" fill="#000">Pregos (1) · Faca (2)</text>
    </svg>`,
    lines: [
      'Aço: colete copos/talheres na prateleira ou na mata, flechas nas árvores e postes caídos. Derrube o quadro na parede para pregos e filepas.',
      'Forja e Gerador: derreta 1 Aço + 1 Madeira na forja para Ferro. Abasteça o gerador externo com madeira/filepas (TV ligada consome mais!).',
      'Bigorna (Marreta + [F]): forje Pregos (1 ferro), Faca (2 ferros) ou Armadilha de Ferro (2 ferros, prende o lobo ao pular a janela!). [K] arma armadilha, [J] alarme.',
    ],
  },
  {
    title: 'Alerta de Campo — A Criatura',
    svg: `<svg viewBox="0 0 520 165" width="100%" height="165" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <rect x="68" y="18" width="32" height="92" fill="#3b3228" stroke="#000" stroke-width="2"/>
      <line x1="68" y1="38" x2="40" y2="82" stroke="#3b3228" stroke-width="6"/>
      <line x1="100" y1="38" x2="128" y2="82" stroke="#3b3228" stroke-width="6"/>
      <ellipse cx="84" cy="60" rx="9" ry="15" fill="#170b0b" stroke="#000" stroke-width="1.5"/>
      <circle cx="84" cy="60" r="14" fill="none" stroke="#b5332a" stroke-width="1.5" stroke-dasharray="3,2"/>
      <text x="14" y="132" font-family="monospace" font-size="11" font-weight="bold" fill="#000">Imita tronco s/ cabeça</text>
      <text x="14" y="148" font-family="monospace" font-size="10.5" fill="#000">Alvo: BOCA no tronco</text>

      <rect x="180" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <path d="M214,62 Q260,28 306,62 Q260,96 214,62 Z" fill="#fff" stroke="#000" stroke-width="2"/>
      <circle cx="260" cy="62" r="14" fill="#3a453b" stroke="#000" stroke-width="1.8"/>
      <circle cx="260" cy="62" r="6" fill="#000"/>
      <line x1="216" y1="94" x2="304" y2="30" stroke="#b5332a" stroke-width="3.5"/>
      <text x="190" y="126" font-family="monospace" font-size="11" font-weight="bold" fill="#000">Regra de Visão</text>
      <text x="190" y="142" font-family="monospace" font-size="10.5" fill="#000">Só anda quando você</text>
      <text x="190" y="156" font-family="monospace" font-size="10.5" fill="#000">NÃO olha para ela</text>

      <rect x="356" y="4" width="160" height="157" rx="4" fill="#e6dcc2" stroke="#5b4a33" stroke-width="2"/>
      <rect x="372" y="24" width="128" height="28" rx="4" fill="#cfc3a6" stroke="#000" stroke-width="1.6"/>
      <text x="382" y="42" font-family="monospace" font-size="11" font-weight="bold" fill="#000">[Shift] Correr</text>
      <rect x="372" y="60" width="128" height="28" rx="4" fill="#cfc3a6" stroke="#000" stroke-width="1.6"/>
      <text x="382" y="78" font-family="monospace" font-size="11" font-weight="bold" fill="#000">[C / Ctrl] Agachar</text>
      <rect x="372" y="96" width="128" height="28" rx="4" fill="#cfc3a6" stroke="#000" stroke-width="1.6"/>
      <text x="382" y="114" font-family="monospace" font-size="11" font-weight="bold" fill="#000">[Botão Dir] Defender</text>
      <text x="366" y="146" font-family="monospace" font-size="10.5" fill="#000">Tiros/luzes atraem!</text>
    </svg>`,
    lines: [
      'Criatura-Árvore: não morre com 1 só tiro! A boca abriga o coração exposto — tiros, machado, faca ou marreta ali causam 3x mais dano. Corte o corpo caído p/ madeira escura.',
      'Lobo: uiva 5s antes de atacar e também resiste a mais de 1 tiro! Mire na boca/presas com escopeta, machado, faca ou marreta para dano crítico; esfole-o com [E] p/ vestir a pele.',
      'Controles: [1-4/Scroll] Armas · [C] Lanterna · [U] Trocar pilhas · [I] Bolsa (WASD) · [Tab/G] Guia · [K/J] Armadilhas.',
    ],
  },
  {
    title: 'Planta do Projeto — Torre de Rádio',
    action: 'placeTower',
    svg: `<svg viewBox="0 0 520 165" width="100%" height="165" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="512" height="157" rx="4" fill="#d9ceb1" stroke="#4d3d28" stroke-width="2" stroke-dasharray="6,4"/>
      <polygon points="100,145 118,95 148,95 166,145" fill="none" stroke="#3b4d36" stroke-width="2.5"/>
      <polygon points="118,95 126,52 140,52 148,95" fill="none" stroke="#3b4d36" stroke-width="2.2"/>
      <polygon points="126,52 129,20 137,20 140,52" fill="none" stroke="#3b4d36" stroke-width="2"/>
      <circle cx="133" cy="14" r="5" fill="#6be072" stroke="#000" stroke-width="1.4"/>
      <rect x="210" y="22" width="286" height="122" rx="3" fill="#ebe2c8" stroke="#6d593c" stroke-width="1.6"/>
      <text x="224" y="46" font-family="monospace" font-size="12.5" font-weight="bold" fill="#000">PAPEL DE MARCAÇÃO (TORRE)</text>
      <text x="224" y="68" font-family="monospace" font-size="11" fill="#000">1. Saia para área aberta fora da cabana.</text>
      <text x="224" y="88" font-family="monospace" font-size="11" fill="#000">2. Clique no papel abaixo para marcar a base.</text>
      <text x="224" y="108" font-family="monospace" font-size="11" fill="#000">3. Construa em 3 partes (50 / 25 / 15 mad.).</text>
      <text x="224" y="128" font-family="monospace" font-size="11" fill="#000">4. Leve o rádio ao topo e volte ao abrigo.</text>
    </svg>`,
    lines: [
      'Aperte [E] nesta página estando fora da cabana para posicionar a área base da Torre de Rádio no terreno à sua frente.',
      'Depois segure [E] mirando na base para erguer os 3 níveis e instale o rádio no topo.',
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

export function createBookOverlay(book, { onPlaceTower = null, isTowerPlaced = () => false } = {}) {
  if (typeof document === 'undefined') return { sync() {} };
  const overlay = document.createElement('div');
  overlay.id = 'craft-book';
  overlay.hidden = true;
  overlay.style.cssText = 'position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(8,10,12,.72);z-index:20;font-family:monospace;';

  const card = document.createElement('div');
  card.style.cssText = 'width:min(560px,92vw);background:#cfc3a6;color:#000;border:4px solid #3e4d37;padding:20px 24px;box-shadow:0 14px 40px rgba(0,0,0,.6);';

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #8a7759;padding-bottom:8px;margin-bottom:12px;';
  const title = document.createElement('h2');
  title.style.cssText = 'margin:0;font-size:18px;color:#000;';
  const pageNum = document.createElement('span');
  pageNum.style.cssText = 'font-size:13px;color:#000;';
  header.append(title, pageNum);

  const svgBox = document.createElement('div');
  svgBox.style.cssText = 'margin-bottom:10px;';

  const body = document.createElement('div');
  body.style.cssText = 'display:flex;flex-direction:column;gap:8px;font-size:13.5px;line-height:1.45;min-height:130px;';

  const actionBox = document.createElement('div');
  actionBox.style.cssText = 'margin-top:8px;display:none;align-items:center;gap:10px;';
  const actionBtn = document.createElement('button');
  actionBtn.type = 'button';
  actionBtn.style.cssText = 'background:#e8dec2;color:#000;border:2px dashed #4a3b26;padding:8px 14px;font:bold 13px monospace;cursor:pointer;box-shadow:2px 2px 0 #4a3b26;';
  const actionNote = document.createElement('span');
  actionNote.style.cssText = 'font-size:12px;color:#7a1f1a;font-weight:bold;';
  actionBox.append(actionBtn, actionNote);

  const footer = document.createElement('div');
  footer.style.cssText = 'margin-top:14px;padding-top:10px;border-top:1px solid #9d8b6e;display:flex;justify-content:space-between;font-size:12px;color:#000;';
  footer.textContent = '[A / D] Mudar página  ·  [Tab / G / Esc] Fechar guia';

  card.append(header, svgBox, body, actionBox, footer);
  overlay.append(card);
  document.body.append(overlay);

  const sync = () => {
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
      p.style.color = '#000';
      p.textContent = line;
      return p;
    }));
    const showTowerAction = page.action === 'placeTower' && typeof onPlaceTower === 'function';
    actionBox.style.display = showTowerAction ? 'flex' : 'none';
    if (showTowerAction) {
      const placed = isTowerPlaced();
      actionBtn.disabled = placed;
      actionBtn.textContent = placed ? '✓ Área base da torre posicionada' : '[E] Usar papel: Posicionar base da torre';
      actionBtn.style.opacity = placed ? '0.6' : '1';
      actionNote.textContent = '';
    }
  };

  const triggerAction = () => {
    if (!book.open || book.current().action !== 'placeTower' || !onPlaceTower) return false;
    const ok = onPlaceTower();
    if (!ok && !isTowerPlaced()) {
      actionNote.textContent = 'Saia para fora da cabana para marcar a base!';
    } else {
      sync();
    }
    return ok;
  };

  actionBtn.addEventListener('click', triggerAction);

  return { sync, triggerAction };
}
