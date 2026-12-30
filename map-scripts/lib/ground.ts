import { OUTDOORS } from '../tiles/outdoors.ts';
import type { Ed } from './houses.ts';

export type OutdoorTile = keyof typeof OUTDOORS;
export const out = (name: OutdoorTile) => `outdoors/${OUTDOORS[name]}`;

/** A number in [0, 1) that depends only on x, y and the seed: the same one as `noise` in art-scripts/lib/draw.mjs. */
export const noise = (x: number, y: number, seed: number): number => {
  const mixed = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(seed + 1, 1274126177);
  const stirred = Math.imul(mixed ^ (mixed >>> 13), 1103515245);
  return ((stirred ^ (stirred >>> 16)) >>> 0) / 0x100000000;
};

/** The plain ground tiles `wear` looks for, as global IDs. */
export interface Plain {
  readonly grass: number;
  readonly dirt: number;
  readonly cobble: number;
  readonly river: number;
}

/**
 * Wears the ground in, once every plain tile is down: cobbles and dirt get a
 * ragged edge where they meet grass, grass gets a bank where it meets the
 * river, and a few tiles get flowers, leaves or weeds. `only` keeps it to
 * some of the map; what lies beside those tiles still counts.
 */
export const wear = (m: Ed, plain: Plain, only: (x: number, y: number) => boolean = () => true): void => {
  const was = Array.from({ length: m.height }, (_, y) => Array.from({ length: m.width }, (_, x) => m.get(x, y)));
  const cells = new Map<OutdoorTile, { x: number; y: number }[]>();
  const put = (name: OutdoorTile, x: number, y: number) => cells.set(name, [...(cells.get(name) ?? []), { x, y }]);
  for (let y = 0; y < m.height; y++)
    for (let x = 0; x < m.width; x++) {
      if (!only(x, y)) continue;
      const tile = was[y]?.[x];
      const mask = (of: number) => [[0, -1], [1, 0], [0, 1], [-1, 0]].reduce((sum, [dx, dy], i) => sum + (was[y + (dy as number)]?.[x + (dx as number)] === of ? 1 << i : 0), 0);
      const n = noise(x, y, 105);
      if (tile === plain.cobble || tile === plain.dirt) {
        const kind = tile === plain.cobble ? 'cobble' : 'dirt';
        const edge = mask(plain.grass);
        if (edge > 0) put(`${kind}_edge_${edge}` as OutdoorTile, x, y);
        else if (kind === 'cobble' && n < 0.12) put(n < 0.08 ? 'cobble_worn' : 'cobble_weeds', x, y);
      } else if (tile === plain.grass) {
        const bank = mask(plain.river);
        if (bank > 0) put(`bank_${bank}` as OutdoorTile, x, y);
        else if (n < 0.17) put(n < 0.08 ? 'grass_tufts' : n < 0.12 ? 'grass_flowers' : 'grass_leaves', x, y);
      }
    }
  for (const [name, at] of cells) m.cells(at, out(name));
};
