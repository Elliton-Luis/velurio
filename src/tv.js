import * as THREE from 'three';

export const TV_POS = { x: -1.2, y: 1.08, z: -3.16, interactionRange: 2.1, audibleRange: 10 };

export const TV_LORE_LINES = [
  'ATENÇÃO: Bolhas escuras impenetráveis surgiram em várias regiões.',
  'Milhares de pessoas ficaram presas lá dentro. Procure abrigo.',
  'Reforce portas e janelas. Evite sair no escuro.',
  'Cientistas detectaram uma falha: leve um rádio acima da névoa.',
  'Construa uma torre, instale o rádio no topo e volte ao abrigo.',
];

const SLIDE_DURATION = 4.6;

export function isNearTv(player, position = TV_POS) {
  return Math.hypot(player.x - position.x, player.z - position.z) <= TV_POS.interactionRange;
}

export function tvVolume(listener, position = TV_POS) {
  if (!listener) return 1;
  const distance = Math.hypot(listener.x - position.x, listener.y - position.y, listener.z - position.z);
  return Math.max(0, Math.min(1, 1 - Math.max(0, distance - 1.2) / (TV_POS.audibleRange - 1.2)));
}

function drawOffScreen(ctx) {
  ctx.fillStyle = '#181c1b';
  ctx.fillRect(0, 0, 64, 48);
  ctx.fillStyle = 'rgba(200,212,208,.08)';
  ctx.fillRect(6, 6, 18, 4);
}

function drawTvSlide(ctx, index, glitch, time) {
  ctx.fillStyle = '#18201e';
  ctx.fillRect(0, 0, 64, 48);

  // Barra superior de transmissão de emergência.
  ctx.fillStyle = index === 4 ? '#6e2323' : '#2f453e';
  ctx.fillRect(0, 0, 64, 8);
  ctx.fillStyle = '#cfd8ce';
  ctx.fillRect(3, 3, 18, 2);

  if (index === 0) {
    ctx.strokeStyle = '#738b82';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(32, 27, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#070809';
    for (const [bx, by, r] of [[25, 22, 4], [38, 25, 5], [31, 33, 3.5]]) {
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (index === 1) {
    ctx.fillStyle = '#07090a';
    ctx.beginPath();
    ctx.arc(32, 28, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9aa498';
    ctx.fillRect(26, 27, 12, 9);
    ctx.fillStyle = '#d9be82';
    ctx.fillRect(30, 30, 3, 3);
  } else if (index === 2) {
    ctx.fillStyle = '#7c857c';
    ctx.fillRect(18, 20, 28, 18);
    ctx.fillStyle = '#252927';
    ctx.fillRect(28, 26, 8, 12);
    ctx.fillStyle = '#a88658';
    ctx.fillRect(25, 28, 14, 2);
    ctx.fillRect(25, 33, 14, 2);
  } else if (index === 3) {
    ctx.fillStyle = '#404c47';
    ctx.fillRect(0, 31, 64, 17);
    ctx.fillStyle = '#b4beb2';
    ctx.fillRect(30, 14, 4, 26);
    ctx.fillStyle = '#e5cf8e';
    ctx.fillRect(29, 12, 6, 2);
    ctx.strokeStyle = '#9ac7b8';
    ctx.beginPath();
    ctx.arc(32, 13, 6 + Math.floor((time * 4) % 4), Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#090b0c';
    ctx.fillRect(0, 8, 64, 40);
    ctx.fillStyle = '#2c3430';
    ctx.fillRect(30, 14, 4, 28);
    ctx.fillRect(24, 20, 2, 14);
    ctx.fillRect(38, 20, 2, 14);
    ctx.fillStyle = '#c94c4c';
    ctx.fillRect(30, 22, 4, 2);
  }

  if (glitch > 0) {
    for (let i = 0; i < 42; i++) {
      const gx = Math.floor(((i * 37 + time * 190) % 64));
      const gy = Math.floor(((i * 53 + time * 130) % 48));
      ctx.fillStyle = i % 2 ? 'rgba(220,228,220,.55)' : 'rgba(12,14,14,.65)';
      ctx.fillRect(gx, gy, 4 + (i % 6), 1);
    }
  }
}

function createTvAudio() {
  let ctx = null;
  let hum = null;
  let humGain = null;

  const ensure = () => {
    if (typeof window === 'undefined') return false;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  };

  return {
    updateHum(active, volume) {
      if (!active || volume <= .02) {
        if (humGain && ctx) humGain.gain.setTargetAtTime(0, ctx.currentTime, .04);
        return;
      }
      if (!ensure()) return;
      if (!hum) {
        hum = ctx.createOscillator();
        hum.type = 'sawtooth';
        hum.frequency.value = 118;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 260;
        humGain = ctx.createGain();
        humGain.gain.value = 0;
        hum.connect(filter).connect(humGain).connect(ctx.destination);
        hum.start();
      }
      humGain.gain.setTargetAtTime(volume * .035, ctx.currentTime, .06);
    },
    beep(volume) {
      if (volume <= .02 || !ensure()) return;
      const now = ctx.currentTime;
      for (const freq of [880, 1046]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(volume * .05, now);
        gain.gain.exponentialRampToValueAtTime(.001, now + .18);
        osc.connect(gain).connect(ctx.destination);
        osc.onended = () => { osc.disconnect(); gain.disconnect(); };
        osc.start(now);
        osc.stop(now + .18);
      }
    },
    speak(text, volume) {
      if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
      if (volume <= .05) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      utterance.pitch = .88;
      utterance.rate = 1.02;
      utterance.volume = volume;
      window.speechSynthesis.speak(utterance);
    },
    stop() {
      if (humGain && ctx) humGain.gain.setTargetAtTime(0, ctx.currentTime, .02);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    },
  };
}

export function createTvBroadcast(screenMesh) {
  let canvas = null;
  let ctx = null;
  let texture = null;
  if (typeof document !== 'undefined') {
    canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 48;
    ctx = canvas.getContext('2d');
    drawOffScreen(ctx);
    texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    if (screenMesh?.material) {
      screenMesh.material = screenMesh.material.clone();
      screenMesh.material.map = texture;
      screenMesh.material.color.setHex(0xd8e0d8);
      screenMesh.material.needsUpdate = true;
    }
  }
  return {
    on: false,
    time: 0,
    slideIndex: 0,
    spokenSlide: -1,
    counter: 0,
    heard: new Set(),
    heardAll: false,
    glitch: false,
    wasGlitch: false,
    caption: '',
    canvas,
    ctx,
    texture,
    screenMesh,
    audio: createTvAudio(),
  };
}

export function toggleTv(tv, broken = false) {
  if (!tv || broken) return false;
  tv.on = !tv.on;
  if (!tv.on) {
    tv.spokenSlide = -1;
    tv.caption = '';
    tv.glitch = false;
    tv.audio.stop();
    if (tv.ctx && tv.texture) {
      drawOffScreen(tv.ctx);
      tv.texture.needsUpdate = true;
    }
  }
  return tv.on;
}

export function stepTvBroadcast(tv, dt, broken, listenerPos, tvPos = TV_POS, onStatic = () => {}) {
  if (!tv) return '';
  if (broken || !tv.on) {
    if (broken && tv.on) tv.on = false;
    tv.caption = '';
    tv.glitch = false;
    tv.spokenSlide = -1;
    tv.audio.stop();
    if (tv.ctx && tv.texture && !broken) {
      drawOffScreen(tv.ctx);
      tv.texture.needsUpdate = true;
    }
    return '';
  }

  const vol = tvVolume(listenerPos, tvPos);
  tv.audio.updateHum(true, vol);

  tv.time = (tv.time + dt) % (TV_LORE_LINES.length * SLIDE_DURATION);
  const nextSlide = Math.floor(tv.time / SLIDE_DURATION);
  if (nextSlide !== tv.slideIndex) {
    tv.slideIndex = nextSlide;
    tv.counter++;
  }

  if (tv.spokenSlide !== tv.slideIndex) {
    tv.spokenSlide = tv.slideIndex;
    if (tv.slideIndex === 0) tv.audio.beep(vol);
    tv.audio.speak(TV_LORE_LINES[tv.slideIndex], vol);
  }

  const nearTv = !listenerPos || !tvPos || listenerPos.distanceTo(tvPos) < 6.5;
  if (nearTv) {
    tv.heard.add(tv.slideIndex);
    if (tv.heard.size >= TV_LORE_LINES.length) tv.heardAll = true;
  }

  // Só entra em interferência determinística depois que todas as 5 falas foram ouvidas ao menos uma vez.
  const slideProgress = (tv.time % SLIDE_DURATION) / SLIDE_DURATION;
  tv.glitch = tv.heardAll && (tv.counter % 2 === 1) && slideProgress >= .55 && slideProgress < .75;
  if (tv.glitch && !tv.wasGlitch && nearTv) onStatic('static');
  tv.wasGlitch = tv.glitch;

  if (tv.ctx && tv.texture) {
    drawTvSlide(tv.ctx, tv.slideIndex, tv.glitch ? 1 : 0, tv.time);
    tv.texture.needsUpdate = true;
  }

  if (!nearTv) {
    tv.caption = '';
  } else if (tv.glitch) {
    tv.caption = '[TV — interferência] ...';
  } else {
    tv.caption = `TV: ${TV_LORE_LINES[tv.slideIndex]}`;
  }
  return tv.caption;
}
