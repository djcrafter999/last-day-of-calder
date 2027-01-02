import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { OpenDialogue } from '@flagstone-engine/dialogue/shared';
import type {} from '@flagstone-engine/flags/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect, test } from 'vitest';
import config from '../flagstone.config.ts';
import { choices, talkTo } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

// Engine fixes this game relies on, each named for its issue here.

scenario("#107: a late second answer to Moll's bet is refused, so the wager is not lost unread", async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const alice = await world.bot('alice');
  const lost = () => flags.get(alice.self().id as EntityId, 'today.wager_lost');
  world.command('loop:skip 11:00');
  await world.advance({ seconds: 1 });
  const bet = await talkTo(world, alice, 'moll');
  const answer = { choice: choices(alice).findIndex((c) => c.includes("I'll take that bet.")), turn: bet?.turn };
  expect(await alice.intent('dialogue:choose', answer)).toEqual({ ok: true });
  // The second click still names the question it was meant for.
  expect(await alice.intent('dialogue:choose', answer)).toEqual({ ok: false, code: 'not_shown' });
  await world.advance({ ticks: 1 });
  expect(alice.self().get(OpenDialogue)?.text).toContain('Sedge clears his throat');
  expect(lost()).toBe(0);
  // An answer to the riddle itself counts.
  const mill = choices(alice).findIndex((c) => c.includes('The mill.'));
  expect(await alice.intent('dialogue:choose', { choice: mill, turn: alice.self().get(OpenDialogue)?.turn })).toEqual({ ok: true });
  expect(lost()).toBe(1);
});

test('#124: the tracker lists Second Morning only on Calder Mere, where it can be walked', () => {
  const quest = JSON.parse(readFileSync(new URL('../content/quests/second_morning.json', import.meta.url), 'utf8')) as { tracker?: unknown };
  expect(quest.tracker).toEqual(['last-day-of-calder:calder_mere']);
});

test('#139, #140: names and speech over heads are at least 12 px and stay light in the dark', () => {
  expect(config.mapText?.aboveDark).toBe('all');
  expect(config.mapText?.names).toBeGreaterThanOrEqual(12);
  expect(config.mapText?.floating).toBeGreaterThanOrEqual(12);
});
