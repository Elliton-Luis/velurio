import * as THREE from 'three';

export const TV_LORE_LINES = [
  'ATENÇÃO: Bolhas escuras impenetráveis surgiram em várias regiões.',
  'Milhares de pessoas ficaram presas lá dentro. Procure abrigo.',
  'Reforce portas e janelas. Evite sair no escuro.',
  'Cientistas detectaram uma falha: leve um rádio acima da névoa.',
  'Construa uma torre, instale o rádio no topo e volte ao abrigo.',
];

const SLIDE_DURATION = 4.6;

function drawTvSlide(ctx, index, glitch, time) {
  ctx.fillStyle = '#18201e';
  ctx.fillRect(0, 0, 64, 48);

  // Barra superior de transmissão de emergência.
  ctx.fillStyle = index === 4 ? '#6e2323' : '#2f453e';
  ctx.fillRect(0, 0, 64, 8);
  ctx.fillStyle = '#cfd8ce';
  ctx.fillRect(3, 3, 18, 2);

  if (index === 0) {
    // Globo com bolhas escuras.
    ctx.strokeStyle = '#738b82';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(32, 27, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#070809';
    for (const [bx, by, r] of [[25, 22, 4], [38, 25, 5], [31, 33, 3.5]]) {
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (index === 1) {
    // Cabana isolada dentro de uma bolha escura.
    ctx.fillStyle = '#07090a';
    ctx.beginPath();
    ctx.arc(32, 28, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9aa498';
    ctx.fillRect(26, 27, 12, 9);
    ctx.fillStyle = '#d9be82';
    ctx.fillRect(30, 30, 3, 3);
  } else if (index === 2) {
    // Casa com tábuas / barricada.
    ctx.fillStyle = '#7c857c';
    ctx.fillRect(18, 20, 28, 18);
    ctx.fillStyle = '#252927';
    ctx.fillRect(28, 26, 8, 12);
    ctx.fillStyle = '#a88658';
    ctx.fillRect(25, 28, 14, 2);
    ctx.fillRect(25, 33, 14, 2);
  } else if (index === 3) {
    // Torre de rádio alcançando sinal acima da névoa.
    ctx.fillStyle = '#404c47';
    ctx.fillRect(0, 31, 64, 17);
    ctx.fillStyle = '#b4beb2';
    ctx.fillRect(30, 14, 4, 26);
    ctx.fillStyle = '#e5cf8e';
    ctx.fillRect(29, 12, 6, 2);
    ctx.strokeStyle = '#9ac7b8';
    ctx.beginPath();
    ctx.arc(32, 13, 6 + Math.floor((time * 4) % 4), Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    // Alerta final: silhueta de árvore/criatura na escuridão.
    ctx.fillStyle = '#090b0c';
    ctx.fillRect(0, 8, 64, 40);
    ctx.fillStyle = '#2c3430';
    ctx.fillRect(30, 14, 4, 28);
    ctx.fillRect(24, 20, 2, 14);
    ctx.fillRect(38, 20, 2, 14);
    ctx.fillStyle = '#c94c4c';
    ctx.fillRect(30, 22, 4, 2);
  }

  // Interferência / estática periódica na imagem.
  if (glitch > 0) {
    for (let i = 0; i < 42; i++) {
      const gx = Math.floor(((i * 37 + time * 190) % 64));
      const gy = Math.floor(((i * 53 + time * 130) % 48));
      ctx.fillStyle = i % 2 ? 'rgba(220,228,220,.55)' : 'rgba(12,14,14,.65)';
      ctx.fillRect(gx, gy, 4 + (i % 6), 1);
    }
  }
}

export function createTvBroadcast(screenMesh) {
  let canvas = null;
  let ctx = null;
  let texture = null;
  if (typeof document !== 'undefined') {
    canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 48;
    ctx = canvas.getContext('2d');
    texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    if (screenMesh?.material) {
      screenMesh.material = screenMesh.material.clone();
      screenMesh.material.map = texture;
      screenMesh.material.color.setHex(0xd8e0d8);
      screenMesh.material.needsUpdate = true;
    }
  }
  return {
    time: 0,
    slideIndex: 0,
    counter: 0,
    heard: new Set(),
    heardAll: false,
    glitch: false,
    wasGlitch: false,
    caption: '',
    canvas,
    ctx,
    texture,
    screenMesh,
  };
}

export function stepTvBroadcast(tv, dt, broken, listenerPos, tvPos, onStatic = () => {}) {
  if (!tv) return '';
  if (broken) {
    tv.caption = '';
    tv.glitch = false;
    return '';
  }

  tv.time = (tv.time + dt) % (TV_LORE_LINES.length * SLIDE_DURATION);
  const nextSlide = Math.floor(tv.time / SLIDE_DURATION);
  if (nextSlide !== tv.slideIndex) {
    tv.slideIndex = nextSlide;
    tv.counter++;
  }

  const nearTv = !listenerPos || !tvPos || listenerPos.distanceTo(tvPos) < 6.5;
  if (nearTv) {
    tv.heard.add(tv.slideIndex);
    if (tv.heard.size >= TV_LORE_LINES.length) tv.heardAll = true;
  }

  // Só entra em interferência determinística depois que todas as 5 falas foram ouvidas ao menos uma vez.
  const slideProgress = (tv.time % SLIDE_DURATION) / SLIDE_DURATION;
  tv.glitch = tv.heardAll && (tv.counter % 2 === 1) && slideProgress >= .55 && slideProgress < .75;
  if (tv.glitch && !tv.wasGlitch && nearTv) onStatic('static');
  tv.wasGlitch = tv.glitch;

  if (tv.ctx && tv.texture) {
    drawTvSlide(tv.ctx, tv.slideIndex, tv.glitch ? 1 : 0, tv.time);
    tv.texture.needsUpdate = true;
  }

  if (!nearTv) {
    tv.caption = '';
  } else if (tv.glitch) {
    tv.caption = '[TV — interferência] ...';
  } else {
    tv.caption = `TV: ${TV_LORE_LINES[tv.slideIndex]}`;
  }
  return tv.caption;
}
