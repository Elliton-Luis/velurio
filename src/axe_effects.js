import * as THREE from 'three';

export class AxeEffects {
  constructor(scene, camera, { maxMarks = 400, sound = () => {} } = {}) {
    this.scene = scene;
    this.camera = camera;
    this.maxMarks = maxMarks;
    this.sound = sound;
    this.marks = [];
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 3.1;
    this.slashGeo = new THREE.BoxGeometry(.24, .018, .016);
    this.slashMat = new THREE.MeshBasicMaterial({ color: 0x141210, polygonOffset: true, polygonOffsetFactor: -3 });
    this.direction = new THREE.Vector3();
    this.normal = new THREE.Vector3();
  }

  strike(tool = 'axe') {
    this.camera.updateMatrixWorld(true);
    this.raycaster.camera = this.camera;
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this.camera.getWorldDirection(this.direction);

    const targets = this.scene.children.filter((child) => child !== this.camera);
    for (const target of targets) target.traverse((object) => {
      if (object.isInstancedMesh && object.count > 0) object.computeBoundingSphere();
    });

    const hits = this.raycaster.intersectObjects(targets, true)
      .filter((item) => !item.object.userData.shotgunIgnore && !item.object.userData.shotgunImpact && !item.object.userData.axeImpact &&
        item.object.visible && item.object.name !== 'moon' && item.object.name !== 'moon_glow');

    const hit = hits[0];
    if (!hit) return false;

    const target = hit.object;
    if (tool === 'knife' && target.userData.onKnifeHit) {
      target.userData.onKnifeHit(hit, this.direction);
    } else if (tool === 'hammer' && target.userData.onHammerHit) {
      target.userData.onHammerHit(hit, this.direction);
    } else if (target.userData.onAxeHit) {
      target.userData.onAxeHit(hit, this.direction, tool);
    } else if (tool === 'axe' && target.userData.onShot) {
      target.userData.onShot(hit, this.direction);
    } else {
      this.sound(tool === 'hammer' ? 'metal' : 'wood');
    }

    // Adiciona a listra de corte em tudo que o machado acertar (se o objeto ainda estiver na cena).
    if (target.parent && !target.userData.skipAxeMark) {
      this.normal.copy(hit.face?.normal || new THREE.Vector3(0, 1, 0))
        .transformDirection(target.matrixWorld).normalize();
      const mark = new THREE.Mesh(this.slashGeo, this.slashMat);
      mark.position.copy(hit.point).addScaledVector(this.normal, .006);
      mark.lookAt(mark.position.clone().add(this.normal));
      mark.rotateZ(.55 + (Math.random() - .5) * .4);
      mark.userData.shotgunImpact = true;
      mark.userData.axeImpact = true;

      if (target.userData.attachImpact) {
        target.worldToLocal(mark.position);
        const targetQuat = target.getWorldQuaternion(new THREE.Quaternion());
        mark.quaternion.premultiply(targetQuat.invert());
        target.add(mark);
      } else {
        this.scene.add(mark);
      }

      this.marks.push({ mesh: mark, parent: mark.parent });
      if (this.marks.length > this.maxMarks) {
        const oldest = this.marks.shift();
        oldest.parent?.remove(oldest.mesh);
      }
    }
    return true;
  }
}
