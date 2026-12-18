import { fileURLToPath } from 'node:url';
import type { EntityId } from '@flagstone-engine/schema';
import { Position, Rng } from '@flagstone-engine/sim';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, type Bot, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const TOWNSFOLK = ['hal', 'elias', 'wren', 'ada', 'ned', 'osric', 'moll', 'pip', 'tamsin', 'sedge', 'gideon', 'pryce', 'lettice', 'bram', 'bess', 'maren'];
const MB = 1024 * 1024;

// #65: 20 bots wander after townsfolk, talk to them and stand in listen areas for a whole loop and its reset.
// The engine keeps the last 1,200 tick times (about a minute); the test reads them once a minute.
// Memory is measured on a real server (tools/load-live.ts): this process also holds the test runner and the bots.
scenario(
  'load: 20 bots for a full loop and reset keep tick p99 under 50 ms',
  async (t) => {
    const world = await t.startGame(game);
    const names = Array.from({ length: 20 }, (_, i) => `load${String(i).padStart(2, '0')}`);
    const bots = (await world.bots(...names)) as Bot[];
    const loop = world.server.modules.use('loop');
    const rng = new Rng(65);
    world.command('loop:reset');
    await world.advance({ seconds: 2 });
    const startLoop = loop.state().loop;
    const p99s: number[] = [];
    let maxTick = 0;
    let rss = 0;
    let talks = 0;
    let lastSample = world.tick;
    const sample = () => {
      const s = world.server.tickStats();
      p99s.push(s.p99);
      maxTick = Math.max(maxTick, s.max);
      rss = Math.max(rss, process.memoryUsage().rss);
      lastSample = world.tick;
    };
    const perMinute = world.server.world.ticksFor(60_000);
    while (loop.state().loop === startLoop) {
      // Each bot heads for a townsperson (the walk goes on while time passes)...
      await Promise.all(
        bots.map((b) => {
          const npc = TOWNSFOLK[rng.int(0, TOWNSFOLK.length - 1)]!;
          const p = whereIs(world, npc);
          if (p === undefined) return undefined;
          return b.intent('core:moveTo', { x: p.x + rng.int(-1, 1), y: p.y + 1, floor: p.floor });
        }),
      );
      await world.advance({ seconds: 15 });
      // ...then talks to whoever is next to it, listens a while, and walks off.
      await Promise.all(
        bots.map(async (b) => {
          const me = b.self();
          const town = world.instance(`${NS}calder`);
          if (town === undefined) return;
          for (const npc of TOWNSFOLK) {
            const e = world.server.modules.use('schedule').entity(`${NS}${npc}`);
            const p = e === undefined ? undefined : town.entities.get(e as EntityId, Position);
            if (p === undefined || p.floor !== me.floor || Math.max(Math.abs(p.x - me.x), Math.abs(p.y - me.y)) > 1) continue;
            if ((await b.intent('dialogue:talk', { entity: e })).ok) talks++;
            return;
          }
        }),
      );
      await world.advance({ seconds: 5 });
      await Promise.all(bots.map((b) => b.intent('dialogue:close', {})));
      if (world.tick - lastSample >= perMinute) sample();
    }
    await world.advance({ seconds: 10 });
    sample();
    const worst = Math.max(...p99s);
    console.log(
      `load: ${bots.length} bots, ${p99s.length} minutes, ${talks} talks; tick p99 worst ${worst.toFixed(2)} ms ` +
        `(median minute ${[...p99s].sort((a, b) => a - b)[Math.floor(p99s.length / 2)]!.toFixed(2)} ms), max tick ${maxTick.toFixed(1)} ms, rss ${(rss / MB).toFixed(0)} MB`,
    );
    expect(talks).toBeGreaterThan(100);
    expect(worst).toBeLessThan(50);
  },
  600_000,
);
