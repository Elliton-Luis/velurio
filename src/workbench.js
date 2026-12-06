import * as THREE from 'three';

export const BENCH_POS = { x: 3.38, y: .815, z: .10 };

export const BENCH_RECIPES = [
  { id: 'torch', label: 'Tocha' },
  { id: 'candle', label: 'Vela' },
  { id: 'tinAlarm', label: 'Alarme de Latas' },
];

export function createWorkbench(scene, woodMap = null, metalMap = null) {
  const group = new THREE.Group();
  group.name = 'craft_workbench';
  group.position.set(BENCH_POS.x, BENCH_POS.y, BENCH_POS.z);

  const matMat = new THREE.MeshLambertMaterial({ color: 0x3b2c1e, map: woodMap, flatShading: true });
  const rimMat = new THREE.MeshLambertMaterial({ color: 0x6b563a, flatShading: true });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x7c5a3a, map: woodMap, flatShading: true });
  const waxMat = new THREE.MeshLambertMaterial({ color: 0xe6d7a8, flatShading: true });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x7f888c, map: metalMap, flatShading: true });
  const wickMat = new THREE.MeshLambertMaterial({ color: 0x26201a, flatShading: true });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });

  // Tapete de couro/madeira sobre a mesa.
  const base = new THREE.Mesh(new THREE.BoxGeometry(.54, .014, .42), matMat);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(.56, .008, .44), rimMat);
  rim.position.y = -.004;
  group.add(base, rim);

  // Peças 3D da Tocha (visíveis etapa a etapa).
  const torchGroup = new THREE.Group();
  const torchShaft = new THREE.Mesh(new THREE.CylinderGeometry(.028, .024, .44, 6), woodMat);
  torchShaft.rotation.z = Math.PI / 2;
  torchShaft.position.set(0, .034, 0);
  const torchWaxHead = new THREE.Mesh(new THREE.CylinderGeometry(.044, .036, .12, 6), waxMat);
  torchWaxHead.rotation.z = Math.PI / 2;
  torchWaxHead.position.set(.19, .034, 0);
  const torchTip = new THREE.Mesh(new THREE.ConeGeometry(.032, .07, 5), glowMat);
  torchTip.rotation.z = -Math.PI / 2;
  torchTip.position.set(.27, .034, 0);
  torchGroup.add(torchShaft, torchWaxHead, torchTip);
  group.add(torchGroup);

  // Peças 3D da Vela (copo molde -> cera -> pavio).
  const candleGroup = new THREE.Group();
  const cupMold = new THREE.Mesh(new THREE.CylinderGeometry(.065, .055, .13, 8, 1, true), steelMat);
  cupMold.material.side = THREE.DoubleSide;
  cupMold.position.set(0, .072, 0);
  const cupBottom = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .012, 8), steelMat);
  cupBottom.position.set(0, .012, 0);
  const waxCore = new THREE.Mesh(new THREE.CylinderGeometry(.052, .048, .105, 8), waxMat);
  waxCore.position.set(0, .064, 0);
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .045, 5), wickMat);
  wick.position.set(0, .132, 0);
  candleGroup.add(cupMold, cupBottom, waxCore, wick);
  group.add(candleGroup);

  // Peças 3D do Alarme de Latas (copos pendurados + haste/prego).
  const alarmGroup = new THREE.Group();
  const alarmCanA = new THREE.Mesh(new THREE.CylinderGeometry(.042, .038, .09, 6), steelMat);
  alarmCanA.position.set(-.08, .052, 0);
  const alarmCanB = new THREE.Mesh(new THREE.CylinderGeometry(.042, .038, .09, 6), steelMat);
  alarmCanB.position.set(.08, .052, .02);
  const alarmBar = new THREE.Mesh(new THREE.BoxGeometry(.26, .016, .016), woodMat);
  alarmBar.position.set(0, .11, 0);
  alarmGroup.add(alarmCanA, alarmCanB, alarmBar);
  group.add(alarmGroup);

  scene.add(group);

  const bench = {
    group,
    recipeIndex: 0,
    step: 0, // 0 = vazio, 1 = passo 1, 2 = passo 2, 3 = pronto para coletar
    currentRecipe() {
      return BENCH_RECIPES[this.recipeIndex];
    },
    cycleRecipe() {
      if (this.step !== 0) return false;
      this.recipeIndex = (this.recipeIndex + 1) % BENCH_RECIPES.length;
      this.syncVisuals();
      return true;
    },
    syncVisuals() {
      const id = this.currentRecipe().id;
      torchGroup.visible = id === 'torch' && this.step > 0;
      torchShaft.visible = this.step >= 1;
      torchWaxHead.visible = this.step >= 2;
      torchTip.visible = this.step >= 3;

      candleGroup.visible = id === 'candle' && this.step > 0;
      cupMold.visible = this.step >= 1 && this.step < 3;
      cupBottom.visible = this.step >= 1 && this.step < 3;
      waxCore.visible = this.step >= 2;
      wick.visible = this.step >= 3;

      alarmGroup.visible = id === 'tinAlarm' && this.step > 0;
      alarmCanA.visible = this.step >= 1;
      alarmCanB.visible = this.step >= 1;
      alarmBar.visible = this.step >= 3;
    },
    interact(inventory) {
      const id = this.currentRecipe().id;
      if (id === 'torch') {
        if (this.step === 0) {
          if ((inventory.wood ?? 0) >= 1) inventory.wood--;
          else if ((inventory.kindling ?? 0) >= 2) inventory.kindling -= 2;
          else return false;
          this.step = 1;
          this.syncVisuals();
          return 'wood';
        }
        if (this.step === 1) {
          if ((inventory.wax ?? 0) < 1) return false;
          inventory.wax--;
          this.step = 2;
          this.syncVisuals();
          return 'wood';
        }
        if (this.step === 3) {
          inventory.torches = (inventory.torches ?? 0) + 1;
          this.step = 0;
          this.syncVisuals();
          return 'wood';
        }
        return false;
      }

      if (id === 'tinAlarm') {
        if (this.step === 0) {
          if ((inventory.steel ?? 0) < 1) return false;
          inventory.steel--;
          this.step = 1;
          this.syncVisuals();
          return 'metal';
        }
        if (this.step === 1) {
          if ((inventory.nails ?? 0) < 1) return false;
          inventory.nails--;
          this.step = 3;
          this.syncVisuals();
          return 'metal';
        }
        if (this.step === 3) {
          inventory.tinAlarms = (inventory.tinAlarms ?? 0) + 1;
          this.step = 0;
          this.syncVisuals();
          return 'metal';
        }
        return false;
      }

      // Vela: 1) Copo/Aço -> 2) Cera -> 3) Pavio (1 filepa ou 1 madeira) -> Coletar.
      if (this.step === 0) {
        if ((inventory.steel ?? 0) < 1) return false;
        inventory.steel--;
        this.step = 1;
        this.syncVisuals();
        return 'metal';
      }
      if (this.step === 1) {
        if ((inventory.wax ?? 0) < 1) return false;
        inventory.wax--;
        this.step = 2;
        this.syncVisuals();
        return 'wood';
      }
      if (this.step === 2) {
        if ((inventory.kindling ?? 0) >= 1) inventory.kindling--;
        else if ((inventory.wood ?? 0) >= 1) inventory.wood--;
        else return false;
        this.step = 3;
        this.syncVisuals();
        return 'wood';
      }
      if (this.step === 3) {
        inventory.candles = (inventory.candles ?? 0) + 1;
        inventory.steel = (inventory.steel ?? 0) + 1; // Devolve o molde de aço reutilizável.
        this.step = 0;
        this.syncVisuals();
        return 'wood';
      }
      return false;
    },
    knifeFinish() {
      if (this.currentRecipe().id !== 'torch' || this.step !== 2) return false;
      this.step = 3;
      this.syncVisuals();
      return true;
    },
    prompt(inventory, activeWeapon, hasKnife) {
      const rec = this.currentRecipe();
      if (rec.id === 'torch') {
        if (this.step === 0) {
          const ok = (inventory.wood ?? 0) >= 1 || (inventory.kindling ?? 0) >= 2;
          return `Bancada (${rec.label}) · ${ok ? '[E] Apoiar cabo (1 Madeira ou 2 Filepas)' : 'Precisa 1 Madeira ou 2 Filepas'} · [F] Trocar`;
        }
        if (this.step === 1) {
          return (inventory.wax ?? 0) >= 1 ? 'Tocha (1/3) · [E] Envolver ponta com Cera (1)' : 'Tocha (1/3) · Precisa de 1 Cera da árvore';
        }
        if (this.step === 2) {
          return !hasKnife ? 'Tocha (2/3) · Precisa da Faca para entalhar' : activeWeapon === 'knife' ? 'Tocha (2/3) · [Botão Esq.] Entalhar e preparar com a faca' : 'Tocha (2/3) · Equipe a Faca [4] para finalizar';
        }
        return 'Tocha pronta! · [E] Pegar tocha';
      }
      if (rec.id === 'tinAlarm') {
        if (this.step === 0) {
          return `Bancada (${rec.label}) · ${(inventory.steel ?? 0) >= 1 ? '[E] Separar latas (1 Aço)' : 'Precisa 1 Aço (copo/lata)'} · [F] Trocar`;
        }
        if (this.step === 1) {
          return (inventory.nails ?? 0) >= 1 ? 'Alarme (1/2) · [E] Prender badalo (1 Prego)' : 'Alarme (1/2) · Precisa de 1 Prego';
        }
        return 'Alarme de Latas pronto! · [E] Pegar alarme';
      }
      if (this.step === 0) {
        return `Bancada (${rec.label}) · ${(inventory.steel ?? 0) >= 1 ? '[E] Posicionar molde (1 Aço)' : 'Precisa 1 Aço (copo/talher)'} · [F] Trocar`;
      }
      if (this.step === 1) {
        return (inventory.wax ?? 0) >= 1 ? 'Vela (1/3) · [E] Despejar 1 Cera no molde' : 'Vela (1/3) · Precisa de 1 Cera da árvore';
      }
      if (this.step === 2) {
        const ok = (inventory.kindling ?? 0) >= 1 || (inventory.wood ?? 0) >= 1;
        return ok ? 'Vela (2/3) · [E] Colocar pavio (1 Filepa ou 1 Madeira)' : 'Vela (2/3) · Precisa 1 Filepa ou 1 Madeira';
      }
      return 'Vela pronta! · [E] Pegar vela (+molde de aço de volta)';
    },
  };

  bench.syncVisuals();
  return bench;
}
