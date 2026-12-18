const BASE_NEON_PALETTE: readonly string[] = [
  '#00F5FF',
  '#FF2E93',
  '#FFE600',
  '#39FF14',
  '#FF6B00',
  '#B84DFF',
  '#FF3B5C',
  '#00FFB3',
  '#4D9EFF',
  '#FF85E4',
  '#C6FF00',
  '#FFAB00',
  '#00D9FF',
  '#FF4D6D',
  '#7C4DFF',
  '#1DE9B6',
];

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) =>
    lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) =>
    Math.round(255 * x)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`.toUpperCase();
}

export function getParticipantColor(index: number): { color: string; accentHex: number } {
  const base = BASE_NEON_PALETTE[index];
  // Golden-angle hue stepping keeps adjacent lanes visually distinct even at 40+ players.
  const color =
    base ?? hslToHex((index * 137.508 + 25) % 360, 96, index % 2 === 0 ? 60 : 68);
  return {
    color,
    accentHex: parseInt(color.slice(1), 16),
  };
}
