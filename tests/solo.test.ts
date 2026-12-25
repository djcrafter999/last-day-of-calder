import { fileURLToPath } from 'node:url';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NAMES, Waker } from '../tools/cycle/waker.ts';
import { simulated, watchTown } from './cycle-world.ts';
import { NS } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

scenario(
  'R25, R26: a waker alone mends S1, S2 and S3 in two days, gets to the two-player moment of S4, S5 and S6, and no further',
  async (t) => {
    const world = await t.startGame(game);
    const loop = () => world.server.modules.use('loop');
    const quests = () => world.server.modules.use('quests');
    await world.advance({ seconds: 1 });
    const lines: string[] = [];
    const stage = simulated(world, lines);
    const stuck = watchTown(world);
    const w = new Waker(await world.bot('solo'), stage);
    const me = w.bot.self().id as EntityId;
    const task = (quest: string) => quests().objectives(me, `${NS}${quest}`).map((o) => o.text).join();

    // Day 1: listen.
    await w.talk('tamsin', 'inn_hall', []);
    await w.board();
    await w.listen('quarrel', 'workshop', '06:00', '06:30');
    await w.listen('elias_letter', 'workshop_door', '06:30', '06:50');
    await w.listen('hal_debt', 'mill_yard', '07:00', '07:30');
    await w.until('08:01');
    await w.talk('ada', 'post_office', ["guild's seal"]);
    await w.bot.moveTo(116, 38, 0); // the crack weeps at the east end of the bank in this Cycle
    for (let i = 0; i < 13 && w.knows('weir_crack') < 2; i++) await stage.seconds(1);
    expect(w.knows('weir_crack')).toBe(2);
    await w.listen('ned_bribed', 'weir_milestone', '09:00', '09:30');
    await w.listen('bram_ring', 'hollis_yard', '10:00', '10:30');
    await w.listen('bess_truth', 'chapel', '11:00', '11:30');
    await w.listen('pryce_forgery', 'pike_backroom', '12:00', '12:30');
    await w.until('14:01');
    await w.talk('pryce', 'guild_hall', ['Hollis ring']);
    await w.listen('dead_letter', 'post_office', '15:00', '15:30');
    await w.until('15:32');
    await w.talk('maren', 'tully_house', ['Who is the lamp for?']);
    await w.listen('breach_seen', 'spillway', '18:00', '18:10');
    await w.until('19:02');
    await w.go('square', 3);
    await stage.nextLoop('solo');

    // Day 2: the miller, the letter and the lamp, all three alone.
    await w.talk('tamsin', 'inn_hall', []);
    await w.until('07:36');
    await w.talk('hal', 'mill_floor', ['owe']);
    await w.until('09:02');
    await w.talk('maren', 'tully_house', ['Who is the lamp for?', 'Let me look for word of him.']);
    await w.until('09:40');
    await w.talk('ned', 'low_lane', ["warden's coin"]);
    await w.until('11:01');
    await w.talk('moll', 'pike_bar', ["I'll take that bet.", 'The weir.']);
    await w.go('bridge_mid', 2);
    await w.until('11:50');
    await w.talk('ned', 'bridge_mid', ['Elias wrote that letter']);
    await w.go('ferry_landing', 3);
    for (let i = 0; i < 40 && !loop().isMended('s2'); i++) {
      await stage.seconds(2);
      await w.approach(NAMES['gideon']!, 'ferry_landing');
      await w.answerIf("Ned's letter is aboard?");
      await w.close();
    }
    expect(loop().isMended('s2')).toBe(true);
    await w.go('chapel_loft');
    await w.until('14:06');
    await w.talk('ada', 'square', ["I'll look for him."]);
    await w.talk('ada', undefined, ["Biscuit's asleep"]);
    await w.until('15:31');
    await w.talk('ada', 'post_office', ['M. Tully']);
    await w.talk('maren', 'tully_house', ['I have a letter']);
    expect(loop().isMended('s3')).toBe(true);
    await w.until('16:01');
    await w.talk('pryce', 'mill_yard', ['That seal was cut last month']);
    await w.until('17:00');
    await w.talk('hal', 'sluice_wheel', ["The note's torn"]);
    await w.go('sluice_wheel');
    await w.waitFor('S1 mended', () => loop().isMended('s1'), 40);
    await stage.nextLoop('solo');

    // Day 3: the twins at four, then the bell at seven.
    await w.listen('pip_fall', 'chapel_yard', '07:00', '07:20');
    await w.until('08:00');
    await w.talk('lettice', 'chapel', ['Pip could ring it']);
    await w.talk('pip', 'millrace', ["I'll find your boat."]);
    await w.listen('toy_boat', 'sluice_grate', '08:30', '12:00');
    await w.until('09:12');
    await w.talk('pip', 'square', ["Here's your boat"]);
    await w.until('10:31');
    await w.talk('bram', 'hollis_yard', ["Bess sold your mother's ring?"]);
    await w.until('15:04');
    await w.go('belfry');
    await w.talk('The Tide Bell', 'belfry', ['Look at the bell.']);
    await w.talk("Elias's gear bench", 'workshop', ['Take the gear key.']);
    expect(task('s4_twins_quarrel')).toContain('Two wakers at');
    await w.go('bridge_mid', 2);
    await w.until('16:00');
    await w.talk('bram', 'bridge_mid', ['She pawned it']);
    await w.talk('bess', 'chapel_steps', ["He'd rather know"]);
    await w.go('chapel_steps');
    await w.until('16:16');
    expect(task('s4_twins_quarrel')).toContain('Two wakers at'); // both marks in turn: not enough
    await w.talk('The Tide Bell', 'belfry', ['Work the gear loose.']);
    await w.until('17:01');
    await w.go('tower_base');
    await w.until('18:55');
    expect(task('s6_bellringers_fear')).toContain('Two wakers at');
    await w.talk('pip', 'tower_base', ['Every rung']);
    await w.go('belfry');
    await w.until('19:06');
    expect(task('s6_bellringers_fear')).toContain('Two wakers at'); // both marks in turn: not enough
    await stage.nextLoop('solo');

    // Day 4: the warden, seen from the Pike and then from the weir.
    await w.until('10:31');
    await w.talk('elias', 'weir_bank', ["stone's weeping"]);
    await w.until('17:01');
    await w.talk('osric', 'pike_bar', ['repair money']);
    expect(task('s5_wardens_shame')).toContain('Two wakers at');
    await w.until('18:00');
    await w.talk('osric', 'pike_bar', ['Say it to the town']);
    await w.go('spillway');
    await w.until('18:11');
    expect(task('s5_wardens_shame')).toContain('Two wakers at'); // both marks in turn: not enough
    await stage.nextLoop('solo');

    // Day 5: S7 stays shut.
    await w.until('06:31');
    await w.approach(NAMES['tamsin']!, 'inn_hall');
    expect(w.has('Elias and Wren again?')).toBe(false);
    await w.close();
    expect(loop().state().mended).toEqual(['s1', 's2', 's3']);
    expect(lines.filter((l) => l.includes('MISSED'))).toEqual([]);
    expect(stuck).toEqual([]);
  },
  900_000,
);
