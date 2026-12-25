/**
 * A waker played by a bot, with only what a player has: the map marks, the
 * people in sight, the answers on offer and their own journal. No admin
 * commands and nothing read from the server's memory.
 */
import { readFileSync, readdirSync } from 'node:fs';
import type { Bot } from '@flagstone-engine/bots';

const content = (path: string) => JSON.parse(readFileSync(new URL(`../../content/${path}`, import.meta.url), 'utf8'));

export interface Mark {
  readonly x: number;
  readonly y: number;
  readonly floor: number;
}
/** Every place mark in town, by name. */
export const PLACES: Record<string, Mark> = Object.fromEntries(
  (content('maps/calder/entities.json') as { type: string; x: number; y: number; floor?: number; props: { place: string } }[])
    .filter((e) => e.type === 'calder_mark')
    .map((e) => [e.props.place, { x: e.x, y: e.y, floor: e.floor ?? 0 }]),
);
/** Townsfolk's names over their heads, by content name. */
export const NAMES: Record<string, string> = Object.fromEntries(
  readdirSync(new URL('../../content/npcs/', import.meta.url)).map((f) => [f.replace('.json', ''), (content(`npcs/${f}`) as { name: string }).name]),
);

export const at = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

/** What the play runs on: a simulated world (tests) or a running server (captures). */
export interface Stage {
  /** Game minutes since midnight. */
  now(): number;
  loop(): number;
  /** Resolves when the clock reaches a time today; the stage may skip ahead once every waker waits. */
  until(waker: string, minutes: number): Promise<void>;
  /** Resolves in the next loop. */
  nextLoop(waker: string): Promise<void>;
  seconds(n: number): Promise<void>;
  log(line: string): void;
  /** A moment worth looking at (a capture takes a picture there). */
  beat(name: string, waker: Waker): Promise<void>;
}

export interface Said {
  readonly npc: string;
  readonly text: string;
  readonly choices: readonly string[];
}

export class Waker {
  /** Every event this waker got, oldest first (the bot itself forgets old ones). */
  readonly seen: { name: string; data: unknown; loop: number; minute: number }[] = [];
  readonly read: Said[] = [];
  /** Where this waker had to step aside to get on. */
  readonly jams: string[] = [];
  readonly bot: Bot;
  readonly stage: Stage;

  constructor(bot: Bot, stage: Stage) {
    this.bot = bot;
    this.stage = stage;
    const push = bot.received.push.bind(bot.received);
    const keep = (m: { t?: string; type?: string; name?: string; data?: unknown }) => {
      if (m.name !== undefined && 'data' in m) this.seen.push({ name: m.name, data: m.data, loop: stage.loop(), minute: stage.now() });
    };
    for (const m of bot.received) keep(m as never);
    bot.received.push = (...items) => {
      for (const m of items) keep(m as never);
      return push(...items);
    };
  }

  get name() {
    return this.bot.name;
  }
  private log(line: string) {
    this.stage.log(`${this.name}: ${line}`);
  }

  /** Forgets every event but the latest journal: a new Cycle counts its loops from 1 again. */
  turnPage() {
    const journal = this.seen.findLast((e) => e.name === 'loop:journal');
    this.seen.splice(0, this.seen.length, ...(journal === undefined ? [] : [journal]));
  }
  /** 0 unknown, 1 heard, 2 witnessed: from the journal. */
  knows(secret: string): number {
    const j = this.seen.findLast((e) => e.name === 'loop:journal')?.data as { memories: { secret: string; level: number }[] } | undefined;
    return j?.memories.find((m) => m.secret === secret)?.level ?? 0;
  }
  journal() {
    return this.seen.findLast((e) => e.name === 'loop:journal')?.data as { memories: { secret: string; level: number }[]; today: string[]; deeds: string[]; titles: string[] };
  }

  near(place: string, range = 1) {
    const p = PLACES[place]!;
    const me = this.bot.self();
    return me.floor === p.floor && Math.max(Math.abs(me.x - p.x), Math.abs(me.y - p.y)) <= range;
  }

  /** Walks to a free tile within `range` of a mark. */
  async go(place: string, range = 1) {
    const p = PLACES[place];
    if (p === undefined) throw new Error(`no place ${place}`);
    const offsets = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 0]] as const;
    for (let i = 0; i < 12 && !this.near(place, range); i++) {
      for (const [dx, dy] of offsets) {
        const x = p.x + dx;
        const y = p.y + dy;
        if (this.bot.entities().some((e) => e.id !== this.bot.self().id && e.name !== undefined && e.x === x && e.y === y && e.floor === p.floor)) continue;
        if ((await this.bot.moveTo(x, y, p.floor)).ok || this.near(place, range)) break;
      }
      if (!this.near(place, range)) await this.makeWay(i);
    }
    if (!this.near(place, range)) throw new Error(`${this.name} cannot reach ${place} (at ${this.bot.self().x},${this.bot.self().y},${this.bot.self().floor})`);
  }

  /** Somebody is in the way: step aside, as a person would, and let them by. */
  private async makeWay(turn: number) {
    const dirs = ['north', 'east', 'south', 'west'] as const;
    for (let i = 0; i < 4; i++) if ((await this.bot.step(dirs[(turn + i) % 4]!)).ok) break;
    this.jams.push(`loop ${this.stage.loop()} ${this.stage.now().toFixed(0)}: ${this.name} made way at ${this.bot.self().x},${this.bot.self().y},${this.bot.self().floor}`);
    await this.stage.seconds(2);
  }

  open(): { text: string; choices: string[] } | undefined {
    const o = this.bot.self().components['dialogue:open'] as { text: string; choices?: string[] } | null | undefined;
    return o == null ? undefined : { text: o.text, choices: [...(o.choices ?? [])] };
  }
  async close() {
    await this.bot.intent('dialogue:close', {});
  }

  /** Walks up to someone (or something) in sight by the name over it and opens the talk. */
  async approach(name: string, from?: string) {
    if (from !== undefined && !this.near(from, 5)) await this.go(from, 2);
    for (let i = 0; i < 40; i++) {
      const n = this.bot.find(name);
      if (n === undefined) {
        await this.stage.seconds(1);
        continue;
      }
      let r = await this.bot.intent('dialogue:talk', { entity: n.id });
      if (!r.ok) {
        for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) {
          if ((await this.bot.moveTo(n.x + dx, n.y + dy, n.floor, 1)).ok) break;
        }
        r = await this.bot.intent('dialogue:talk', { entity: n.id });
      }
      if (r.ok) {
        for (let k = 0; k < 20 && this.open() === undefined; k++) await this.stage.seconds(0.1);
        const o = this.open();
        if (o !== undefined) {
          this.read.push({ npc: name, ...o });
          return o;
        }
      }
      if (i % 6 === 5) await this.makeWay(i);
      else await this.stage.seconds(0.5);
    }
    throw new Error(`${this.name} cannot find ${name} to talk to at ${this.stage.now().toFixed(0)} min${from === undefined ? '' : ` near ${from}`}`);
  }

  has(answer: string) {
    return this.open()?.choices.some((c) => c.includes(answer)) ?? false;
  }
  async answer(text: string) {
    const o = this.open();
    const i = o?.choices.findIndex((c) => c.includes(text)) ?? -1;
    if (i < 0) throw new Error(`${this.name} has no answer "${text}": ${JSON.stringify(o)}`);
    const r = await this.bot.intent('dialogue:choose', { choice: i });
    if (!r.ok) throw new Error(`${this.name} cannot answer "${text}": ${r.code}`);
    await this.stage.seconds(0.2);
    const next = this.open();
    if (next !== undefined) this.read.push({ npc: '', ...next });
  }
  /** Gives an answer if it is on offer; says whether it was. */
  async answerIf(text: string) {
    if (!this.has(text)) return false;
    await this.answer(text);
    return true;
  }
  /** Talks to a townsperson and gives each answer in turn; leaves the talk open for a look when `beat` names it. */
  async talk(npc: string, place: string | undefined, answers: string[], beat?: string) {
    await this.approach(NAMES[npc] ?? npc, place);
    for (const a of answers) await this.answer(a);
    this.log(`talked to ${npc}${answers.length > 0 ? `: ${answers.map((a) => `"${a}"`).join(', ')}` : ''}`);
    if (beat !== undefined) await this.stage.beat(beat, this);
    await this.close();
  }

  /** Stands at a place until a secret is witnessed there, or the clock passes `to`. */
  async listen(secret: string, place: string, from: string, to: string, beat?: string) {
    await this.go(place);
    await this.stage.until(this.name, at(from));
    let looked = beat === undefined;
    for (let i = 0; i < 400 && this.knows(secret) < 2 && this.stage.now() < at(to); i++) {
      await this.stage.seconds(1);
      if (!looked && i === 3) {
        looked = true;
        await this.stage.beat(beat!, this);
      }
    }
    this.log(`${this.knows(secret) === 2 ? 'witnessed' : 'MISSED'} ${secret} at ${place}`);
    return this.knows(secret) === 2;
  }

  /** Reads the Wakers' Board and takes every pinned secret to heart. */
  async board() {
    for (const [x, y] of [[45, 82], [45, 81], [46, 82], [45, 83], [46, 81], [46, 83]] as const) if ((await this.bot.moveTo(x, y, 0)).ok) break;
    const r = await this.bot.intent('loop:board', {});
    if (!r.ok) throw new Error(`${this.name} cannot read the board: ${r.code}`);
    await this.stage.seconds(0.2);
    const b = this.seen.findLast((e) => e.name === 'loop:board')?.data as { pins: { secret: string }[] };
    let took = 0;
    for (const p of b.pins)
      if (this.knows(p.secret) === 0) {
        await this.bot.intent('loop:take', { secret: p.secret });
        took++;
      }
    await this.stage.seconds(0.2);
    this.log(`read the board: ${b.pins.length} pinned, took ${took} to heart`);
  }
  until(time: string) {
    return this.stage.until(this.name, at(time));
  }
  /** Waits (at most `seconds`) for something this waker can see happen. */
  async waitFor(what: string, check: () => boolean, seconds: number) {
    for (let i = 0; i < seconds && !check(); i++) await this.stage.seconds(1);
    if (!check()) throw new Error(`${this.name} waited ${seconds} s for ${what}`);
  }
  heard(text: string) {
    return this.seen.some((e) => e.name === 'chat:line' && String((e.data as { text?: string }).text).includes(text) && e.loop === this.stage.loop());
  }
}
