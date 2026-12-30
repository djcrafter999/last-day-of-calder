import { z } from '@flagstone-engine/schema';
import type { EntityId } from '@flagstone-engine/schema';
import { defineEvent, defineIntent, defineModule } from '@flagstone-engine/sim';

/** A time of day, `HH:MM`. */
export const Clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM, e.g. 07:30.');

/** Minutes since midnight of an `HH:MM` text. */
export const minutesOf = (text: string): number => {
  const [h = 0, m = 0] = text.split(':').map(Number);
  return h * 60 + m;
};

/** `HH:MM` of minutes since midnight (wrapping at 24 hours). */
export const clockOf = (minutes: number): string => {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** The module's config, given next to it in flagstone.config.ts: [loop, { ... }]. */
export const LoopConfigSchema = z.strictObject({
  map: z.string().default('last-day-of-calder:calder').describe('The town map the loop runs on.'),
  dayStart: Clock.default('06:00').describe('Every loop starts at this time (R1).'),
  floodHour: Clock.default('20:00').describe('The flood hour (R2).'),
  floodHourMended: Clock.default('20:30').describe('The flood hour once S1 is mended (R2).'),
  floodSorrow: z.string().default('s1').describe('The sorrow whose mending delays the flood.'),
  floodMinutes: z.number().int().min(1).default(30).describe('Game minutes the flood phase lasts (R3).'),
  waveMinutes: z.array(z.number().int().min(0)).default([0, 10, 20]).describe('Game minutes after the flood hour each wave rises (R3).'),
  listenSeconds: z.number().int().min(1).default(10).describe('Real seconds in a listen area that witness a secret (R17).'),
  warnSorrow: z.string().default('s5').describe('The sorrow that unlocks warnings (R24, R29).'),
  earlyWarnSorrow: z.string().default('s6').describe('The sorrow that sends the warned up early (R24).'),
  warnBefore: Clock.default('19:00').describe('Warnings count until this time (R29).'),
  warnHour: Clock.default('19:00').describe('When a warned townsperson starts up the hill (R29).'),
  warnHourEarly: Clock.default('18:45').describe('The same, once the early-warn sorrow is mended.'),
  warnable: z.number().int().min(1).default(15).describe('How many townsfolk can be warned (shown with the count).'),
  hillPlace: z.string().default('rookery_hill').describe('Where the warned go.'),
  helpersBefore: Clock.default('18:00').describe('Helpers must be asked before this time (R30).'),
  helpersGo: Clock.default('19:15').describe('When asked helpers walk to their marks (R30).'),
  hillRange: z.number().int().min(0).default(8).describe('Tiles from the hill mark that count as on Rookery Hill (R31 stage 3).'),
  hillTorches: z.array(z.strictObject({ x: z.number().int(), y: z.number().int() })).default([]).describe('Where the ending lights the hill torches.'),
  mereMap: z.string().default('last-day-of-calder:calder_mere').describe('Where the ending sends everyone (R31).'),
  mereSpawn: z.strictObject({ x: z.number().int(), y: z.number().int() }).default({ x: 32, y: 31 }).describe('Where players arrive in the mere: here, and on every other tile around and below it.'),
  epilogueQuest: z.string().default('second_morning').describe('The epilogue quest (short ID).'),
  rhymesQuest: z.string().default('side_sedges_rhymes').describe('Cleared by a new Cycle (R34).'),
  finaleQuest: z.string().default('the_last_bell').describe('The finale quest (short ID).'),
  newCycleAfterMs: z.number().int().min(0).default(48 * 3_600_000).describe('Real ms after an ending before a new Cycle starts (R34); 0 never.'),
});
export type LoopConfig = z.output<typeof LoopConfigSchema>;

/** A time window, `from` inclusive, `to` exclusive. */
const Window = { from: Clock, to: Clock };

/** What an overheard scene's people say, in order, to the player who listens. */
const Said = z.array(z.strictObject({ npc: z.string().describe('The NPC content ID.'), text: z.string().min(1) }));

/** `calder_secret`: something that happens at a place and an hour (content.md, Secrets). */
export const SecretSchema = z.strictObject({
  sorrow: z.string().describe('The sorrow it belongs to (s1-s7), or first, side, rhymes.'),
  kind: z.enum(['over', 'spoken']).describe('Overheard in a listen area, or spoken in a dialogue choice.'),
  place: z.string().optional().describe('The place mark or speaker, for the board.'),
  ...Window,
  variants: z
    .record(z.enum(['A', 'B']), z.strictObject({ place: z.string().optional(), ...Window, said: Said.optional(), said_mended: Said.optional() }))
    .optional()
    .describe('Per-variant place, window and, where they differ, lines (R33); the Cycle seed picks one.'),
  board: z.string().describe('What the board and journal say about it.'),
  remember: z.string().describe('The system line on a new memory: "You will remember this: ...".'),
  said: Said.optional().describe('Overheard only: the lines the witness hears, just before the memory.'),
  said_mended: Said.optional().describe('The lines instead of `said` once the sorrow is mended: the same secret, looked back on.'),
  sets: z.string().optional().describe('A flag the witness also gets (e.g. today.saw_breach).'),
});
export type Secret = z.output<typeof SecretSchema>;

/** `calder_sorrow`: one of the seven sorrows (content.md, Sorrows). */
export const SorrowSchema = z.strictObject({
  name: z.string(),
  quest: z.string().describe('The sorrow quest; a loop quest (R8).'),
  gate: z.string().describe('The gating secret (R21).'),
  requires: z.array(z.string()).default([]).describe('Sorrows that must be mended first (R26).'),
  today: z.array(z.string()).default([]).describe('World today flags its stages use.'),
  helper: z.strictObject({ npc: z.string(), place: z.string() }).optional().describe('Finale helper once mended (R30).'),
  overrides: z
    .record(
      z.string(),
      z.array(z.strictObject({ npc: z.string(), stops: z.array(z.strictObject({ at: z.string(), place: z.string().nullable() })) })),
    )
    .default({})
    .describe('World today flag -> today overrides it gives (R15); `at: "now"` is the moment the flag is set.'),
});
export type Sorrow = z.output<typeof SorrowSchema>;

/** `calder_loop_quest`: a quest the reset abandons (R8): sorrows, the finale and short side quests. */
export const LoopQuestSchema = z.strictObject({
  quest: z.string(),
  loop_quest: z.literal(true).default(true),
});

/** `calder_moment`: a place-and-time convergence (content.md, Moments; R27). */
export const MomentSchema = z.strictObject({
  ...Window,
  quest: z.string().describe('The quest whose stage the moment completes.'),
  advances: z.string().describe('The custom objective it advances.'),
  marks: z
    .array(
      z.strictObject({
        place: z.string(),
        playerOnly: z.boolean().default(false),
        npc: z.string().optional(),
        ready: z.boolean().default(false).describe('The player at this mark must first pick the moment choice (action moment_ready).'),
      }),
    )
    .min(1),
  helpers: z.number().int().min(0).default(0).describe('How many marks helpers may hold.'),
  players: z.number().int().min(1).default(1).describe('Different players needed.'),
});
export type Moment = z.output<typeof MomentSchema>;

/** `calder_ending`: the last lines of the ending scene, in the order they are spoken (R31). */
export const EndingSchema = z.strictObject({
  lines: z
    .array(z.strictObject({ npc: z.string(), line: z.string().max(80) }))
    .min(1)
    .describe('One per warnable townsperson, in speaking order; each under 80 characters.'),
});
export type Ending = z.output<typeof EndingSchema>;

/** Placed `calder_listen`: the area of an overheard secret. */
export const ListenProps = z.strictObject({
  secret: z.string(),
  variant: z.enum(['A', 'B']).optional(),
  width: z.number().int().min(1).default(3),
  height: z.number().int().min(1).default(3),
});

/** Placed `calder_flood`: a rectangle of water laid in one wave. */
export const FloodProps = z.strictObject({
  wave: z.number().int().min(1).max(3),
  width: z.number().int().min(1),
  height: z.number().int().min(1),
  tile: z.number().int().min(1).describe('Global tile ID of the water tile to lay.'),
  layer: z.string().default('ground'),
});

/** Placed `calder_change`: a rectangle of the map that looks different for part of the day (the weir). It changes nobody's way. */
export const ChangeProps = z.strictObject({
  from: Clock,
  to: Clock.optional().describe('When the map looks as before again; without it, at the reset.'),
  width: z.number().int().min(1).default(1),
  height: z.number().int().min(1).default(1),
  tile: z.number().int().min(1).describe('Global tile ID shown meanwhile.'),
  layer: z.string().default('ground'),
  secret: z.string().optional().describe('With `variant`: only in a Cycle where this secret has that variant (R33).'),
  variant: z.enum(['A', 'B']).optional(),
  sound: z.string().optional().describe('A sound (short ID) as it changes, for players within `range` tiles.'),
  range: z.number().int().min(0).default(24),
});

/** Placed `calder_object`: a talkable thing (the Wakers' Board, the gear bench, the belfry bell). */
export const ObjectProps = z.strictObject({
  object: z.string(),
  dialogue: z.string(),
  sprite: z.string(),
  animation: z.string().default('idle'),
  name: z.string(),
});

export type Phase = 'day' | 'flood';

/** The loop's public state, sent to clients for the HUD and journal. */
export const LoopStateSchema = z.strictObject({
  cycle: z.number().int(),
  loop: z.number().int(),
  floodHour: Clock,
  phase: z.enum(['day', 'flood']),
  mended: z.array(z.string()),
});
export type LoopState = z.output<typeof LoopStateSchema>;

/** Sent to everyone when the loop state changes (and to a player on arrival). */
export const StateChanged = defineEvent({ name: 'loop:state', schema: LoopStateSchema, broadcast: false });

/** A game hour began (sent to everyone). */
export const HourStruck = defineEvent({
  name: 'loop:hour',
  schema: z.strictObject({ hour: z.number().int().min(0).max(23) }),
  broadcast: false,
});

/** A new or upgraded memory, sent to its holder (R20): the journal adds a line. */
export const MemoryGained = defineEvent({
  name: 'loop:memory',
  schema: z.strictObject({ secret: z.string(), level: z.number().int().min(1).max(2), text: z.string() }),
  broadcast: false,
});

/** One line of the journal's Memories tab or the board. */
const MemoryLine = z.strictObject({
  secret: z.string(),
  sorrow: z.string(),
  text: z.string(),
  place: z.string(),
  from: z.string(),
  to: z.string(),
  level: z.number().int().min(0).max(2),
});
export type MemoryLine = z.output<typeof MemoryLine>;

/** The whole journal of one character (sent to its owner on arrival and when it changes). */
export const JournalSent = defineEvent({
  name: 'loop:journal',
  schema: z.strictObject({
    memories: z.array(MemoryLine),
    today: z.array(z.string()),
    deeds: z.array(z.string()),
    titles: z.array(z.string()),
  }),
  broadcast: false,
});

/** The Wakers' Board (R36): pinned secrets, mended sorrows, plans and the warned count. */
export const BoardSent = defineEvent({
  name: 'loop:board',
  schema: z.strictObject({
    pins: z.array(MemoryLine.extend({ by: z.string(), loop: z.number().int() })),
    mended: z.array(z.string()),
    plans: z.array(z.strictObject({ name: z.string(), text: z.string() })),
    warned: z.number().int(),
    open: z.boolean(),
  }),
  broadcast: false,
});

/** The ending's white fade (R31): `white` fades the screen out, `clear` brings it back. */
export const Fade = defineEvent({ name: 'loop:fade', schema: z.strictObject({ to: z.enum(['white', 'clear']) }), broadcast: false });

/** The colour of the light on an open mark of a two-player moment. No other light has it: the client finds the marks by it. */
export const MARK_LIGHT = '#9fd8ff';

/** `loop:board {}`: open the board panel (within 3 tiles of the Wakers' Board). */
export const BoardIntent = defineIntent({ name: 'loop:board', schema: z.strictObject({}) });
/** `loop:take {secret}`: take a pinned secret to heart from the board (R36). */
export const TakeIntent = defineIntent({ name: 'loop:take', schema: z.strictObject({ secret: z.string() }) });

export const loopModule = defineModule({
  id: 'loop',
  version: '0.1.0',
  dependsOn: ['schedule', 'flags', 'quests', 'dialogue', 'lighting', 'chat'],
  optionalDependsOn: ['npc', 'audio'],
  configSchema: LoopConfigSchema,
  contentTypes: {
    calder_secret: SecretSchema,
    calder_sorrow: SorrowSchema,
    calder_loop_quest: LoopQuestSchema,
    calder_moment: MomentSchema,
    calder_ending: EndingSchema,
  },
  // Secrets and sorrows stay on the server: the journal and board events carry what a player knows.
  serverOnlyContent: ['calder_secret', 'calder_sorrow', 'calder_loop_quest', 'calder_moment', 'calder_ending'],
  entityTypes: { calder_listen: ListenProps, calder_flood: FloodProps, calder_change: ChangeProps, calder_object: ObjectProps },
  intents: { BoardIntent, TakeIntent },
  events: { StateChanged, HourStruck, MemoryGained, JournalSent, BoardSent, Fade },
});

/** What other modules and scripts get from ctx.use('loop'). */
export interface LoopApi {
  readonly config: LoopConfig;
  /** This Cycle's seed (R33). */
  seed(): number;
  /** Starts a new Cycle: new seed (or the one given) and variants, Cycle state cleared, then the reset (R34). */
  newCycle(seed?: number): void;
  /** Game minutes since midnight, from the lighting clock. */
  minutes(): number;
  /** `HH:MM` now. */
  time(): string;
  phase(): Phase;
  state(): LoopState;
  /** The flood hour in force this Cycle, `HH:MM`. */
  floodHour(): string;
  isMended(sorrow: string): boolean;
  mend(sorrow: string): boolean;
  unmend(sorrow: string): boolean;
  /** Runs the reset list now (R4). */
  reset(): void;
  /** Moves the clock forward within this loop; false if the time is not ahead of now. */
  skip(to: string): boolean;
  /** A character's memory of a secret: 0 none, 1 heard, 2 witnessed (R16). */
  memory(entity: EntityId, secret: string): number;
  /** Witnesses a secret: memory 2, pinned if first in the Cycle (R16, R18, R20). False during the flood. */
  witness(entity: EntityId, secret: string): boolean;
  /** Hears a secret (from the board): memory 1 if unset (R16). */
  hear(entity: EntityId, secret: string): boolean;
  /** Pinned secrets: secret -> first witness's name and the loop. */
  board(): Readonly<Record<string, { by: string; loop: number }>>;
  /** This Cycle's variant of a secret (R33). */
  variant(secret: string): 'A' | 'B';
  /** Sets a world today flag: shared progress and overrides (R22). Players can never clear one (R28). */
  setToday(flag: string): boolean;
  today(): readonly string[];
  /** Warns a townsperson (R29), as if by dialogue; false if already warned, too late, or warnings are locked. */
  warn(npc: string): boolean;
  /** Asks a finale helper (R30) to hold a mark; false if taken, too late, or their sorrow is not mended. */
  askHelper(npc: string, place: string): boolean;
  /** True from the ending until a new Cycle (R31): logins arrive in the mere, no reset runs. */
  sealed(): boolean;
  /** Real seconds until the next Cycle starts on its own, while sealed (R34). */
  cycleIn(): number;
  /** True while the ending scene plays. */
  ending(): boolean;
  /** Townsfolk warned this loop (short NPC IDs). */
  warned(): readonly string[];
  /** Runs `fn` after each reset, with the new loop number. */
  onReset(fn: (loop: number) => void): void;
  /** Runs `fn` when a game hour begins. */
  onHour(fn: (hour: number) => void): void;
}

/** The phase music for a time of day (R39, design.md "Sound of the day"): dawn 06-09, morning 09-13, afternoon 13-17, dusk 17 to the flood, then the flood. */
export const musicFor = (minutes: number, phase: Phase): string => {
  if (phase === 'flood') return 'music_flood';
  if (minutes < 9 * 60) return 'music_dawn';
  if (minutes < 13 * 60) return 'music_morning';
  if (minutes < 17 * 60) return 'music_afternoon';
  return 'music_dusk';
};

/** A placed ambient sound on `calder`: heard within its sound's range of the nearest tile of its areas. */
export interface AmbientSource {
  readonly sound: string;
  /** Rectangles [x, y, w, h] on floor 0. */
  readonly areas: readonly (readonly [number, number, number, number])[];
  /** Real seconds between plays: the clip's length, so the loop is seamless. */
  readonly every: number;
  /** Game hours when it plays [from, to), if not all day. */
  readonly hours?: readonly [number, number];
}
export const AMBIENT: readonly AmbientSource[] = [
  // The river down from the weir and west under the Old Bridge, and the millrace (map-scripts/calder.ts).
  { sound: 'river', areas: [[118, 0, 4, 108], [0, 104, 122, 4], [34, 98, 2, 6]], every: 10 },
  // Corrin Mill's sluice wheel, by the millrace.
  { sound: 'mill_wheel', areas: [[35, 96, 2, 2]], every: 6 },
  // Market hours in the square.
  { sound: 'crowd_murmur', areas: [[60, 76, 9, 9]], every: 12, hours: [8, 17] },
];

/** The point of a source's areas nearest to (x, y), and its distance in tiles. */
export const nearestAmbient = (src: AmbientSource, x: number, y: number): { x: number; y: number; distance: number } => {
  let best = { x: 0, y: 0, distance: Number.POSITIVE_INFINITY };
  for (const [ax, ay, w, h] of src.areas) {
    const nx = Math.max(ax, Math.min(x, ax + w - 1));
    const ny = Math.max(ay, Math.min(y, ay + h - 1));
    const d = Math.hypot(nx - x, ny - y);
    if (d < best.distance) best = { x: nx, y: ny, distance: d };
  }
  return best;
};

declare module '@flagstone-engine/sim' {
  interface ModuleApis {
    loop: LoopApi;
  }
}
