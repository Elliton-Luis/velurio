export const RADIO = { x: .85, y: .9, z: -3.3, interactionRange: 1.8, audibleRange: 12 };

export function isNearRadio(player) {
  return Math.hypot(player.x - RADIO.x, player.z - RADIO.z) <= RADIO.interactionRange;
}

export function radioVolume(listener) {
  const distance = Math.hypot(listener.x - RADIO.x, listener.y - RADIO.y, listener.z - RADIO.z);
  return Math.max(0, Math.min(1, 1 - Math.max(0, distance - 1) / (RADIO.audibleRange - 1)));
}

export function toggleRadio(audio) {
  if (!audio.paused) {
    audio.pause();
    audio.currentTime = 0;
    return Promise.resolve(false);
  }
  return audio.play().then(() => true);
}
