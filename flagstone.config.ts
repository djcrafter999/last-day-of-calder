import { kitRpg } from '@flagstone-engine/kit-rpg';
import { defineGame } from '@flagstone-engine/schema';

export default defineGame({
  id: 'last-day-of-calder',
  name: 'The Last Day of Calder',
  version: '0.1.0',
  tileSize: 32,
  startMap: 'last-day-of-calder:town',
  startPosition: { x: 6, y: 9 },
  player: { sprite: 'last-day-of-calder:character', speedMs: 200 },
  modules: [
    // Every RPG module (`npx flagstone docs modules`); override a module's config by its ID, `false` drops one.
    ...kitRpg({
      inventory: { currency: { name: 'gold', sprite: 'last-day-of-calder:items' }, groundSprite: 'last-day-of-calder:items' },
      skills: { startingSkills: ['last-day-of-calder:firebolt'] },
    }),
  ],
});
