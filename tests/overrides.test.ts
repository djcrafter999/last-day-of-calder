import { fileURLToPath } from 'node:url';
import { LightSource } from '@flagstone-engine/lighting/shared';
import { Position } from '@flagstone-engine/sim';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, put, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const near = (p: { x: number; y: number; floor: number } | undefined, q: { x: number; y: number; floor: number }, r = 1) =>
  p !== undefined && p.floor === q.floor && Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) <= r;

scenario('R15: a today override sends Ned to the ferry until the reset; the S1 Cycle override lasts until unmended', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const schedule = world.server.modules.use('schedule');
  const ferry = schedule.place('ferry_landing')!;
  const bridge = schedule.place('bridge_mid')!;
  await world.advance({ seconds: 2 });
  world.command('loop:skip 11:52');
  await world.advance({ seconds: 2 });
  expect(near(whereIs(world, 'ned'), bridge)).toBe(true);
  expect(loop.setToday('ned_turned')).toBe(true);
  await world.advance({ seconds: 30 });
  expect(near(whereIs(world, 'ned'), ferry)).toBe(true);
  world.command('loop:reset');
  world.command('loop:skip 11:52');
  await world.advance({ seconds: 2 });
  expect(near(whereIs(world, 'ned'), bridge)).toBe(true);
  // S1 mended: Hal opens the sluices at ten, every loop, until it is unmended.
  world.command('loop:mend s1');
  expect(schedule.stopAt(`${NS}hal`, 10 * 60 + 5)?.place).toBe('sluice_wheel');
  world.command('loop:reset');
  expect(schedule.stopAt(`${NS}hal`, 10 * 60 + 5)?.place).toBe('sluice_wheel');
  world.command('loop:unmend s1');
  expect(schedule.stopAt(`${NS}hal`, 10 * 60 + 5)?.place).not.toBe('sluice_wheel');
});

scenario("R24 (S2, S3): Gideon's news in the square at 13:45; Maren's lamp at the hill gate, not her window", async (t) => {
  const world = await t.startGame(game);
  const schedule = world.server.modules.use('schedule');
  const alice = await world.bot('alice');
  await world.advance({ seconds: 2 });
  world.command('loop:mend s2');
  world.command('loop:mend s3');
  world.command('loop:skip 13:40');
  const square = schedule.place('square')!;
  await put(world, alice, square.x + 1, square.y + 1);
  world.command('loop:skip 13:50');
  await world.advance({ seconds: 2 });
  expect(alice.heard().some((l) => l.text.includes("The county has the warden's weir in hand"))).toBe(true);
  world.command('loop:skip 18:10');
  await world.advance({ seconds: 2 });
  const town = world.instance(`${NS}calder`)!;
  const lamps = town.entities.with(LightSource, Position).map((e) => town.entities.get(e, Position)!);
  expect(lamps.some((p) => near(p, schedule.place('hill_gate')!, 0))).toBe(true);
  expect(lamps.some((p) => near(p, schedule.place('tully_window')!, 0))).toBe(false);
  // Unmended, the lamp is back in her window.
  world.command('loop:unmend s3');
  await world.advance({ seconds: 2 });
  const after = town.entities.with(LightSource, Position).map((e) => town.entities.get(e, Position)!);
  expect(after.some((p) => near(p, schedule.place('tully_window')!, 0))).toBe(true);
});
