import * as THREE from 'three';

function random(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

export function makeTexture(kind, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const rand = random(kind === 'wall' ? 101 : kind === 'wood' ? 202 : 303);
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
  } else {
    ctx.fillStyle = '#4c594a'; ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(25,30,22,.12)' : 'rgba(175,168,134,.09)';
      ctx.fillRect(rand() * 128, rand() * 128, 2 + rand() * 5, 2 + rand() * 5);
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
