import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { minutesOf } from '../modules/loop/shared.ts';
import { NS, SEED_ALL_A, SEED_ALL_B, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const dir = (d: string) => fileURLToPath(new URL(`../content/${d}/`, import.meta.url));
const json = (d: string, f: string) => JSON.parse(readFileSync(`${dir(d)}${f}`, 'utf8'));
const TOWNSFOLK = readdirSync(dir('calder_routine')).map((f) => f.replace(/^r_|\.json$/g, ''));
const listens = (json('maps/calder', 'entities.json') as { type: string; x: number; y: number; props: { secret: string; variant?: string; width?: number; height?: number } }[]).filter(
  (e) => e.type === 'calder_listen',
);
const secrets = readdirSync(dir('calder_secret')).map((f) => ({ id: f.replace(/\.json$/, ''), ...json('calder_secret', f) }) as { id: string; kind: string; place: string; from: string; to: string });
const moments = readdirSync(dir('calder_moment')).map((f) => ({ id: f.replace(/\.json$/, ''), ...json('calder_moment', f) }) as { id: string; from: string; marks: { place: string; npc?: string }[] });
const NAMES: Record<string, string> = Object.fromEntries(
  readdirSync(dir('npcs')).flatMap((f) => {
    const n = json('npcs', f) as { name?: string };
    const id = f.replace(/\.json$/, '');
    return TOWNSFOLK.includes(id) && n.name !== undefined ? [[n.name.split(' ')[0]!, id]] : [];
  }),
);

// #63: every townsperson a secret or moment needs is standing at its mark when the window opens,
// on a day played straight through from 06:00 (no skips, which would place them).
for (const [label, seed] of [['A', SEED_ALL_A], ['B', SEED_ALL_B]] as const) {
  scenario(
    `windows (variants ${label}): each townsperson is on its mark when a secret or moment window it takes part in opens`,
    async (t) => {
      const world = await t.startGame(game);
      world.command(`loop:cycle new ${seed}`);
      await world.advance({ seconds: 2 });
      const loop = world.server.modules.use('loop');
      const schedule = world.server.modules.use('schedule');
      type Check = { what: string; npc: string; place: string };
      const checks = new Map<number, Check[]>();
      const add = (at: string, c: Check) => checks.set(minutesOf(at), [...(checks.get(minutesOf(at)) ?? []), c]);
      const inArea = (p: { x: number; y: number }, a: (typeof listens)[number]) => {
        const w = a.props.width ?? 3;
        const h = a.props.height ?? 3;
        return Math.abs(p.x - a.x) <= Math.floor(w / 2) + 1 && Math.abs(p.y - a.y) <= Math.floor(h / 2) + 1;
      };
      for (const s of secrets) {
        const at = minutesOf(s.from);
        if (s.kind === 'over') {
          for (const area of listens.filter((a) => a.props.secret === s.id && (a.props.variant === undefined || a.props.variant === loop.variant(s.id)))) {
            for (const npc of TOWNSFOLK) {
              const stop = schedule.stopAt(`${NS}${npc}`, at);
              const mark = stop?.place == null ? undefined : schedule.place(stop.place);
              if (mark !== undefined && stop?.place != null && inArea(mark, area)) add(s.from, { what: s.id, npc, place: stop.place });
            }
          }
        } else {
          const npc = NAMES[s.place.split(',')[0]!.trim()];
          const stop = npc === undefined ? undefined : schedule.stopAt(`${NS}${npc}`, at);
          if (npc !== undefined && stop?.place != null && s.place.split(',')[1]?.trim() !== 'anywhere') add(s.from, { what: s.id, npc, place: stop.place });
        }
      }
      for (const m of moments)
        for (const mark of m.marks) if (mark.npc !== undefined) add(m.from, { what: m.id, npc: mark.npc.replace(NS, ''), place: mark.place });
      const missed: string[] = [];
      for (const at of [...checks.keys()].sort((a, b) => a - b)) {
        while (loop.minutes() < at) await world.advance({ seconds: 1 });
        for (const c of checks.get(at)!) {
          const p = whereIs(world, c.npc);
          const m = schedule.place(c.place)!;
          if (p === undefined || p.floor !== m.floor || Math.max(Math.abs(p.x - m.x), Math.abs(p.y - m.y)) > 1)
            missed.push(`${c.what} at ${loop.time()}: ${c.npc} not at ${c.place} (at ${p?.x},${p?.y},${p?.floor})`);
        }
      }
      expect([...checks.values()].flat().length).toBeGreaterThan(30);
      expect(missed.join('\n')).toBe('');
    },
    240_000,
  );
}
