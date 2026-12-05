export function createMoonVoice(synthesis, Utterance) {
  let speaking = false;
  let pending = false;
  return {
    get caption() { return speaking ? 'You miserable wretch!!\nSeu miserável!!' : ''; },
    speak() {
      if (!synthesis || !Utterance || speaking || pending) return;
      const utterance = new Utterance('You miserable wretch!');
      utterance.lang = 'en-US';
      utterance.pitch = .1;
      utterance.rate = .72;
      const voices = synthesis.getVoices();
      utterance.voice = voices.find((voice) => /^en[-_]us/i.test(voice.lang))
        || voices.find((voice) => /^en/i.test(voice.lang)) || null;
      pending = true;
      utterance.onstart = () => { pending = false; speaking = true; };
      utterance.onend = utterance.onerror = () => { pending = false; speaking = false; };
      try { synthesis.speak(utterance); } catch { pending = false; }
    },
  };
}
