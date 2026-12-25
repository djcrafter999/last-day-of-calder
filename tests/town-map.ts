import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const content = fileURLToPath(new URL('../content/', import.meta.url));
const json = (path: string) => JSON.parse(readFileSync(content + path, 'utf8'));
const CHUNK = 32;

export interface Cell {
  readonly x: number;
  readonly y: number;
  readonly floor: number;
}
interface Entity {
  readonly id: string;
  readonly type: string;
  readonly x: number;
  readonly y: number;
  readonly floor?: number;
  readonly props?: { readonly place?: string; readonly to?: Cell };
}

/** A map as its files say, for tests about where tiles are: no server, so thousands of tiles are quick to look at. */
export const loadTown = (name: string) => {
  const meta: { width: number; height: number; floors: number[]; tilesets: string[]; layers: { id: string }[] } = json(`maps/${name}/map.json`);
  const entities: Entity[] = json(`maps/${name}/entities.json`);
  const defs: { blocksMove?: boolean; tags?: string[] }[] = [{}];
  for (const id of meta.tilesets) {
    const t = json(`tilesets/${id.split(':')[1]}.tileset.json`);
    for (let i = 0; i < t.count; i++) defs.push(t.tiles[i] ?? {});
  }
  const { width, height } = meta;
  const key = (x: number, y: number, floor: number) => (floor * height + y) * width + x;
  const at = (k: number): Cell => ({ x: k % width, y: Math.floor(k / width) % height, floor: Math.floor(k / width / height) });
  const layers = new Map(meta.layers.map((l) => [l.id, new Map<number, number>()]));
  for (const floor of readdirSync(`${content}maps/${name}/chunks`))
    for (const file of readdirSync(`${content}maps/${name}/chunks/${floor}`)) {
      const [cx, cy] = file.replace('.json', '').split('_').map(Number) as [number, number];
      const chunk: Record<string, number[][]> = json(`maps/${name}/chunks/${floor}/${file}`).layers;
      for (const [layer, rows] of Object.entries(chunk))
        rows.forEach((row, y) => row.forEach((gid, x) => gid > 0 && layers.get(layer)?.set(key(cx * CHUNK + x, cy * CHUNK + y, Number(floor)), gid)));
    }
  const tiles = (x: number, y: number, floor: number) => [...layers.values()].flatMap((l) => l.get(key(x, y, floor)) ?? []);
  const objects = new Set(entities.filter((e) => e.type === 'calder_object').map((e) => key(e.x, e.y, e.floor ?? 0)));
  const stairs = new Map(entities.filter((e) => e.type === 'stairs').map((e) => [key(e.x, e.y, e.floor ?? 0), e.props?.to]));

  const town = {
    width,
    height,
    entities,
    at,
    key,
    covered: (x: number, y: number, floor: number) => tiles(x, y, floor).length > 0,
    tags: (x: number, y: number, floor: number) => tiles(x, y, floor).flatMap((g) => defs[g]?.tags ?? []),
    /** Whether someone can stand there; `ground` looks at the ground layer only, as if no prop stood on it. */
    open: (x: number, y: number, floor: number, ground = false) => {
      if (x < 0 || y < 0 || x >= width || y >= height || objects.has(key(x, y, floor))) return false;
      const gids = ground ? [layers.get('ground')?.get(key(x, y, floor)) ?? 0].filter((g) => g > 0) : tiles(x, y, floor);
      return gids.length > 0 && gids.every((g) => defs[g]?.blocksMove !== true);
    },
    stairs: (x: number, y: number, floor: number) => stairs.has(key(x, y, floor)),
    cells: (floor: number): Cell[] => Array.from({ length: width * height }, (_, k) => ({ ...at(k), floor })),
    marks: entities.filter((e) => e.type === 'calder_mark').map((e) => ({ place: e.props?.place ?? '', x: e.x, y: e.y, floor: e.floor ?? 0 })),
    /** Steps from `from` to every tile a walk can reach, stairs included. */
    reach: (from: Cell, through: (x: number, y: number) => boolean = () => true, ground = false) => {
      const steps = new Map([[key(from.x, from.y, from.floor), 0]]);
      const queue = [from];
      for (let i = 0; i < queue.length; i++) {
        const c = queue[i] as Cell;
        const n = (steps.get(key(c.x, c.y, c.floor)) ?? 0) + 1;
        for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
          const x = c.x + dx;
          const y = c.y + dy;
          if (!town.open(x, y, c.floor, ground) || !through(x, y)) continue;
          const to = stairs.get(key(x, y, c.floor)) ?? { x, y, floor: c.floor };
          const k = key(to.x, to.y, to.floor);
          if (steps.has(k)) continue;
          steps.set(k, n);
          queue.push(to);
        }
      }
      return steps;
    },
  };
  return town;
};
export type TownMap = ReturnType<typeof loadTown>;
