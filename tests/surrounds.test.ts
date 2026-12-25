import { fitZoom } from '@flagstone-engine/client';
import { expect, test } from 'vitest';
import game from '../flagstone.config.ts';
import { loadTown } from './town-map.ts';

// #123: the player is in the middle of the screen, so the map must go on past every place they can walk to.
test('the town map: wherever a player can walk, a computer window of any usual size shows no black edge', () => {
  const town = loadTown('calder');
  const cells = [...town.reach({ x: 64, y: 79, floor: 0 }).keys()].map(town.at);
  expect(cells.length).toBeGreaterThan(5000);
  const { width, height } = town;
  const room = {
    west: Math.min(...cells.map((c) => c.x)),
    north: Math.min(...cells.map((c) => c.y)),
    east: width - 1 - Math.max(...cells.map((c) => c.x)),
    south: height - 1 - Math.max(...cells.map((c) => c.y)),
  };
  for (const [w, h] of [[1280, 720], [1366, 650], [1440, 760], [1536, 730], [1920, 950], [1920, 1080], [2560, 1300], [3440, 1300]] as const) {
    const tile = fitZoom(w, h, game.tileSize) * game.tileSize;
    const across = Math.ceil((w / tile - 1) / 2);
    const down = Math.ceil((h / tile - 1) / 2);
    expect(Math.min(room.west, room.east), `${w}x${h}: ${across} tiles to a side`).toBeGreaterThanOrEqual(across);
    expect(Math.min(room.north, room.south), `${w}x${h}: ${down} tiles up and down`).toBeGreaterThanOrEqual(down);
  }
});
