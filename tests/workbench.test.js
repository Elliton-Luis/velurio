import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorkbench } from '../src/workbench.js';

test('bancada 3D monta tocha em etapas (madeira, cera e faca) e vela com aço, cera e filepa', () => {
  const scene = new THREE.Scene();
  const bench = createWorkbench(scene);
  const inv = { wood: 1, kindling: 1, wax: 2, steel: 1, torches: 0, candles: 0 };

  // Tocha: passo 1 madeira, passo 2 cera, passo 3 faca, passo 4 coletar.
  assert.equal(bench.currentRecipe().id, 'torch');
  assert.equal(bench.interact(inv), 'wood');
  assert.equal(bench.step, 1);
  assert.equal(bench.interact(inv), 'wood');
  assert.equal(bench.step, 2);
  assert.equal(bench.interact(inv), false); // precisa finalizar com a faca
  assert.equal(bench.knifeFinish(), true);
  assert.equal(bench.step, 3);
  assert.equal(bench.interact(inv), 'wood');
  assert.equal(inv.torches, 1);
  assert.equal(bench.step, 0);

  // Vela: troca receita com [F], aço (molde), cera, filepa (pavio) e coleta.
  assert.equal(bench.cycleRecipe(), true);
  assert.equal(bench.currentRecipe().id, 'candle');
  assert.equal(bench.interact(inv), 'metal');
  assert.equal(bench.interact(inv), 'wood');
  assert.equal(bench.interact(inv), 'wood');
  assert.equal(bench.interact(inv), 'wood');
  assert.equal(inv.candles, 1);
  assert.equal(inv.steel, 1); // molde de aço é reaproveitado!
  assert.equal(inv.wax, 0);
  assert.equal(inv.kindling, 0);
});
