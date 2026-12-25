import type { MapBuilder } from '@flagstone-engine/schema';
import { BUILDINGS } from '../tiles/buildings.ts';

export type Ed = ReturnType<MapBuilder['newMap']>;
type Name = keyof typeof BUILDINGS;

/**
 * The floor roofs are on, above every room. The engine hides it (with every
 * floor above the player) while the player stands under a tile of it, so a
 * roof lifts when you step inside.
 */
export const ROOF_FLOOR = 3;
export const b = (name: Name) => `buildings/${BUILDINGS[name]}`;

export interface House {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly walls: 'stone' | 'timber';
  readonly roof: 'slate' | 'warm' | 'moss';
  /** Outside doors: on the south wall, or on a side. */
  readonly doors: readonly (readonly [number, number])[];
  readonly door: Name;
  /** The south wall from its second tile to its last but one, repeated: what a player outside sees. */
  readonly front: readonly Name[];
  /** Floors with a room over the hall. */
  readonly upper?: readonly number[];
  /** Roof extras, by column and row from the roof's corner. */
  readonly extras?: readonly (readonly ['chimney' | 'skylight' | 'patched', number, number])[];
  readonly floor: number;
}

/**
 * A building: walls, doors and floorboards on floor 0, rooms on its upper
 * floors, and a roof over all of it but
 *
 * - the south wall, which stays in view with its door and windows, so
 *   nobody standing in front of it loses their head behind the roof;
 * - a door in a side wall and the tile above it, for the same reason.
 *
 * An upper room has no tiles in those places either: the wall below shows
 * through, and an empty tile can't be walked on.
 */
export const house = (m: Ed, s: House): void => {
  const { x, y, w, h } = s;
  const south = y + h - 1;
  const isDoor = (cx: number, cy: number) => s.doors.some(([dx, dy]) => dx === cx && dy === cy);
  const isPorch = (cx: number, cy: number) => isDoor(cx, cy) || (cy + 1 !== south && isDoor(cx, cy + 1));
  m.room(x, y, w, h, { floor: s.floor, wall: b(`${s.walls}_wall`) });
  for (let i = 1; i < w - 1; i++) m.set(x + i, south, b(s.front[(i - 1) % s.front.length] as Name));
  for (const [dx, dy] of s.doors) m.set(dx, dy, b(s.door));
  for (const floor of s.upper ?? [])
    for (let cy = y; cy < south; cy++)
      for (let cx = x; cx < x + w; cx++) {
        const inside = cx > x && cx < x + w - 1 && cy > y;
        if (inside) m.set(cx, cy, s.floor, { floor });
        else if (!isPorch(cx, cy)) m.set(cx, cy, b(`${s.walls}_wall`), { floor });
      }

  const rows = h - 1;
  const ridge = Math.max(1, Math.floor(rows / 3));
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < w; i++) {
      const cx = x + i;
      const cy = y + j;
      if (isPorch(cx, cy)) continue;
      const overDoor = isPorch(cx, cy + 1) && !isPorch(cx, cy);
      const part = j === rows - 1 || overDoor ? 'eave' : j === 0 ? 'top' : j < ridge ? 'north' : j === ridge ? 'ridge' : 'south';
      const side = i === 0 || isPorch(cx - 1, cy) ? 'l' : i === w - 1 || isPorch(cx + 1, cy) ? 'r' : 'm';
      m.set(cx, cy, b(`roof_${s.roof}_${part}_${side}`), { floor: ROOF_FLOOR });
    }
  for (const [kind, i, j] of s.extras ?? []) m.set(x + i, y + j, b(`roof_${s.roof}_${kind}`), { floor: ROOF_FLOOR });
};
