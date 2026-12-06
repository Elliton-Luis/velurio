import * as THREE from 'three';

const aimRay = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);

export function pickAimedTarget(camera, entries) {
  camera.updateMatrixWorld(true);
  aimRay.camera = camera;
  aimRay.setFromCamera(center, camera);
  let best = null;
  for (const entry of entries) {
    if (entry.when && !entry.when()) continue;
    const maxDist = entry.reach ?? 2.3;
    const objects = (Array.isArray(entry.objects) ? entry.objects : [entry.objects]).filter(Boolean);
    if (!objects.length) continue;
    aimRay.far = maxDist;
    const hits = aimRay.intersectObjects(objects, true)
      .filter((h) => h.object.visible && !h.object.userData.shotgunImpact && !h.object.userData.axeImpact);
    if (hits.length && (!best || hits[0].distance < best.distance)) {
      best = { ...entry, distance: hits[0].distance, hit: hits[0] };
    }
  }
  return best;
}
