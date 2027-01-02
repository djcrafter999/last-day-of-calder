import { audio } from '@flagstone-engine/audio';
import { chat } from '@flagstone-engine/chat';
import { dialogue } from '@flagstone-engine/dialogue';
import { flags } from '@flagstone-engine/flags';
import { lighting } from '@flagstone-engine/lighting';
import { npc } from '@flagstone-engine/npc';
import { quests } from '@flagstone-engine/quests';
import { defineGame } from '@flagstone-engine/schema';
import { loop } from '#loop';
import { schedule } from '#schedule';

/** One game day (06:00 to the flood at 20:00 and beyond) is 48 real minutes: a game hour is 2 real minutes (R1). */
export const DAY_LENGTH_MS = 2_880_000;

export default defineGame({
  id: 'last-day-of-calder',
  name: 'The Last Day of Calder',
  version: '0.1.0',
  tileSize: 32,
  startMap: 'last-day-of-calder:calder',
  startPosition: { x: 52, y: 52 },
  // A 1536x730 laptop window shows 48 tiles across: a smaller radius leaves black strips and people popping in at the edges.
  viewRadius: 26,
  // The game's own buttons under the clock open the same windows (modules/loop/client.ts).
  windowButtons: 'never',
  // Names and speech over heads stay light after dark, when players look for people to warn (#139). Names are
  // 12 px, the least the game uses anywhere: larger ones cover each other where people stand close (#140).
  mapText: { names: 12, floating: 14, aboveDark: 'all' },
  player: { sprite: 'last-day-of-calder:character', speedMs: 250 },
  modules: [
    // Seven engine modules, listed one by one (docs/engine-notes.md, Modules).
    [flags, {}],
    [npc, { factions: { townsfolk: { hostileTo: [] } }, thinkMs: 500 }],
    // Blocked words are starred in chat and in plans (#67); five lines per five seconds at most.
    [chat, { localRange: 12, global: true, whisper: true, blockedWords: ['fuck', 'fucking', 'shit', 'cunt', 'twat', 'wanker'], flood: { messages: 5, perMs: 5000 } }],
    [quests, { maxActive: 20, reachCheckMs: 500 }],
    [dialogue, { range: 2 }],
    [
      lighting,
      {
        dayLengthMs: DAY_LENGTH_MS,
        startTime: '06:00',
        defaultMap: 'outdoor',
        palette: [
          { at: '05:30', ambient: '#2b3040' },
          { at: '06:00', ambient: '#e8c4b0' },
          { at: '08:00', ambient: '#ffffff' },
          { at: '16:00', ambient: '#fff4e0' },
          { at: '18:00', ambient: '#f0b070' },
          { at: '19:00', ambient: '#d0603c' },
          { at: '20:00', ambient: '#6a4a80' },
          { at: '20:30', ambient: '#3c3c60' },
        ],
      },
    ],
    [audio, { musicVolume: 0.4, maxVoices: 16 }],
    [schedule, {}],
    [
      loop,
      {
        hillRange: 12,
        // The four hill torches the ending lights (content.md, Lights).
        hillTorches: [
          { x: 98, y: 56 },
          { x: 110, y: 56 },
          { x: 98, y: 72 },
          { x: 110, y: 72 },
        ],
      },
    ],
  ],
});
