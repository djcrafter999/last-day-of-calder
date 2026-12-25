import type { EffectLine } from '@flagstone-engine/client';

const PARTS = 24;
/** Drawn from below up: a dark edge, then a pale line, so it shows on light stone and on dark grass. */
const STROKES = [
  { color: 0x16324a, width: 0.17 },
  { color: 0xe4f6ff, width: 0.08 },
];

/** A flat ring on the ground around tile `x`,`y`, in tiles. It stands still, so it asks nobody to watch it move. */
export const markRing = (x: number, y: number, floor: number): EffectLine[] => {
  const at = (i: number) => {
    const a = (i / PARTS) * Math.PI * 2;
    return [x + 0.5 + Math.cos(a) * 0.95, y + 0.75 + Math.sin(a) * 0.55] as const;
  };
  return STROKES.flatMap(({ color, width }) =>
    Array.from({ length: PARTS }, (_, i): EffectLine => {
      const [x1, y1] = at(i);
      const [x2, y2] = at(i + 1);
      return { kind: 'line', x1, y1, x2, y2, color, width, floor };
    }),
  );
};
