export function createMoonVoice(audio) {
  let pending = false;
  return {
    get caption() {
      return !audio.paused && !audio.ended ? 'You miserable wretch!!\nSeu miserável!!' : '';
    },
    speak() {
      if (pending || !audio.paused) return;
      audio.currentTime = 0;
      pending = true;
      Promise.resolve(audio.play()).catch(() => {}).finally(() => { pending = false; });
    },
  };
}
