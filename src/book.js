import * as THREE from 'three';

export const BOOK_POS = { x: 2.55, y: .83, z: -.55, reach: 1.8 };

export const BOOK_PAGES = [
  {
    title: 'Diário — Dentro da Bolha',
    lines: [
      'Bolhas escuras impenetráveis isolaram áreas inteiras. A estrada aqui dentro dá voltas em si mesma — não há saída andando.',
      'A TV e o rádio avisam para manter as luzes acesas e reforçar o abrigo. O resgate exige levar um rádio acima da névoa em uma torre.',
      'Algo na mata imita troncos altos: não tem cabeça, tem braços longos e uma boca no tronco. Se a Lua ficar vermelha, não provoque.',
    ],
  },
  {
    title: 'Forja, Aço e Bigorna',
    lines: [
      'Na prateleira da casa há copos, pratos e talheres de aço. Pegar esses itens sacrifica o que restou na cabana, mas permite forjar.',
      'Na Forja: use 1 Aço + 1 Madeira como combustível para derreter em Ferro.',
      'Na Bigorna: pegue a Marreta, escolha a receita com [F] e bata na bigorna. Cada golpe faz barulho alto e pode atrair a criatura!',
      'Receitas: Pregos (1 Ferro -> 4 Pregos, dobram a resistência das tábuas) e Faca (2 Ferros -> arma leve corpo a corpo).',
    ],
  },
  {
    title: 'Sobrevivência e Abrigo',
    lines: [
      'Machado (parede): corta árvores em V (mais de 70% derruba para o lado oposto; dois lados cai para trás) e extrai madeira.',
      'Barricadas: [B] coloca tábua (3 na porta, 5 em cada janela), [N] retira. Se tiver pregos, a tábua fica reforçada.',
      'Geladeira: [E] abre/fecha a porta (luz interna acende ao abrir). Com ela aberta, [E] entra para se esconder.',
      'Controles: [1-4/Scroll] Troca itens · [Botão Esq.] Ataca/Bate · [Botão Dir.] Defende · [C/Ctrl] Agacha · [Shift] Corre.',
    ],
  },
];

export function createBookPickup(scene, woodMap = null) {
  const group = new THREE.Group();
  group.position.set(BOOK_POS.x, BOOK_POS.y, BOOK_POS.z);
  group.rotation.y = .35;
  const coverMat = new THREE.MeshLambertMaterial({ color: 0x4b3123, map: woodMap, flatShading: true });
  const pageMat = new THREE.MeshLambertMaterial({ color: 0xd6ccb4, flatShading: true });
  const cover = new THREE.Mesh(new THREE.BoxGeometry(.26, .035, .34), coverMat);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(.24, .025, .31), pageMat);
  pages.position.x = .008;
  group.add(cover, pages);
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
  card.style.cssText = 'width:min(540px,90vw);background:#cfc3a6;color:#231c15;border:4px solid #4a3525;padding:22px 24px;box-shadow:0 14px 40px rgba(0,0,0,.6);';

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #8a7759;padding-bottom:8px;margin-bottom:12px;';
  const title = document.createElement('h2');
  title.style.cssText = 'margin:0;font-size:18px;';
  const pageNum = document.createElement('span');
  pageNum.style.cssText = 'font-size:13px;color:#5a4936;';
  header.append(title, pageNum);

  const body = document.createElement('div');
  body.style.cssText = 'display:flex;flex-direction:column;gap:10px;font-size:14px;line-height:1.45;min-height:175px;';

  const footer = document.createElement('div');
  footer.style.cssText = 'margin-top:16px;padding-top:10px;border-top:1px solid #9d8b6e;display:flex;justify-content:space-between;font-size:12px;color:#4f4030;';
  footer.textContent = '[A / D] Mudar página  ·  [Tab / G / Esc] Fechar livro';

  card.append(header, body, footer);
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
      body.replaceChildren(...page.lines.map((line) => {
        const p = document.createElement('p');
        p.style.margin = '0';
        p.textContent = line;
        return p;
      }));
    },
  };
}
