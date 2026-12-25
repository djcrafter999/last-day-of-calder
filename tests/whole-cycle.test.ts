import { fileURLToPath } from 'node:url';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { nextCycle, playCycle } from '../tools/cycle/play.ts';
import { gather, simulated, watchTown } from './cycle-world.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
scenario(
  'a whole Cycle: four wakers learn everything, mend the seven sorrows, ring the last bell and wake to a new Cycle, with no admin help',
  async (t) => {
    const world = await t.startGame(game);
    const loop = () => world.server.modules.use('loop');
    await world.advance({ seconds: 1 });
    const lines: string[] = [];
    const stage = simulated(world, lines);
    const crew = await gather(world, stage);
    const stuck = watchTown(world);
    await playCycle(stage, crew);
    expect(loop().sealed()).toBe(true);
    for (const w of Object.values(crew)) expect(w.journal().titles).toEqual(expect.arrayContaining(['last_bell', 'keeper']));
    // The 48 real hours to the next Cycle are the one wait cut short.
    world.command('loop:cycle after 3');
    await nextCycle(stage, crew);
    expect(loop().state()).toMatchObject({ cycle: 2, loop: 1, mended: [] });
    expect(crew.rowan.knows('hal_debt')).toBe(2);
    expect(crew.rowan.knows('quarrel')).toBe(0);
    expect(lines.filter((l) => l.includes('MISSED'))).toEqual([]);
    expect(stuck).toEqual([]);
  },
  900_000,
);
