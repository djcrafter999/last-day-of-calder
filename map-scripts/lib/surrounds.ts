import { OUTDOORS } from '../tiles/outdoors.ts';
import { noise, out } from './ground.ts';
import type { Ed } from './houses.ts';
import { stand } from './props.ts';

/**
 * The town inside a bigger map. A player is always in the middle of the
 * screen, so near the map's edge part of it is black. The land around the
 * town (#123) fills it: 32 tiles west and north (a window shows up to 26
 * from the player to its side), 16 south (up to 12). East of the town the
 * Tidewood is thick enough already.
 */
export const LAND = { west: 32, north: 32, south: 16 } as const;

/** An editor for the town: its own coordinates, from (0, 0) in its corner, `LAND` further in on the map. */
export const inset = (m: Ed, width: number, height: number): Ed => {
  const { west: dx, north: dy } = LAND;
  const own: Partial<Record<keyof Ed, unknown>> = {
    width,
    height,
    get: (x: number, y: number, where?: object) => m.get(x + dx, y + dy, where),
    set: (x: number, y: number, tile: number | string, where?: object) => (m.set(x + dx, y + dy, tile, where), town),
    rect: (x: number, y: number, w: number, h: number, tile: number | string, where?: object) => (m.rect(x + dx, y + dy, w, h, tile, where), town),
    fill: (tile: number | string, where?: object) => (m.rect(dx, dy, width, height, tile, where), town),
    cells: (cells: readonly { x: number; y: number }[], tile: number | string, where?: object) => (m.cells(cells.map((c) => ({ x: c.x + dx, y: c.y + dy })), tile, where), town),
    room: (x: number, y: number, w: number, h: number, tiles: Parameters<Ed['room']>[4], where?: object) => {
      if (tiles.doors !== undefined) throw new Error('inset: cut doors with set()');
      m.room(x + dx, y + dy, w, h, tiles, where);
      return town;
    },
    place: (e: Parameters<Ed['place']>[0]) => {
      const to = (e.props as { to?: { x: number; y: number } | string } | undefined)?.to; // stairs lead to a tile; a calder_change lasts to an hour
      m.place({ ...e, x: e.x + dx, y: e.y + dy, ...(typeof to !== 'object' ? {} : { props: { ...e.props, to: { ...to, x: to.x + dx, y: to.y + dy } } }) });
      return town;
    },
  };
  // Anything else would write in the big map's coordinates: better an error than a tile in the wrong place.
  const town: Ed = new Proxy(m, {
    get: (_, key) => {
      if (key in own) return own[key as keyof Ed];
      throw new Error(`inset: ${String(key)} is not carried over to the town's coordinates`);
    },
  });
  return town;
};

interface Tiles {
  readonly grass: number;
  readonly tree: number;
  readonly field: number;
  readonly river: number;
}

/**
 * The land around the town, to look at and not to walk on: a hedgerow along
 * the town's edge shuts it off, then meadows and a few fields, and a wood
 * at the far side. The river runs on through it.
 */
export const surrounds = (m: Ed, town: { readonly width: number; readonly height: number }, tiles: Tiles): void => {
  const x0 = LAND.west;
  const y0 = LAND.north;
  const y1 = y0 + town.height;
  const inTown = (x: number, y: number) => x >= x0 && y >= y0 && x < x0 + town.width && y < y1;

  // The river comes down to the weir from the north, and leaves by the west; the Tidewood goes on beside it.
  m.rect(0, 0, m.width, y0, tiles.grass).rect(0, y0, x0, m.height - y0, tiles.grass).rect(x0, y1, town.width, LAND.south, tiles.grass);
  m.rect(x0 + 86, 0, 4, y0, tiles.river).rect(0, y0 + 72, x0, 4, tiles.river);
  m.rect(x0 + 90, 0, town.width - 90, y0, tiles.tree).rect(x0 + 90, y1, town.width - 90, LAND.south, tiles.tree);

  // Stubble fields with a fence around each.
  for (const [x, y, w, h] of [[8, 44, 14, 9], [12, 112, 12, 9], [46, 14, 16, 9], [84, 17, 15, 8], [60, 135, 18, 6]] as const) {
    m.rect(x, y, w, h, tiles.field);
    for (let i = x - 1; i <= x + w; i++) for (const j of [y - 1, y + h]) m.set(i, j, 16);
    for (let j = y; j < y + h; j++) for (const i of [x - 1, x + w]) m.set(i, j, out('fence_v'));
    for (const [i, j, corner] of [[x - 1, y - 1, 'nw'], [x + w, y - 1, 'ne'], [x - 1, y + h, 'sw'], [x + w, y + h, 'se']] as const) m.set(i, j, out(`fence_${corner}`));
    for (let j = y + 1; j < y + h - 1; j += 3) for (let i = x + 2; i < x + w - 1; i += 4) if (noise(i, j, 11) < 0.6) stand(m, 'outdoors', OUTDOORS, [['stook', i, j]]);
  }

  const plain = (x: number, y: number) => x >= 0 && y >= 0 && x < m.width && y < m.height && !inTown(x, y) && m.get(x, y) === tiles.grass && m.get(x, y, { layer: 'objects' }) === 0;
  const put = (name: string, x: number, y: number) => stand(m, 'outdoors', OUTDOORS, [[name, x, y]]);
  for (let y = 0; y < m.height; y++)
    for (let x = 0; x < m.width; x++) {
      if (!plain(x, y)) continue;
      // How far out from the town's edge: 1 is the hedgerow.
      const away = Math.max(x0 - x, y0 - y, y - y1 + 1);
      const n = noise(x, y, 7);
      const kind = noise(x, y, 8);
      const wood = (y >= y1 ? 9 : 17) + Math.floor(noise(x >> 2, y >> 2, 9) * 6);
      if (away === 1 || (away === 2 && n < 0.35)) put(kind < 0.5 ? 'bush' : kind < 0.66 ? 'bush_berries' : kind < 0.78 ? 'pine' : kind < 0.9 ? 'tree_gold' : 'tree_rust', x, y);
      else if (away >= wood) {
        if (n < 0.12) put('pine', x, y);
        else if (n < 0.24) put(kind < 0.6 ? 'tree_gold' : 'tree_rust', x, y);
        else if (n < 0.93) m.set(x, y, tiles.tree);
      } else if (n < 0.04 && [[1, 0], [0, 1], [1, 1]].every(([dx, dy]) => plain(x + (dx as number), y + (dy as number)))) put(kind < 0.6 ? 'oak' : kind < 0.85 ? 'oak_gold' : 'oak_rust', x, y);
      else if (n > 0.965) put(kind < 0.4 ? 'bush' : kind < 0.6 ? 'tree_gold' : kind < 0.8 ? 'stump' : 'pine', x, y);
    }
  // The Tidewood's turning leaves, as in the town.
  for (let y = 0; y < m.height; y++)
    for (let x = x0 + 90; x < m.width; x++) {
      const n = noise(x, y, 3);
      if (inTown(x, y) || m.get(x, y) !== tiles.tree || n > 0.3) continue;
      m.set(x, y, tiles.grass);
      put(n < 0.16 ? 'pine' : n < 0.25 ? 'tree_gold' : 'tree_rust', x, y);
    }
  for (const [name, x, y] of [['reeds', 118, 6], ['reeds', 118, 7], ['lilies', 119, 14], ['reeds', 118, 25], ['reeds', 6, 104], ['reeds', 7, 104], ['lilies', 14, 105], ['reeds', 24, 104]] as const) put(name, x, y);

  // All of it is out of reach, so none of it is ground to walk on. The flood still runs under this layer.
  const open: { x: number; y: number }[] = [];
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (!inTown(x, y) && !m.blocked(x, y, 0)) open.push({ x, y });
  m.cells(open, out('out_of_reach'), { layer: 'objects' });
};
