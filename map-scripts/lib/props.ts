import type { Ed } from './houses.ts';

export interface Where {
  readonly floor?: number;
}

/**
 * Stands things on the `objects` layer. A name that is a picture of several
 * tiles (`stall_red` is `stall_red_0_0`, `stall_red_1_0`...) is put down
 * whole, with its top left tile at x, y. Everything on this layer blocks the
 * way, so tests/town-art.test.ts checks that no route grew longer.
 */
export const stand = (m: Ed, tileset: string, index: Readonly<Record<string, number>>, things: readonly (readonly [string, number, number])[], where: Where = {}): void => {
  for (const [name, x, y] of things) {
    const parts = name in index ? [[name, 0, 0] as const] : Object.keys(index).flatMap((k) => {
      const at = /^(.*)_(\d+)_(\d+)$/.exec(k);
      return at?.[1] === name ? [[k, Number(at[2]), Number(at[3])] as const] : [];
    });
    if (parts.length === 0) throw new Error(`${tileset} has no tile ${name}`);
    for (const [part, dx, dy] of parts) {
      if (m.get(x + dx, y + dy, { ...where, layer: 'objects' }) !== 0) throw new Error(`${name} at ${x},${y}: something stands there already`);
      m.set(x + dx, y + dy, `${tileset}/${index[part]}`, { ...where, layer: 'objects' });
    }
  }
};
