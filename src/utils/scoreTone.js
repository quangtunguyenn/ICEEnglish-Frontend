export function getScoreTone(value) {
  if (value >= 8) {
    return {
      label: 'Rất tốt',
      bubble: 'right',
      stroke: 'stroke-ice-score-excellent',
      text: 'text-ice-score-excellent-text',
      textDark: 'text-ice-score-excellent-dark',
      fill: 'bg-ice-score-excellent',
    }
  }

  if (value >= 5) {
    return {
      label: 'Đạt',
      bubble: 'navy',
      stroke: 'stroke-ice-score-pass',
      text: 'text-ice-score-pass-text',
      textDark: 'text-ice-score-pass-dark',
      fill: 'bg-ice-score-pass',
    }
  }

  return {
    label: 'Cần ôn thêm',
    bubble: 'wrong',
    stroke: 'stroke-ice-score-needs-work',
    text: 'text-ice-score-needs-work-text',
    textDark: 'text-ice-score-needs-work-dark',
    fill: 'bg-ice-score-needs-work',
  }
}
