import { fitZoom } from '@flagstone-engine/client';
import { expect, test } from 'vitest';
import game from '../flagstone.config.ts';

// What a player's window shows, the server must send: no black strips, and nobody popping in at the edge.
test('the view radius covers a computer window of any usual size', () => {
  for (const [w, h] of [[1280, 720], [1366, 650], [1440, 760], [1536, 730], [1920, 950], [1920, 1080], [2560, 1300], [3440, 1300]] as const) {
    const tiles = Math.max(w, h) / fitZoom(w, h, game.tileSize) / game.tileSize;
    expect(game.viewRadius, `${w}x${h} shows ${tiles.toFixed(0)} tiles across`).toBeGreaterThanOrEqual(Math.ceil(tiles / 2));
  }
});
