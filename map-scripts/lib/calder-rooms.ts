import { INTERIOR } from '../tiles/interior.ts';
import { OUTDOORS } from '../tiles/outdoors.ts';
import type { Ed } from './houses.ts';
import { stand } from './props.ts';

type Tile = keyof typeof INTERIOR;
type Thing = readonly [string, number, number];
const t = (name: Tile) => `interior/${INTERIOR[name]}`;

/** Lays another floor over the plain boards of an area, and leaves its stairs alone. */
const lay = (m: Ed, boards: number, tile: Tile, x: number, y: number, w: number, h: number, floor = 0) => {
  for (let cy = y; cy < y + h; cy++) for (let cx = x; cx < x + w; cx++) if (m.get(cx, cy, { floor }) === boards) m.set(cx, cy, t(tile), { floor });
};
/** A 3 x 3 rug with its top left corner at x, y. */
const rug = (m: Ed, colour: 'red' | 'blue' | 'green', x: number, y: number, floor = 0) => {
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) m.set(x + i, y + j, t(`rug_${colour}_${i}_${j}` as Tile), { floor });
};
/** A bed to wake in: the pillow at x, y and the quilt, where the sleeper stands, below it. */
const bed = (m: Ed, colour: 'red' | 'blue' | 'green', x: number, y: number, floor = 0) =>
  m.set(x, y, t(`bed_${colour}_head`), { floor }).set(x, y + 1, t(`bed_${colour}_foot`), { floor });

/**
 * Furnishes Calder's rooms (#105). Furniture lines the walls: the tiles
 * around each place mark, the doorways and the stairs' landings stay free.
 * In a small room it stands in the wall's own row, so that a few players
 * around one townsperson can still get past each other.
 */
export const rooms = (m: Ed, boards: number): void => {
  const put = (floor: number, things: readonly Thing[]) => stand(m, 'interior', INTERIOR, things, { floor });
  const stuff = (floor: number, things: readonly Thing[]) => stand(m, 'outdoors', OUTDOORS, things, { floor }); // barrels, sacks and crates

  // The Drowsy Heron: the bar along the back, a fire, and tables out of the way of the door.
  rug(m, 'red', 15, 47);
  put(0, [
    ['fireplace', 11, 43], ['shelf_bottles', 13, 43], ['dresser', 14, 43], ['shelf_jars', 15, 43], ['shelf_bottles', 16, 43], ['plant', 19, 43],
    ['bar_l', 13, 45], ['bar_m', 14, 45], ['bar_m', 15, 45], ['bar_r', 16, 45],
    ['table', 10, 47], ['stool', 9, 47], ['armchair_red', 9, 49], ['table_supper', 10, 53], ['stool', 9, 53], ['stool', 11, 53],
    ['table_long', 15, 52], ['stool', 14, 52], ['stool', 17, 52], ['plant', 19, 53],
  ]);
  // Its bedroom: twenty beds, one on each bed mark.
  const quilts = ['red', 'blue', 'green'] as const;
  for (let x = 11; x <= 19; x++) bed(m, quilts[x % 3] as 'red', x, 43, 1);
  for (let x = 10; x <= 19; x++) bed(m, quilts[(x + 1) % 3] as 'red', x, 51, 1);
  rug(m, 'blue', 13, 47, 1);
  put(1, [['washstand', 9, 46], ['armchair_green', 9, 48], ['chest', 9, 50]]);

  // Marrow Clockworks.
  put(0, [['clock_long', 37, 31], ['shelf_gears', 38, 31], ['clock_long', 39, 31], ['stove', 37, 35], ['armchair_green', 41, 35]]);

  // The Guild Hall, and Pryce's office.
  rug(m, 'green', 24, 32);
  put(0, [['shelf_books', 26, 31], ['shelf_books', 27, 31], ['cabinet', 27, 34], ['plant', 27, 35], ['armchair_red', 23, 34], ['plant', 23, 35]]);
  rug(m, 'red', 25, 32, 1);
  put(1, [['shelf_books', 25, 30], ['shelf_books', 26, 30], ['safe', 23, 34], ['desk', 25, 35], ['cabinet', 27, 35], ['plant', 23, 35]]);

  // The post office.
  put(0, [['scales', 41, 51], ['pigeonholes', 42, 50], ['pigeonholes', 43, 50], ['pigeonholes', 44, 50], ['parcels', 45, 51], ['cabinet', 45, 54]]);

  // Corrin Mill: flour on the boards.
  lay(m, boards, 'floor_flour', 5, 59, 5, 7);
  put(0, [['millstones', 5, 59], ['hopper', 7, 59], ['mill_gears', 8, 59], ['scales', 5, 63]]);
  stuff(0, [['sacks', 10, 59], ['sacks', 11, 59], ['sacks', 5, 65], ['sacks', 6, 65], ['barrel', 10, 65], ['crates', 11, 65]]);

  // The Crooked Pike: the bar, and the back room.
  put(0, [
    ['fireplace', 37, 58], ['shelf_bottles', 39, 58], ['shelf_jars', 40, 58], ['shelf_bottles', 41, 58],
    ['bar_l', 39, 59], ['bar_m', 40, 59], ['bar_r', 41, 59], ['table', 38, 63], ['stool', 37, 63],
    ['shelf_bottles', 44, 58], ['chest', 45, 58],
  ]);
  stuff(0, [['barrel', 42, 58], ['barrel', 44, 63], ['crates', 45, 63]]);

  // Tully House.
  rug(m, 'blue', 52, 60);
  bed(m, 'blue', 55, 59);
  put(0, [['armchair_green', 51, 59], ['stove', 52, 58], ['dresser', 53, 58], ['clock_long', 54, 58], ['table_supper', 51, 63], ['sewing', 55, 62], ['flowers_vase', 55, 63]]);

  // The Chapel of Still Water: a runner to the altar, pews to each side; the choir upstairs.
  m.rect(54, 37, 1, 5, t('rug_aisle'));
  lay(m, boards, 'floor_flags', 51, 36, 7, 6);
  put(0, [
    ['candles', 53, 36], ['altar', 54, 36], ['candles', 55, 36], ['organ', 56, 36],
    ...[39, 41].flatMap((y): Thing[] => [['pew_l', 51, y], ['pew_r', 52, y], ['pew_l', 56, y], ['pew_r', 57, y]]),
  ]);
  put(1, [['chest', 54, 36], ['shelf_books', 55, 36], ['shelf_books', 56, 36], ['choir_l', 54, 41], ['choir_m', 55, 41], ['choir_r', 56, 41], ['basket', 57, 41], ['chest', 51, 41]]);

  // The Tide Tower: the clock's weights, the ropes, and arches open to the sky.
  for (const floor of [0, 1, 2]) lay(m, boards, 'floor_flags', 31, 37, 3, 3, floor);
  m.set(32, 36, t('wall_weights')).set(31, 36, t('wall_ropes'), { floor: 1 }).set(32, 36, t('wall_weights'), { floor: 1 }).set(33, 36, t('wall_ropes'), { floor: 1 });
  for (let x = 31; x <= 33; x++) m.set(x, 36, t('wall_arch'), { floor: 2 });
  for (let y = 37; y <= 39; y++) m.set(30, y, t('wall_arch'), { floor: 2 }).set(34, y, t('wall_arch'), { floor: 2 });

  // Gideon's hut: somewhere under here there's a floor.
  put(0, [['oars', 67, 62], ['stove', 68, 62], ['shelf_jars', 69, 62], ['rope', 70, 62]]);
  stuff(0, [['crates', 70, 66]]);

  // The warden's lodge.
  bed(m, 'green', 76, 12);
  put(0, [['map_table', 77, 11], ['shelf_books', 79, 11], ['stove', 80, 11], ['empties', 76, 15]]);
};
