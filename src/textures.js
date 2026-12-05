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
  } else if (kind === 'moon') {
    // Superfície lunar realista em estilo retrô: terras altas claras, mares escuros e crateras.
    ctx.fillStyle = '#d4d8d0'; ctx.fillRect(0, 0, 128, 128);
    // Manchas amplas dos mares lunares (regiões basálticas escuras).
    const maria = [
      [44, 42, 22, 16], [62, 34, 15, 13], [78, 52, 18, 14],
      [34, 62, 19, 20], [56, 68, 14, 11], [86, 70, 12, 10],
      [48, 26, 12, 9], [72, 40, 11, 12],
    ];
    for (const [mx, my, rx, ry] of maria) {
      for (let i = 0; i < 14; i++) {
        const ox = mx + (rand() - .5) * rx * .9;
        const oy = my + (rand() - .5) * ry * .9;
        const r = (rx + ry) * (.22 + rand() * .26);
        ctx.fillStyle = `rgba(82,88,86,${.12 + rand() * .14})`;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Textura granulada do regolito lunar.
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = rand() > .5 ? 'rgba(42,46,45,.14)' : 'rgba(242,245,236,.12)';
      ctx.fillRect(Math.floor(rand() * 128), Math.floor(rand() * 128), 1 + Math.floor(rand() * 3), 1 + Math.floor(rand() * 2));
    }
    // Crateras circulares com interior sombreado e borda iluminada.
    for (let i = 0; i < 26; i++) {
      const cx = 14 + rand() * 100;
      const cy = 14 + rand() * 100;
      const cr = 1.5 + rand() * 5.2;
      ctx.fillStyle = 'rgba(55,60,58,.32)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(242,246,238,.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx + .7, cy + .7, cr, Math.PI * .1, Math.PI * 1.1);
      ctx.stroke();
    }
    // Sombra suave de fase/terminador para dar volume esférico real.
    const grad = ctx.createLinearGradient(0, 0, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,248,.1)');
    grad.addColorStop(.58, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(14,18,22,.46)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  } else {
    const colors = { ground: '#657363', asphalt: '#5b5e59', metal: '#7b7c75', screen: '#343b39', glass: '#ced4d0', light: '#fff0cd' };
    ctx.fillStyle = colors[kind] ?? '#77776b'; ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 340; i++) {
      ctx.fillStyle = rand() > .5 ? 'rgba(24,27,22,.15)' : 'rgba(218,211,181,.1)';
      const w = kind === 'ground' ? 2 + rand() * 3 : 2 + rand() * 5;
      ctx.fillRect(Math.floor(rand() * 128), Math.floor(rand() * 128), w, 1 + Math.floor(rand() * 3));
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
  ctx.fillStyle = '#9ca195'; ctx.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 1500; i++) {
    const x = Math.floor(rand() * 128), y = Math.floor(rand() * 64);
    ctx.fillStyle = rand() < .58 ? 'rgba(18,22,16,.44)' : 'rgba(195,198,175,.16)';
    ctx.fillRect(x, y, 1 + Math.floor(rand() * 3), 1 + Math.floor(rand() * 2));
  }
  ctx.fillStyle = '#7e7a72'; ctx.fillRect(0, 64, 128, 64);
  for (let i = 0; i < 280; i++) {
    const x = Math.floor(rand() * 128), y = 64 + Math.floor(rand() * 64);
    ctx.fillStyle = rand() < .62 ? 'rgba(16,13,10,.48)' : 'rgba(175,168,154,.14)';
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
