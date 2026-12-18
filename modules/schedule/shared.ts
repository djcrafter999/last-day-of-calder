import { z } from '@flagstone-engine/schema';
import { defineModule } from '@flagstone-engine/sim';

const Clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM, e.g. 07:30.');

/** One stop of a routine: at `at` the NPC leaves for `place` (null: it leaves town and is despawned). */
export const StopSchema = z.strictObject({
  at: Clock,
  place: z.string().nullable().describe('A calder_mark place, or null to despawn (on the ferry).'),
  say: z.string().optional().describe('Idle line shown over the head while there.'),
  when: z
    .array(z.string())
    .default([])
    .describe('Tags that must all hold: a mended sorrow (`s1`), not mended (`!s1`), a Cycle variant (`pryce_forgery=A`).'),
});
export type Stop = z.output<typeof StopSchema>;

/** `calder_routine`: where a townsperson is at each hour (content.md, Routines; R11). */
export const RoutineSchema = z.strictObject({
  npc: z.string().describe('The NPC content ID.'),
  leaving: z.string().default('I must be going.').describe('Said when a talk pause runs out (R12).'),
  stops: z.array(StopSchema).min(1),
});
export type Routine = z.output<typeof RoutineSchema>;

/** The module's config. */
export const ScheduleConfigSchema = z.strictObject({
  map: z.string().default('last-day-of-calder:calder').describe('The map the townsfolk live on.'),
  pauseMs: z.number().int().min(0).default(30_000).describe('Real ms a talk pauses a walk before the leaving line (R12).'),
});
export type ScheduleConfig = z.output<typeof ScheduleConfigSchema>;

/** Placed `calder_mark`: a named one-tile place. */
export const MarkProps = z.strictObject({ place: z.string() });
/** Placed `calder_door`: a door mark that moves an arriving townsperson to its pair (R14). */
export const DoorProps = z.strictObject({ pair: z.string().describe('The id of the paired calder_door entity.') });

export const scheduleModule = defineModule({
  id: 'schedule',
  version: '0.1.0',
  dependsOn: ['npc', 'lighting'],
  optionalDependsOn: ['dialogue', 'chat'],
  configSchema: ScheduleConfigSchema,
  contentTypes: { calder_routine: RoutineSchema },
  entityTypes: { calder_mark: MarkProps, calder_door: DoorProps },
});

/** A today override (R15): stops that replace the routine from now until the reset. */
export interface TodayOverride {
  readonly stops: readonly { readonly at: string; readonly place: string | null }[];
}

export interface Place {
  readonly x: number;
  readonly y: number;
  readonly floor: number;
}

/** What other modules and scripts get from ctx.use('schedule'). */
export interface ScheduleApi {
  readonly config: ScheduleConfig;
  /** A place mark's tile. */
  place(name: string): Place | undefined;
  /** The townsperson entity of an NPC content ID, if it is in town. */
  entity(npc: string): import('@flagstone-engine/schema').EntityId | undefined;
  /** The stop an NPC's routine says for a time (minutes since midnight), with overrides. */
  stopAt(npc: string, minutes: number): Stop | undefined;
  /** Decides `when` tags (mended sorrows, variants). The loop module sets it. */
  setTagCheck(check: (tag: string) => boolean): void;
  /** Gives an NPC a today override (R15); cleared by `resetAll`. It takes over from its first stop: an earlier override's stops before that stay. */
  override(npc: string, today: TodayOverride): void;
  /** Clears today overrides and puts every townsperson at its stop for now (R13, reset step 5). */
  resetAll(): void;
  /** Puts every townsperson at its stop for now, keeping today overrides (after the clock jumps). */
  placeAll(): void;
  /** Walks any NPC on the town map (a crowd member, say) to beside a place mark. */
  walkTo(entity: import('@flagstone-engine/schema').EntityId, place: string): boolean;
}

declare module '@flagstone-engine/sim' {
  interface ModuleApis {
    schedule: ScheduleApi;
  }
}
