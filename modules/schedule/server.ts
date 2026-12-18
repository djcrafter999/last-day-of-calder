import type {} from '@flagstone-engine/chat/shared';
import type {} from '@flagstone-engine/dialogue/shared';
import type {} from '@flagstone-engine/lighting/shared';
import type {} from '@flagstone-engine/npc/shared';
import type { EntityId, MapId } from '@flagstone-engine/schema';
import { defineServer } from '@flagstone-engine/server';
import { type MapInstance, MoveBlockedEvent, Movement, Position, findPath } from '@flagstone-engine/sim';
import { type Place, type ScheduleApi, type Stop, type TodayOverride, scheduleModule } from './shared.ts';

const minutesOf = (text: string) => {
  const [h = 0, m = 0] = text.split(':').map(Number);
  return h * 60 + m;
};

/** Override stops use this place to hand the NPC back to its routine. */
const ROUTINE = 'routine';

/** Within a step of a place, on its floor: where a townsperson counts as arrived. */
export const near = (a: Place, b: Place) => a.floor === b.floor && Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;

export const schedule = defineServer(scheduleModule, (ctx): ScheduleApi => {
  const { config } = ctx;
  const npc = ctx.use('npc');
  const lighting = ctx.use('lighting');
  const NS = config.map.split(':')[0] ?? '';
  const full = (id: string) => (id.includes(':') ? id : `${NS}:${id}`);

  let tagCheck: (tag: string) => boolean = (tag) => tag.startsWith('!') || tag.endsWith('=A');
  // Today overrides are saved, so a restart mid-loop keeps who was sent where (R13).
  const today = new Map<string, TodayOverride>(Object.entries((ctx.store.get('today') ?? {}) as Record<string, TodayOverride>));
  const saveToday = () => ctx.store.set('today', Object.fromEntries(today));
  /** Townsfolk in town: NPC content ID -> entity. */
  const people = new Map<string, EntityId>();
  /** The stop each NPC is walking to or standing at, as `at place`. */
  const current = new Map<string, string>();

  const routines = () => {
    const out = new Map<string, { npc: string; leaving: string; stops: Stop[] }>();
    for (const r of ctx.content('calder_routine').values()) out.set(full(r.npc), { ...r, npc: full(r.npc) });
    return out;
  };

  const places = () => {
    const out = new Map<string, Place>();
    for (const p of ctx.placed('calder_mark'))
      if (p.mapId === config.map) out.set(p.props.place, { x: p.entity.x, y: p.entity.y, floor: p.entity.floor ?? 0 });
    return out;
  };

  const minutes = () => lighting.fraction() * 24 * 60;

  const stopAt = (id: string, m: number): Stop | undefined => {
    const r = routines().get(full(id));
    if (r === undefined) return undefined;
    const o = today.get(full(id));
    if (o !== undefined) {
      const last = [...o.stops].reverse().find((s) => minutesOf(s.at) <= m);
      if (last !== undefined && last.place !== ROUTINE) return { at: last.at, place: last.place, when: [] };
    }
    const stops = r.stops.filter((s) => s.when.every(tagCheck));
    return [...stops].reverse().find((s) => minutesOf(s.at) <= m) ?? stops[0];
  };

  const town = (): MapInstance | undefined => ctx.world.instance(config.map as MapId);

  const alive = (instance: MapInstance, e: EntityId | undefined): e is EntityId => e !== undefined && instance.entities.exists(e);

  /** Plans a walk to a tile, as the npc module does, through stairs. */
  const walk = (instance: MapInstance, e: EntityId, to: Place) => {
    const pos = instance.entities.get(e, Position);
    const mov = instance.entities.get(e, Movement);
    if (pos === undefined || mov === undefined) return;
    const end = mov.step === null ? pos : { ...mov.step.to, floor: pos.floor };
    const origin = mov.step === null ? end : (instance.stairsTarget(end.x, end.y, end.floor) ?? end);
    if (origin.x === to.x && origin.y === to.y && origin.floor === to.floor) return;
    const path = findPath(origin, to, {
      width: instance.grid.width,
      height: instance.grid.height,
      allowDiagonal: instance.allowDiagonal,
      isBlocked: (x, y, floor) => instance.grid.blocksMove(x, y, floor),
      cost: (x, y, floor) => instance.grid.moveCost(x, y, floor),
      minCost: instance.grid.minMoveCost,
      link: (x, y, floor) => instance.stairsTarget(x, y, floor),
    });
    if (path !== null) instance.entities.set(e, Movement, { ...mov, path });
  };

  const idle = (instance: MapInstance, e: EntityId) => {
    const mov = instance.entities.get(e, Movement);
    return mov !== undefined && mov.path.length === 0 && mov.step === null;
  };

  /** Puts one NPC where its stop says, now (spawning or despawning it). */
  const place = (instance: MapInstance, id: string, stop: Stop | undefined, marks: Map<string, Place>) => {
    const e = people.get(id);
    if (alive(instance, e)) npc.despawn(e);
    people.delete(id);
    current.set(id, stop === undefined ? '' : `${stop.at} ${stop.place}`);
    const at = stop?.place == null ? undefined : marks.get(stop.place);
    if (at === undefined) return;
    const spawned = npc.spawn(instance, id, at);
    if (spawned !== null) people.set(id, spawned);
  };

  const resetAll = () => {
    today.clear();
    saveToday();
    placeAll();
  };
  const placeAll = () => {
    const instance = town();
    if (instance === undefined) return;
    const marks = places();
    const m = minutes();
    for (const id of routines().keys()) place(instance, id, stopAt(id, m), marks);
  };

  /** Talk pauses (R12): townsperson -> tick the pause began; after a leaving line, a tick before which it will not pause again. */
  const paused = new Map<EntityId, number>();
  const leftAt = new Map<EntityId, number>();
  const pauseTicks = () => ctx.world.ticksFor(config.pauseMs);
  /** Who is talking to each townsperson now. */
  const talkers = (): Map<EntityId, EntityId[]> => {
    const out = new Map<EntityId, EntityId[]>();
    if (!ctx.has('dialogue')) return out;
    const dialogue = ctx.use('dialogue');
    for (const p of ctx.players()) {
      const speaker = dialogue.current(p.entity)?.speaker;
      if (speaker == null) continue;
      out.set(speaker as EntityId, [...(out.get(speaker as EntityId) ?? []), p.entity]);
    }
    return out;
  };
  const pause = (instance: MapInstance, id: string, e: EntityId, with_: readonly EntityId[] | undefined): boolean => {
    const now = ctx.world.tick;
    if (with_ === undefined || (leftAt.get(e) ?? -1) > now) {
      paused.delete(e);
      return false;
    }
    const since = paused.get(e);
    if (since === undefined) {
      paused.set(e, now);
      const mov = instance.entities.get(e, Movement);
      if (mov !== undefined) instance.entities.set(e, Movement, { ...mov, path: [] });
      return true;
    }
    if (now - since < pauseTicks()) return true;
    // Time to go: the leaving line, the dialogue closes, and it walks on.
    const leaving = routines().get(id)?.leaving ?? '';
    const name = ctx.use('npc').npc(id)?.name ?? '';
    for (const p of with_) ctx.use('dialogue').close(p);
    if (ctx.has('chat') && leaving !== '') ctx.use('chat').system(`${name}: "${leaving}"`, with_);
    paused.delete(e);
    leftAt.set(e, now + pauseTicks());
    current.delete(id);
    return false;
  };

  /** Where each idle, not-arrived townsperson has stood still, and for how many checks. */
  const still = new Map<EntityId, { x: number; y: number; floor: number; n: number }>();
  // A townsperson whose way is blocked (a player in a doorway) waits 3 seconds before trying again:
  // each failed try is a search of the whole map for a way round (#65).
  const blockedUntil = new Map<EntityId, number>();
  ctx.on(MoveBlockedEvent, (instance, { entity }) => {
    if (instance.mapId === config.map) blockedUntil.set(entity as EntityId, instance.tick + ctx.world.ticksFor(3000));
  });
  /** Steps one tile aside from whoever blocks the way to `to`, if a tile to the side is free; true if it moved. */
  const sidestep = (instance: MapInstance, e: EntityId, pos: Place, to: Place) => {
    const steps: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    // The blocker: an occupied neighbouring tile on the way to the stop.
    const block = steps.find(
      ([bx, by]) => bx * (to.x - pos.x) + by * (to.y - pos.y) > 0 && instance.isOccupied(pos.x + bx, pos.y + by, pos.floor, e),
    );
    if (block === undefined) return false;
    for (const [sx, sy] of [[block[1], block[0]], [-block[1], -block[0]]] as [number, number][]) {
      const x = pos.x + sx;
      const y = pos.y + sy;
      if (instance.grid.blocksMove(x, y, pos.floor) || instance.isOccupied(x, y, pos.floor, e)) continue;
      walk(instance, e, { x, y, floor: pos.floor });
      return true;
    }
    return false;
  };

  /** Walks townsfolk to their stops (R11), pausing while someone talks to them (R12). */
  let booted = false;
  ctx.system({
    id: 'schedule:routines',
    every: ctx.world.ticksFor(1000),
    run: (instance) => {
      if (instance.mapId !== config.map || instance.instanceKey !== 'shared') return;
      if (!booted) {
        booted = true;
        placeAll(); // keeps the saved today overrides

        return;
      }
      const marks = places();
      const m = minutes();
      const talking = talkers();
      for (const id of routines().keys()) {
        const stop = stopAt(id, m);
        const key = stop === undefined ? '' : `${stop.at} ${stop.place}`;
        let e = people.get(id);
        if (stop?.place === null) {
          if (alive(instance, e)) npc.despawn(e);
          people.delete(id);
          current.set(id, key);
          continue;
        }
        const to = stop === undefined ? undefined : marks.get(stop.place);
        if (to === undefined) continue;
        if (!alive(instance, e)) {
          // Back in town (after the ferry), or never spawned: appear at the stop.
          place(instance, id, stop, marks);
          continue;
        }
        if (pause(instance, id, e, talking.get(e))) continue;
        const pos = instance.entities.get(e, Position);
        // Two townsfolk meeting head-on in a doorway stop for good: after three still seconds,
        // one that has room to its side steps aside, and the other's walk goes on.
        if (pos !== undefined && !near(pos, to) && idle(instance, e)) {
          const was = still.get(e);
          const same = was !== undefined && was.x === pos.x && was.y === pos.y && was.floor === pos.floor;
          const n = same ? was.n + 1 : 0;
          still.set(e, { x: pos.x, y: pos.y, floor: pos.floor, n });
          if (n >= 3 && sidestep(instance, e, pos, to)) {
            still.delete(e);
            continue;
          }
        } else still.delete(e);
        const waiting = (blockedUntil.get(e) ?? 0) > instance.tick;
        if (key !== current.get(id) || (pos !== undefined && !near(pos, to) && idle(instance, e) && !waiting)) {
          current.set(id, key);
          // Several townsfolk can share a place (the Pike's bar): stand beside whoever is on the mark.
          walk(instance, e, instance.isOccupied(to.x, to.y, to.floor, e) ? (instance.findFreeTile(to) ?? to) : to);
        }
      }
    },
  });

  return {
    config,
    place: (name) => places().get(name),
    entity: (id) => {
      const e = people.get(full(id));
      const instance = town();
      return instance !== undefined && alive(instance, e) ? e : undefined;
    },
    stopAt,
    setTagCheck: (check) => {
      tagCheck = check;
    },
    override: (id, o) => {
      // A later override takes over from its first stop; an earlier one's stops before that still hold.
      const first = Math.min(...o.stops.map((st) => minutesOf(st.at)));
      const kept = (today.get(full(id))?.stops ?? []).filter((st) => minutesOf(st.at) < first);
      today.set(full(id), { stops: [...kept, ...o.stops].sort((a, b) => minutesOf(a.at) - minutesOf(b.at)) });
      saveToday();
      current.delete(full(id));
    },
    resetAll,
    walkTo: (e, name) => {
      const instance = town();
      const to = places().get(name);
      if (instance === undefined || to === undefined || !alive(instance, e)) return false;
      walk(instance, e, instance.findFreeTile(to) ?? to);
      return true;
    },
    placeAll,
  };
});
