import * as THREE from 'three';

function random(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

export function makeTexture(kind, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const seeds = { wall: 101, wood: 202, fabric: 303, ground: 404, asphalt: 505, metal: 606, screen: 707, moon: 808, glass: 909, light: 1001 };
  const rand = random(seeds[kind] ?? 303);
  if (kind === 'wall') {
    ctx.fillStyle = '#827e6d'; ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 120; i++) {
      const v = 75 + Math.floor(rand() * 35);
      ctx.fillStyle = `rgba(${v},${v},${v - 12},0.12)`;
      ctx.fillRect(rand() * 128, rand() * 128, 4 + rand() * 18, 2 + rand() * 12);
    }
    ctx.fillStyle = 'rgba(40,36,29,0.2)'; ctx.fillRect(0, 122, 128, 6);
  } else if (kind === 'wood') {
    ctx.fillStyle = '#584738'; ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 32) {
      ctx.fillStyle = y % 64 ? '#756049' : '#6b5641'; ctx.fillRect(0, y + 1, 128, 30);
      ctx.fillStyle = '#3e3229'; ctx.fillRect(0, y, 128, 2);
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = `rgba(35,25,18,${0.1 + rand() * 0.2})`;
        ctx.fillRect(rand() * 128, y + rand() * 30, 5 + rand() * 32, 1);
      }
      ctx.fillStyle = '#44362d'; ctx.fillRect(y % 64 ? 32 : 96, y, 2, 32);
    }
  } else if (kind === 'fabric') {
    ctx.fillStyle = '#4c594a'; ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(25,30,22,.12)' : 'rgba(175,168,134,.09)';
      ctx.fillRect(rand() * 128, rand() * 128, 2 + rand() * 5, 2 + rand() * 5);
    }
  } else {
    const colors = { ground: '#657363', asphalt: '#5b5e59', metal: '#7b7c75', screen: '#343b39', moon: '#deded0', glass: '#ced4d0', light: '#fff0cd' };
    ctx.fillStyle = colors[kind] ?? '#77776b'; ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 340; i++) {
      ctx.fillStyle = rand() > .5 ? 'rgba(24,27,22,.15)' : 'rgba(218,211,181,.1)';
      const w = kind === 'ground' ? 2 + rand() * 3 : 2 + rand() * 5;
      ctx.fillRect(Math.floor(rand() * 128), Math.floor(rand() * 128), w, 1 + Math.floor(rand() * 3));
    }
    if (kind === 'moon') for (let i = 0; i < 18; i++) {
      const x = Math.floor(rand() * 128), y = Math.floor(rand() * 128), r = 2 + Math.floor(rand() * 7);
      ctx.fillStyle = 'rgba(65,70,66,.2)'; ctx.fillRect(x, y, r * 2, r);
      ctx.fillStyle = 'rgba(245,245,225,.16)'; ctx.fillRect(x + 1, y + r, r * 2 - 2, 1);
    }
  }
  const image = ctx.getImageData(0, 0, 128, 128);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (rand() - .5) * 22;
    for (let c = 0; c < 3; c++) image.data[i + c] = Math.max(0, Math.min(255, image.data[i + c] + n));
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Atlas acromático: folhas acima, casca abaixo. As cores vêm dos vértices da árvore.
export function makeForestTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const rand = random(929);
  ctx.fillStyle = '#d1d1c9'; ctx.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 1500; i++) {
    const x = Math.floor(rand() * 128), y = Math.floor(rand() * 64);
    ctx.fillStyle = rand() < .5 ? 'rgba(38,42,32,.28)' : 'rgba(250,248,220,.25)';
    ctx.fillRect(x, y, 1 + Math.floor(rand() * 3), 1 + Math.floor(rand() * 2));
  }
  ctx.fillStyle = '#bcbcb3'; ctx.fillRect(0, 64, 128, 64);
  for (let i = 0; i < 250; i++) {
    const x = Math.floor(rand() * 128), y = 64 + Math.floor(rand() * 64);
    ctx.fillStyle = rand() < .5 ? 'rgba(35,30,25,.3)' : 'rgba(240,235,220,.18)';
    ctx.fillRect(x, y, 1 + Math.floor(rand() * 2), 2 + Math.floor(rand() * 12));
  }
  const img = ctx.getImageData(0, 0, 128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - .5) * 26;
    for (let c = 0; c < 3; c++) img.data[i + c] = Math.max(0, Math.min(255, img.data[i + c] + n));
  }
  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
