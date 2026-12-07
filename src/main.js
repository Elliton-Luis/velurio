import * as THREE from 'three';
import '../style.css';
import { makeTexture } from './textures.js';
import { PLAYER, roomBoundaries, stepMovement } from './movement.js';
import { createExterior, stepClouds, updateExteriorLOD, updateMoon } from './exterior.js';
import { createBakedBox } from './baked_lighting.js';
import { createDoor, DOOR, stepDoor, toggleDoor } from './door.js';
import { nearestSeat, sitDown, standUp } from './sofa.js';
import { canRestOnBed, createBed, restOnBed } from './bed.js';
import { createPlayerStatus, createStatusOverlay } from './status.js';
import { createTrapSystem } from './traps.js';
import { collectPostFirewood, makeBreakableDoor, makeBreakableGlass, makeBreakableLamp, makeBreakablePost, makeBreakableRadio, makeBreakableSofa, makeBreakableTv, makeBreakableWood, stepBrokenPosts, stepFallingShards } from './breakables.js';
import { makeBreakableForest, stepFallenTrees, wrapPlayer } from './forest.js';
import { carryRadio, createRadioBroadcast, dropRadio, isNearRadio, radioVolume, stepRadioBroadcast, toggleRadio } from './radio.js';
import { RADIO_SUBTITLES, subtitleAt } from './subtitles.js';
import { createTvBroadcast, isNearTv, stepTvBroadcast, toggleTv } from './tv.js';
import { Shotgun, SHOTGUN } from './shotgun.js';
import { createShotgunModel, updateShotgunModel } from './shotgun_visual.js';
import { ShotgunEffects } from './shotgun_effects.js';
import { collectShell, createShellPickups, nearestShell } from './shell_pickups.js';
import { Axe, AXE_MOUNT } from './axe.js';
import { createAxeModel, createAxeMount, updateAxeModel } from './axe_visual.js';
import { AxeEffects } from './axe_effects.js';
import { canUseFridge, closeFridge, createFridge, enterFridge, exitFridge, openFridge, stepFridge } from './fridge.js';
import { createMoonVoice } from './moon_voice.js';
import { canSeeTreeMonster, monsterCanReachPlayer, updateMonsterLight, updateTreeMonster } from './tree_monster.js';
import { updateWolf, wolfCanReachPlayer } from './wolf.js';
import { collectDroppedWood, collectWood, createBarricades, dropWood, nearestDroppedWood, nearestUncutLog, nearestWood, totalWood, WOOD_CAPACITY } from './survival.js';
import { CRATE_CAPACITY, CRATE_COST, createWoodCrateSystem } from './wood_crate.js';
import { ANVIL_POS, collectShelfItem, createForgeStation, createSteelShelf, Hammer, nearestShelfItem } from './forge.js';
import { createHammerModel, createKnifeModel, createNailsModel, updateHammerModel, updateKnifeModel, updateKnifePickup, updateNailsPickup } from './hammer_visual.js';
import { CraftBook, createBookOverlay, createBookPickup } from './book.js';
import { collectVisibleBagItems, createBagModel, createBagOverlay, RusticBag, updateBagModel } from './bag.js';
import { CANDLE_COST, createLightSourceSystem, TORCH_COST } from './lights.js';
import { setupCheats } from './cheats.js';
import { pickAimedTarget } from './aim.js';
import { createGenerator } from './generator.js';
import { createRadioTower, stepTowerClimb, TOWER_COST } from './tower.js';
import { createForestLoot, createWallPainting } from './forest_loot.js';
import { createFlashlightSystem } from './flashlight.js';
import { createDeathSequence } from './death_anim.js';
import { createWorkbench } from './workbench.js';
import { createAbandonedShed, SHED_WALL_HITS } from './shed.js';

const container = document.querySelector('#game');
const intro = document.querySelector('#intro');
const status = document.querySelector('#status');
const interaction = document.querySelector('#interaction');
const subtitle = document.querySelector('#subtitle');
const deathScreen = document.querySelector('#death-screen');
let playerDead = false;
document.querySelector('#restart').addEventListener('click', () => window.location.reload());
const weaponHud = document.querySelector('#weapon-hud');
const inventoryHud = document.querySelector('#inventory-hud');
const inventory = { wood: 0, darkWood: 0, kindling: 0, steel: 0, iron: 0, nails: 0, wax: 0, torches: 0, candles: 0, bearTraps: 0, tinAlarms: 0, knife: false, wolfPelt: false, wearingWolfPelt: false };
const droppedPlanks = [];
const voiceSample = new Audio(`${import.meta.env.BASE_URL}audio/radio_teste.mp3?v=2`);
voiceSample.preload = 'none';
let radioError = false;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = false;
renderer.setPixelRatio(0.65);
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const calmSkyColor = new THREE.Color(0x0a0f14);
const angrySkyColor = new THREE.Color(0x040507);
const calmMoonLightColor = new THREE.Color(0x7488a8);
const angryMoonLightColor = new THREE.Color(0x6e2a2a);
scene.background = calmSkyColor.clone();
scene.fog = new THREE.Fog(0x0a0f14, 5, 27);
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 100);
camera.rotation.order = 'YXZ';
scene.add(camera);
const hemiLight = new THREE.HemisphereLight(0x5a6a82, 0x1c1a19, 0.36);
scene.add(hemiLight);
const moonlight = new THREE.DirectionalLight(0x7488a8, 0.28);
moonlight.position.set(-5, 8, -4);
scene.add(moonlight);
const roomLight = new THREE.PointLight(0xe5c898, 8.5, 12);
roomLight.position.set(0, 3, 0);
scene.add(roomLight);
// Única luz dinâmica compartilhada pelo poste aceso mais próximo para iluminar fachada e itens na mão sem pesar na GPU.
const streetPoolLight = new THREE.PointLight(0xe8d0a3, 7.5, 15);
scene.add(streetPoolLight);
const material = (color, map = null) => new THREE.MeshLambertMaterial({ color, map, flatShading: true, vertexColors: true });
const materials = {
  wall: material(0xffffff, makeTexture('wall', 2, 1)),
  floor: material(0xffffff, makeTexture('wood', 4, 4)),
  fabric: material(0xffffff, makeTexture('fabric', 1, 1)),
  pillow: material(0xe6dfd3, makeTexture('fabric', 1, 1)),
  blanket: material(0x9ca49b, makeTexture('fabric', 1, 1)),
  wood: material(0xffffff, makeTexture('wood', 1, 1)),
  trim: material(0xc3b8a1, makeTexture('wood')), ceiling: material(0xa5a69b, makeTexture('wall', 2, 2)),
  tv: material(0xa0a09a, makeTexture('metal')), screen: new THREE.MeshBasicMaterial({ color: 0x9b9f9b, map: makeTexture('screen') }),
  glass: new THREE.MeshBasicMaterial({ color: 0x98acbd, map: makeTexture('glass'), transparent: true, opacity: 0.08, depthWrite: false }),
};
const exterior = createExterior(scene);
const moonMesh = exterior.getObjectByName('moon');
const baseRoomBounds = roomBoundaries();
// Divide o colisor da parede leste (índice 1: x 4.9..5.1, z -4.1..4.1) para permitir o tapume quebrável em z -1.65..-.35.
const cabinBreachBox = { minX: 4.9, maxX: 5.1, minY: 0, maxY: 2.15, minZ: -1.65, maxZ: -.35 };
const boxes = [
  baseRoomBounds[0],
  { minX: 4.9, maxX: 5.1, minY: 0, maxY: 3.4, minZ: -4.1, maxZ: -1.65 },
  { minX: 4.9, maxX: 5.1, minY: 0, maxY: 3.4, minZ: -.35, maxZ: 4.1 },
  { minX: 4.9, maxX: 5.1, minY: 2.15, maxY: 3.4, minZ: -1.65, maxZ: -.35 },
  cabinBreachBox,
  ...baseRoomBounds.slice(2),
  ...exterior.userData.colliders,
];
const activeColliders = [];
function box(x, y, z, w, h, d, mat, solid = true) {
  const geometry = mat.vertexColors ? createBakedBox(w, h, d, x, y, z) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  if (solid) {
    mesh.userData.collider = { minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2 };
    boxes.push(mesh.userData.collider);
  }
  return mesh;
}

// Aberturas modeladas nas paredes; os vidros e as paredes mantêm a sala fechada.
box(0, -0.1, 0, 10, 0.2, 8, materials.floor);
box(0, 3.45, 0, 10, 0.2, 8, materials.ceiling, true);
box(-1.4, 1.7, 4, 7.2, 3.4, 0.2, materials.wall, true);
box(4.3, 1.7, 4, 1.4, 3.4, 0.2, materials.wall, true);
box(2.9, 2.925, 4, 1.4, .95, .2, materials.wall, true);
// Parede leste dividida com tapume de emergência quebrável (dá acesso direto ao alpendre da forja).
box(5, 1.7, -2.825, 0.2, 3.4, 2.35, materials.wall, false);
box(5, 1.7, 1.825, 0.2, 3.4, 4.35, materials.wall, false);
box(5, 2.775, -1.0, 0.2, 1.25, 1.3, materials.wall, false);
const cabinTimberMat = new THREE.MeshLambertMaterial({ color: 0x94785c, map: materials.wood.map, flatShading: true });
const cabinRoofMat = new THREE.MeshLambertMaterial({ color: 0x626b72, map: materials.tv.map, flatShading: true });
const cabinChimneyMat = new THREE.MeshLambertMaterial({ color: 0x786d64, map: materials.wall.map, flatShading: true });
const breachPlankMat = new THREE.MeshLambertMaterial({ color: 0x9e7d56, map: materials.wood.map, flatShading: true });
const cabinBreachGroup = new THREE.Group();
const cabinBreachPlanks = [];
for (let i = 0; i < 5; i++) {
  const p = new THREE.Mesh(new THREE.BoxGeometry(.12, .38, 1.28), breachPlankMat);
  p.position.set(5, .24 + i * .42, -1.0);
  p.rotation.x = (i % 2 ? 1 : -1) * .02;
  cabinBreachGroup.add(p);
  cabinBreachPlanks.push(p);
}
const breachBrace = new THREE.Mesh(new THREE.BoxGeometry(.14, 1.85, .14), cabinTimberMat);
breachBrace.position.set(5, 1.08, -1.0);
breachBrace.rotation.x = .52;
cabinBreachGroup.add(breachBrace);
scene.add(cabinBreachGroup);
const cabinBreach = {
  group: cabinBreachGroup,
  hits: 0,
  broken: false,
  hit() {
    if (this.broken) return false;
    this.hits++;
    const keep = Math.max(0, 5 - this.hits * 2);
    cabinBreachPlanks.forEach((p, idx) => { p.visible = idx < keep; });
    breachBrace.visible = this.hits < 2;
    if (this.hits >= 3) {
      this.broken = true;
      cabinBreachGroup.visible = false;
      const idx = boxes.indexOf(cabinBreachBox);
      if (idx >= 0) boxes.splice(idx, 1);
    }
    return true;
  },
};

// Estrutura externa da cabana principal: telhado em duas águas, oitões, toras de canto, chaminé e alpendre frontal.
{
  const cabinExt = new THREE.Group();
  cabinExt.name = 'cabin_exterior';
  const makeGable = (spanZ, h, thick) => {
    const hz = spanZ / 2, hx = thick / 2;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      hx, 0, hz, hx, 0, -hz, hx, h, 0,
      -hx, 0, -hz, -hx, 0, hz, -hx, h, 0,
    ], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([
      0, 0, 1, 0, .5, 1,
      0, 0, 1, 0, .5, 1,
    ], 2));
    geo.computeVertexNormals();
    return geo;
  };
  const gableGeo = makeGable(8.2, 1.62, .22);
  const gableMat = new THREE.MeshLambertMaterial({ color: 0x76624c, map: materials.wood.map, flatShading: true });
  for (const gx of [-5.0, 5.0]) {
    const g = new THREE.Mesh(gableGeo, gableMat);
    g.position.set(gx, 3.52, 0);
    cabinExt.add(g);
  }
  const slopeN = new THREE.Mesh(new THREE.BoxGeometry(10.9, .13, 4.86), cabinRoofMat);
  slopeN.position.set(0, 4.34, -2.22);
  slopeN.rotation.x = -.352;
  const slopeS = new THREE.Mesh(new THREE.BoxGeometry(10.9, .13, 4.86), cabinRoofMat);
  slopeS.position.set(0, 4.34, 2.22);
  slopeS.rotation.x = .352;
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(11.05, .18, .26), cabinTimberMat);
  ridge.position.set(0, 5.18, 0);
  cabinExt.add(slopeN, slopeS, ridge);

  // Toras nos 4 cantos, vigas de beiral, batente externo da porta e chaminé rústica.
  for (const cx of [-5.04, 5.04]) {
    for (const cz of [-4.04, 4.04]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(.26, 3.58, .26), cabinTimberMat);
      post.position.set(cx, 1.78, cz);
      cabinExt.add(post);
    }
  }
  for (const bz of [-4.12, 4.12]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(10.35, .2, .16), cabinTimberMat);
    beam.position.set(0, 3.44, bz);
    cabinExt.add(beam);
  }
  for (const dx of [2.14, 3.66]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(.14, 2.54, .14), cabinTimberMat);
    jamb.position.set(dx, 1.27, 4.1);
    cabinExt.add(jamb);
  }
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(1.72, .16, .16), cabinTimberMat);
  doorHeader.position.set(2.9, 2.54, 4.11);
  cabinExt.add(doorHeader);

  // Alpendre frontal sobre a porta de entrada (+Z, de frente para a rua).
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(2.36, .1, 1.28), cabinTimberMat);
  porchDeck.position.set(2.9, -.04, 4.66);
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(2.5, .09, 1.44), cabinRoofMat);
  porchRoof.position.set(2.9, 2.82, 4.72);
  porchRoof.rotation.x = .2;
  cabinExt.add(porchDeck, porchRoof);
  for (const px of [1.82, 3.98]) {
    const pPost = new THREE.Mesh(new THREE.BoxGeometry(.13, 2.7, .13), cabinTimberMat);
    pPost.position.set(px, 1.35, 5.24);
    cabinExt.add(pPost);
    boxes.push({ minX: px - .07, maxX: px + .07, minY: 0, maxY: 2.7, minZ: 5.17, maxZ: 5.31 });
  }
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(.68, 1.65, .68), cabinChimneyMat);
  chimney.position.set(-2.5, 4.95, -1.75);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(.82, .1, .82), cabinRoofMat);
  chimneyCap.position.set(-2.5, 5.8, -1.75);
  cabinExt.add(chimney, chimneyCap);
  scene.add(cabinExt);
}
const porchBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd58b, map: makeTexture('light') });
const porchLamp = new THREE.Mesh(new THREE.BoxGeometry(.22, .14, .16), porchBulbMat);
porchLamp.position.set(2.9, 2.68, 4.18);
scene.add(porchLamp);
// Parede do fundo: janela à direita da TV.
box(-1.65, 1.7, -4, 6.7, 3.4, 0.2, materials.wall, true);
box(4.65, 1.7, -4, 0.7, 3.4, 0.2, materials.wall, true);
box(3, 0.55, -4, 2.6, 1.1, 0.2, materials.wall, true);
box(3, 3.05, -4, 2.6, 0.7, 0.2, materials.wall, true);
const rearGlass = box(3, 1.95, -4, 2.6, 1.7, 0.12, materials.glass, true);
// Janela lateral esquerda.
box(-5, 1.7, -2.9, 0.2, 3.4, 2.2, materials.wall, true);
box(-5, 1.7, 2.3, 0.2, 3.4, 3.4, materials.wall, true);
box(-5, 0.55, -0.6, 0.2, 1.1, 2.4, materials.wall, true);
box(-5, 3.05, -0.6, 0.2, 0.7, 2.4, materials.wall, true);
const sideGlass = box(-5, 1.95, -0.6, 0.12, 1.7, 2.4, materials.glass, true);
// Caixilhos e divisórias das janelas.
for (const x of [1.7, 3, 4.3]) box(x, 1.95, -3.87, .09, 1.85, .12, materials.trim);
for (const y of [1.1, 1.95, 2.8]) box(3, y, -3.87, 2.7, .09, .12, materials.trim);
for (const z of [-1.8, -0.6, 0.6]) box(-4.87, 1.95, z, .12, 1.85, .09, materials.trim);
for (const y of [1.1, 1.95, 2.8]) box(-4.87, y, -0.6, .12, .09, 2.5, materials.trim);
// Rodapés simples.
box(-1.4, .08, 3.86, 7.2, .16, .08, materials.trim);
box(4.3, .08, 3.86, 1.4, .16, .08, materials.trim);
box(4.86, .08, 0, .08, .16, 7.8, materials.trim);
box(-4.86, .08, 0, .08, .16, 7.8, materials.trim);
box(0, .08, -3.86, 9.8, .16, .08, materials.trim);

// Sofá voltado para a televisão.
const sofaParts = [
  box(-1.2, .28, .6, 2.7, .48, 1.1, materials.fabric, true),
  box(-1.2, .82, 1.08, 2.7, .9, .25, materials.fabric, true),
];
for (const x of [-2.48, .08]) sofaParts.push(box(x, .56, .6, .22, .62, 1.15, materials.fabric, true));
for (const x of [-1.82, -.58]) sofaParts.push(box(x, .55, .48, 1.12, .13, .74, materials.fabric));
for (const x of [-2.25, -.15]) for (const z of [.2, 1]) box(x, .07, z, .16, .14, .16, materials.trim);

// Televisão de tubo sobre um móvel baixo.
const woodParts = [box(-1.2, .32, -3.35, 2.2, .64, .85, materials.wood, true)];
const tvBody = box(-1.2, 1.06, -3.45, 1.35, .88, .55, materials.tv, true);
const tvScreen = box(-1.29, 1.08, -3.16, .99, .61, .035, materials.screen);
const tvButtonA = box(-.71, 1.1, -3.14, .07, .08, .04, materials.trim);
const tvButtonB = box(-.71, .94, -3.14, .07, .08, .04, materials.trim);
// Rádio de mesa com grade e botões, ao lado da televisão.
woodParts.push(box(.85, .34, -3.38, .9, .68, .62, materials.wood));
const radioScreen = box(.72, .87, -3.21, .38, .24, .025, materials.screen);
const radioParts = [
  box(.85, .87, -3.37, .72, .36, .3, materials.tv),
  radioScreen,
  box(1.08, .92, -3.19, .08, .08, .035, materials.trim),
  box(1.08, .81, -3.19, .08, .08, .035, materials.trim),
];
for (let i = 0; i < 5; i++) radioParts.push(box(.57 + i * .075, .87, -3.19, .018, .2, .02, materials.tv));
// Mesa e espingarda de dois canos, com cartuchos limitados.
woodParts.push(box(3, .75, -.25, 1.6, .12, 1.4, materials.wood));
for (const x of [2.35, 3.65]) for (const z of [-.8, .3]) woodParts.push(box(x, .34, z, .14, .68, .14, materials.wood));
// Cama no canto com parte fofa igual ao sofá e estrutura de madeira.
const bed = createBed(box, materials);
sofaParts.push(...bed.softParts);
woodParts.push(...bed.woodParts);
const shotgun = new Shotgun();
const shellPickups = createShellPickups(scene, materials.tv.map);
// Suporte de parede na parede sul para a espingarda.
const shotgunStand = new THREE.Group();
const standBack = new THREE.Mesh(createBakedBox(.9, .26, .04, SHOTGUN.x, SHOTGUN.y, 3.88), materials.wood);
standBack.position.set(SHOTGUN.x, SHOTGUN.y, 3.88);
shotgunStand.add(standBack);
for (const px of [-.28, .28]) {
  const peg = new THREE.Mesh(createBakedBox(.05, .06, .14, SHOTGUN.x + px, SHOTGUN.y - .04, 3.81), materials.wood);
  peg.position.set(SHOTGUN.x + px, SHOTGUN.y - .04, 3.81);
  shotgunStand.add(peg);
}
scene.add(shotgunStand);
const shotgunPickup = createShotgunModel(materials.wood.map, materials.tv.map);
shotgunPickup.position.set(SHOTGUN.x, SHOTGUN.y, SHOTGUN.z);
shotgunPickup.rotation.y = Math.PI / 2;
scene.add(shotgunPickup);
const shotgunView = createShotgunModel(materials.wood.map, materials.tv.map);
shotgunView.visible = false;
camera.add(shotgunView);
const moonAudio = new Audio(`${import.meta.env.BASE_URL}audio/lua_voz.mp3?v=2`);
moonAudio.preload = 'auto';
const moonVoice = createMoonVoice(moonAudio);
const wolfHowlAudio = new Audio(`${import.meta.env.BASE_URL}audio/lobo_uivo.mp3`);
wolfHowlAudio.preload = 'auto';
wolfHowlAudio.volume = 0.85;
const shotgunEffects = new ShotgunEffects(scene, camera, { impactLifetime: Infinity, maxImpacts: 400 });
const axe = new Axe();
const axeMount = createAxeMount(materials.wood.map, materials.tv.map);
axeMount.position.set(AXE_MOUNT.x, AXE_MOUNT.y, AXE_MOUNT.z);
scene.add(axeMount);
const axeView = createAxeModel(materials.wood.map, materials.tv.map);
axeView.visible = false;
camera.add(axeView);
const axeEffects = new AxeEffects(scene, camera, { sound: (sound) => shotgunEffects.sound(sound) });
let activeWeapon = null;
const rearWindow = makeBreakableGlass(rearGlass, scene, boxes, (sound) => shotgunEffects.sound(sound));
const sideWindow = makeBreakableGlass(sideGlass, scene, boxes, (sound) => shotgunEffects.sound(sound));
const tvState = makeBreakableTv([tvBody, tvScreen, tvButtonA, tvButtonB], tvScreen, (sound) => shotgunEffects.sound(sound));
const tvBroadcast = createTvBroadcast(tvScreen);
makeBreakableSofa(sofaParts, scene, (sound) => shotgunEffects.sound(sound));
makeBreakableWood(woodParts, scene, (sound) => shotgunEffects.sound(sound));
const radioState = makeBreakableRadio(radioParts, radioScreen, voiceSample, (sound) => shotgunEffects.sound(sound));
const radioBroadcast = createRadioBroadcast();
const radioGroup = new THREE.Group();
radioGroup.position.set(.85, .87, -3.35);
scene.add(radioGroup);
scene.updateMatrixWorld(true);
for (const part of radioParts) radioGroup.attach(part);
const radioPosition = new THREE.Vector3();
let radioCarried = false;
makeBreakableForest(
  exterior.userData.forest,
  (sound) => shotgunEffects.sound(sound),
  () => { inventory.wax++; },
  () => {
    if (totalWood(inventory) < WOOD_CAPACITY) inventory.wood++;
  },
);
const lightSources = createLightSourceSystem(scene, materials.wood.map);
const hearMonsters = (pos, kind) => {
  for (const m of exterior.userData.monsters) m.userData.hear?.(pos, kind);
};
let alarmCaptionTimer = 0;
const traps = createTrapSystem(scene, materials.wood.map, {
  metalMap: materials.tv.map,
  onTrigger: (_trap, kind) => {
    shotgunEffects.sound(kind === 'bear' ? 'metal' : 'wood');
    hearMonsters(player, 'trap');
  },
  onAlarm: () => {
    alarmCaptionTimer = 3.2;
    shotgunEffects.sound('metal');
  },
});
const playerStatus = createPlayerStatus();
const statusOverlay = createStatusOverlay();
let statusFrame = { canSprint: true, tremorX: 0, tremorY: 0 };
for (const post of exterior.userData.streetlights) makeBreakablePost(post, boxes, (sound) => shotgunEffects.sound(sound));
let shotgunRecoil = 0;
let muzzleFlash = 0;
let viewKick = 0;
let fireHeld = false;
let aiming = false;
let blocking = false;
// Luminária discreta, com luz sem sombras dinâmicas.
const ceilingLamp = box(0, 3.28, 0, .45, .08, .45, new THREE.MeshBasicMaterial({ color: 0xffd58b, map: makeTexture('light') }));
const lampState = makeBreakableLamp(ceilingLamp, roomLight, (sound) => shotgunEffects.sound(sound));
let lightOn = true;
// A folha da porta tem colisão atualizada durante a abertura.
const door = createDoor(scene, materials.wood.map, materials.tv.map);
makeBreakableDoor(door, (sound) => shotgunEffects.sound(sound));
boxes.push(door.collider);
const barricades = createBarricades(scene, materials.wood.map, (opening) => {
  hearMonsters(opening);
  shotgunEffects.sound('wood');
});
const woodCrates = createWoodCrateSystem(scene, materials.wood.map, boxes, (action, crate) => {
  if (action === 'craft') makeBreakableWood(crate.woodParts, scene, (sound) => shotgunEffects.sound(sound));
  shotgunEffects.sound('wood');
}, () => exterior.userData.forest.colliders);
const monsterHouse = {
  entries: [
    { outer: { x: 2.9, z: 4.8 }, inner: { x: 2.9, z: 3.2 },
      blocked: () => barricades.door.boards.length > 0 || door.angle < 1.2,
      attack: () => { if (!barricades.damage(barricades.door)) door.target = DOOR.openAngle; shotgunEffects.sound('wood'); } },
    { outer: { x: 3, z: -4.8 }, inner: { x: 3, z: -3.2 },
      blocked: () => barricades.rear.boards.length > 0 || !rearWindow.broken,
      attack: () => { if (!barricades.damage(barricades.rear) && !rearWindow.broken) rearGlass.userData.onShot(); else shotgunEffects.sound('wood'); } },
    { outer: { x: -5.8, z: -.6 }, inner: { x: -4.2, z: -.6 },
      blocked: () => barricades.side.boards.length > 0 || !sideWindow.broken,
      attack: () => { if (!barricades.damage(barricades.side) && !sideWindow.broken) sideGlass.userData.onShot(); else shotgunEffects.sound('wood'); } },
    { outer: { x: 5.7, z: -1.0 }, inner: { x: 4.2, z: -1.0 },
      blocked: () => !cabinBreach.broken,
      attack: () => {} },
  ],
};
const monsterSound = (kind, dist) => shotgunEffects.sound(kind, Math.max(0, 1 - dist / 24));
for (const m of exterior.userData.monsters) {
  m.userData.house = monsterHouse;
  m.userData.onSound = monsterSound;
}
let wolfHowlCaptionTimer = 0;
const wolfHouse = {
  windowEntries: [
    { outer: { x: 3, z: -4.8 }, inner: { x: 3, z: -2.9 },
      blocked: () => barricades.rear.boards.length > 0,
      breakGlass: () => { if (!rearWindow.broken) rearGlass.userData.onShot(); },
      breakBarricade: () => { if (barricades.damage(barricades.rear)) shotgunEffects.sound('wood'); } },
    { outer: { x: -5.8, z: -.6 }, inner: { x: -3.9, z: -.6 },
      blocked: () => barricades.side.boards.length > 0,
      breakGlass: () => { if (!sideWindow.broken) sideGlass.userData.onShot(); },
      breakBarricade: () => { if (barricades.damage(barricades.side)) shotgunEffects.sound('wood'); } },
  ],
};
const onWolfHowl = () => {
  wolfHowlCaptionTimer = 4.2;
  wolfHowlAudio.currentTime = 0;
  wolfHowlAudio.play().catch(() => shotgunEffects.sound('howl'));
};
for (const w of exterior.userData.wolves) {
  w.userData.house = wolfHouse;
  w.userData.onHowl = onWolfHowl;
  w.userData.onSound = monsterSound;
}
const fridge = createFridge(scene, materials.tv.map);
boxes.push(fridge.collider);
const shelf = createSteelShelf(scene, materials.wood.map, materials.tv.map);
const forge = createForgeStation(scene, materials.tv.map, (pos, kind) => exterior.userData.monster.userData.hear(pos, kind), materials.wood.map);
boxes.push(...forge.colliders);
const hammer = new Hammer();
const hammerPickup = createHammerModel(materials.wood.map, materials.tv.map);
hammerPickup.position.set(ANVIL_POS.x + .12, .88, ANVIL_POS.z);
hammerPickup.rotation.set(Math.PI / 2, 0, .4);
scene.add(hammerPickup);
const hammerView = createHammerModel(materials.wood.map, materials.tv.map);
hammerView.visible = false;
camera.add(hammerView);
const knifeView = createKnifeModel(materials.wood.map, materials.tv.map);
knifeView.visible = false;
camera.add(knifeView);
const knifeState = { swinging: false, progress: 0, hitPending: false, cooldown: 0 };
let hammerWorldTask = false;
const nailsView = createNailsModel(materials.tv.map);
nailsView.visible = false;
camera.add(nailsView);
let nailsPickupProgress = 0;
let knifePickupProgress = 0;
let towerBuildCooldown = 0.3;
const generator = createGenerator(scene, materials.wood.map, materials.tv.map);
boxes.push(generator.collider);
const tower = createRadioTower(scene, materials.wood.map, (pos, kind) => hearMonsters(pos, kind), { placed: false });
boxes.push(...tower.colliders);
const forestLoot = createForestLoot(exterior, exterior.userData.forest, materials.wood.map, materials.tv.map);
const wallPainting = createWallPainting(scene, materials.wood.map, materials.tv.map);
const workbench = createWorkbench(scene, materials.wood.map, materials.tv.map);
const abandonedShed = createAbandonedShed(exterior, exterior.userData.forest, materials.wood.map, materials.tv.map, (pos, kind) => hearMonsters(pos, kind));
const flashlight = createFlashlightSystem(scene, camera, materials.tv.map);
const deathSequence = createDeathSequence();
let activeKillerWolf = exterior.userData.wolf;
let activeKillerMonster = exterior.userData.monster;
const book = new CraftBook();
const bookPickup = createBookPickup(scene, materials.wood.map);
const bookOverlay = createBookOverlay(book, {
  isTowerPlaced: () => tower.placed,
  onPlaceTower: () => {
    const dir = camera.getWorldDirection(new THREE.Vector3());
    const horiz = Math.hypot(dir.x, dir.z) || 1;
    const tx = player.x + (dir.x / horiz) * 3.2;
    const tz = player.z + (dir.z / horiz) * 3.2;
    if (!tower.placeAt(tx, tz)) return false;
    book.open = false;
    bookOverlay.sync();
    shotgunEffects.sound('wood');
    return true;
  },
});
const bag = new RusticBag();
const bagView = createBagModel(materials.fabric.map, materials.wood.map);
bagView.visible = false;
camera.add(bagView);
let bagOpenProgress = 0;
const bagOverlay = createBagOverlay(bag);

const player = { x: 1.7, y: 0, z: 2.7, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, grounded: true };
let occupiedSeat = null;
let easingCamera = false;
const cameraTarget = new THREE.Vector3();
const keys = new Set();
let jumpQueued = false;
let crouchToggled = false;
const pickupDirection = new THREE.Vector3();
const pickupOffset = new THREE.Vector3();
const carriedWood = new THREE.Group();
const carriedWoodMaterial = new THREE.MeshLambertMaterial({ color: 0xa49478, map: materials.wood.map });
const darkCarriedWoodMaterial = new THREE.MeshLambertMaterial({ color: 0x263628, map: materials.wood.map });
for (let i = 0; i < WOOD_CAPACITY; i++) {
  const plank = new THREE.Mesh(new THREE.BoxGeometry(.7, .08, .15), carriedWoodMaterial);
  plank.position.set(-.42, -.38 + i * .065, -.7);
  plank.rotation.z = -.12;
  carriedWood.add(plank);
}
camera.add(carriedWood);
function pickupChoice() {
  const shell = nearestShell(shellPickups, player);
  const canTakeGun = shotgun.canPickUp(player);
  if (shell && canTakeGun) {
    camera.updateMatrixWorld(true);
    camera.getWorldDirection(pickupDirection);
    pickupOffset.copy(shell.position).sub(camera.position).normalize();
    if (pickupDirection.dot(pickupOffset) > .97) return { kind: 'shell', shell };
  }
  if (canTakeGun) return { kind: 'gun' };
  if (shell) return { kind: 'shell', shell };
  return null;
}
function ownedWeapons() {
  return [
    shotgun.owned && 'shotgun',
    axe.owned && 'axe',
    hammer.owned && 'hammer',
    inventory.knife && 'knife',
  ].filter(Boolean);
}

function currentAimed() {
  if (occupiedSeat || fridge.occupied) return null;
  const shelfMeshes = shelf.items.filter((i) => !i.collected).map((i) => i.mesh);
  const fallenMeshes = exterior.userData.forest.fallenTrees
    .filter((t) => (t.woodAvailable > 0 || (t.fallProgress >= 1 && t.woodHits < 1)) && t.fallenMesh)
    .map((t) => t.fallenMesh);
  const crateMeshes = woodCrates.crates.map((c) => c.mesh);
  const brokenPosts = exterior.userData.streetlights.filter((p) =>
    p.userData.broken && (!p.userData.steelLooted || p.userData.woodAvailable > 0 || (p.userData.fallProgress >= 1 && !p.userData.woodHits)));
  const lootMeshes = forestLoot.items.filter((i) => !i.collected).map((i) => i.mesh);
  const deadWolves = exterior.userData.wolves.filter((w) => w.userData.dead && !w.userData.skinned);
  const deadMonsters = exterior.userData.monsters.filter((m) => m.userData.dead && m.userData.fallProgress >= 1);
  const barricadeBoards = barricades.openings.flatMap((o) => o.boards);
  const shedLootMeshes = abandonedShed.lootItems.filter((i) => !i.collected).map((i) => i.mesh);
  const relightMeshes = lightSources.items.filter((it) => !it.lit && it.remaining > 0).map((it) => it.group);
  return pickAimedTarget(camera, [
    { kind: 'book', objects: bookPickup, reach: 2.0, when: () => !book.owned },
    { kind: 'gun', objects: shotgunPickup, reach: 2.1, when: () => !shotgun.owned },
    { kind: 'shell', objects: shellPickups, reach: 2.1, when: () => shellPickups.length > 0 },
    { kind: 'shedLoot', objects: shedLootMeshes, reach: 2.2, when: () => shedLootMeshes.length > 0 },
    { kind: 'shedWall', objects: abandonedShed.weakWallGroup, reach: 2.3, when: () => !abandonedShed.breached },
    { kind: 'cabinBreach', objects: cabinBreach.group, reach: 2.3, when: () => !cabinBreach.broken },
    { kind: 'relightCandle', objects: relightMeshes, reach: 2.1, when: () => relightMeshes.length > 0 },
    { kind: 'barricadeBoard', objects: barricadeBoards, reach: 2.3, when: () => activeWeapon === 'hammer' && hammer.owned && barricadeBoards.length > 0 },
    { kind: 'workbench', objects: workbench.group, reach: 2.3 },
    { kind: 'axeMount', objects: axeMount, reach: 1.85, when: () => !axe.owned || activeWeapon === 'axe' },
    { kind: 'hammerPickup', objects: hammerPickup, reach: 1.9, when: () => !hammer.owned },
    { kind: 'shelfItem', objects: shelfMeshes, reach: 2.1, when: () => shelfMeshes.length > 0 },
    { kind: 'forestLoot', objects: lootMeshes, reach: 2.3, when: () => lootMeshes.length > 0 },
    { kind: 'flashlight', objects: flashlight.pickup, reach: 2.1, when: () => !flashlight.owned },
    { kind: 'battery', objects: flashlight.batteryPickups, reach: 2.1, when: () => flashlight.batteries < 2 },
    { kind: 'wallPainting', objects: wallPainting.group, reach: 2.4, when: () => !wallPainting.looted },
    { kind: 'droppedPlank', objects: droppedPlanks, reach: 2.2, when: () => droppedPlanks.length > 0 },
    { kind: 'crate', objects: crateMeshes, reach: 2.2, when: () => crateMeshes.length > 0 },
    { kind: 'fallenWood', objects: fallenMeshes, reach: 2.6, when: () => fallenMeshes.length > 0 },
    { kind: 'deadWolf', objects: deadWolves, reach: 2.5, when: () => deadWolves.length > 0 },
    { kind: 'deadMonster', objects: deadMonsters, reach: 2.6, when: () => deadMonsters.length > 0 },
    { kind: 'brokenPost', objects: brokenPosts, reach: 2.3, when: () => brokenPosts.length > 0 },
    { kind: 'anvil', objects: forge.anvilGroup, reach: 2.0 },
    { kind: 'forge', objects: forge.forgeGroup, reach: 2.0 },
    { kind: 'generator', objects: generator.group, reach: 2.2 },
    { kind: 'tower', objects: tower.group, reach: 2.8, when: () => tower.placed },
    { kind: 'fridge', objects: fridge.group, reach: 1.9 },
    { kind: 'radio', objects: radioGroup, reach: 2.0, when: () => !radioCarried },
    { kind: 'tv', objects: [tvBody, tvScreen, tvButtonA, tvButtonB], reach: 2.3 },
    { kind: 'sofa', objects: sofaParts.filter((p) => !bed.softParts.includes(p)), reach: 2.1 },
    { kind: 'bed', objects: [...bed.softParts, ...bed.woodParts], reach: 2.1 },
    { kind: 'door', objects: door.pivot, reach: 2.3 },
  ]);
}

function setActiveWeapon(next) {
  activeWeapon = next;
  shotgunView.visible = activeWeapon === 'shotgun';
  axeView.visible = activeWeapon === 'axe';
  hammerView.visible = activeWeapon === 'hammer';
  knifeView.visible = activeWeapon === 'knife';
  blocking = false;
  fireHeld = false;
}

const cheats = setupCheats({
  player, shotgun, shotgunPickup, axe, axeMount, hammer, hammerPickup,
  book, bookPickup, flashlight, inventory, weaponHud, setActiveWeapon,
  getMonster: () => exterior.userData.monster,
});

document.addEventListener('keydown', (event) => {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Tab'].includes(event.code)) event.preventDefault();
  if (event.code === 'KeyI' && !event.repeat && !book.open && (bag.open || document.pointerLockElement === renderer.domElement)) {
    bag.toggle();
    bagOverlay.sync({ inventory, shotgun, axe, hammer, book, flashlight });
    keys.clear();
    return;
  }
  if ((event.code === 'Tab' || event.code === 'KeyG') && !event.repeat && book.owned && !bag.open && (book.open || document.pointerLockElement === renderer.domElement)) {
    book.toggle();
    bookOverlay.sync();
    keys.clear();
    return;
  }
  if (book.open && !event.repeat) {
    if (event.code === 'KeyA' || event.code === 'ArrowLeft') { book.prevPage(); bookOverlay.sync(); }
    if (event.code === 'KeyD' || event.code === 'ArrowRight') { book.nextPage(); bookOverlay.sync(); }
    if (event.code === 'KeyE') { bookOverlay.triggerAction?.(); }
    if (event.code === 'Escape') { event.preventDefault(); book.open = false; bookOverlay.sync(); }
    return;
  }
  if (bag.open && !event.repeat) {
    const bagState = { inventory, shotgun, axe, hammer, book, flashlight };
    const items = collectVisibleBagItems(bagState);
    if (event.code === 'KeyA' || event.code === 'ArrowLeft') bag.moveSelection(-1, items.length);
    else if (event.code === 'KeyD' || event.code === 'ArrowRight') bag.moveSelection(1, items.length);
    else if (event.code === 'KeyW' || event.code === 'ArrowUp') bag.moveSelection(-4, items.length);
    else if (event.code === 'KeyS' || event.code === 'ArrowDown') bag.moveSelection(4, items.length);
    else if (event.code === 'KeyE') {
      const sel = items[bag.selectedIndex];
      if (sel?.id === 'shotgun' || sel?.id === 'axe' || sel?.id === 'hammer' || sel?.id === 'knife') {
        setActiveWeapon(sel.id);
        bag.toggle(false);
      } else if (sel?.id === 'flashlight') {
        if (!flashlight.on && totalWood(inventory) > 0) return;
        if (flashlight.toggle()) shotgunEffects.sound('reload');
      } else if (sel?.id === 'torch') {
        if (lightSources.placeTorch(player, inventory)) { shotgunEffects.sound('wood'); bag.toggle(false); }
      } else if (sel?.id === 'candle') {
        if (lightSources.placeCandle(player, inventory)) { shotgunEffects.sound('wood'); bag.toggle(false); }
      } else if (sel?.id === 'bearTrap') {
        if (traps.placeBearTrap(player, inventory)) { shotgunEffects.sound('metal'); bag.toggle(false); }
      } else if (sel?.id === 'tinAlarm') {
        if (traps.placeTinAlarm(player, inventory)) { shotgunEffects.sound('metal'); bag.toggle(false); }
      } else if (sel?.id === 'wolfPelt') {
        inventory.wearingWolfPelt = !inventory.wearingWolfPelt;
        shotgunEffects.sound('wood');
      } else if (sel?.id === 'book') {
        bag.toggle(false);
        book.toggle(true);
        bookOverlay.sync();
      } else {
        bag.toggle(false);
      }
    } else if (event.code === 'Escape') {
      event.preventDefault();
      bag.toggle(false);
    }
    bagOverlay.sync(bagState);
    return;
  }
  if (!event.repeat && document.pointerLockElement === renderer.domElement && !fridge.occupied && !occupiedSeat) {
    radioGroup.getWorldPosition(radioPosition);
    if (event.code === 'KeyL' && Math.abs(player.x) < 4.9 && Math.abs(player.z) < 3.9 && !lampState.broken) {
      lightOn = !lightOn;
      roomLight.intensity = lightOn ? 8.5 : 0;
      ceilingLamp.material.color.set(lightOn ? 0xffd58b : 0x34322c);
      porchBulbMat.color.set(lightOn ? 0xffd58b : 0x34322c);
      if (!lightOn) updateMonsterLight(exterior.userData.monster, false, 0);
    }
    if (event.code === 'KeyC' && flashlight.owned) {
      if (!flashlight.on && totalWood(inventory) > 0) return;
      if (flashlight.toggle()) shotgunEffects.sound('reload');
    }
    if (event.code === 'KeyB') {
      barricades.build(barricades.nearest(player, camera), inventory, door);
    }
    if (event.code === 'KeyN') {
      if (!barricades.remove(barricades.nearest(player, camera), inventory)) {
        woodCrates.take(woodCrates.nearest(player), inventory, WOOD_CAPACITY);
      }
    }
    if (event.code === 'KeyX') {
      woodCrates.craft(player, inventory);
    }
    if (event.code === 'KeyZ') {
      if ((inventory.torches ?? 0) > 0 && lightSources.placeTorch(player, inventory)) shotgunEffects.sound('wood');
    }
    if (event.code === 'KeyH') {
      if ((inventory.candles ?? 0) > 0 && lightSources.placeCandle(player, inventory)) shotgunEffects.sound('wood');
    }
    if (event.code === 'KeyK') {
      if (traps.placeBearTrap(player, inventory)) shotgunEffects.sound('metal');
      else if (traps.place(player, inventory)) shotgunEffects.sound('wood');
    }
    if (event.code === 'KeyJ') {
      if (traps.placeTinAlarm(player, inventory)) shotgunEffects.sound('metal');
    }
    if (event.code === 'KeyV' && !radioState.broken && (radioCarried || isNearRadio(player, radioPosition))) {
      if (radioCarried) {
        dropRadio(radioGroup, scene, player);
      } else {
        carryRadio(radioGroup, camera);
      }
      radioCarried = !radioCarried;
    }
    if (event.code === 'KeyU' && flashlight.batteries >= 2 && flashlight.batteryCharge > 0) {
      const aimed = currentAimed();
      const nearRadioTarget = !radioState.broken && (aimed?.kind === 'radio' || radioCarried || isNearRadio(player, radioPosition));
      const targetSlot = nearRadioTarget ? 'radio' : (flashlight.owned ? 'flashlight' : null);
      if (targetSlot && flashlight.swapSlot(targetSlot)) {
        if (flashlight.batterySlot !== 'radio') {
          radioBroadcast.enabled = false;
          if (!voiceSample.paused) voiceSample.pause();
        }
        shotgunEffects.sound('reload');
      }
    }
    if (event.code === 'KeyT' && !radioState.broken && (radioCarried || isNearRadio(player, radioPosition))) {
      if (!radioBroadcast.enabled && flashlight.batterySlot === 'none' && flashlight.canPower()) flashlight.insertInto('radio');
      if (!radioBroadcast.enabled && !flashlight.canPower('radio')) return;
      radioError = false;
      radioBroadcast.enabled = !radioBroadcast.enabled;
      toggleRadio(voiceSample).catch(() => { radioError = true; });
    }
  }
  if (event.code === 'KeyE' && !event.repeat && document.pointerLockElement === renderer.domElement) {
    if (book.open) {
      bookOverlay.triggerAction?.();
    } else if (bag.open) {
      bag.toggle(false);
      bagOverlay.sync();
    } else if (fridge.occupied) {
      if (exitFridge(fridge, player)) {
        easingCamera = true;
        shotgunEffects.sound('wood');
      }
    } else if (occupiedSeat) {
      standUp(player, occupiedSeat);
      occupiedSeat = null;
      easingCamera = true;
    } else {
      const aimed = currentAimed();
      if (!aimed) return;
      if (aimed.kind === 'book' && book.pickUp(player)) {
        scene.remove(bookPickup);
        book.toggle();
        bookOverlay.sync();
        shotgunEffects.sound('wood');
      } else if (aimed.kind === 'shelfItem') {
        const item = shelf.items.find((entry) => entry.mesh === aimed.hit.object);
        if (item && collectShelfItem(item, inventory)) shotgunEffects.sound('metal');
      } else if (aimed.kind === 'forestLoot') {
        const item = forestLoot.items.find((entry) => entry.mesh === aimed.hit.object || entry.mesh.getObjectById(aimed.hit.object.id));
        if (item && forestLoot.collect(item, inventory, axe)) {
          if (item.kind === 'knife' && !activeWeapon) { setActiveWeapon('knife'); weaponHud.hidden = false; }
          if (item.kind === 'axe' && !activeWeapon) { setActiveWeapon('axe'); weaponHud.hidden = false; }
          shotgunEffects.sound(item.kind === 'arrow' ? 'wood' : 'metal');
        }
      } else if (aimed.kind === 'flashlight' && flashlight.collectFlashlight()) {
        shotgunEffects.sound('metal');
      } else if (aimed.kind === 'battery' && flashlight.collectBattery(aimed.hit.object)) {
        shotgunEffects.sound('metal');
      } else if (aimed.kind === 'wallPainting') {
        if (!wallPainting.fallen && wallPainting.knockDown()) shotgunEffects.sound('wood');
        else if (wallPainting.loot(inventory)) { nailsPickupProgress = .01; shotgunEffects.sound('metal'); }
      } else if (aimed.kind === 'deadWolf') {
        const w = exterior.userData.wolves.find((entry) => entry === aimed.hit.object || entry.getObjectById(aimed.hit.object.id));
        if (w?.userData.skin(inventory)) shotgunEffects.sound('wood');
      } else if (aimed.kind === 'brokenPost') {
        const post = exterior.userData.streetlights.find((p) => p === aimed.hit.object || p.getObjectById(aimed.hit.object.id));
        if (post && post.userData.woodHits >= 1 && post.userData.woodAvailable > 0) {
          if (collectPostFirewood(post, inventory, WOOD_CAPACITY)) shotgunEffects.sound('wood');
        } else if (post && !post.userData.steelLooted) {
          post.userData.steelLooted = true;
          inventory.steel += 2;
          shotgunEffects.sound('metal');
        }
      } else if (aimed.kind === 'shedLoot') {
        const item = abandonedShed.lootItems.find((i) => i.mesh === aimed.hit.object || i.mesh.getObjectById(aimed.hit.object.id));
        if (item && abandonedShed.collectLoot(item, inventory, shotgun)) {
          if (item.kind === 'nails') nailsPickupProgress = .01;
          shotgunEffects.sound('metal');
        }
      } else if (aimed.kind === 'relightCandle') {
        const targetLight = lightSources.items.find((it) => it.group === aimed.hit.object || it.group.getObjectById(aimed.hit.object.id));
        if (targetLight && lightSources.relight(targetLight)) shotgunEffects.sound('wood');
      } else if (aimed.kind === 'workbench') {
        const sfx = workbench.interact(inventory);
        if (sfx) shotgunEffects.sound(sfx);
      } else if (aimed.kind === 'forge' && forge.smeltSteel(inventory)) {
        shotgunEffects.sound('wood');
      } else if (aimed.kind === 'generator' && generator.addWood(inventory)) {
        shotgunEffects.sound('wood');
      } else if (aimed.kind === 'tower') {
        if (!tower.complete && tower.addWood(inventory, player)) {
          shotgunEffects.sound('wood');
          towerBuildCooldown = 0.3;
        } else if (tower.complete && !tower.radioInstalled && radioCarried && player.y >= 11.5 && tower.installRadio(radioGroup, radioState)) {
          radioCarried = false;
          shotgunEffects.sound('metal');
        }
      } else if (aimed.kind === 'hammerPickup' && !hammer.owned) {
        hammer.owned = true;
        hammerPickup.visible = false;
        setActiveWeapon('hammer');
        weaponHud.hidden = false;
        shotgunEffects.sound('metal');
      } else if (aimed.kind === 'anvil' && hammer.owned && activeWeapon === 'hammer' && !hammer.swinging) {
        hammer.owned = false;
        hammerPickup.visible = true;
        setActiveWeapon(ownedWeapons()[0] ?? null);
        shotgunEffects.sound('metal');
      } else if (aimed.kind === 'fallenWood') {
        const tree = exterior.userData.forest.fallenTrees.find((t) => t.fallenMesh === aimed.hit.object || t.fallenMesh?.getObjectById(aimed.hit.object.id));
        if (tree && collectWood(inventory, tree)) shotgunEffects.sound('wood');
      } else if (aimed.kind === 'deadMonster') {
        const targetMonster = exterior.userData.monsters.find((entry) => entry === aimed.hit.object || entry.getObjectById(aimed.hit.object.id));
        const m = targetMonster?.userData;
        if (m && m.woodAvailable > 0 && collectWood(inventory, { ...m, woodType: 'monster', get woodAvailable() { return m.woodAvailable; }, set woodAvailable(v) { m.woodAvailable = v; } })) {
          shotgunEffects.sound('wood');
        }
      } else if (aimed.kind === 'droppedPlank') {
        const plank = droppedPlanks.find((p) => p === aimed.hit.object || p.getObjectById(aimed.hit.object.id));
        if (plank && collectDroppedWood(scene, droppedPlanks, plank, inventory)) shotgunEffects.sound('wood');
      } else if (aimed.kind === 'crate') {
        const crate = woodCrates.crates.find((c) => c.mesh === aimed.hit.object || c.mesh.getObjectById(aimed.hit.object.id));
        if (crate) woodCrates.store(crate, inventory);
      } else if (aimed.kind === 'radio' && !radioState.broken) {
        if (!radioBroadcast.enabled && voiceSample.paused && flashlight.batterySlot === 'none' && flashlight.canPower()) flashlight.insertInto('radio');
        if (!radioBroadcast.enabled && voiceSample.paused && !flashlight.canPower('radio')) return;
        radioError = false;
        radioBroadcast.enabled = !radioBroadcast.enabled;
        radioGroup.getWorldPosition(radioPosition);
        voiceSample.volume = radioVolume(camera.position, radioPosition);
        toggleRadio(voiceSample).catch(() => { radioError = true; });
      } else if (aimed.kind === 'tv' && !tvState.broken && generator.running) {
        toggleTv(tvBroadcast, tvState.broken);
        shotgunEffects.sound('reload');
      } else if (aimed.kind === 'fridge') {
        if (!fridge.open && openFridge(fridge, player)) shotgunEffects.sound('wood');
        else if (fridge.open && enterFridge(fridge, player)) {
          setActiveWeapon(activeWeapon);
          shotgunView.visible = false;
          axeView.visible = false;
          hammerView.visible = false;
          knifeView.visible = false;
          easingCamera = true;
          shotgunEffects.sound('wood');
        }
      } else if (aimed.kind === 'barricadeBoard' && activeWeapon === 'hammer') {
        const opening = barricades.openings.find((o) => o.boards.includes(aimed.hit.object));
        if (opening && barricades.reinforce(opening, inventory, aimed.hit.object)) {
          hammer.swing();
          shotgunEffects.sound('metal');
        }
      } else if (aimed.kind === 'gun' && !shotgun.owned) {
        shotgun.owned = true;
        scene.remove(shotgunPickup);
        setActiveWeapon('shotgun');
        weaponHud.hidden = false;
      } else if (aimed.kind === 'axeMount') {
        if (!axe.owned) {
          axe.owned = true;
          axe.mounted = false;
          axeMount.userData.axeMesh.visible = false;
          setActiveWeapon('axe');
          weaponHud.hidden = false;
          shotgunEffects.sound('wood');
        } else if (activeWeapon === 'axe' && !axe.swinging) {
          axe.owned = false;
          axe.mounted = true;
          axeMount.userData.axeMesh.visible = true;
          setActiveWeapon(ownedWeapons()[0] ?? null);
          if (!activeWeapon && !shotgun.collected) weaponHud.hidden = true;
          shotgunEffects.sound('wood');
        }
      } else if (aimed.kind === 'shell') {
        const shell = shellPickups.find((s) => s === aimed.hit.object || s.getObjectById(aimed.hit.object.id));
        if (shell && collectShell(scene, shellPickups, shell, shotgun)) {
          weaponHud.hidden = false;
          shotgunEffects.sound('reload');
        }
      } else if (aimed.kind === 'bed') {
        if (restOnBed(player, { status: playerStatus, generator, monster: exterior.userData.monster })) {
          shotgunEffects.sound('wood');
        }
      } else if (aimed.kind === 'sofa') {
        const seat = nearestSeat(player);
        if (seat) {
          sitDown(player, seat);
          occupiedSeat = seat;
          easingCamera = true;
        }
      } else if (aimed.kind === 'door' && !barricades.door.boards.length) {
        toggleDoor(door, player);
      }
    }
  }
  if (event.code === 'KeyF' && !event.repeat && document.pointerLockElement === renderer.domElement && !occupiedSeat) {
    const aimed = currentAimed();
    if (aimed?.kind === 'workbench') {
      if (workbench.cycleRecipe()) shotgunEffects.sound('wood');
    } else if (canUseFridge(fridge, player) && fridge.open && closeFridge(fridge, player)) {
      shotgunEffects.sound('wood');
    } else if (forge.nearAnvil(player)) {
      forge.nextRecipe();
      shotgunEffects.sound('metal');
    }
  }
  if (event.code === 'Digit1' && shotgun.owned) setActiveWeapon('shotgun');
  if (event.code === 'Digit2' && axe.owned) setActiveWeapon('axe');
  if (event.code === 'Digit3' && hammer.owned) setActiveWeapon('hammer');
  if (event.code === 'Digit4' && inventory.knife) setActiveWeapon('knife');
  if (event.code === 'KeyQ' && !event.repeat && document.pointerLockElement === renderer.domElement && !occupiedSeat && !fridge.occupied) {
    const result = dropWood(scene, droppedPlanks, player, inventory, {
      texture: materials.wood.map,
      onDrop: () => shotgunEffects.sound('wood'),
      onBreak: () => shotgunEffects.sound('wood'),
    });
    if (result.dropped || result.broken) shotgunEffects.sound('wood');
  }
  if (event.code === 'KeyR' && !event.repeat && document.pointerLockElement === renderer.domElement && activeWeapon === 'shotgun' && shotgun.startReload()) {
    shotgunEffects.sound('reload');
  }
  if (event.code === 'Space' && !event.repeat && document.pointerLockElement === renderer.domElement) jumpQueued = true;
  if (['ControlLeft', 'ControlRight'].includes(event.code) && !event.repeat && document.pointerLockElement === renderer.domElement) {
    crouchToggled = !crouchToggled;
  }
  keys.add(event.code);
});
document.addEventListener('keyup', (event) => keys.delete(event.code));
document.addEventListener('wheel', (event) => {
  const list = ownedWeapons();
  if (document.pointerLockElement !== renderer.domElement || list.length < 2 || !event.deltaY) return;
  const idx = list.indexOf(activeWeapon);
  const next = list[(idx + (event.deltaY > 0 ? 1 : -1) + list.length) % list.length];
  setActiveWeapon(next);
}, { passive: true });
document.addEventListener('contextmenu', (event) => { if (document.pointerLockElement === renderer.domElement) event.preventDefault(); });
document.addEventListener('mousedown', (event) => {
  if (document.pointerLockElement !== renderer.domElement || fridge.occupied || book.open) return;
  if (event.button === 2 && (activeWeapon === 'axe' || activeWeapon === 'shotgun')) {
    blocking = true;
    return;
  }
  if (event.button !== 0 || blocking) return;
  if (activeWeapon === 'axe') {
    if (axe.swing()) shotgunEffects.sound('reload');
    return;
  }
  if (activeWeapon === 'hammer') {
    const aimed = currentAimed();
    if (aimed?.kind === 'barricadeBoard') {
      const opening = barricades.openings.find((o) => o.boards.includes(aimed.hit.object));
      if (opening && barricades.reinforce(opening, inventory, aimed.hit.object)) {
        hammerWorldTask = true;
        hammer.swing();
        shotgunEffects.sound('metal');
        return;
      }
    }
    if (aimed?.kind === 'shedWall' && hammer.swing()) {
      hammerWorldTask = true;
      abandonedShed.hitWall();
      shotgunEffects.sound('wood');
      return;
    }
    if (aimed?.kind === 'cabinBreach' && hammer.swing()) {
      hammerWorldTask = true;
      cabinBreach.hit();
      hearMonsters(player, 'hammer');
      shotgunEffects.sound('wood');
      return;
    }
    hammerWorldTask = false;
    if (hammer.swing()) shotgunEffects.sound('reload');
    return;
  }
  if (activeWeapon === 'knife') {
    const aimed = currentAimed();
    if (aimed?.kind === 'workbench' && workbench.knifeFinish()) {
      knifeState.swinging = true;
      knifeState.progress = 0;
      knifeState.cooldown = .28;
      shotgunEffects.sound('metal');
      return;
    }
    if (!knifeState.swinging && knifeState.cooldown <= 0) {
      knifeState.swinging = true;
      knifeState.progress = 0;
      knifeState.hitPending = true;
      knifeState.cooldown = .28;
      shotgunEffects.sound('reload');
    }
    return;
  }
  if (!shotgun.owned || activeWeapon !== 'shotgun' || fireHeld) return;
  fireHeld = true;
  const shot = shotgun.fire();
  if (shot.fired) {
    shotgunRecoil = 1;
    muzzleFlash = .09;
    viewKick = Math.min(.16, viewKick + .09);
    shotgunView.userData.flash.position.x = shot.chamber === 0 ? -.042 : .042;
    shotgunEffects.shoot();
  } else if (shot.empty) shotgunEffects.sound('reload');
});
document.addEventListener('mouseup', (event) => {
  if (event.button === 0) fireHeld = false;
  if (event.button === 2) { blocking = false; aiming = false; }
});
window.addEventListener('blur', () => { keys.clear(); jumpQueued = false; fireHeld = false; aiming = false; blocking = false; });
document.addEventListener('mousemove', (event) => {
  if (document.pointerLockElement !== renderer.domElement) return;
  player.yaw -= event.movementX * .0022;
  player.pitch = Math.max(-1.48, Math.min(1.48, player.pitch - event.movementY * .0022));
});
let gameStarted = false;
document.querySelector('#start').addEventListener('click', () => {
  gameStarted = true;
  intro.classList.add('hidden');
  status.textContent = '';
  const request = renderer.domElement.requestPointerLock();
  request?.catch?.(() => { status.textContent = 'Não foi possível capturar o mouse. Tente novamente.'; });
});
renderer.domElement.addEventListener('click', () => {
  if (gameStarted && !playerDead && document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock();
  }
});
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  if (locked) gameStarted = true;
  intro.classList.toggle('hidden', locked || gameStarted || playerDead);
  if (!locked) {
    keys.clear(); jumpQueued = false; fireHeld = false; aiming = false; blocking = false;
    if (book.open) { book.open = false; bookOverlay.sync(); }
    if (bag.open) { bag.toggle(false); bagOverlay.sync(); }
  }
});
document.addEventListener('pointerlockerror', () => { status.textContent = 'Não foi possível capturar o mouse. Tente novamente.'; });
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let lastTime = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - lastTime) / 1000, .1);
  lastTime = now;
  if (document.pointerLockElement === renderer.domElement) {
    accumulator += dt;
    while (accumulator >= 1 / 60) {
      const wasReloading = shotgun.reloading;
      const loadedBefore = shotgun.loaded;
      shotgun.update(1 / 60);
      if (wasReloading && (shotgun.loaded > loadedBefore || !shotgun.reloading)) shotgunEffects.sound('reload');
      if (axe.update(1 / 60).hitFrame) axeEffects.strike();
      if (hammer.update(1 / 60).hitFrame) {
        if (hammerWorldTask) {
          hammerWorldTask = false;
        } else if (forge.nearAnvil(player)) {
          const nailsBefore = inventory.nails;
          const hadKnife = inventory.knife;
          const res = forge.hitAnvil(inventory, (s) => shotgunEffects.sound(s));
          if (res === 'forged') {
            weaponHud.hidden = false;
            if (inventory.nails > nailsBefore) nailsPickupProgress = .001;
            if (!hadKnife && inventory.knife) {
              knifePickupProgress = .001;
              setActiveWeapon('knife');
            }
          }
        } else {
          axeEffects.strike('hammer');
        }
      }
      if (nailsPickupProgress > 0) {
        nailsPickupProgress += (1 / 60) * 1.1;
        if (nailsPickupProgress >= 1) nailsPickupProgress = 0;
      }
      if (knifePickupProgress > 0) {
        knifePickupProgress += (1 / 60) * 1.1;
        if (knifePickupProgress >= 1) knifePickupProgress = 0;
      }
      const moonAngry = Boolean(moonMesh?.userData.anger);
      const tvLoad = tvBroadcast.on && !tvState.broken ? .65 : 0;
      generator.step((1 / 60) * ((moonAngry ? 1.5 : 1) + tvLoad));
      const powered = generator.running;
      const cabinLit = powered && lightOn && !lampState.broken;
      roomLight.intensity = cabinLit ? 8.5 : 0;
      ceilingLamp.material.color.set(cabinLit ? 0xffd58b : 0x34322c);
      porchBulbMat.color.set(cabinLit ? 0xffd58b : 0x34322c);
      if (!powered && tvBroadcast.on) toggleTv(tvBroadcast, false);
      knifeState.cooldown = Math.max(0, knifeState.cooldown - 1 / 60);
      if (knifeState.swinging) {
        knifeState.progress = Math.min(1, knifeState.progress + (1 / 60) * 4.5);
        if (knifeState.hitPending && knifeState.progress >= .35) {
          knifeState.hitPending = false;
          axeEffects.strike('knife');
        }
        if (knifeState.progress >= 1) { knifeState.swinging = false; knifeState.progress = 0; }
      }
      if (forge.step(1 / 60, inventory)) shotgunEffects.sound('metal');
      stepDoor(door, player, 1 / 60);
      stepFridge(fridge, 1 / 60, player);
      if (!fridge.occupied) {
        const showWeapons = !bag.open && bagOpenProgress < .05;
        shotgunView.visible = showWeapons && shotgun.owned && activeWeapon === 'shotgun';
        axeView.visible = showWeapons && axe.owned && activeWeapon === 'axe';
        hammerView.visible = showWeapons && hammer.owned && activeWeapon === 'hammer';
        knifeView.visible = showWeapons && inventory.knife && activeWeapon === 'knife';
      }
      if (!occupiedSeat && !fridge.occupied && !book.open && !bag.open) {
        if (cheats.flying) {
          cheats.stepFly(player, keys, 1 / 60);
        } else {
          const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
          const strafe = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
          const sprinting = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && statusFrame.canSprint;
          activeColliders.length = 0;
          activeColliders.push(...boxes, ...tower.colliders, ...abandonedShed.colliders, ...exterior.userData.forest.colliders);
          stepMovement(player, { forward,
            strafe, jump: jumpQueued,
            crouch: crouchToggled,
            sprint: sprinting },
          activeColliders, 1 / 60);
          stepTowerClimb(tower, player, { forward }, 1 / 60);
        }
        const offset = wrapPlayer(player);
        if (offset.x || offset.z) {
          camera.position.x += offset.x; camera.position.z += offset.z;
          cameraTarget.x += offset.x; cameraTarget.z += offset.z;
          updateExteriorLOD(exterior, camera.position, true);
        }
      }
      jumpQueued = false;
      accumulator -= 1 / 60;
    }
  } else accumulator = 0;
  if (deathSequence.active) {
    shotgunView.visible = axeView.visible = hammerView.visible = knifeView.visible = false;
    weaponHud.hidden = true;
    inventoryHud.hidden = true;
    interaction.textContent = '';
    intro.classList.add('hidden');
    if (deathSequence.step(dt, camera, activeKillerWolf, activeKillerMonster)) {
      deathScreen.hidden = false;
      document.exitPointerLock();
    }
  } else {
    cameraTarget.set(player.x, occupiedSeat ? 1.2 : fridge.occupied ? 1.32 : player.y + (player.eyeHeight ?? PLAYER.eyeHeight), fridge.occupied ? player.z + .08 : player.z);
    if (easingCamera || fridge.phase === 'entering_step' || fridge.phase === 'exiting_step') {
      camera.position.lerp(cameraTarget, 1 - Math.exp(-dt * 10));
      if (camera.position.distanceToSquared(cameraTarget) < .0001) easingCamera = false;
    } else camera.position.copy(cameraTarget);
    viewKick *= Math.exp(-dt * 8);
    camera.rotation.set(Math.min(1.55, player.pitch + viewKick + statusFrame.tremorY), player.yaw + statusFrame.tremorX, 0);
  }
  if (activeWeapon === 'axe' && axe.owned) {
    updateAxeModel(axeView, axe.swingProgress, axe.swinging, blocking);
    const label = shotgun.owned ? 'MACHADO  ·  [1] ESCOPETA' : 'MACHADO';
    if (weaponHud.textContent !== label) weaponHud.textContent = label;
  } else if (activeWeapon === 'hammer' && hammer.owned) {
    updateHammerModel(hammerView, hammer.swingProgress, hammer.swinging);
    const label = 'MARRETA (Bigorna)';
    if (weaponHud.textContent !== label) weaponHud.textContent = label;
  } else if (activeWeapon === 'knife' && inventory.knife) {
    if (!updateKnifePickup(knifeView, knifePickupProgress)) {
      updateKnifeModel(knifeView, knifeState.progress, knifeState.swinging);
    }
    const label = 'FACA';
    if (weaponHud.textContent !== label) weaponHud.textContent = label;
  } else if (shotgun.owned && activeWeapon === 'shotgun') {
    shotgunRecoil = Math.max(0, shotgunRecoil - dt * 5);
    muzzleFlash = Math.max(0, muzzleFlash - dt);
    shotgunView.userData.flash.visible = muzzleFlash > 0;
    updateShotgunModel(shotgunView, shotgun.reloadProgress, shotgun.reloading, shotgunRecoil, aiming && !shotgun.reloading, shotgun.reloadTargets, blocking);
    const ammo = `ESCOPETA  ${shotgun.loaded} / ${shotgun.reserve}${shotgun.reloading ? ' · RECARREGANDO' : shotgun.loaded === 0 && shotgun.reserve > 0 ? ' · R PARA CARREGAR' : ''}${axe.owned ? '  ·  [2] MACHADO' : ''}`;
    if (weaponHud.textContent !== ammo) weaponHud.textContent = ammo;
  } else if (shotgun.collected) {
    weaponHud.textContent = `CARTUCHOS  ${shotgun.reserve} / ${SHOTGUN.totalAmmo}`;
  }
  updateNailsPickup(nailsView, fridge.occupied ? 0 : nailsPickupProgress);
  shotgunEffects.update(dt);
  if (updateMoon(exterior, dt)) moonVoice.speak();
  if (moonMesh?.userData.anger) {
    const darkness = Math.min(1, (moonMesh.userData.reactionTime ?? 0) / 3.5);
    hemiLight.intensity = 0.36 - 0.25 * darkness;
    moonlight.intensity = 0.28 - 0.19 * darkness;
    moonlight.color.copy(calmMoonLightColor).lerp(angryMoonLightColor, darkness);
    scene.background.copy(calmSkyColor).lerp(angrySkyColor, darkness);
    scene.fog.color.copy(scene.background);
    scene.fog.near = 5 - 2.5 * darkness;
    scene.fog.far = 27 - 13 * darkness;
  }
  stepClouds(exterior, dt);
  stepFallingShards(dt);
  stepBrokenPosts(exterior.userData.streetlights, dt);
  stepFallenTrees(exterior.userData.forest, dt);
  const openWindows = [];
  if (rearWindow.broken && barricades.rear.boards.length === 0) openWindows.push({ x: 3, z: -4 });
  if (sideWindow.broken && barricades.side.boards.length === 0) openWindows.push({ x: -5, z: -.6 });
  if (lightSources.step(dt, openWindows)) shotgunEffects.sound('static');
  const aimed = currentAimed();
  if (keys.has('KeyE') && document.pointerLockElement === renderer.domElement && !occupiedSeat && !fridge.occupied && !book.open && !bag.open && !playerDead && aimed?.kind === 'tower' && !tower.complete) {
    towerBuildCooldown -= dt;
    if (towerBuildCooldown <= 0) {
      towerBuildCooldown = 0.3;
      if (tower.addWood(inventory, player)) shotgunEffects.sound('wood');
    }
  } else {
    towerBuildCooldown = 0.3;
  }
  const aimedTree = aimed?.kind === 'fallenWood' ? exterior.userData.forest.fallenTrees.find((t) => t.fallenMesh === aimed.hit.object || t.fallenMesh?.getObjectById(aimed.hit.object.id)) : null;
  const aimedCrate = aimed?.kind === 'crate' ? woodCrates.crates.find((c) => c.mesh === aimed.hit.object || c.mesh.getObjectById(aimed.hit.object.id)) : null;
  const aimedShelfItem = aimed?.kind === 'shelfItem' ? shelf.items.find((i) => i.mesh === aimed.hit.object) : null;
  const aimedForestLoot = aimed?.kind === 'forestLoot' ? forestLoot.items.find((i) => i.mesh === aimed.hit.object || i.mesh.getObjectById(aimed.hit.object.id)) : null;
  const aimedSeat = aimed?.kind === 'sofa' ? nearestSeat(player) : null;
  const opening = !occupiedSeat && !fridge.occupied && barricades.nearest(player, camera);
  radioGroup.getWorldPosition(radioPosition);
  const nearRadio = !occupiedSeat && !fridge.occupied && !radioCarried && isNearRadio(player, radioPosition);

  let prompt = '';
  if (document.pointerLockElement === renderer.domElement && !book.open && !bag.open) {
    if (fridge.occupied) {
      prompt = fridge.phase === 'hidden' ? '[E] Sair da geladeira' : '';
    } else if (occupiedSeat) {
      prompt = '[E] Levantar';
    } else if (aimed) {
      if (aimed.kind === 'book') prompt = '[E] Pegar guia de sobrevivência';
      else if (aimed.kind === 'shelfItem' && aimedShelfItem) prompt = `[E] Pegar ${aimedShelfItem.kind} (+1 aço)`;
      else if (aimed.kind === 'forestLoot' && aimedForestLoot) prompt = `[E] Pegar ${aimedForestLoot.label}`;
      else if (aimed.kind === 'shedLoot') {
        const item = abandonedShed.lootItems.find((i) => i.mesh === aimed.hit.object || i.mesh.getObjectById(aimed.hit.object.id));
        if (item) prompt = `[E] Pegar ${item.label}`;
      }
      else if (aimed.kind === 'shedWall') prompt = activeWeapon === 'hammer' ? `[Botão Esq.] Arrombar parede da cabana velha (${abandonedShed.hits}/${SHED_WALL_HITS}) · Faz barulho!` : 'Parede podre da cabana velha · Use a Marreta [3] para arrombar';
      else if (aimed.kind === 'cabinBreach') prompt = activeWeapon === 'hammer' ? `[Botão Esq.] Quebrar tapume de fuga (${cabinBreach.hits}/3) · Abre passagem!` : 'Tapume frágil (saída p/ forja) · Use a Marreta [3]';
      else if (aimed.kind === 'relightCandle') prompt = '[E] Reacender vela apagada pelo vento';
      else if (aimed.kind === 'flashlight') prompt = '[E] Pegar lanterna';
      else if (aimed.kind === 'battery') prompt = `[E] Pegar pilha (${flashlight.batteries}/2)`;
      else if (aimed.kind === 'wallPainting') prompt = wallPainting.fallen ? '[E] Pegar 2 pregos e 4 filepas' : '[E] Derrubar quadro';
      else if (aimed.kind === 'deadWolf') prompt = '[E] Tirar pele do lobo e vestir disfarce';
      else if (aimed.kind === 'brokenPost') {
        const post = exterior.userData.streetlights.find((p) => p === aimed.hit.object || p.getObjectById(aimed.hit.object.id));
        if (post?.userData.woodHits >= 1 && post.userData.woodAvailable > 0) {
          prompt = `[E] Pegar lenha do poste (${post.userData.woodAvailable} disponíveis)`;
        } else if (post && !post.userData.woodHits && post.userData.fallProgress >= 1) {
          prompt = `${!post.userData.steelLooted ? '[E] Extrair aço (+2) · ' : ''}[Machado] Cortar poste para lenha`;
        } else {
          prompt = '[E] Extrair aço do poste (+2)';
        }
      }
      else if (aimed.kind === 'workbench') prompt = workbench.prompt(inventory, activeWeapon, inventory.knife);
      else if (aimed.kind === 'forge') prompt = forge.smelting ? `Derretendo aço... (${Math.round(forge.smeltProgress * 100)}%)` : (inventory.steel >= 1 && inventory.wood >= 1 ? '[E] Derreter aço (1 Aço + 1 Madeira)' : `Forja: precisa 1 Aço e 1 Madeira (tem ${inventory.steel} Aço, ${inventory.wood} Madeira)`);
      else if (aimed.kind === 'generator') prompt = `Gerador (${Math.ceil(generator.fuel)}%)${(totalWood(inventory) > 0 || inventory.kindling > 0) && generator.fuel <= 97 ? ' · [E] Abastecer com madeira' : generator.fuel <= 0 ? ' · Sem madeira!' : ''}`;
      else if (aimed.kind === 'tower') {
        if (!tower.complete) {
          const req = tower.requiredLevel();
          if (!tower.canBuildAtHeight(player)) {
            prompt = `Torre (${tower.wood}/${TOWER_COST}) · Suba para ${req.label} para continuar`;
          } else {
            prompt = `Torre Parte ${req.part}/3 (${tower.wood}/${req.targetWood})${totalWood(inventory) > 0 ? ' · [E] Segure para adicionar madeira' : ' · Precisa de madeira'}`;
          }
        }
        else if (!tower.radioInstalled) prompt = !radioCarried ? 'Torre pronta! Traga o rádio ([V] no rádio)' : player.y >= 11.5 ? '[E] Instalar rádio no topo da torre' : 'Suba a escada até o topo para instalar o rádio';
        else prompt = tower.signalRemaining > 0 ? `Sinal enviado! Volte para o abrigo (${Math.ceil(tower.signalRemaining)}s)` : 'Entre no abrigo para concluir o resgate!';
      }
      else if (aimed.kind === 'hammerPickup') prompt = '[E] Pegar marreta';
      else if (aimed.kind === 'anvil') {
        const rec = forge.currentRecipe();
        const ready = inventory.iron >= rec.iron;
        const action = !hammer.owned ? 'Pegue a marreta' : activeWeapon === 'hammer' ? (ready ? '[Botão Esq.] Bater na bigorna · [E] Guardar marreta' : `Falta ferro (${inventory.iron}/${rec.iron}) · [E] Guardar marreta`) : (ready ? 'Equipe a marreta [3] para bater' : `Falta ferro (${inventory.iron}/${rec.iron})`);
        prompt = `${action} · [F] Trocar receita (${rec.label}, ${forge.anvilHits}/${rec.hits})`;
      }
      else if (aimed.kind === 'fallenWood' && aimedTree) prompt = aimedTree.woodAvailable > 0 ? `[E] Pegar madeira (${aimedTree.woodAvailable} disponíveis)` : '[Machado] Cortar tronco caído';
      else if (aimed.kind === 'deadMonster') {
        const targetMonster = exterior.userData.monsters.find((entry) => entry === aimed.hit.object || entry.getObjectById(aimed.hit.object.id));
        const m = targetMonster?.userData ?? exterior.userData.monster.userData;
        prompt = m.woodAvailable > 0 ? `[E] Pegar madeira escura (${m.woodAvailable} disponíveis)` : m.woodHits < 1 ? '[Machado] Cortar criatura caída' : '';
      }
      else if (aimed.kind === 'droppedPlank' && inventory.wood < WOOD_CAPACITY) prompt = '[E] Pegar madeira no chão';
      else if (aimed.kind === 'crate' && aimedCrate) prompt = `Caixa de madeira (${aimedCrate.wood}/${CRATE_CAPACITY})${inventory.wood > 0 && aimedCrate.wood < CRATE_CAPACITY ? ' · [E] Guardar' : ''}${aimedCrate.wood > 0 && inventory.wood < WOOD_CAPACITY ? ' · [N] Retirar' : ''}`;
      else if (aimed.kind === 'radio') prompt = radioState.broken ? 'Rádio quebrado' : !flashlight.canPower('radio') && !radioBroadcast.enabled && voiceSample.paused ? `Rádio sem pilhas (${flashlight.batterySlot === 'flashlight' ? 'na lanterna · [U] Transferir' : `${flashlight.batteries}/2 · ${Math.ceil(flashlight.batteryCharge)}%`})` : radioError ? 'Não foi possível reproduzir o rádio' : `${voiceSample.paused ? '[E] Ligar rádio' : '[E] Desligar rádio'}${flashlight.batterySlot === 'radio' ? ' · [U] Tirar pilhas' : ''}`;
      else if (aimed.kind === 'tv') prompt = tvState.broken ? 'TV quebrada' : !generator.running ? 'TV sem energia (abasteça o gerador)' : tvBroadcast.on ? '[E] Desligar TV' : '[E] Ligar TV';
      else if (aimed.kind === 'fridge') prompt = fridge.open ? '[E] Entrar na geladeira · [F] Fechar' : '[E] Abrir geladeira';
      else if (aimed.kind === 'gun') prompt = '[E] Pegar espingarda';
      else if (aimed.kind === 'barricadeBoard') prompt = aimed.hit.object.userData.reinforced ? 'Tábua já pregada' : inventory.nails > 0 ? `[Botão Esq. / E] Pregar tábua (${inventory.nails} pregos)` : 'Sem pregos para reforçar tábua';
      else if (aimed.kind === 'axeMount') prompt = axe.owned ? '[E] Guardar machado' : '[E] Pegar machado';
      else if (aimed.kind === 'shell') prompt = `[E] Pegar cartucho (${shotgun.collected}/${SHOTGUN.totalAmmo})`;
      else if (aimed.kind === 'bed' && canRestOnBed(player)) prompt = '[E] Descansar na cama';
      else if (aimed.kind === 'sofa' && aimedSeat) prompt = `[E] Sentar no lado ${aimedSeat.label}`;
      else if (aimed.kind === 'door') prompt = barricades.door.boards.length ? 'Porta barricada' : '[E] Abrir / fechar porta';
    }
    if (opening) {
      prompt += `${prompt ? '\n' : ''}[B] Barricar ${opening.label} (${opening.boards.length}/${opening.maxBoards}) · [N] Retirar tábua`;
    }
    if (!radioState.broken && (aimed?.kind === 'radio' || radioCarried)) {
      prompt += `${prompt ? '\n' : ''}[V] ${radioCarried ? 'Soltar' : 'Pegar'} rádio · [T] Ligar / desligar`;
    }
  } else if (gameStarted && !playerDead && !book.open && !bag.open) {
    prompt = 'Mouse livre · Clique na tela para travar o mouse';
  }
  if (interaction.textContent !== prompt) interaction.textContent = prompt;
  const carriedCount = totalWood(inventory);
  if (carriedCount > 0 && flashlight.on) {
    flashlight.on = false;
    flashlight.syncVisuals();
  }
  for (let i = 0; i < carriedWood.children.length; i++) {
    const plank = carriedWood.children[i];
    plank.visible = i < carriedCount && !fridge.occupied && !flashlight.on;
    if (plank.visible) {
      plank.material = i < inventory.darkWood ? darkCarriedWoodMaterial : carriedWoodMaterial;
    }
  }
  bagOpenProgress = bag.open ? Math.min(1, bagOpenProgress + dt * 7) : Math.max(0, bagOpenProgress - dt * 8);
  updateBagModel(bagView, bagOpenProgress);
  if (bag.open) bagOverlay.sync({ inventory, shotgun, axe, hammer, book, flashlight });
  const radioActive = !radioState.broken && (radioBroadcast.enabled || (!voiceSample.paused && !voiceSample.ended));
  flashlight.step(dt, radioActive);
  if (!flashlight.canPower('radio') && radioActive) {
    radioBroadcast.enabled = false;
    if (!voiceSample.paused) voiceSample.pause();
  }
  const slotLabel = flashlight.batterySlot === 'flashlight' ? 'LANTERNA' : flashlight.batterySlot === 'radio' ? 'RÁDIO' : 'SOLTAS';
  const batteryText = flashlight.batteries > 0 || flashlight.owned
    ? `PILHAS ${flashlight.batteries}/2 (${slotLabel}) · ${Math.ceil(flashlight.batteryCharge)}%${flashlight.batteries >= 2 ? ' · [U] Trocar' : ''}${flashlight.owned ? (flashlight.on ? ' · LANTERNA ON [C]' : carriedCount > 0 ? ' · MÃO OCUPADA (MADEIRA)' : ' · [C]') : ''}`
    : '';
  const rescueText = tower.radioInstalled && !tower.rescued ? `RESGATE ${Math.ceil(tower.signalRemaining)}s` : '';
  const hudText = [batteryText, rescueText].filter(Boolean).join('  ·  ');
  inventoryHud.hidden = !hudText;
  if (hudText && inventoryHud.textContent !== hudText) inventoryHud.textContent = hudText;
  const tvCaption = stepTvBroadcast(tvBroadcast, dt, tvState.broken, camera.position, tvScreen.position, (sound) => shotgunEffects.sound(sound));
  const radioLoreCaption = stepRadioBroadcast(radioBroadcast, dt, radioState.broken, camera.position, radioCarried ? camera.position : radioPosition, voiceSample, (sound) => shotgunEffects.sound(sound));
  const radioCaption = (!voiceSample.paused && !voiceSample.ended ? subtitleAt(RADIO_SUBTITLES, voiceSample.currentTime) : '') || radioLoreCaption;
  wolfHowlCaptionTimer = Math.max(0, wolfHowlCaptionTimer - dt);
  alarmCaptionTimer = Math.max(0, alarmCaptionTimer - dt);
  const howlCaption = wolfHowlCaptionTimer > 0 ? '[Uivo do lobo à distância]' : '';
  const alarmCaption = alarmCaptionTimer > 0 ? '[Alarme de latas disparado!]' : '';
  const caption = [moonVoice.caption, radioCaption, tvCaption, howlCaption, alarmCaption].filter(Boolean).join('\n');
  if (subtitle.textContent !== caption) subtitle.textContent = caption;
  updateExteriorLOD(exterior, camera.position);
  {
    const powered = generator.running;
    let nearestLitPost = null;
    let nearestPostDist = 16;
    for (const post of exterior.userData.streetlights) {
      const lit = powered && !post.userData.broken && !post.userData.lampBroken;
      if (post.userData.pool) post.userData.pool.visible = lit;
      if (lit) {
        const d = Math.hypot((post.position.x + .82) - camera.position.x, post.position.z - camera.position.z);
        if (d < nearestPostDist) { nearestPostDist = d; nearestLitPost = post; }
      }
    }
    if (nearestLitPost) {
      streetPoolLight.position.set(nearestLitPost.position.x + .82, 3.6, nearestLitPost.position.z);
      streetPoolLight.intensity = 7.5;
    } else {
      streetPoolLight.intensity = 0;
    }
  }
  forestLoot.update(camera.position);
  abandonedShed.update(camera.position);
  tower.syncWrap(camera.position);
  if (!playerDead && !tower.rescued && tower.step(dt, player, fridge.occupied)) {
    playerDead = true;
    const titleEl = deathScreen.querySelector('h1') || deathScreen.querySelector('h2');
    if (titleEl) titleEl.textContent = 'RESGATE CONCLUÍDO';
    deathScreen.querySelector('p').textContent = 'O sinal do rádio atravessou a bolha. Você sobreviveu ao Velúrio.';
    deathScreen.hidden = false;
    document.exitPointerLock();
  }
  const monsters = exterior.userData.monsters;
  const wolves = exterior.userData.wolves;
  const insideCabin = Math.abs(player.x) < 4.9 && Math.abs(player.z) < 3.9;
  const underStreetlight = !insideCabin && streetPoolLight.intensity > 0 &&
    Math.hypot(streetPoolLight.position.x - player.x, streetPoolLight.position.z - player.z) < 5.5;
  const inLight = (insideCabin && generator.running && lightOn && !lampState.broken) ||
    underStreetlight ||
    Boolean(flashlight?.on) ||
    lightSources.hasLightNear(player.x, player.z);
  let monsterDist = Infinity;
  for (const m of monsters) {
    if (!m.userData?.dead && m.visible) {
      const mPos = m.userData?.worldPosition ?? m.position;
      monsterDist = Math.min(monsterDist, Math.hypot(mPos.x - player.x, mPos.z - player.z));
    }
  }
  const moving = (keys.has('KeyW') || keys.has('KeyS') || keys.has('KeyA') || keys.has('KeyD')) &&
    !occupiedSeat && !fridge.occupied && !book.open && !bag.open;
  const sprinting = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && !crouchToggled;
  if (!playerDead && document.pointerLockElement === renderer.domElement) {
    statusFrame = playerStatus.step(dt, { sprinting, moving, inLight, monsterDistance: monsterDist });
    statusOverlay.sync(playerStatus);
  }
  if (!playerDead && document.pointerLockElement === renderer.domElement) {
    const moonAngry = Boolean(moonMesh?.userData.anger);
    const disguised = Boolean(inventory.wearingWolfPelt);
    for (const m of monsters) {
      const mTrapped = traps.step(dt, m);
      if (m.userData.dead) {
        updateTreeMonster(m, camera.position, dt, false, moonAngry);
      } else {
        updateMonsterLight(m, generator.running && lightOn && !lampState.broken, dt, moonAngry ? 5.8 : 8.5);
        const observed = m.visible && canSeeTreeMonster(camera, m, scene);
        if (!mTrapped) updateTreeMonster(m, camera.position, dt, observed, moonAngry, disguised);
        if (!cheats.godMode && !fridge.occupied && monsterCanReachPlayer(m, player, disguised) &&
            canSeeTreeMonster(camera, m, scene, false)) {
          playerDead = true;
          activeKillerMonster = m;
          deathSequence.start('tree', player, activeKillerWolf, m);
          shotgunEffects.sound('treeGrowl', 1);
          break;
        }
      }
    }
    if (!playerDead) {
      for (const w of wolves) {
        traps.stepWolf(dt, w);
        updateWolf(w, player, dt, moonAngry, disguised);
        if (!cheats.godMode && !fridge.occupied && wolfCanReachPlayer(w, player, disguised)) {
          playerDead = true;
          activeKillerWolf = w;
          deathSequence.start('wolf', player, w, activeKillerMonster);
          shotgunEffects.sound('wolfBite', 1);
          break;
        }
      }
      traps.stepAlarms(dt, monsters, wolves);
    }
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
