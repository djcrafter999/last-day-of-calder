import type { MapBuilder } from '@flagstone-engine/schema';

/** Placeholder tileset global IDs. */
const GRASS = 1;

export default (b: MapBuilder): string => {
  const calder = b.newMap('calder', {
    width: 128,
    height: 96,
    floors: [0, 1, 2],
    tilesets: ['last-day-of-calder:placeholder'],
    layers: [{ id: 'ground', pass: 'ground' }],
  });
  calder.fill(GRASS);
  calder.place({ id: 'start', type: 'spawn_point', x: 20, y: 20 });
  return 'Built calder.';
};
