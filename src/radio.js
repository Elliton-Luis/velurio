import { RADIO_LORE_LINES } from './subtitles.js';

export const RADIO = { x: .85, y: .9, z: -3.3, interactionRange: 1.8, audibleRange: 12 };

export function isNearRadio(player, position = RADIO) {
  return Math.hypot(player.x - position.x, player.z - position.z) <= RADIO.interactionRange;
}

export function radioVolume(listener, position = RADIO) {
  const distance = Math.hypot(listener.x - position.x, listener.y - position.y, listener.z - position.z);
  return Math.max(0, Math.min(1, 1 - Math.max(0, distance - 1) / (RADIO.audibleRange - 1)));
}

export function carryRadio(group, camera) {
  camera.attach(group);
  group.position.set(.42, -.35, -.8);
  group.rotation.set(0, 0, 0);
}

export function dropRadio(group, scene, player) {
  scene.attach(group);
  group.position.set(player.x - Math.sin(player.yaw), .18, player.z - Math.cos(player.yaw));
  group.rotation.set(0, player.yaw, 0);
}

export function toggleRadio(audio) {
  if (!audio.paused) {
    audio.pause();
    audio.currentTime = 0;
    return Promise.resolve(false);
  }
  return audio.play().then(() => true);
}

const RADIO_LINE_DURATION = 4.8;

export function createRadioBroadcast() {
  return {
    enabled: false,
    time: 0,
    lineIndex: 0,
    counter: 0,
    heard: new Set(),
    heardAll: false,
    glitch: false,
    wasGlitch: false,
    caption: '',
  };
}

export function stepRadioBroadcast(broadcast, dt, broken, listenerPos, radioPos = RADIO, audio = null, onStatic = () => {}) {
  if (!broadcast || broken || !broadcast.enabled) {
    if (broadcast) {
      broadcast.caption = '';
      broadcast.glitch = false;
      broadcast.wasGlitch = false;
    }
    return '';
  }

  const vol = radioVolume(listenerPos, radioPos);

  if (audio && !audio.paused && !audio.ended) {
    audio.volume = vol;
    broadcast.caption = '';
    return '';
  }

  broadcast.time = (broadcast.time + dt) % (RADIO_LORE_LINES.length * RADIO_LINE_DURATION);
  const nextLine = Math.floor(broadcast.time / RADIO_LINE_DURATION);
  if (nextLine !== broadcast.lineIndex) {
    broadcast.lineIndex = nextLine;
    broadcast.counter++;
  }

  if (vol > .05) {
    broadcast.heard.add(broadcast.lineIndex);
    if (broadcast.heard.size >= RADIO_LORE_LINES.length) broadcast.heardAll = true;
  }

  // Após ouvir todas as 5 falas ao menos uma vez, o contador alterna interferência determinística.
  const lineProgress = (broadcast.time % RADIO_LINE_DURATION) / RADIO_LINE_DURATION;
  broadcast.glitch = broadcast.heardAll && (broadcast.counter % 2 === 1) && lineProgress >= .55 && lineProgress < .75;
  if (broadcast.glitch && !broadcast.wasGlitch && vol > .05) onStatic('static');
  broadcast.wasGlitch = broadcast.glitch;

  if (audio && !audio.paused) {
    audio.volume = broadcast.glitch ? vol * .2 : vol;
  }

  if (vol <= .05) {
    broadcast.caption = '';
  } else if (broadcast.glitch) {
    broadcast.caption = '[Rádio — interferência] ...';
  } else {
    broadcast.caption = RADIO_LORE_LINES[broadcast.lineIndex];
  }
  return broadcast.caption;
}
