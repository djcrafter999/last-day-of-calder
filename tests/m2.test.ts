import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { minutesOf } from '../modules/loop/shared.ts';
import { NS, SEED_ALL_A, SEED_ALL_B, choose, goTo, talkTo } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

/**
 * #29: one fresh waker mends S1, S2 and S3 alone, walking everywhere, learning every secret
 * by being there (no flags set by hand). Loop 1 gathers memories; loop 2 does all three sorrows.
 */
const soloRun = (seed: number, variant: 'A' | 'B') =>
  scenario(
    `M2 solo run, variant ${variant}: S1, S2 and S3 mended in under 12 loops`,
    async (t) => {
      const world = await t.startGame(game);
      const loop = world.server.modules.use('loop');
      const quests = world.server.modules.use('quests');
      await world.advance({ seconds: 1 });
      world.command(`loop:cycle new ${seed}`);
      const alice = await world.bot('alice');
      const a = alice.self().id as EntityId;
      await world.advance({ seconds: 2 });
      expect(loop.variant('dead_letter')).toBe(variant);

      /** Moves the clock to `time` unless it is already later. */
      const at = async (time: string) => {
        if (loop.minutes() < minutesOf(time)) world.command(`loop:skip ${time}`);
        await world.advance({ ticks: 2 });
      };
      /** Walks to a tile, or beside it when someone stands there; a walk stopped by townsfolk tries again. */
      const walk = async (x: number, y: number, floor = 0) => {
        const close = () => alice.self().floor === floor && Math.max(Math.abs(alice.self().x - x), Math.abs(alice.self().y - y)) <= 1;
        let r = await alice.moveTo(x, y, floor);
        for (let i = 0; i < 5 && !r.ok && !close(); i++) {
          await world.advance({ seconds: 1 });
          r = await alice.moveTo(x, y, floor);
        }
        expect(r.ok || close(), `walk to ${x},${y},${floor}`).toBe(true);
      };
      const overhear = async (secret: string, time: string, x: number, y: number, floor = 0) => {
        await walk(x, y, floor);
        await at(time);
        await world.advance({ seconds: 11 });
        expect(loop.memory(a, secret), secret).toBe(2);
      };
      const say = async (time: string, npc: string, ...answers: string[]) => {
        await at(time);
        await talkTo(world, alice, npc);
        for (const answer of answers) await choose(world, alice, answer);
        await alice.intent('dialogue:close', {});
      };
      const nextLoop = async () => {
        const n = loop.state().loop;
        await at('20:29');
        for (let i = 0; i < 90 && loop.state().loop === n; i++) await world.advance({ seconds: 1 });
        expect(loop.state().loop).toBe(n + 1);
        await world.advance({ seconds: 2 });
      };

      // Loop 1: listen and ask, all over town.
      await at('06:30');
      await overhear('elias_letter', '06:35', 71, 69);
      await overhear('hal_debt', '07:00', 47, 93);
      if (variant === 'A') await overhear('weir_crack', '08:05', 116, 38);
      else await overhear('weir_crack', '08:05', 111, 40);
      await overhear('ned_bribed', '09:02', 114, 62);
      await say('09:15', 'gideon', 'Tobin Tully');
      if (variant === 'B') await overhear('dead_letter', '10:02', 100, 95);
      await say('10:10', 'maren', 'Who is the lamp for?');
      if (variant === 'A') await overhear('pryce_forgery', '11:00', 57, 64, 1);
      else await overhear('pryce_forgery', '12:00', 76, 92);
      await say('13:35', 'ada', 'seal');
      await overhear('cat_in_loft', '14:05', 87, 70, 1);
      if (variant === 'A') await overhear('dead_letter', '15:02', 75, 84);
      await nextLoop();

      // Loop 2: the three sorrows in one day.
      await say('07:35', 'hal', 'I saw you reading');
      await say('09:35', 'maren', 'Who is the lamp for?', 'Let me look for word of him.');
      await say('10:00', 'ned', "warden's coin");
      if (variant === 'B') await say('10:32', 'gideon', 'lost box');
      await walk(74, 94);
      await say('11:41', 'osric', "The weir's weeping");
      await goTo(world, alice, 'bridge_mid', 0, -1);
      await say('11:51', 'ned', 'Elias wrote that letter');
      await goTo(world, alice, 'ferry_landing', -2, 0);
      for (let i = 0; i < 60 && !loop.today().includes('letter_delivered'); i++) await world.advance({ seconds: 1 });
      await say('12:05', 'gideon');
      await world.advance({ seconds: 1 });
      expect(loop.isMended('s2')).toBe(true);
      if (variant === 'B') await say('12:40', 'maren', 'I have a letter');
      if (variant === 'A') {
        await say('14:10', 'ada', "I'll look for him.");
        await say('14:20', 'ada', "Biscuit's asleep");
        await say('15:35', 'ada', 'M. Tully');
      }
      await at('15:50');
      await goTo(world, alice, 'mill_yard', 1, 1);
      await say('16:05', 'pryce', 'That seal was cut last month');
      if (variant === 'A') await say('16:20', 'maren', 'I have a letter');
      await at('16:50');
      await goTo(world, alice, 'sluice_wheel', 1, 0);
      await say('17:02', 'hal', "The note's torn");
      await world.advance({ seconds: 3 });
      for (const s of ['s1', 's2', 's3']) expect(loop.isMended(s), s).toBe(true);
      for (const q of ['s1_millers_debt', 's2_couriers_letter', 's3_widows_lamp']) expect(quests.state(a, `${NS}${q}`)).toBe('done');
      expect(loop.state().loop).toBeLessThan(12);
    },
    180_000,
  );

soloRun(SEED_ALL_A, 'A');
soloRun(SEED_ALL_B, 'B');
