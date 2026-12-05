import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoonVoice } from '../src/moon_voice.js';

test('fala grave em inglês mantém as legendas sincronizadas e evita sobreposição', () => {
  const spoken = [];
  const synthesis = { getVoices: () => [{ lang: 'pt-BR' }, { lang: 'en-US' }], speak: (utterance) => spoken.push(utterance) };
  const voice = createMoonVoice(synthesis, class { constructor(text) { this.text = text; } });
  voice.speak();
  voice.speak();
  assert.equal(spoken.length, 1);
  assert.equal(spoken[0].voice.lang, 'en-US');
  assert.equal(spoken[0].pitch, .1);
  assert.equal(voice.caption, '');
  spoken[0].onstart();
  assert.match(voice.caption, /Seu miserável!!/);
  assert.match(voice.caption, /You miserable wretch!!/);
  spoken[0].onend();
  assert.equal(voice.caption, '');
  voice.speak();
  assert.equal(spoken.length, 2);
  spoken[1].onerror();
  assert.equal(voice.caption, '');
});
