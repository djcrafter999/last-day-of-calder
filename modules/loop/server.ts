import type {} from '@flagstone-engine/audio/shared';
import type {} from '@flagstone-engine/chat/shared';
import type { DialogueScope } from '@flagstone-engine/dialogue/shared';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/lighting/shared';
import type {} from '@flagstone-engine/npc/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId, MapId } from '@flagstone-engine/schema';
import type { MapInstance } from '@flagstone-engine/sim';
import type {} from '../schedule/shared.ts';
import { defineServer } from '@flagstone-engine/server';
import {
  type LoopApi,
  type LoopState,
  type Phase,
  HourStruck,
  StateChanged,
  clockOf,
  loopModule,
  minutesOf,
} from './shared.ts';

/** World state kept in the module store (content.md, Flags: world state). */
interface World {
  cycle: number;
  seed: number;
  variants: Record<string, 'A' | 'B'>;
  loop: number;
  mended: string[];
  /** Pinned secrets: secret -> first witness and loop. */
  board: Record<string, { by: string; loop: number }>;
  today: string[];
  warned: string[];
  moments_done: string[];
  helpers: Record<string, string>;
  plans: Record<string, string>;
  sealed: boolean;
  ended_at: number | null;
}

const fresh = (): World => ({
  cycle: 1,
  seed: 1,
  variants: {},
  loop: 1,
  mended: [],
  board: {},
  today: [],
  warned: [],
  moments_done: [],
  helpers: {},
  plans: {},
  sealed: false,
  ended_at: null,
});

export const loop = defineServer(loopModule, (ctx): LoopApi => {
  const { config, store } = ctx;
  const lighting = ctx.use('lighting');
  const chat = ctx.use('chat');
  const dialogue = ctx.use('dialogue');
  const schedule = ctx.use('schedule');

  // The store holds one key per world field, so a restart continues the Cycle.
  const w: World = fresh();
  for (const key of Object.keys(w) as (keyof World)[]) {
    const saved = store.get(key);
    if (saved !== undefined) (w as unknown as Record<string, unknown>)[key] = saved;
  }
  const save = (...keys: (keyof World)[]) => {
    for (const key of keys) store.set(key, w[key]);
  };
  save(...(Object.keys(w) as (keyof World)[]));

  const minutes = () => lighting.fraction() * 24 * 60;

  // Routine stops tagged with a sorrow (`s1`, `!s1`) or a variant (`pryce_forgery=A`).
  schedule.setTagCheck((tag) => {
    if (tag.startsWith('!')) return !w.mended.includes(tag.slice(1));
    const [secret, variant] = tag.split('=');
    if (variant !== undefined) return (w.variants[secret ?? ''] ?? 'A') === variant;
    return w.mended.includes(tag);
  });
  const floodHour = () => (w.mended.includes(config.floodSorrow) ? config.floodHourMended : config.floodHour);
  const floodStart = () => minutesOf(floodHour());
  const floodEnd = () => floodStart() + config.floodMinutes;
  const dayStart = minutesOf(config.dayStart);
  const phaseAt = (m: number): Phase => (m >= floodStart() && m < floodEnd() ? 'flood' : 'day');

  const state = (): LoopState => ({
    cycle: w.cycle,
    loop: w.loop,
    floodHour: floodHour(),
    phase: phaseAt(minutes()),
    mended: [...w.mended],
  });
  const broadcast = () => ctx.notify(StateChanged, state(), 'all');
  ctx.onPlayerArrive((_instance, entity) => ctx.notify(StateChanged, state(), [entity]));

  const NS = config.map.split(':')[0] ?? '';
  const town = (): MapInstance | undefined => ctx.world.instance(config.map as MapId);
  const play = (sound: string) => {
    if (ctx.has('audio')) ctx.use('audio').play(`${NS}:${sound}`, null);
  };

  // The flood (R3): waves of walkable water over Low Town, and the Drowned Clockmaker in the belfry.
  const laid = new Set<number>();
  let clockmaker: EntityId | null = null;
  const layWave = (instance: MapInstance, wave: number) => {
    laid.add(wave);
    for (const p of ctx.placed('calder_flood')) {
      if (p.mapId !== config.map || p.props.wave !== wave) continue;
      const floor = p.entity.floor ?? 0;
      for (let y = p.entity.y; y < p.entity.y + p.props.height; y++)
        for (let x = p.entity.x; x < p.entity.x + p.props.width; x++)
          if (!instance.grid.blocksMove(x, y, floor)) instance.setTile(x, y, floor, p.props.layer, p.props.tile);
    }
    play('water_rise');
  };
  const flood = (instance: MapInstance, m: number) => {
    const elapsed = m - floodStart();
    if (laid.size === 0) {
      play('flood_roar');
      const belfry = schedule.place('belfry');
      if (belfry !== undefined && ctx.has('npc')) {
        clockmaker = ctx.use('npc').spawn(instance, `${NS}:drowned_clockmaker`, belfry);
        if (clockmaker !== null) lighting.setLight(clockmaker, { radius: 3, color: '#80c0ff', intensity: 1, flicker: 0.1 });
      }
    }
    config.waveMinutes.forEach((at, i) => {
      if (elapsed >= at && !laid.has(i + 1)) layWave(instance, i + 1);
    });
  };
  /** Takes the water and the Drowned Clockmaker away (reset steps 4 and 5). */
  const drain = (instance: MapInstance) => {
    for (const t of instance.tileOverrides()) instance.clearTile(t.x, t.y, t.floor, t.layer);
    laid.clear();
    if (clockmaker !== null && ctx.has('npc') && instance.entities.exists(clockmaker)) ctx.use('npc').despawn(clockmaker);
    clockmaker = null;
  };

  const resetListeners: ((loop: number) => void)[] = [];
  const hourListeners: ((hour: number) => void)[] = [];

  const flags = ctx.use('flags');
  const quests = ctx.use('quests');

  /** Quests the reset abandons (R8): every sorrow's quest and each `calder_loop_quest`, from content. */
  const loopQuests = (): string[] => {
    const out = new Set<string>();
    for (const sorrow of ctx.content('calder_sorrow').values()) out.add(sorrow.quest);
    for (const q of ctx.content('calder_loop_quest').values()) if (q.loop_quest) out.add(q.quest);
    return [...out];
  };

  /** Bed marks are handed out in login order, 20 of them, round-robin past 20 (R4 step 2). */
  const loginOrder: string[] = [];
  const bedFor = (name: string) => {
    if (!loginOrder.includes(name)) loginOrder.push(name);
    const beds = [...Array(20).keys()].map((i) => schedule.place(`bed_${i + 1}`)).filter((b) => b !== undefined);
    return beds[loginOrder.indexOf(name) % Math.max(1, beds.length)];
  };

  /** One character's part of the reset (R4 step 2), also run at login when it missed resets (R6, R7). */
  const resetCharacter = (instance: MapInstance, entity: EntityId, name: string, loopNumber: number) => {
    for (const flag of Object.keys(flags.all(entity, 'today.'))) flags.clear(entity, flag);
    for (const quest of loopQuests()) if (['active', 'ready'].includes(quests.state(entity, quest))) quests.abandon(entity, quest);
    const bed = bedFor(name);
    if (bed !== undefined && instance.mapId === config.map) instance.requestTransfer(entity, { map: config.map as MapId, ...bed });
    flags.set(entity, 'loop.last', loopNumber);
  };

  /** The reset list (R4), in order. */
  const reset = () => {
    const next = w.loop + 1;
    // 1. Stop every open dialogue. 2. Every character in the world (online, or lingering after a disconnect).
    for (const p of ctx.players()) dialogue.close(p.entity);
    for (const p of ctx.players()) {
      const instance = ctx.world.instanceOf(p.entity);
      if (instance !== undefined) resetCharacter(instance, p.entity, p.name, next);
    }
    // 3. The world's today state.
    w.today = [];
    w.warned = [];
    w.moments_done = [];
    w.helpers = {};
    w.plans = {};
    // 4. Tile overrides (the flood). 5. Townsfolk to their 06:00 stops. 6. The clock.
    const instance = town();
    if (instance !== undefined) drain(instance);
    lighting.setTime(config.dayStart);
    schedule.resetAll();
    // 7. The loop number. 8. The wake sound and the morning line.
    w.loop = next;
    save('today', 'warned', 'moments_done', 'helpers', 'plans', 'loop');
    lastHour = Math.floor(dayStart / 60);
    lastPhase = 'day';
    for (const fn of resetListeners) fn(w.loop);
    play('wake_chime');
    chat.system(`Morning. The same morning. Loop ${w.loop}.`, 'all');
    broadcast();
  };

  // Login (R6, R7): a character that missed a reset, or a new one, wakes in a bed at the current hour.
  ctx.onPlayerEnter((instance, entity) => {
    const name = ctx.players().find((p) => p.entity === entity)?.name ?? String(entity);
    if (flags.get(entity, 'loop.last') !== w.loop) resetCharacter(instance, entity, name, w.loop);
  });

  // The clock watcher: once a real second, on the town's shared instance (R1, R9).
  let lastHour = Math.floor(minutes() / 60);
  let lastPhase: Phase = phaseAt(minutes());
  ctx.system({
    id: 'loop:clock',
    every: ctx.world.ticksFor(1000),
    run: (instance) => {
      if (instance.mapId !== config.map || instance.instanceKey !== 'shared') return;
      const m = minutes();
      // Past the end of the flood (or before dawn, after a long stop): the reset.
      if (m >= floodEnd() || m < dayStart) {
        reset();
        return;
      }
      const hour = Math.floor(m / 60);
      if (hour !== lastHour) {
        lastHour = hour;
        ctx.notify(HourStruck, { hour }, 'all');
        for (const fn of hourListeners) fn(hour);
      }
      const phase = phaseAt(m);
      if (phase === 'flood') flood(instance, m);
      if (phase !== lastPhase) {
        lastPhase = phase;
        broadcast();
      }
    },
  });

  const mend = (sorrow: string) => {
    if (w.mended.includes(sorrow)) return false;
    w.mended = [...w.mended, sorrow].sort();
    save('mended');
    broadcast();
    return true;
  };
  const unmend = (sorrow: string) => {
    if (!w.mended.includes(sorrow)) return false;
    w.mended = w.mended.filter((s) => s !== sorrow);
    save('mended');
    broadcast();
    return true;
  };
  const skip = (to: string) => {
    const target = minutesOf(to);
    if (!/^\d\d:\d\d$/.test(to) || target <= minutes() || target >= floodEnd()) return false;
    lighting.setTime(to);
    schedule.placeAll();
    return true;
  };

  // Dialogue conditions (design.md, Loop and reset). Args come from the dialogue file.
  const str = (scope: DialogueScope, key: string) => {
    const v = scope.args[key];
    return typeof v === 'string' ? v : '';
  };
  dialogue.condition('hour', (s) => {
    const m = minutes();
    return m >= minutesOf(str(s, 'from') || '00:00') && m < minutesOf(str(s, 'to') || '23:59');
  });
  dialogue.condition('mended', (s) => w.mended.includes(str(s, 'sorrow')));
  dialogue.condition('today', (s) => w.today.includes(str(s, 'flag')));
  dialogue.condition('warned', (s) => w.warned.includes(str(s, 'npc')));
  dialogue.condition('pinned', (s) => w.board[str(s, 'secret')] !== undefined);
  dialogue.condition('variant', (s) => (w.variants[str(s, 'secret')] ?? 'A') === (str(s, 'is') || 'A'));

  // Admin commands (R10).
  ctx.command({
    name: 'loop:state',
    role: 'admin',
    usage: '',
    description: 'Shows the Cycle, loop number, time, flood hour, mended sorrows and warned count.',
    run: () => ({
      ok: true,
      output: `Cycle ${w.cycle}, loop ${w.loop}, ${clockOf(minutes())} (${phaseAt(minutes())}), flood ${floodHour()}, mended [${w.mended.join(', ')}], warned ${w.warned.length}.`,
    }),
  });
  ctx.command({
    name: 'loop:skip',
    role: 'admin',
    usage: '<HH:MM>',
    description: 'Moves the clock forward within the current loop.',
    run: ([to]) =>
      to !== undefined && skip(to)
        ? { ok: true, output: `The time is now ${to}.` }
        : { ok: false, output: `Can only skip forward within this loop (now ${clockOf(minutes())}, flood ends ${clockOf(floodEnd())}).` },
  });
  ctx.command({
    name: 'loop:reset',
    role: 'admin',
    usage: '',
    description: 'Runs the reset now.',
    run: () => {
      reset();
      return { ok: true, output: `Reset: loop ${w.loop}.` };
    },
  });
  const sorrowCommand = (name: 'loop:mend' | 'loop:unmend', fn: (s: string) => boolean, verb: string) =>
    ctx.command({
      name,
      role: 'admin',
      usage: '<sorrow>',
      description: `Marks a sorrow ${verb} for this Cycle (testing).`,
      run: ([sorrow]) => {
        if (sorrow === undefined || !ctx.content('calder_sorrow').has(`last-day-of-calder:${sorrow}`) && !/^s[1-7]$/.test(sorrow))
          return { ok: false, output: 'Name a sorrow, s1 to s7.' };
        return fn(sorrow) ? { ok: true, output: `${sorrow} is ${verb}.` } : { ok: false, output: `${sorrow} was already ${verb}.` };
      },
    });
  sorrowCommand('loop:mend', mend, 'mended');
  sorrowCommand('loop:unmend', unmend, 'not mended');

  return {
    config,
    minutes,
    time: () => clockOf(minutes()),
    phase: () => phaseAt(minutes()),
    state,
    floodHour,
    isMended: (s) => w.mended.includes(s),
    mend,
    unmend,
    reset,
    skip,
    onReset: (fn) => resetListeners.push(fn),
    onHour: (fn) => hourListeners.push(fn),
  };
});
