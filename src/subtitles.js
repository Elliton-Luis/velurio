// Tempos em segundos, alinhados à fala gravada do rádio.
export const RADIO_SUBTITLES = [
  { start: .1, end: 2.05, text: 'Boa noite.' },
  { start: 2.05, end: 6.175, text: 'Se você consegue ouvir isto, as luzes ainda estão acesas.' },
  { start: 6.175, end: 12.24, text: 'Fique na estrada e, faça o que fizer, não siga a voz na floresta.' },
];

export function subtitleAt(cues, time) {
  return cues.find((cue) => time >= cue.start && time < cue.end)?.text ?? '';
}
