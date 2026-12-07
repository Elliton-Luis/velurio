import * as THREE from 'three';

// Luz e sombra ambiente calculadas uma vez nos vértices, sem shadow maps.
export function bakeRoomLighting(geometry, x, y, z) {
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const wx = x + positions.getX(i), wy = y + positions.getY(i), wz = z + positions.getZ(i);
    const nx = normals.getX(i), ny = normals.getY(i), nz = normals.getZ(i);
    const dx = -wx, dy = 2.95 - wy, dz = -wz;
    const distance = Math.hypot(dx, dy, dz) || 1;
    const facing = Math.max(0, (nx * dx + ny * dy + nz * dz) / distance);
    const lamp = Math.max(0, 1 - distance / 8) * (0.2 + facing * 0.32);
    const moon = Math.max(0, -nx * .6 - nz * .8) * Math.max(0, 1 - Math.abs(wy - 1.9) / 3) * .13;
    const exteriorFace = (wz > 3.98 && nz > .5) || (wz < -3.98 && nz < -.5) ||
      (wx > 4.98 && nx > .5) || (wx < -4.98 && nx < -.5);
    // Luz externa dos postes da rua (+Z) e claridade fria noturna nas fachadas externas.
    const porchDist = Math.hypot(wx - 2.9, wy - 2.55, wz - 4.25);
    const streetBounce = exteriorFace
      ? (.22 + Math.max(0, nz) * .16 + Math.max(0, 1 - porchDist / 5.2) * .28)
      : 0;
    let occlusion = 1;
    if (wy < .2 && !exteriorFace) {
      for (const [cx, cz, hx, hz] of [[-1.2, .6, 1.35, .55], [-1.2, -3.35, 1.1, .425]]) {
        const edge = Math.hypot(Math.max(0, Math.abs(wx - cx) - hx), Math.max(0, Math.abs(wz - cz) - hz));
        occlusion *= 1 - .25 * Math.max(0, 1 - edge / 1.1);
      }
    }
    const base = (.46 + Math.max(0, ny) * .09 + lamp + streetBounce) * occlusion;
    colors[i * 3] = Math.min(1, base + lamp * .12 + streetBounce * .14);
    colors[i * 3 + 1] = Math.min(1, base + moon * .06 + streetBounce * .06);
    colors[i * 3 + 2] = Math.min(1, base + moon * .4);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

export function createBakedBox(w, h, d, x, y, z) {
  const segments = (size) => Math.max(1, Math.min(16, Math.ceil(size / .7)));
  return bakeRoomLighting(new THREE.BoxGeometry(w, h, d, segments(w), segments(h), segments(d)), x, y, z);
}
