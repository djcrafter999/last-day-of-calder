import { OUTDOORS } from '../tiles/outdoors.ts';
import { noise } from './ground.ts';
import type { Ed } from './houses.ts';
import { stand } from './props.ts';

/** What stands in Calder's streets, yards and fields (#105), by place. */
const THINGS: readonly (readonly [string, number, number])[] = [
  // The square: the well, four stalls, and somewhere to sit.
  ['well', 35, 51],
  ['stall_red', 26, 53], ['stall_green', 29, 53], ['stall_blue', 26, 43], ['stall_red', 36, 43],
  ['barrel', 29, 43], ['sacks', 38, 44],
  ['lamp_post', 30, 42], ['lamp_post', 34, 42], ['planter', 26, 42], ['planter', 38, 42], ['planter', 38, 54], ['planter', 35, 54],
  ['street_bench', 38, 51], ['signpost', 24, 45],
  // The Drowsy Heron.
  ['planter', 21, 46], ['barrel', 7, 47], ['woodpile', 7, 48],
  ['laundry', 11, 40], ['bush', 9, 55], ['bush_berries', 15, 55], ['bush', 19, 55], ['bush', 6, 44], ['bush_berries', 6, 51],
  // High Street and the lane by the guild hall and the workshop.
  ['lamp_post', 30, 33], ['lamp_post', 34, 28], ['lamp_post', 30, 22],
  ['planter', 22, 37],  ['wheels', 43, 34], ['crates', 43, 35],
  ['bush', 21, 33], ['bush_berries', 29, 31], ['bush', 21, 35],
  // The post office and the weir road.
  ['crates', 47, 54], ['barrel', 47, 55], ['bush', 48, 51], ['bush_berries', 48, 53],
  ['lamp_post', 48, 46], ['lamp_post', 64, 46], ['street_bench', 60, 46], ['signpost', 74, 46], ['lamp_post', 81, 46],
  // The chapel: roses in the yard, the old graves behind.
  ['roses', 48, 43], ['roses', 60, 43],
  ['grave', 51, 33], ['grave_cross', 53, 33], ['grave', 55, 33], ['grave', 57, 33], ['grave_cross', 60, 36], ['grave', 60, 38], ['grave', 61, 40], ['grave', 52, 31], ['grave_cross', 56, 31],
  // Corrin Mill: the wheel and its grate in the race, sacks for the cart.
  ['sluice_grate', 2, 66], ['sluice_grate', 3, 66], ['mill_wheel', 2, 67], ['sluice_wheel', 8, 72],
  ['handcart', 14, 58], ['sacks', 13, 58], ['sacks', 18, 59], ['crates', 17, 58], ['barrel', 18, 58], ['woodpile', 14, 71], ['hay', 13, 71],
  // Low Town: the Pike, Tully House, the carters' yard.
  ['barrel', 47, 58], ['barrel', 47, 59], ['crates', 47, 63],
  ['laundry', 54, 56],
  ['wheels', 57, 58], ['handcart', 59, 58], ['hay', 62, 58], ['hay', 63, 58], ['hay', 63, 59], ['trough', 63, 62], ['woodpile', 63, 64], ['crates', 57, 59],
  ['lamp_post', 30, 58], ['lamp_post', 46, 69], ['lamp_post', 50, 69],
  // The ferry.
  ['nets', 69, 68], ['barrel', 68, 69], ['crates', 68, 71], ['boat', 63, 73], ['boat', 67, 72],
  // The weir road's north end: the warden's woodpile.
  ['woodpile', 74, 13], ['woodpile', 74, 14], ['barrel', 74, 16], ['bush', 77, 17], ['bush_berries', 79, 17],
  ['lamp_post', 85, 13], ['lamp_post', 85, 26], ['lamp_post', 85, 39],
  // Rookery Hill: four torches (the ending lights them) and the last sheaves.
  ['torch', 66, 24], ['torch', 78, 24], ['torch', 66, 40], ['torch', 78, 40],
  ['stook', 68, 26], ['stook', 70, 24], ['stook', 75, 25], ['stook', 77, 28], ['stook', 66, 31], ['stook', 79, 33], ['stook', 67, 35], ['stook', 77, 36], ['stook', 69, 38], ['stook', 75, 39],
];

/** Reeds and lilies stand in river tiles, which nobody walks on. */
const WATERSIDE: readonly (readonly [string, number, number])[] = [
  ['reeds', 20, 72], ['reeds', 21, 72], ['lilies', 23, 73], ['reeds', 33, 72], ['lilies', 36, 73], ['reeds', 41, 72], ['reeds', 42, 72], ['lilies', 55, 73],
  ['reeds', 58, 72], ['reeds', 71, 72], ['reeds', 72, 72], ['lilies', 74, 73], ['reeds', 79, 72], ['lilies', 82, 74],
  ['reeds', 86, 18], ['reeds', 86, 19], ['lilies', 87, 22], ['reeds', 86, 34], ['lilies', 87, 45], ['reeds', 86, 52], ['reeds', 86, 53], ['reeds', 86, 63], ['lilies', 87, 60],
];

/** Grass nobody needs to cross: x, y, width, height. */
const COPSES: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 29, 29], [35, 0, 46, 10], [35, 10, 39, 11], [35, 21, 28, 8], [0, 29, 20, 11], [0, 40, 6, 16], [66, 51, 19, 10], [73, 61, 12, 10], [0, 77, 46, 19], [51, 77, 39, 19],
];

export const streets = (m: Ed, tiles: { readonly grass: number; readonly tree: number }): void => {
  stand(m, 'outdoors', OUTDOORS, THINGS);
  stand(m, 'outdoors', OUTDOORS, WATERSIDE);

  // Oaks and small trees, thicker away from the streets, each on plain grass with grass around it.
  const clear = (x: number, y: number, w: number, h: number) => {
    for (let cy = y - 1; cy <= y + h; cy++)
      for (let cx = x - 1; cx <= x + w; cx++) {
        const inside = cx >= 0 && cy >= 0 && cx < m.width && cy < m.height;
        if (!inside || m.get(cx, cy) !== tiles.grass || m.get(cx, cy, { layer: 'objects' }) !== 0) return false;
      }
    return true;
  };
  for (const [ax, ay, aw, ah] of COPSES)
    for (let y = ay; y < ay + ah; y++)
      for (let x = ax; x < ax + aw; x++) {
        const n = noise(x, y, 1);
        const kind = noise(x, y, 2);
        if (n < 0.035 && clear(x, y, 2, 2)) stand(m, 'outdoors', OUTDOORS, [[kind < 0.6 ? 'oak' : kind < 0.85 ? 'oak_gold' : 'oak_rust', x, y]]);
        else if (n > 0.965 && clear(x, y, 1, 1)) stand(m, 'outdoors', OUTDOORS, [[kind < 0.3 ? 'tree_gold' : kind < 0.45 ? 'tree_rust' : kind < 0.75 ? 'bush' : kind < 0.85 ? 'stump' : 'pine', x, y]]);
      }

  // The Tidewood: pines and turning leaves among the oaks.
  for (let y = 0; y < m.height; y++)
    for (let x = 90; x < m.width; x++) {
      const n = noise(x, y, 3);
      if (m.get(x, y) !== tiles.tree || n > 0.3) continue;
      m.set(x, y, tiles.grass);
      stand(m, 'outdoors', OUTDOORS, [[n < 0.16 ? 'pine' : n < 0.25 ? 'tree_gold' : 'tree_rust', x, y]]);
    }
};
