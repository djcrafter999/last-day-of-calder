/** A Cycle played by bots in simulated time: what the whole-cycle, second-cycle, newcomer and solo tests share. */
import type { EntityId } from '@flagstone-engine/schema';
import { Movement } from '@flagstone-engine/sim';
import type { TestWorld } from '@flagstone-engine/testkit';
import type { Crew } from '../tools/cycle/play.ts';
import { type Stage, Waker } from '../tools/cycle/waker.ts';
import { NS, whereIs } from './helpers.ts';

const TOWNSFOLK = ['ada', 'bess', 'bram', 'elias', 'gideon', 'hal', 'lettice', 'maren', 'moll', 'ned', 'osric', 'pip', 'pryce', 'sedge', 'tamsin', 'wren'];

/** Simulated time, never skipped: a waiting waker lets the day pass. */
export const simulated = (world: TestWorld, lines: string[]): Stage => {
  const loop = () => world.server.modules.use('loop');
  const wait = async (until: () => boolean) => {
    while (!until()) await world.nextTick();
  };
  return {
    now: () => loop().minutes(),
    loop: () => loop().state().loop,
    until: (_waker, minutes) => wait(() => loop().minutes() >= minutes),
    nextLoop: async () => {
      const n = loop().state().loop;
      await wait(() => loop().state().loop > n);
      await world.advance({ seconds: 2 });
    },
    seconds: (n) => world.advance({ seconds: n }),
    log: (line) => void lines.push(`${loop().state().loop} ${loop().time()} ${line}`),
    beat: async () => undefined,
  };
};

/** Watches every townsperson once a second for one who should be somewhere and is neither there nor walking. */
export const watchTown = (world: TestWorld) => {
  const stuck = new Map<string, number>();
  const found: string[] = [];
  const look = () => {
    const loop = world.server.modules.use('loop');
    if (loop.sealed()) return;
    const schedule = world.server.modules.use('schedule');
    for (const npc of TOWNSFOLK) {
      const stop = schedule.stopAt(`${NS}${npc}`, loop.minutes());
      const mark = stop?.place == null ? undefined : schedule.place(stop.place);
      const pos = whereIs(world, npc);
      const e = schedule.entity(`${NS}${npc}`);
      const moving = e !== undefined && (world.instance(`${NS}calder`)?.entities.get(e as EntityId, Movement)?.step ?? null) !== null;
      const there = mark !== undefined && pos !== undefined && pos.floor === mark.floor && Math.max(Math.abs(pos.x - mark.x), Math.abs(pos.y - mark.y)) <= 2;
      const n = stop?.place === null || there || moving ? 0 : (stuck.get(npc) ?? 0) + 1;
      stuck.set(npc, n);
      if (n === 15) found.push(`loop ${loop.state().loop} ${loop.time()}: ${npc} stands at ${pos?.x},${pos?.y},${pos?.floor} instead of ${stop?.place}`);
    }
  };
  const nextTick = world.nextTick.bind(world);
  let looked = 0;
  world.nextTick = async () => {
    await nextTick();
    if (world.tick - looked >= world.server.world.ticksFor(1000)) {
      looked = world.tick;
      look();
    }
  };
  return found;
};

/** The four wakers of `tools/cycle/play.ts`, logged in. */
export const gather = async (world: TestWorld, stage: Stage): Promise<Crew> => {
  const crew = {} as Crew;
  for (const name of ['rowan', 'ivy', 'juno', 'marlow'] as const) crew[name] = new Waker(await world.bot(name), stage);
  return crew;
};
