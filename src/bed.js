// Cama simples encostada no canto esquerdo frontal da sala.
export function createBed(box, materials) {
  const x = -4.22;
  const z = 2.8;
  const woodParts = [
    // Base e laterais da estrutura de madeira.
    box(x, .26, z, 1.12, .14, 1.86, materials.wood, true),
    // Cabeceira e peseira com painéis e pés nos cantos.
    box(x, .68, 3.76, .96, .48, .08, materials.wood, true),
    box(x, .36, 1.84, .96, .28, .08, materials.wood, true),
  ];

  for (const px of [-4.73, -3.71]) {
    woodParts.push(box(px, .48, 3.76, .12, .96, .12, materials.trim, true));
    woodParts.push(box(px, .28, 1.84, .12, .56, .12, materials.trim, true));
  }

  const softParts = [
    // Colchão, cobertor dobrado e travesseiro com comportamento de estofado.
    box(x, .42, z, 1.02, .18, 1.82, materials.fabric, true),
    box(x, .515, 2.46, 1.04, .04, 1.16, materials.blanket ?? materials.fabric, false),
    box(x, .56, 3.44, .68, .1, .36, materials.pillow ?? materials.fabric, false),
  ];

  return { softParts, woodParts };
}
