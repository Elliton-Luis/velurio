// Tempos em segundos, alinhados à fala gravada do rádio.
export const RADIO_SUBTITLES = [
  { start: .1, end: 2.05, text: 'Boa noite.' },
  { start: 2.05, end: 6.175, text: 'Se você consegue ouvir isto, as luzes ainda estão acesas.' },
  { start: 6.175, end: 12.24, text: 'Fique na estrada e, faça o que fizer, não siga a voz na floresta.' },
];

export const RADIO_LORE_LINES = [
  'Rádio: Aqui é a frequência de emergência. Se estiver ouvindo, fique no abrigo.',
  'Rádio: O espaço dentro da bolha dobra em si mesmo. Não tente fugir pela estrada.',
  'Rádio: Algo na floresta imita troncos altos, não tem cabeça e caça pelo barulho.',
  'Rádio: Para o sinal de resgate passar, erga uma torre de madeira e leve o rádio ao topo.',
  'Rádio: Mantenha as luzes acesas... e não provoque o que observa do céu.',
];

export function subtitleAt(cues, time) {
  return cues.find((cue) => time >= cue.start && time < cue.end)?.text ?? '';
}
