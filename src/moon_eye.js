import * as THREE from 'three';

export function createMoonEye() {
  const eye = new THREE.Group();
  eye.name = 'moon_eye';

  const surface = (name, points, color, z) => {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, fog: false, side: THREE.DoubleSide }));
    mesh.name = name;
    mesh.position.z = z;
    mesh.userData.shotgunIgnore = true;
    eye.add(mesh);
  };

  // A abertura arredondada deixa o olho arregalado, sem franzir a pálpebra.
  surface('moon_socket', [[-2.12, .05], [-1.8, .95], [-1.25, 1.52], [-.56, 1.75], [0, 1.82], [.56, 1.75], [1.25, 1.52], [1.8, .95], [2.12, .05], [1.77, -.91], [1.14, -1.46], [0, -1.68], [-1.14, -1.46], [-1.77, -.91]], 0x310302, 2.42);
  surface('moon_sclera', [[-1.94, .04], [-1.64, .86], [-1.14, 1.34], [-.55, 1.53], [0, 1.6], [.55, 1.53], [1.14, 1.34], [1.64, .86], [1.94, .04], [1.64, -.78], [1.04, -1.21], [0, -1.43], [-1.04, -1.21], [-1.64, -.78]], 0xd8ac96, 2.44);

  // Veias ramificadas são triângulos reunidos em um único desenho.
  const branches = [
    [[-1.84, .08], [-1.44, .11], [-1.18, .35], [-.84, .37], [-.62, .55]],
    [[-1.45, .1], [-1.18, -.13], [-.9, -.17], [-.7, -.35]],
    [[-1.55, -.53], [-1.23, -.45], [-1.04, -.66], [-.72, -.68], [-.5, -.92]],
    [[-1.33, .68], [-1.06, .56], [-.88, .7], [-.63, .69]],
    [[-1.03, -1.13], [-.83, -.88], [-.55, -.82], [-.41, -.61]],
    [[1.84, .08], [1.45, .14], [1.18, .36], [.84, .32], [.58, .52]],
    [[1.44, .12], [1.22, -.12], [.92, -.15], [.72, -.38]],
    [[1.55, -.53], [1.23, -.43], [1.02, -.65], [.71, -.69], [.49, -.92]],
    [[1.31, .68], [1.07, .55], [.86, .71], [.6, .68]],
    [[1.02, -1.13], [.83, -.9], [.54, -.81], [.4, -.61]],
    [[-.45, 1.2], [-.36, .96], [-.16, .81], [-.11, .59]],
    [[.44, 1.2], [.35, .96], [.15, .82], [.1, .6]],
    [[0, -1.35], [-.11, -1.07], [.03, -.84], [-.09, -.62]],
  ];
  const positions = [];
  for (const branch of branches) for (let i = 1; i < branch.length; i++) {
    const [x1, y1] = branch[i - 1];
    const [x2, y2] = branch[i];
    const length = Math.hypot(x2 - x1, y2 - y1);
    const width = .035 * (1 - .55 * (i - 1) / branch.length);
    const nx = -(y2 - y1) / length * width;
    const ny = (x2 - x1) / length * width;
    positions.push(x1 + nx, y1 + ny, 2.46, x1 - nx, y1 - ny, 2.46, x2 + nx, y2 + ny, 2.46,
      x1 - nx, y1 - ny, 2.46, x2 - nx, y2 - ny, 2.46, x2 + nx, y2 + ny, 2.46);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const veins = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0x8e110e, side: THREE.DoubleSide, fog: false }));
  veins.name = 'moon_veins';
  veins.userData.shotgunIgnore = true;
  eye.add(veins);
  surface('moon_brow', [[-2.05, .4], [-1.73, 1.2], [-1.08, 1.72], [-.45, 1.91], [0, 1.97], [.45, 1.91], [1.08, 1.72], [1.73, 1.2], [2.05, .4], [1.64, .86], [1.14, 1.34], [.55, 1.53], [0, 1.6], [-.55, 1.53], [-1.14, 1.34], [-1.64, .86]], 0x510805, 2.48);
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(.13, 12), new THREE.MeshBasicMaterial({ color: 0x130403, fog: false }));
  pupil.name = 'moon_pupil';
  pupil.position.z = 2.49;
  pupil.userData.shotgunIgnore = true;
  eye.add(pupil);
  return eye;
}
