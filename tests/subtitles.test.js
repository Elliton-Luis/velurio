import test from 'node:test';
import assert from 'node:assert/strict';
import { RADIO_SUBTITLES, subtitleAt } from '../src/subtitles.js';

test('as legendas acompanham os trechos e somem fora da fala', () => {
  assert.equal(subtitleAt(RADIO_SUBTITLES, 0), '');
  assert.equal(subtitleAt(RADIO_SUBTITLES, .1), 'Boa noite.');
  assert.match(subtitleAt(RADIO_SUBTITLES, 2.05), /luzes ainda estão acesas/);
  assert.match(subtitleAt(RADIO_SUBTITLES, 6.175), /não siga a voz na floresta/);
  assert.equal(subtitleAt(RADIO_SUBTITLES, 12.24), '');
});
