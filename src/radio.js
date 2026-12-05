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
    glitch: 0,
    nextGlitch: 2.6,
    caption: '',
  };
}

export function stepRadioBroadcast(broadcast, dt, broken, listenerPos, radioPos = RADIO, audio = null, onStatic = () => {}) {
  if (!broadcast || broken || !broadcast.enabled) {
    if (broadcast) {
      broadcast.caption = '';
      broadcast.glitch = 0;
    }
    return '';
  }

  const vol = radioVolume(listenerPos, radioPos);
  broadcast.nextGlitch -= dt;
  if (broadcast.nextGlitch <= 0) {
    broadcast.glitch = .3 + Math.random() * .35;
    broadcast.nextGlitch = 3.0 + Math.random() * 4.2;
    if (vol > .05) onStatic('static');
  } else if (broadcast.glitch > 0) {
    broadcast.glitch = Math.max(0, broadcast.glitch - dt);
  }

  if (audio && !audio.paused) {
    audio.volume = broadcast.glitch > 0 ? vol * (Math.random() < .5 ? .15 : .65) : vol;
  }

  if (audio && !audio.paused && !audio.ended) {
    broadcast.caption = '';
    return '';
  }

  broadcast.time = (broadcast.time + dt) % (RADIO_LORE_LINES.length * RADIO_LINE_DURATION);
  broadcast.lineIndex = Math.floor(broadcast.time / RADIO_LINE_DURATION);
  if (vol <= .05) {
    broadcast.caption = '';
  } else if (broadcast.glitch > .12) {
    broadcast.caption = '[Rádio — interferência] ...';
  } else {
    broadcast.caption = RADIO_LORE_LINES[broadcast.lineIndex];
  }
  return broadcast.caption;
}
