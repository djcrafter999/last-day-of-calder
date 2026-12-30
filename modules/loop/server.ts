import type {} from '@flagstone-engine/audio/shared';
import type {} from '@flagstone-engine/chat/shared';
import type { DialogueScope } from '@flagstone-engine/dialogue/shared';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/lighting/shared';
import type {} from '@flagstone-engine/npc/shared';
import { QuestCompleted } from '@flagstone-engine/quests/shared';
import { type EntityId, type MapId, tileProperties } from '@flagstone-engine/schema';
import { Blocker, type MapInstance, MovedEvent, Name, OK, PlayerControlled, Position, Rng, Sprite, Unsaved, reject } from '@flagstone-engine/sim';
import type {} from '../schedule/shared.ts';
import { defineServer, followPlaced } from '@flagstone-engine/server';
import {
  type LoopApi,
  type LoopState,
  type Phase,
  BoardIntent,
  BoardSent,
  Fade,
  MARK_LIGHT,
  HourStruck,
  JournalSent,
  MemoryGained,
  type MemoryLine,
  TakeIntent,
  type Secret,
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

  // Cycle seeds (R33): each secret with variants gets A or B from the seed and its own name,
  // so adding a secret later does not change the others' rolls for a seed.
  const hash = (text: string) => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  const rollVariants = (seed: number): Record<string, 'A' | 'B'> => {
    const out: Record<string, 'A' | 'B'> = {};
    for (const [id, s] of ctx.content('calder_secret')) {
      if (s.variants === undefined) continue;
      const name = id.split(':').pop() ?? id;
      out[name] = new Rng((seed ^ hash(name)) >>> 0).next() < 0.5 ? 'A' : 'B';
    }
    return out;
  };
  if (store.get('seed') === undefined) w.seed = ctx.world.rng.nextUint32();
  if (Object.keys(w.variants).length === 0) w.variants = rollVariants(w.seed);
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

  // The tower bell (R39): each toll is heard everywhere and swings the bell in the belfry. A clunk moves nothing.
  const TOLL_SECONDS = 9; // as long as bell_toll.ogg
  const bells = new Set<EntityId>();
  let swinging = 0;
  const swing = (instance: MapInstance, animation: 'bell' | 'bell_swing') => {
    for (const e of bells) {
      const sprite = instance.entities.exists(e) ? instance.entities.get(e, Sprite) : undefined;
      if (sprite === undefined) bells.delete(e);
      else if (sprite.animation !== animation) instance.entities.set(e, Sprite, { ...sprite, animation });
    }
  };
  const toll = () => {
    play('bell_toll');
    const instance = town();
    if (instance === undefined) return;
    swinging = TOLL_SECONDS;
    swing(instance, 'bell_swing');
  };

  // A door sounds when anyone steps into it (a tile tagged `door`), heard from there.
  ctx.on(MovedEvent, (instance, { entity, x, y }) => {
    const floor = instance.entities.get(entity as EntityId, Position)?.floor;
    if (floor === undefined || instance.mapId !== config.map || !ctx.has('audio')) return;
    const { project } = ctx.world;
    const { map } = instance;
    if (map.meta.layers.some((l) => tileProperties(project, map, instance.tileAt(x, y, floor, l.id)).tags.includes('door')))
      ctx.use('audio').play(`${NS}:door`, { x, y, floor, map: config.map });
  });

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
          // Dry: walls, trees and the river. A barrel or a table stands in the water.
          if (!tileProperties(ctx.world.project, instance.map, instance.tileAt(x, y, floor, p.props.layer)).blocksMove && instance.tileAt(x, y, floor, p.props.layer) > 0)
            instance.setTile(x, y, floor, p.props.layer, p.props.tile);
    }
    play('water_rise');
  };
  /** Places that look different for part of the day (`calder_change`): the weir's crack at eight, and the breach at six. */
  const changed = new Map<string, boolean>(); // unknown until the first second after a start or a reset
  const changePlaces = (instance: MapInstance, m: number) => {
    const here = ({ secret: id, variant: v }: { secret?: string | undefined; variant?: 'A' | 'B' | undefined }) => id === undefined || v === undefined || v === variant(id);
    const now = ctx.placed('calder_change').filter((p) => p.mapId === config.map).map((p) => ({ ...p, on: here(p.props) && m >= minutesOf(p.props.from) && (p.props.to === undefined || m < minutesOf(p.props.to)) }));
    // What ends first, then what begins: a later change may cover the same tiles.
    for (const { entity: at, props, on } of now.filter((p) => changed.get(p.entity.id) !== p.on).sort((a, b) => Number(a.on) - Number(b.on))) {
      const floor = at.floor ?? 0;
      for (let y = at.y; y < at.y + props.height; y++)
        for (let x = at.x; x < at.x + props.width; x++) {
          if (on) instance.setTile(x, y, floor, props.layer, props.tile);
          else instance.clearTile(x, y, floor, props.layer);
        }
      if (on && changed.get(at.id) === false && props.sound !== undefined && ctx.has('audio')) {
        const near = instance.index.inArea(floor, at.x - props.range, at.y - props.range, at.x + props.range, at.y + props.range).filter((e) => instance.entities.has(e, PlayerControlled));
        if (near.length > 0) ctx.use('audio').play(`${NS}:${props.sound}`, null, near);
      }
      changed.set(at.id, on);
    }
  };
  /** The Drowned Clockmaker's line: said to whoever is up in the belfry (floor 2 is nothing else), and a voice from the tower for the rest. */
  const windBack = (instance: MapInstance, speaker: EntityId) => {
    const line = 'Again. Once more. Again.';
    const beside = new Set(instance.index.inArea(2, 0, 0, instance.grid.width - 1, instance.grid.height - 1));
    chat.say(instance, speaker, 'local', line);
    const others = ctx.players().map((p) => p.entity).filter((e) => !beside.has(e));
    if (others.length > 0) chat.system(`A voice from the tower: "${line}"`, others);
  };
  const flood = (instance: MapInstance, m: number) => {
    const elapsed = m - floodStart();
    if (laid.size === 0) {
      play('flood_roar');
      const belfry = schedule.place('belfry');
      if (belfry !== undefined && ctx.has('npc')) {
        clockmaker = ctx.use('npc').spawn(instance, `${NS}:drowned_clockmaker`, belfry);
        if (clockmaker !== null) lighting.setLight(clockmaker, { radius: 3, color: '#80c0ff', intensity: 1, flicker: 0.1 });
        if (clockmaker !== null) windBack(instance, clockmaker);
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
    changed.clear();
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
    // A new Cycle (R34): memories and the rhymes' progress are forgotten; deeds, titles and endings stay.
    if (flags.get(entity, 'cycle.seen') !== w.cycle) {
      for (const flag of Object.keys(flags.all(entity, 'memory.'))) flags.clear(entity, flag);
      const rhymes = `${NS}:${config.rhymesQuest}`;
      if (['active', 'ready'].includes(quests.state(entity, rhymes))) quests.abandon(entity, rhymes);
    }
    const bed = bedFor(name);
    if (bed !== undefined && (instance.mapId === config.map || instance.mapId === config.mereMap))
      instance.requestTransfer(entity, { map: config.map as MapId, ...bed });
    const woke = flags.get(entity, 'loop.last') !== 0;
    flags.set(entity, 'loop.last', loopNumber);
    flags.set(entity, 'cycle.seen', w.cycle);
    if (woke) quests.progress(entity, 'custom', 'woke_again');
    else chat.system('You wake in a bed at the Drowsy Heron. Tamsin, the innkeeper, may know what day it is.', [entity]); // R7
    sendJournal(entity);
  };

  /** What a returning waker reads when a Cycle begins, or at their first login in it (R34). */
  const newCycleLine = () => `Cycle ${w.cycle} has begun. The town has forgotten its mended sorrows, and you your memories. Some secrets may not be where you left them.`;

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
    ready.clear();
    w.helpers = {};
    w.plans = {};
    stoodChecked = false;
    // 4. Tile overrides (the flood). 5. Townsfolk to their 06:00 stops. 6. The clock.
    const instance = town();
    if (instance !== undefined) drain(instance);
    lighting.setTime(config.dayStart);
    schedule.resetAll();
    // 7. The loop number. 8. The wake sound and the morning line.
    w.loop = next;
    save('today', 'warned', 'moments_done', 'helpers', 'plans', 'loop');
    lastHour = Math.floor(dayStart / 60) - 1; // so the next tick strikes the first hour (R39)
    lastPhase = 'day';
    for (const fn of resetListeners) fn(w.loop);
    play('wake_chime');
    chat.system(w.loop === 1 ? `Morning. ${newCycleLine()}` : `Morning. The same morning. Loop ${w.loop}.`, 'all');
    broadcast();
    refreshBoard();
  };

  // Secrets and memories (R16-R20).
  const secret = (id: string): Secret | undefined => ctx.content('calder_secret').get(id.includes(':') ? id : `${NS}:${id}`);
  const short = (id: string) => id.split(':').pop() ?? id;
  const variant = (id: string) => w.variants[short(id)] ?? 'A';
  /** The window (and place) of a secret in this Cycle's variant. */
  const windowOf = (id: string) => {
    const s = secret(id);
    if (s === undefined) return undefined;
    return s.variants?.[variant(id)] ?? { place: s.place, from: s.from, to: s.to };
  };
  const nameOf = (entity: EntityId) => ctx.players().find((p) => p.entity === entity)?.name ?? '';
  const remember = (entity: EntityId, id: string, level: 1 | 2) => {
    const s = secret(id);
    const flag = `memory.${short(id)}`;
    if (s === undefined || flags.get(entity, flag) >= level) return false;
    flags.set(entity, flag, level);
    if (ctx.has('audio')) ctx.use('audio').play(`${NS}:memory_chime`, null, [entity]);
    ctx.notify(MemoryGained, { secret: short(id), level, text: s.board }, [entity]);
    chat.system(`You will remember this: ${s.remember}`, [entity]);
    return true;
  };
  const witness = (entity: EntityId, id: string) => {
    if (phaseAt(minutes()) === 'flood') return false;
    const changed = remember(entity, id, 2);
    // What a secret sets holds for the day (the breach, for Osric at the well): seen again in a later loop, it counts again.
    const sets = secret(id)?.sets;
    if (sets !== undefined) flags.set(entity, sets, 1);
    if (w.board[short(id)] === undefined && secret(id) !== undefined) {
      w.board = { ...w.board, [short(id)]: { by: nameOf(entity), loop: w.loop } };
      save('board');
      refreshBoard();
    }
    if (changed) {
      quests.progress(entity, 'custom', 'first_memory');
      const s = secret(id);
      if (s?.sorrow === 'rhymes') quests.progress(entity, 'custom', 'rhyme');
      sendJournal(entity);
    }
    return changed;
  };
  const hear = (entity: EntityId, id: string) => {
    const changed = remember(entity, id, 1);
    if (changed) sendJournal(entity);
    return changed;
  };

  // The journal (J) and the Wakers' Board (B), built on the server from what each player knows.
  const line = (id: string, level: number): MemoryLine | undefined => {
    const s = secret(id);
    const win = windowOf(id);
    if (s === undefined || win === undefined) return undefined;
    return { secret: short(id), sorrow: s.sorrow, text: s.board, place: win.place ?? '', from: win.from, to: win.to, level };
  };
  const sendJournal = (entity: EntityId) => {
    const memories: MemoryLine[] = [];
    for (const [flag, level] of Object.entries(flags.all(entity, 'memory.'))) {
      const l = line(flag.slice('memory.'.length), level);
      if (l !== undefined) memories.push(l);
    }
    ctx.notify(
      JournalSent,
      {
        memories,
        today: Object.keys(flags.all(entity, 'today.')).map((f) => f.slice('today.'.length)),
        deeds: Object.keys(flags.all(entity, 'deed.')).map((f) => f.slice('deed.'.length)),
        titles: Object.keys(flags.all(entity, 'title.')).map((f) => f.slice('title.'.length)),
      },
      [entity],
    );
  };
  /** Resends a journal when a character's today notes, deeds or titles change (dialogue sets those flags). */
  const journalKeys = new Map<EntityId, string>();
  const syncJournals = () => {
    for (const p of ctx.players()) {
      const key = ['today.', 'deed.', 'title.'].map((pre) => Object.keys(flags.all(p.entity, pre)).sort().join(',')).join('|');
      if (journalKeys.get(p.entity) === key) continue;
      journalKeys.set(p.entity, key);
      sendJournal(p.entity);
    }
  };
  const boardData = (open: boolean) => ({
    pins: Object.entries(w.board).flatMap(([id, pin]) => {
      const l = line(id, 0);
      return l === undefined ? [] : [{ ...l, by: pin.by, loop: pin.loop }];
    }),
    mended: [...w.mended],
    plans: Object.entries(w.plans).map(([name, text]) => ({ name, text })),
    warned: w.warned.length,
    open,
  });
  /** Brings every open board panel up to date (a new pin, a plan, the reset), without opening any. */
  const refreshBoard = () => ctx.notify(BoardSent, boardData(false), 'all');
  const nearBoard = (instance: MapInstance, entity: EntityId) => {
    const pos = instance.entities.get(entity, Position);
    return ctx
      .placed('calder_object')
      .some(
        (o) =>
          o.props.object === 'wakers_board' &&
          o.mapId === instance.mapId &&
          pos !== undefined &&
          (o.entity.floor ?? 0) === pos.floor &&
          Math.max(Math.abs(o.entity.x - pos.x), Math.abs(o.entity.y - pos.y)) <= 3,
      );
  };
  const openBoard = (entity: EntityId) => {
    ctx.notify(BoardSent, boardData(true), [entity]);
    quests.progress(entity, 'custom', 'board_read');
  };
  ctx.intent(BoardIntent, (instance, entity) => {
    if (!nearBoard(instance, entity)) return reject('too_far');
    openBoard(entity);
    return OK;
  });
  ctx.intent(TakeIntent, (instance, entity, { secret: id }) => {
    if (!nearBoard(instance, entity)) return reject('too_far');
    if (w.board[short(id)] === undefined) return reject('not_pinned');
    hear(entity, id);
    ctx.notify(BoardSent, boardData(true), [entity]);
    return OK;
  });
  dialogue.action('hear', (s) => {
    hear(s.player, str(s, 'secret'));
  });
  dialogue.action('open_board', (s) => openBoard(s.player));

  // Tamsin's news (R37): the hour, how many sorrows are mended, how many secrets are pinned, and while the
  // first_bell asks for a memory, the next overheard secret still ahead today (the tracker's suggestion).
  const FIRST_BELL = `${NS}:first_bell`;
  const nextSecret = (m: number): string | undefined => {
    let best: { at: number; text: string } | undefined;
    for (const [id, s] of ctx.content('calder_secret')) {
      const win = windowOf(id);
      if (s.kind !== 'over' || win === undefined || s.sorrow === 'rhymes') continue;
      const at = minutesOf(win.from);
      if (minutesOf(win.to) > m && (best === undefined || at < best.at)) best = { at, text: `${s.board} (${(win.place ?? '').replace(/_/g, ' ')}, from ${win.from})` };
    }
    return best?.text;
  };
  dialogue.action('news', (s) => {
    const name = s.speaker === null ? '' : (s.instance.entities.get(s.speaker, Name)?.name ?? '');
    const pinned = Object.keys(w.board).length;
    const m = minutes();
    let text = `${name}: "It's ${clockOf(m)} by the tower. ${w.mended.length} of seven troubles mended, folk say, and ${pinned} ${pinned === 1 ? 'note' : 'notes'} on the board."`;
    const stage = quests.objectives(s.player, FIRST_BELL)[0];
    const lead = nextSecret(m);
    if ((stage?.text === 'Read the board' || stage?.text === 'Remember something') && lead !== undefined) text += ` Something to listen for: ${lead}`;
    chat.system(text, [s.player]);
  });
  ctx.onPlayerArrive((_instance, entity) => sendJournal(entity));

  // Talkable objects (the Wakers' Board; the gear bench and the belfry bell in M3).
  followPlaced(ctx, 'calder_object', (instance, p) => {
    const e = instance.entities.create();
    instance.entities.set(e, Unsaved, {});
    instance.entities.set(e, Position, { x: p.entity.x, y: p.entity.y, floor: p.entity.floor ?? 0, facing: 'south' });
    instance.entities.set(e, Sprite, { spriteId: p.props.sprite, animation: p.props.animation });
    instance.entities.set(e, Name, { name: p.props.name });
    instance.entities.set(e, Blocker, { movement: true, sight: false });
    dialogue.attach(e, p.props.dialogue);
    if (p.props.animation === 'bell') bells.add(e);
    return e;
  });
  dialogue.action('witness', (s) => {
    witness(s.player, str(s, 'secret'));
  });

  /** The lines of an overheard scene, for the player listening: other ones once its sorrow is mended. */
  const overhear = (entity: EntityId, id: string) => {
    const s = secret(id);
    if (s === undefined) return;
    const v = s.variants?.[variant(id)];
    const mended = w.mended.includes(s.sorrow) ? (v?.said_mended ?? s.said_mended) : undefined;
    for (const { npc, text } of mended ?? v?.said ?? s.said ?? []) chat.system(`${ctx.use('npc').npc(npc)?.name ?? ''}: "${text}"`, [entity]);
  };

  // Listen areas (R17): seconds inside an active area, per character; 10 witness.
  const listening = new Map<string, number>();
  const listen = (instance: MapInstance, m: number) => {
    if (phaseAt(m) === 'flood') {
      listening.clear();
      return;
    }
    const seen = new Set<string>();
    for (const area of ctx.placed('calder_listen')) {
      if (area.mapId !== config.map) continue;
      const { secret: id, variant: v, width, height } = area.props;
      if (v !== undefined && v !== variant(id)) continue;
      const win = windowOf(id);
      if (win === undefined || m < minutesOf(win.from) || m >= minutesOf(win.to)) continue;
      const x0 = area.entity.x - Math.floor(width / 2);
      const y0 = area.entity.y - Math.floor(height / 2);
      const floor = area.entity.floor ?? 0;
      for (const e of instance.index.inArea(floor, x0, y0, x0 + width - 1, y0 + height - 1)) {
        if (!instance.entities.has(e, PlayerControlled)) continue;
        const pos = instance.entities.get(e, Position);
        if (pos === undefined || pos.floor !== floor) continue;
        const key = `${e}|${area.entity.id}`;
        seen.add(key);
        const n = (listening.get(key) ?? 0) + 1;
        listening.set(key, n);
        if (n !== config.listenSeconds) continue;
        if (flags.get(e, `memory.${short(id)}`) < 2) overhear(e, id);
        witness(e, id);
      }
    }
    for (const key of [...listening.keys()]) if (!seen.has(key)) listening.delete(key);
  };

  // Sorrows: shared progress (R22), mending (R23, R24), moments (R27).
  const sorrows = () => [...ctx.content('calder_sorrow').entries()].map(([id, s]) => ({ ...s, id: short(id) }));
  const sorrowOf = (quest: string) => sorrows().find((s) => s.quest === quest);
  const setToday = (flag: string): boolean => {
    if (w.today.includes(flag)) return false;
    w.today = [...w.today, flag];
    save('today');
    const m = minutes();
    for (const sorrow of sorrows()) {
      if (!sorrow.today.includes(flag)) continue;
      for (const p of ctx.players())
        if (quests.state(p.entity, sorrow.quest) === 'active') quests.progress(p.entity, 'custom', flag);
      for (const o of sorrow.overrides[flag] ?? [])
        schedule.override(o.npc, { stops: o.stops.map((st) => ({ at: st.at === 'now' ? clockOf(m) : st.at, place: st.place })) });
    }
    return true;
  };
  dialogue.action('set_today', (s) => {
    if (phaseAt(minutes()) !== 'flood') setToday(str(s, 'flag'));
  });
  dialogue.condition('sorrow_open', (s) => {
    const sorrow = sorrows().find((x) => x.id === str(s, 'sorrow'));
    if (sorrow === undefined || w.mended.includes(sorrow.id)) return false;
    if (!sorrow.requires.every((r) => w.mended.includes(r))) return false;
    if (flags.get(s.player, `memory.${sorrow.gate}`) < 1) return false;
    return quests.canStart(s.player, sorrow.quest).ok;
  });
  ctx.on(QuestCompleted, (_instance, { entity, quest }) => {
    const sorrow = sorrowOf(quest);
    if (sorrow === undefined) return;
    sendJournal(entity as EntityId);
    if (!mend(sorrow.id)) return;
    play('mended_sting');
    chat.system(`${sorrow.name}: mended. The town feels it, though it could not say how.`, 'all');
    if (w.mended.length === 1) chat.system('Old Sedge is singing, somewhere in town: "One wheel turned. Six to go."', 'all');
  });

  /** A per-character custom objective, from a dialogue choice (S3, side quests). */
  /** An NPC stands within `range` tiles of a place mark (the gear bench while Elias is home; Osric at the well). */
  dialogue.condition('npc_at', (s) => {
    const instance = town();
    const e = schedule.entity(`${NS}:${str(s, 'npc')}`) as EntityId | undefined;
    const at = schedule.place(str(s, 'place'));
    const pos = e === undefined || instance === undefined ? undefined : instance.entities.get(e, Position);
    const range = Number((s.args as Record<string, unknown>).range ?? 2);
    return at !== undefined && pos !== undefined && pos.floor === at.floor && Math.max(Math.abs(pos.x - at.x), Math.abs(pos.y - at.y)) <= range;
  });
  /** At least `min` memories (any level) whose secret starts with `prefix` (Sedge's rhymes). */
  dialogue.condition('memories', (s) => {
    const a = s.args as Record<string, unknown>;
    return Object.keys(flags.all(s.player, `memory.${String(a.prefix ?? '')}`)).length >= Number(a.min ?? 1);
  });
  /** Starting Sedge's Rhymes counts the rhymes already witnessed. */
  dialogue.action('rhymes_catchup', (s) => {
    for (const [flag, level] of Object.entries(flags.all(s.player, 'memory.rhyme_'))) if (level >= 2 && flag !== '') quests.progress(s.player, 'custom', 'rhyme');
  });
  dialogue.action('progress', (s) => {
    if (phaseAt(minutes()) !== 'flood') quests.progress(s.player, 'custom', str(s, 'objective'));
  });

  // Timed story beats (story.md, S2 and S3). Each runs once a loop; the reset forgets them.
  const beatsDone = new Set<string>();
  resetListeners.push(() => beatsDone.clear());
  const once = (id: string, when: boolean, fn: () => void) => {
    if (!when || beatsDone.has(id)) return;
    beatsDone.add(id);
    fn();
  };
  const npcEntity = (npc: string) => schedule.entity(`${NS}:${npc}`) as EntityId | undefined;
  const within = (instance: MapInstance, e: EntityId | undefined, place: string, range: number) => {
    const at = schedule.place(place);
    const pos = e === undefined ? undefined : instance.entities.get(e, Position);
    return at !== undefined && pos !== undefined && pos.floor === at.floor && Math.max(Math.abs(pos.x - at.x), Math.abs(pos.y - at.y)) <= range;
  };
  let lamp: EntityId | null = null;
  /** Things that stand somewhere for part of the day and block nobody: the Hollis cart, Biscuit asleep. */
  const things = new Map<string, EntityId>();
  const stand = (instance: MapInstance, animation: string, name: string, at: { x: number; y: number; floor: number } | undefined, wanted: boolean) => {
    const known = things.get(animation);
    const there = known !== undefined && instance.entities.exists(known);
    if (there === wanted) return;
    if (there) instance.entities.destroy(known);
    things.delete(animation);
    if (!wanted || at === undefined) return;
    const e = instance.entities.create();
    instance.entities.set(e, Unsaved, {});
    instance.entities.set(e, Position, { x: at.x, y: at.y, floor: at.floor, facing: 'south' });
    instance.entities.set(e, Sprite, { spriteId: `${NS}:objects`, animation });
    instance.entities.set(e, Name, { name });
    things.set(animation, e);
  };
  const beats = (instance: MapInstance, m: number) => {
    const s2Open = !w.mended.includes('s2');
    // 11:45: Moll calls the warden to the cellar if any waker holds her favour.
    once('moll_calls', s2Open && m >= minutesOf('11:45') && m < minutesOf('12:00') && ctx.players().some((p) => flags.get(p.entity, 'today.moll_favour') >= 1), () => {
      if (ctx.has('chat')) chat.system('Moll calls down the Pike: "Warden! Cellar, now, the cask is going!"', 'all');
      setToday('osric_called_away');
    });
    // 12:00: unless he was turned, Ned drops the letter off the Old Bridge.
    once('splash', s2Open && m >= minutesOf('12:00') && !w.today.includes('ned_turned'), () => {
      const bridge = schedule.place('bridge_mid');
      if (bridge !== undefined && ctx.has('audio')) ctx.use('audio').play(`${NS}:splash`, { ...bridge, map: config.map });
    });
    // Ned reaches the ferry landing before one with an S2 waker near: the letter is delivered.
    if (w.today.includes('ned_turned') && !w.today.includes('letter_delivered') && m < minutesOf('13:00')) {
      const ned = npcEntity('ned');
      const landing = schedule.place('ferry_landing');
      if (landing !== undefined && within(instance, ned, 'ferry_landing', 1)) {
        const near = ctx.players().some((p) => {
          if (quests.state(p.entity, `${NS}:s2_couriers_letter`) !== 'active') return false;
          const pos = instance.entities.get(p.entity, Position);
          return pos !== undefined && pos.floor === landing.floor && Math.max(Math.abs(pos.x - landing.x), Math.abs(pos.y - landing.y)) <= 5;
        });
        if (near) setToday('letter_delivered');
      }
    }
    // S2 mended: Gideon brings the county's news to the square at 13:45.
    once('gideon_news', !s2Open && m >= minutesOf('13:45') && m < minutesOf('14:30'), () => {
      const gideon = npcEntity('gideon');
      if (gideon !== undefined && ctx.has('chat')) chat.say(instance, gideon, 'local', "The county has the warden's weir in hand, they say!");
    });
    // S4: the twins reach the square well with an S4 waker near: reconciled.
    if (w.today.includes('twins_met') && !w.today.includes('twins_reconciled')) {
      const well = schedule.place('square_well');
      if (well !== undefined && within(instance, npcEntity('bram'), 'square_well', 2) && within(instance, npcEntity('bess'), 'square_well', 2)) {
        const near = ctx.players().some((p) => {
          if (quests.state(p.entity, `${NS}:s4_twins_quarrel`) !== 'active') return false;
          const pos = instance.entities.get(p.entity, Position);
          return pos !== undefined && pos.floor === well.floor && Math.max(Math.abs(pos.x - well.x), Math.abs(pos.y - well.y)) <= 6;
        });
        if (near) setToday('twins_reconciled');
      }
    }
    // S5: the crowd gathers at the well to hear the warden.
    once('crowd_gathers', w.today.includes('osric_confessed'), () => {
      const npc = ctx.use('npc');
      const crowd = npc.list(instance).filter((e) => npc.npcOf(e) === `${NS}:crowd_market`);
      for (const e of crowd) schedule.walkTo(e, 'square_well');
      const first = crowd[0];
      if (first !== undefined && ctx.has('chat')) chat.say(instance, first, 'local', 'The warden spent the weir money? And it weeps tonight?');
    });
    // S6: Pip rings the bell.
    once('pip_rings', w.today.includes('pip_rang'), () => toll());
    // S4 mended: the Hollis cart waits at the bridge from half past six.
    stand(instance, 'cart', 'The Hollis cart', schedule.place('bridge_cart'), w.mended.includes('s4') && m >= minutesOf('18:30'));
    // Biscuit sleeps in the chapel loft from two to three (side_lost_cat), in the corner beside the mark.
    const loft = schedule.place('chapel_loft');
    const nap = secret('cat_in_loft');
    stand(instance, 'cat', 'Biscuit', loft && { ...loft, x: loft.x + 1, y: loft.y - 1 }, nap !== undefined && m >= minutesOf(nap.from) && m < minutesOf(nap.to));
    // Maren's lamp: lit at six in her window, or at the hill gate once S3 is mended.
    const lit = m >= minutesOf('18:00');
    const where = schedule.place(w.mended.includes('s3') ? 'hill_gate' : 'tully_window');
    if (!lit || where === undefined) {
      if (lamp !== null && instance.entities.exists(lamp)) instance.entities.destroy(lamp);
      lamp = null;
    } else if (lamp === null || !instance.entities.exists(lamp)) {
      lamp = instance.entities.create();
      instance.entities.set(lamp, Unsaved, {});
      instance.entities.set(lamp, Position, { x: where.x, y: where.y, floor: where.floor, facing: 'south' });
      lighting.setLight(lamp, { radius: 5, color: '#ffc850', intensity: 1, flicker: 0.3 });
    } else {
      const pos = instance.entities.get(lamp, Position);
      if (pos !== undefined && (pos.x !== where.x || pos.y !== where.y)) instance.entities.set(lamp, Position, { ...pos, x: where.x, y: where.y, floor: where.floor });
    }
  };

  /** Moments (R27): each mark needs, within a tile, a different character at the moment's stage (or its NPC). */
  const ready = new Map<string, Set<EntityId>>();
  dialogue.action('moment_ready', (s) => {
    const id = str(s, 'moment');
    ready.set(id, new Set([...(ready.get(id) ?? []), s.player]));
  });
  const atStage = (entity: EntityId, quest: string, advances: string) => {
    if (quests.state(entity, quest) !== 'active') return false;
    const def = quests.quest(quest);
    const want = def?.stages.flatMap((st) => st.objectives).find((o) => 'custom' in o && o.custom === advances);
    if (want === undefined) return false;
    return quests.objectives(entity, quest).some((o) => o.text === want.text && !o.done);
  };
  /** Glowing mark tiles (M3 risk): a pale light on each mark of a two-player moment while its window is open. */
  const markLights = new Map<string, EntityId>();
  const glowMarks = (instance: MapInstance, m: number) => {
    const want = new Set<string>();
    for (const [fullId, mo] of ctx.content('calder_moment')) {
      const id = short(fullId);
      if (mo.players < 2 || w.moments_done.includes(id) || m < minutesOf(mo.from) || m >= minutesOf(mo.to)) continue;
      for (const mark of mo.marks) want.add(mark.place);
    }
    for (const [place, e] of markLights)
      if (!want.has(place)) {
        if (instance.entities.exists(e)) instance.entities.destroy(e);
        markLights.delete(place);
      }
    for (const place of want) {
      const known = markLights.get(place);
      if (known !== undefined && instance.entities.exists(known)) continue;
      const at = schedule.place(place);
      if (at === undefined) continue;
      const e = instance.entities.create();
      instance.entities.set(e, Unsaved, {});
      instance.entities.set(e, Position, { x: at.x, y: at.y, floor: at.floor, facing: 'south' });
      lighting.setLight(e, { radius: 2, color: MARK_LIGHT, intensity: 0.8, flicker: 0.15 });
      markLights.set(place, e);
    }
  };
  const moments = (instance: MapInstance, m: number) => {
    glowMarks(instance, m);
    for (const [fullId, mo] of ctx.content('calder_moment')) {
      const id = short(fullId);
      if (w.moments_done.includes(id) || m < minutesOf(mo.from) || m >= minutesOf(mo.to)) continue;
      // Who could hold each mark: players at the stage (and ready), or its asked helper (R27, R30).
      const options = mo.marks.map((mark) => {
        const at = schedule.place(mark.place);
        if (at === undefined) return [];
        const near = instance.index.inArea(at.floor, at.x - 1, at.y - 1, at.x + 1, at.y + 1);
        if (mark.npc !== undefined) {
          const npcE = schedule.entity(mark.npc);
          if (npcE === undefined || !near.includes(npcE)) return [];
        }
        const out: (EntityId | 'helper')[] = near.filter(
          (e) =>
            instance.entities.has(e, PlayerControlled) &&
            atStage(e, mo.quest, mo.advances) &&
            (!mark.ready || (ready.get(id)?.has(e) ?? false)),
        );
        const helper = helperOf(mark.place);
        const helperE = helper === undefined ? undefined : schedule.entity(`${NS}:${helper}`);
        if (!mark.playerOnly && mo.helpers > 0 && helperE !== undefined && near.includes(helperE)) out.push('helper');
        return out;
      });
      // A small search: every mark held by a different player or a helper, helpers within their limit.
      const used = new Set<EntityId>();
      const fits = (i: number, players: number, helpers: number): boolean => {
        if (i === options.length) return players >= mo.players;
        for (const o of options[i] ?? []) {
          if (o === 'helper') {
            if (helpers < mo.helpers && fits(i + 1, players, helpers + 1)) return true;
          } else if (!used.has(o)) {
            used.add(o);
            const ok = fits(i + 1, players + 1, helpers);
            used.delete(o);
            if (ok) return true;
          }
        }
        return false;
      };
      if (!fits(0, 0, 0)) continue;
      w.moments_done = [...w.moments_done, id];
      save('moments_done');
      setToday(mo.advances);
      // A quest that is not a sorrow's (the finale) gets the progress here; sorrows get it from setToday (R22).
      if (sorrowOf(mo.quest) === undefined)
        for (const p of ctx.players()) if (atStage(p.entity, mo.quest, mo.advances)) quests.progress(p.entity, 'custom', mo.advances);
    }
  };

  // first_bell stage 3: stand in the square after seven, before the flood.
  const watchDusk = (instance: MapInstance) => {
    const square = schedule.place('square');
    if (square === undefined) return;
    for (const e of instance.index.inArea(square.floor, square.x - 6, square.y - 4, square.x + 6, square.y + 8))
      if (instance.entities.has(e, PlayerControlled)) quests.progress(e, 'custom', 'dusk_watched');
  };

  // The finale's end (R31): standing firm, the ending scene, the seal; and the next Cycle (R34).
  /** Where the next player arrives in the mere: every other tile below the bench, so a standing crowd shuts nobody in. */
  const arrivals = Array.from({ length: 44 }, (_, i) => ({ dx: (i % 11) - 5, dy: Math.floor(i / 11) }))
    .filter(({ dx, dy }) => (dx + dy) % 2 === 0)
    .sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy));
  let arrived = 0;
  const mereArrival = () => {
    const { dx, dy } = arrivals[arrived++ % arrivals.length]!;
    return { map: config.mereMap as MapId, x: config.mereSpawn.x + dx, y: config.mereSpawn.y + dy, floor: 0 };
  };
  let stoodChecked = false;
  let lastRun = -1;
  let endingAt: number | null = null;
  const finaleMarks = () => ctx.content('calder_moment').get(`${NS}:m_last_bell`)?.marks.map((k) => k.place) ?? [];
  const near = (instance: MapInstance, e: EntityId, place: string, range: number) => {
    const at = schedule.place(place);
    const pos = instance.entities.get(e, Position);
    return at !== undefined && pos !== undefined && pos.floor === at.floor && Math.max(Math.abs(pos.x - at.x), Math.abs(pos.y - at.y)) <= range;
  };
  const finaleWakers = () => ctx.players().filter((p) => ['active', 'ready'].includes(quests.state(p.entity, FINALE()))).map((p) => p.entity);
  /** Stage 3 at the flood hour: on Rookery Hill or at a finale mark. True if anyone's finale is now complete. */
  const standFirm = (instance: MapInstance) => {
    let done = false;
    // Who is on it now: a finale finished in an earlier Cycle still reads as done.
    const onFinale = finaleWakers();
    for (const p of ctx.players()) {
      if (!atStage(p.entity, FINALE(), 'stood_firm')) continue;
      if (near(instance, p.entity, config.hillPlace, config.hillRange) || finaleMarks().some((place) => near(instance, p.entity, place, 1)))
        quests.progress(p.entity, 'custom', 'stood_firm');
      if (quests.state(p.entity, FINALE()) === 'done') done = true;
    }
    if (done) {
      endingAt = 0;
      finalists = onFinale;
    }
    return done;
  };
  let finalists: EntityId[] = [];
  const torches: EntityId[] = [];
  /** The ending scene (story.md, Act 5), one step a real second: see design.md, The ending. */
  const endingSecond = (instance: MapInstance) => {
    const t = endingAt ?? 0;
    endingAt = t + 1;
    const ending = [...ctx.content('calder_ending').values()][0];
    const lines = (ending?.lines ?? []).filter((l) => w.warned.includes(short(l.npc)) && npcEntity(short(l.npc)) !== undefined);
    const linesFrom = 10;
    const fadeAt = linesFrom + lines.length * 3 + 2;
    if (t === 0) {
      for (const at of config.hillTorches) {
        const e = instance.entities.create();
        instance.entities.set(e, Unsaved, {});
        instance.entities.set(e, Position, { x: at.x, y: at.y, floor: 0, facing: 'south' });
        lighting.setLight(e, { radius: 4, color: '#ffb060', intensity: 1, flicker: 0.15 });
        torches.push(e);
      }
      toll();
      play('music_ending');
      chat.system('The bell rings out over Calder. In the belfry, Elias rings, and rings.', 'all');
    }
    if (t === 3 || t === 6 || t === 9) {
      if (t === 3) play('flood_roar');
      layWave(instance, t / 3);
      toll();
    }
    const i = (t - linesFrom) / 3;
    if (t >= linesFrom && Number.isInteger(i) && i < lines.length) {
      const l = lines[i];
      const e = l === undefined ? undefined : npcEntity(short(l.npc));
      if (l !== undefined && e !== undefined) chat.say(instance, e, 'local', l.line);
    }
    if (t === fadeAt) ctx.notify(Fade, { to: 'white' }, 'all');
    if (t === fadeAt + 3) finishEnding(instance);
  };
  const finishEnding = (instance: MapInstance) => {
    endingAt = null;
    for (const e of torches) if (instance.entities.exists(e)) instance.entities.destroy(e);
    torches.length = 0;
    for (const e of finalists) {
      flags.set(e, 'deed.last_bell', Math.max(1, flags.get(e, 'deed.last_bell')));
      flags.set(e, 'title.last_bell', 1);
      flags.set(e, 'cycle.endings', flags.get(e, 'cycle.endings') + 1);
    }
    finalists = [];
    w.sealed = true;
    w.ended_at = 0;
    save('sealed', 'ended_at');
    for (const p of ctx.players()) {
      dialogue.close(p.entity);
      const from = ctx.world.instanceOf(p.entity);
      from?.requestTransfer(p.entity, mereArrival());
      const epilogue = `${NS}:${config.epilogueQuest}`;
      if (quests.state(p.entity, epilogue) === 'none') quests.start(p.entity, epilogue);
      sendJournal(p.entity);
    }
    lighting.setTime(config.dayStart);
    broadcast();
    refreshBoard();
    chat.system('Morning. A different morning.', 'all');
    afterFade = 2;
  };
  let afterFade = 0;
  /** Real seconds until the next Cycle starts on its own, while sealed. */
  const cycleIn = () => Math.max(0, Math.ceil(config.newCycleAfterMs / 1000) - (w.ended_at ?? 0));
  /** While sealed: the fade lifts, and after `newCycleAfterMs` the next Cycle starts (R34). */
  const sealedSecond = () => {
    if (afterFade > 0 && --afterFade === 0) ctx.notify(Fade, { to: 'clear' }, 'all');
    syncJournals(); // the Keeper's title is earned here
    w.ended_at = (w.ended_at ?? 0) + 1;
    if (w.ended_at % 60 === 0) save('ended_at');
    if (config.newCycleAfterMs > 0 && w.ended_at * 1000 >= config.newCycleAfterMs) newCycle();
  };
  dialogue.condition('stones_heard', (s) =>
    quests.objectives(s.player, `${NS}:${config.epilogueQuest}`).some((o) => o.text === 'Sit with Elias and Wren' && !o.done),
  );

  // Players walk through one another (R41), so nobody standing still in a doorway shuts anyone in. Set at every
  // login: the engine makes each character a blocker as it enters. Townsfolk still block the way.
  ctx.onPlayerEnter((instance, entity) => instance.entities.set(entity, Blocker, { movement: false, sight: false }));

  // Login (R6, R7): a character that missed a reset, or a new one, wakes in a bed at the current hour.
  ctx.onPlayerEnter((instance, entity) => {
    const name = ctx.players().find((p) => p.entity === entity)?.name ?? String(entity);
    // After an ending (R31) the town is sealed: everyone arrives in the mere.
    if (w.sealed) {
      if (instance.mapId === config.map) instance.requestTransfer(entity, mereArrival());
      return;
    }
    const seen = flags.get(entity, 'cycle.seen');
    if (flags.get(entity, 'loop.last') !== w.loop || seen !== w.cycle) resetCharacter(instance, entity, name, w.loop);
    if (seen !== 0 && seen !== w.cycle) chat.system(newCycleLine(), [entity]);
  });

  // Nobody makes small talk in the flood or the ending.
  schedule.setQuiet(() => w.sealed || endingAt !== null || phaseAt(minutes()) !== 'day');

  // The clock watcher: once a real second, on the town's shared instance (R1, R9).
  let lastHour = Math.floor(minutes() / 60);
  let lastPhase: Phase = phaseAt(minutes());
  ctx.system({
    id: 'loop:clock',
    every: ctx.world.ticksFor(1000),
    run: (instance) => {
      if (instance.instanceKey !== 'shared' || (instance.mapId !== config.map && instance.mapId !== config.mereMap)) return;
      // While sealed: once a real second for the world, whichever of the two maps is running.
      if (w.sealed) {
        if (ctx.world.tick !== lastRun) sealedSecond();
        lastRun = ctx.world.tick;
        return;
      }
      if (instance.mapId !== config.map) return;
      if (swinging > 0 && --swinging === 0) swing(instance, 'bell');
      const m = minutes();
      if (endingAt !== null) {
        endingSecond(instance);
        return;
      }
      // The flood hour: the finale's last stage, and on a complete finale the ending instead of the flood (R31).
      if (!stoodChecked && m >= floodStart() && m < floodEnd()) {
        stoodChecked = true;
        if (standFirm(instance)) {
          endingSecond(instance);
          return;
        }
      }
      // Past the end of the flood (or before dawn, after a long stop): the reset.
      if (m >= floodEnd() || m < dayStart) {
        reset();
        return;
      }
      const hour = Math.floor(m / 60);
      if (hour !== lastHour) {
        lastHour = hour;
        ctx.notify(HourStruck, { hour }, 'all');
        // The hour bell (R39): a toll at six; then a clunk from the jammed bell until S6 is mended.
        const tower = schedule.place('belfry');
        if (hour === minutesOf(config.dayStart) / 60 || w.mended.includes('s6')) toll();
        else if (tower !== undefined && ctx.has('audio')) ctx.use('audio').play(`${NS}:bell_clunk`, { ...tower, floor: 0, map: config.map });
        // The warning chime at seven (R38).
        if (hour === 19) play('warning_chime');
        for (const fn of hourListeners) fn(hour);
      }
      changePlaces(instance, m);
      const phase = phaseAt(m);
      if (phase === 'flood') flood(instance, m);
      listen(instance, m);
      if (phase === 'day') moments(instance, m);
      if (phase === 'day' && m >= 19 * 60) watchDusk(instance);
      beats(instance, m);
      syncJournals();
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
    refreshBoard();
    return true;
  };
  const unmend = (sorrow: string) => {
    if (!w.mended.includes(sorrow)) return false;
    w.mended = w.mended.filter((s) => s !== sorrow);
    save('mended');
    broadcast();
    refreshBoard();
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

  // Warnings (R29): fifteen townsfolk can be told to go up Rookery Hill; before seven, once S5 is mended.
  const FINALE = () => `${NS}:${config.finaleQuest}`;
  const warnBy = () => (w.mended.includes(config.earlyWarnSorrow) ? config.warnHourEarly : config.warnHour);
  const warn = (npc: string, by: EntityId | null) => {
    if (w.warned.includes(npc) || !w.mended.includes(config.warnSorrow) || phaseAt(minutes()) === 'flood') return false;
    if (minutes() >= minutesOf(config.warnBefore)) return false;
    w.warned = [...w.warned, npc];
    save('warned');
    // An asked helper is counted, but goes to their mark instead of the hill.
    if (!helperNpcs().includes(npc)) schedule.override(`${NS}:${npc}`, { stops: [{ at: warnBy(), place: config.hillPlace }] });
    for (const p of ctx.players()) if (quests.state(p.entity, FINALE()) === 'active') quests.progress(p.entity, 'custom', 'warned');
    refreshBoard();
    if (by !== null) chat.system(`${w.warned.length} of ${config.warnable} warned.`, [by]);
    return true;
  };
  dialogue.action('warn', (s) => {
    warn(str(s, 'npc'), s.player);
  });
  const ROUTINE = 'routine';
  const twinsOf = (npc: string) => (npc === 'bram' || npc === 'bess' ? ['bram', 'bess'] : [npc]);
  const helperNpcs = () => Object.values(w.helpers).flatMap(twinsOf);
  // Helpers (R30): Hal, the twins and Maren, once their sorrow is mended, hold a finale mark if asked before 18:00.
  const helperOf = (place: string) => w.helpers[place];
  dialogue.condition('helper_free', (s) => helperOf(str(s, 'place')) === undefined);
  const askHelper = (npc: string, place: string) => {
    if (helperOf(place) !== undefined || minutes() >= minutesOf(config.helpersBefore) || phaseAt(minutes()) === 'flood') return false;
    const sorrow = sorrows().find((x) => x.helper?.place === place);
    if (sorrow === undefined || !w.mended.includes(sorrow.id)) return false;
    w.helpers = { ...w.helpers, [place]: npc };
    save('helpers');
    // The twins go together; the one asked is the one who counts.
    // Already warned, they keep to their routine instead of the hill until they go to the mark.
    for (const t of twinsOf(npc))
      schedule.override(`${NS}:${t}`, {
        stops: [
          ...(w.warned.includes(t) && minutesOf(warnBy()) < minutesOf(config.helpersGo) ? [{ at: warnBy(), place: ROUTINE }] : []),
          { at: config.helpersGo, place },
        ],
      });
    return true;
  };
  dialogue.action('ask_helper', (s) => {
    askHelper(str(s, 'npc'), str(s, 'place'));
  });
  /** Starting the finale counts the townsfolk warned so far today. */
  dialogue.action('warned_catchup', (s) => {
    for (let i = 0; i < w.warned.length; i++) quests.progress(s.player, 'custom', 'warned');
  });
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
      output: `Cycle ${w.cycle}, loop ${w.loop}, ${clockOf(minutes())} (${phaseAt(minutes())}), flood ${floodHour()}, mended [${w.mended.join(', ')}], warned ${w.warned.length}${w.sealed ? `, sealed; new Cycle in ${cycleIn()} s` : ''}.`,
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

  // Titles in chat: a player's best title follows their line (story.md, Sedge's Rhymes; the ending).
  const TITLE_NAMES: [string, string][] = [
    ['title.keeper', 'Keeper of Calder'],
    ['title.last_bell', 'Ringer of the Last Bell'],
    ['title.rhyme_keeper', 'Rhyme-Keeper'],
  ];
  chat.filter((text, sender) => {
    if (!ctx.players().some((p) => p.entity === sender)) return text;
    const best = TITLE_NAMES.find(([flag]) => flags.get(sender, flag) >= 1);
    return best === undefined ? text : `${text} (${best[1]})`;
  });

  // Plans (R35): one per player, 120 characters, replaced by a new one; the reset clears them.
  // The chat module's own filter, which its API does not expose for other text (engine issue filed).
  const blocked = chat.config.blockedWords.length === 0 ? null : new RegExp(`\\b(${chat.config.blockedWords.map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi');
  const starBlocked = (text: string) => (blocked === null ? text : text.replace(blocked, (x) => '*'.repeat(x.length)));
  ctx.command({
    name: 'loop:plan',
    aliases: ['plan'],
    role: 'player',
    usage: '<text...>',
    description: "Posts your plan for this loop on the Wakers' Board (120 characters).",
    run: (args, actor) => {
      const text = args.join(' ').trim();
      if (text === '') return { ok: false, output: 'Usage: /plan <what you mean to do this loop>' };
      if (text.length > 120) return { ok: false, output: `A plan is at most 120 characters (that one is ${text.length}).` };
      // Plans are chat (#67): a muted player cannot post one, and blocked words are starred as in chat.
      if (chat.muted(actor.name) > 0) return { ok: false, output: 'You are muted and cannot post a plan.' };
      w.plans = { ...w.plans, [actor.name]: starBlocked(text) };
      save('plans');
      refreshBoard();
      chat.system(`${actor.name} plans: ${w.plans[actor.name]}`, 'all');
      return { ok: true, output: 'Your plan is on the board.' };
    },
  });
  ctx.command({
    name: 'loop:guide',
    aliases: ['guide'],
    role: 'player',
    usage: '',
    description: 'How to play, in short (press H for the whole guide).',
    run: () => ({
      ok: true,
      output: [
        'Every loop runs from 06:00 to the flood at 20:00; then everyone wakes at six again. You keep your memories; the town forgets.',
        'Overhear and ask about secrets, use them to mend the seven sorrows; a mended sorrow stays mended for the Cycle.',
        "Keys: E talk, J journal (T turns the page), B the Wakers' Board (near it), H the guide, Enter chat, / commands.",
        'Commands: /plan <text> posts your plan on the board; /hour tells the time and the flood hour.',
      ].join('\n'),
    }),
  });
  ctx.command({
    name: 'loop:hour',
    aliases: ['hour'],
    role: 'player',
    usage: '',
    description: 'Tells the time, the loop and when the flood comes.',
    run: () => ({ ok: true, output: `It is ${clockOf(minutes())}, loop ${w.loop}. The flood comes at ${floodHour()}.` }),
  });

  // Admin commands for the finale (testing and support).
  ctx.command({
    name: 'loop:warn',
    role: 'admin',
    usage: '<npc...>',
    description: 'Warns townsfolk up Rookery Hill, as a player would (R29).',
    run: (names) => {
      const done = names.filter((n) => warn(n, null));
      return { ok: done.length > 0, output: `Warned ${done.join(', ') || 'nobody'}: ${w.warned.length} of ${config.warnable}.` };
    },
  });
  ctx.command({
    name: 'loop:helper',
    role: 'admin',
    usage: '<npc> <place>',
    description: 'Asks a finale helper to hold a mark (R30).',
    run: ([npc, place]) =>
      npc !== undefined && place !== undefined && askHelper(npc, place)
        ? { ok: true, output: `${npc} will hold ${place} at ${config.helpersGo}.` }
        : { ok: false, output: 'Usage: loop:helper <hal|bram|bess|maren> <sluice_wheel|bridge_mid|hill_gate>, before 18:00, their sorrow mended.' },
  });
  ctx.command({
    name: 'loop:ending',
    role: 'admin',
    usage: '',
    description: 'Plays the ending now (R31) and seals the town, as a completed finale would.',
    run: () => {
      const instance = town();
      if (instance === undefined || w.sealed || endingAt !== null) return { ok: false, output: 'The town is sealed or the ending is already playing.' };
      endingAt = 0;
      finalists = finaleWakers();
      return { ok: true, output: 'The ending begins.' };
    },
  });

  /** Starts a new Cycle (R34, the world part): new seed and variants, Cycle state cleared, then the reset. */
  const newCycle = (seed?: number) => {
    w.cycle += 1;
    w.seed = seed ?? ctx.world.rng.nextUint32();
    w.variants = rollVariants(w.seed);
    w.mended = [];
    w.board = {};
    w.sealed = false;
    w.ended_at = null;
    w.loop = 0;
    save('cycle', 'seed', 'variants', 'mended', 'board', 'sealed', 'ended_at', 'loop');
    const instance = town();
    if (instance !== undefined) drain(instance);
    reset();
  };
  ctx.command({
    name: 'loop:cycle',
    role: 'admin',
    usage: 'new [seed] | after <seconds>',
    description: 'Starts a new Cycle now (a random seed or the one given), or, after an ending, in so many real seconds.',
    run: ([verb, seed]) => {
      if (verb === 'after') {
        if (!w.sealed || seed === undefined || !/^\d+$/.test(seed)) return { ok: false, output: 'Usage, after an ending: loop:cycle after <seconds>' };
        w.ended_at = Math.max(0, Math.ceil(config.newCycleAfterMs / 1000) - Number(seed));
        save('ended_at');
        return { ok: true, output: `A new Cycle starts in ${seed} seconds.` };
      }
      if (verb !== 'new' || (seed !== undefined && !/^\d+$/.test(seed))) return { ok: false, output: 'Usage: loop:cycle new [seed]' };
      newCycle(seed === undefined ? undefined : Number(seed) >>> 0);
      return { ok: true, output: `Cycle ${w.cycle} (seed ${w.seed}): ${Object.entries(w.variants).map(([k, v]) => `${k}=${v}`).join(', ')}.` };
    },
  });

  return {
    config,
    seed: () => w.seed,
    newCycle,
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
    memory: (entity, id) => flags.get(entity, `memory.${short(id)}`),
    witness,
    hear,
    board: () => w.board,
    variant,
    setToday,
    today: () => w.today,
    warn: (npc) => warn(npc, null),
    warned: () => w.warned,
    askHelper,
    sealed: () => w.sealed,
    cycleIn,
    ending: () => endingAt !== null,
    onReset: (fn) => resetListeners.push(fn),
    onHour: (fn) => hourListeners.push(fn),
  };
});
