export function createMoonVoice(audio) {
  let pending = false;
  return {
    get caption() {
      return !audio.paused && !audio.ended ? "I'll be watching you now.\nAgora estarei observando você." : '';
    },
    speak() {
      if (pending || !audio.paused) return;
      audio.currentTime = 0;
      pending = true;
      Promise.resolve(audio.play()).catch(() => {}).finally(() => { pending = false; });
    },
  };
}
