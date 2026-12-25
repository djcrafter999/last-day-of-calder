/**
 * A whole Cycle played by four wakers (bots), from the first morning to the
 * ending and the morning after. Each day is four agendas side by side; they
 * learn everything they use, and mend all seven sorrows by playing them.
 */
import { NAMES, type Stage, type Waker } from './waker.ts';

type Agenda = (w: Waker) => Promise<void>;
export type Crew = Record<'rowan' | 'ivy' | 'juno' | 'marlow', Waker>;

/** Runs one day: every agenda, then everyone to bed (the flood) unless the day ends otherwise. */
const day = async (stage: Stage, crew: Crew, agendas: Record<keyof Crew, Agenda>, last = false) => {
  stage.log(`--- loop ${stage.loop()} ---`);
  await Promise.all(
    (Object.keys(crew) as (keyof Crew)[]).map(async (k) => {
      await agendas[k](crew[k]);
      if (!last) await stage.nextLoop(crew[k].name);
    }),
  );
};

/** The first bell's dusk: stand in the square after seven. */
const dusk: Agenda = async (w) => {
  await w.until('19:02');
  await w.go('square', 3);
  await w.stage.seconds(2);
};

/** Loop 1: nobody knows anything. Find out who is where, and listen. */
const discover = (stage: Stage, crew: Crew) =>
  day(stage, crew, {
    rowan: async (w) => {
      await w.talk('tamsin', 'inn_hall', [], 'tamsin-first');
      await w.board();
      await w.listen('quarrel', 'workshop', '06:00', '06:30', 'quarrel');
      await w.listen('elias_letter', 'workshop_door', '06:30', '06:50', 'elias-letter');
      await w.listen('hal_debt', 'mill_yard', '07:00', '07:30', 'hal-debt');
      await w.go('belfry');
      await w.until('07:31');
      await w.talk('The Tide Bell', 'belfry', ['Look at the bell.'], 'tide-bell');
      await w.until('08:01');
      await w.talk('ada', 'post_office', ["guild's seal"], 'ada-seal');
      await w.listen('rhyme_letter', 'bridge_mid', '09:10', '10:00', 'rhyme-letter');
      await w.listen('bram_ring', 'hollis_yard', '10:00', '10:30', 'bram-ring');
      await w.listen('bess_truth', 'chapel', '11:00', '11:30', 'bess-truth');
      await w.until('11:33');
      await w.talk('osric', 'pike_window', ['What are you watching'], 'osric-window');
      if (w.knows('pryce_forgery') < 2 && crew.ivy.knows('pryce_forgery') < 2) await w.listen('pryce_forgery', 'pike_backroom', '12:00', '12:30', 'pryce-backroom');
      await w.until('14:01');
      await w.approach(NAMES['moll']!, 'pike_bar');
      if (w.has('Hollis ring')) await w.answer('Hollis ring');
      await w.close();
      if (w.knows('ring_found') === 0) await w.talk('pryce', 'guild_hall', ['Hollis ring'], 'ring-found');
      await w.until('15:03');
      await w.talk('wren', 'inn_rooms', ['Where are you going?'], 'wren-room');
      await w.listen('rhyme_bell', 'square_well', '17:00', '18:00', 'rhyme-bell');
      await w.until('18:32');
      await w.talk('wren', 'ferry_landing', ['leaving without a goodbye'], 'wren-ferry');
      await dusk(w);
      await stage.beat('dusk-square', w);
    },
    ivy: async (w) => {
      await w.talk('tamsin', 'inn_hall', []);
      await w.board();
      await w.listen('rhyme_mill', 'low_lane', '06:00', '08:00', 'rhyme-mill');
      await w.listen('pip_fall', 'chapel_yard', '07:00', '07:20', 'pip-fall');
      // The crack shows from one of two places by the bank.
      await w.until('08:00');
      for (const [x, y] of [[116, 38], [111, 40]] as const) {
        if (w.knows('weir_crack') === 2) break;
        await w.bot.moveTo(x, y, 0);
        for (let i = 0; i < 13 && w.knows('weir_crack') < 2; i++) await stage.seconds(1);
      }
      stage.log(`ivy: ${w.knows('weir_crack') === 2 ? 'witnessed' : 'MISSED'} weir_crack at the weir`);
      await stage.beat('weir-crack', w);
      await w.listen('ned_bribed', 'weir_milestone', '09:00', '09:30', 'ned-bribed');
      await w.talk('gideon', 'ferry_landing', ['Tobin Tully'], 'gideon-tobin');
      await w.go('ferry_hut');
      await w.until('10:00');
      for (let i = 0; i < 13 && w.knows('dead_letter') < 2; i++) await stage.seconds(1);
      await w.until('10:31');
      await w.talk('elias', 'weir_bank', ['What are you measuring?'], 'elias-weir');
      await w.go('guild_office');
      await w.until('11:00');
      for (let i = 0; i < 13 && w.knows('pryce_forgery') < 2; i++) await stage.seconds(1);
      await stage.beat('guild-office', w);
      await w.listen('rhyme_lamp', 'pike_bar', '11:30', '12:00', 'rhyme-lamp');
      await w.listen('rhyme_twins', 'ferry_landing', '13:15', '14:00', 'rhyme-twins');
      await w.listen('cat_in_loft', 'chapel_loft', '14:00', '15:00', 'cat-loft');
      await w.talk('ada', 'square', ["I'll look for him."], 'ada-cat');
      await w.talk('ada', undefined, ["Biscuit's asleep"], 'ada-told');
      await w.go('post_office');
      await w.until('15:00');
      for (let i = 0; i < 13 && w.knows('dead_letter') < 2; i++) await stage.seconds(1);
      stage.log(`ivy: ${w.knows('dead_letter') === 2 ? 'witnessed' : 'MISSED'} dead_letter`);
      await w.listen('rhyme_weir', 'low_lane', '15:00', '16:00', 'rhyme-weir');
      await w.until('17:01');
      await w.talk('osric', 'pike_bar', ['repair money'], 'osric-money');
      await w.listen('breach_seen', 'spillway', '18:00', '18:10', 'breach');
      await dusk(w);
    },
    juno: async (w) => {
      await w.talk('tamsin', 'inn_hall', []);
      await w.board();
      await w.listen('elias_jams', 'belfry', '07:00', '07:20', 'elias-jams');
      await w.until('08:01');
      await w.talk('pip', 'millrace', ["I'll find your boat."], 'pip-boat');
      await w.listen('toy_boat', 'sluice_grate', '08:30', '12:00', 'toy-boat');
      await w.until('09:12');
      await w.talk('pip', 'square', ["Here's your boat"], 'pip-thanks');
      await w.talk('maren', 'tully_house', ['Who is the lamp for?'], 'maren-lamp');
      await w.board();
      await w.until('11:01');
      await w.talk('moll', 'pike_bar', ["I'll take that bet.", 'The weir.'], 'moll-wager');
      await w.until('12:48');
      await w.talk('lettice', 'post_office', ["I'll fetch them"], 'lettice-post');
      await w.until('13:01');
      await w.talk('moll', 'pike_bar', ['hymn sheets'], 'moll-parcel');
      await w.until('13:32');
      await w.talk('lettice', 'chapel', ['Here are your hymn sheets.'], 'lettice-hymns');
      await w.talk('lettice', 'chapel', ['Tell me about Pip.']);
      await w.until('17:01');
      await w.talk('lettice', 'tower_base', ['What happened to the bell?'], 'lettice-bell');
      await w.listen('rhyme_clock', 'rookery_path', '19:00', '20:00', 'rhyme-clock');
      await dusk(w);
    },
    marlow: async (w) => {
      await w.approach(NAMES['tamsin']!, 'inn_hall');
      await w.answerIf('What is this place?'); // for newcomers only
      await w.close();
      await w.board();
      await w.listen('hal_debt', 'mill_yard', '07:00', '07:30');
      await w.until('12:20');
      await w.go('pike_bar', 3);
      await stage.beat('pike-noon', w);
      await w.go('square', 3);
      await dusk(w);
    },
  });

/** Loop 2: with the board full, five sorrows in a day. */
const mendFive = (stage: Stage, crew: Crew) => {
  const morning: Agenda = async (w) => {
    await w.talk('tamsin', 'inn_hall', [], w.name === 'rowan' ? 'tamsin-again' : undefined);
    await w.board();
  };
  /** S6 until noon: Lettice, and Pip's boat. */
  const boat: Agenda = async (w) => {
    await w.go('square', 3);
    await w.until('08:00');
    await w.talk('lettice', 'chapel', ['Pip could ring it'], w.name === 'ivy' ? 's6-start' : undefined);
    await w.talk('pip', 'millrace', ["I'll find your boat."]);
    await w.talk('pip', undefined, ["Here's your boat"]);
  };
  return day(stage, crew, {
    // S4 with Ivy, S6 with Ivy.
    rowan: async (w) => {
      await morning(w);
      await boat(w);
      await w.until('10:31');
      await w.talk('bram', 'hollis_yard', ["Bess sold your mother's ring?"], 's4-start');
      await w.until('15:04');
      await w.talk("Elias's gear bench", 'workshop', ['Take the gear key.'], 's6-gear-key');
      await w.talk('The Tide Bell', 'belfry', ['Work the gear loose.'], 's6-gear-loose');
      await w.go('bridge_mid', 2);
      await w.until('16:00');
      await w.talk('bram', 'bridge_mid', ['She pawned it'], 's4-bram');
      await w.go('bridge_mid');
      await w.waitFor('both twins to hear', () => w.seen.some((e) => e.loop === stage.loop() && e.name === 'quests:progressed' && (e.data as { quest: string; stage: number }).quest.endsWith(':s4_twins_quarrel') && (e.data as { stage: number }).stage === 1), 40);
      await w.go('square_well', 3);
      await w.waitFor('S4 mended', () => w.heard("The Twins' Quarrel: mended"), 90);
      await stage.beat('s4-mended', w);
      await w.go('belfry');
      await w.until('18:55');
      await w.waitFor('S6 mended', () => w.heard("The Bellringer's Fear: mended"), 25);
      await stage.beat('s6-mended', w);
    },
    ivy: async (w) => {
      await morning(w);
      await boat(w);
      await w.until('10:31');
      await w.talk('bram', 'hollis_yard', ["Bess sold your mother's ring?"]);
      await w.until('16:00');
      await w.talk('bess', 'chapel_steps', ["He'd rather know"], 's4-bess');
      await w.go('chapel_steps');
      await w.until('18:55');
      await w.talk('pip', 'tower_base', ['Every rung'], 's6-pip');
      await w.go('tower_base');
      await w.waitFor('S6 mended', () => w.heard("The Bellringer's Fear: mended"), 20);
    },
    // S1.
    juno: async (w) => {
      await morning(w);
      await w.until('07:36');
      await w.talk('hal', 'mill_floor', ['owe'], 's1-start');
      await w.until('08:01');
      await w.talk('ada', 'post_office', ["guild's seal"]);
      await w.until('16:01');
      await w.talk('pryce', 'mill_yard', ['That seal was cut last month'], 's1-pryce');
      await w.until('17:00');
      await w.approach(NAMES['hal']!, 'sluice_wheel');
      await w.answer("The note's torn");
      await stage.beat('s1-hal', w);
      await w.close();
      await w.go('sluice_wheel');
      await w.waitFor('S1 mended', () => w.heard("The Miller's Debt: mended"), 40);
      await stage.beat('s1-mended', w);
    },
    // S3, then S2 between its two halves.
    marlow: async (w) => {
      await morning(w);
      await w.until('09:02');
      await w.talk('maren', 'tully_house', ['Who is the lamp for?', 'Let me look for word of him.'], 's3-start');
      await w.until('09:40');
      await w.talk('ned', 'low_lane', ["warden's coin"], 's2-start');
      await w.until('11:01');
      await w.talk('moll', 'pike_bar', ["I'll take that bet.", 'The weir.']);
      await w.go('bridge_mid', 2);
      await w.until('11:50');
      await w.talk('ned', 'bridge_mid', ['Elias wrote that letter'], 's2-ned');
      await w.go('ferry_landing', 3);
      await w.stage.seconds(5);
      for (let i = 0; i < 40; i++) {
        await w.approach(NAMES['gideon']!, 'ferry_landing');
        const done = w.has("Ned's letter is aboard?");
        if (done) await w.answer("Ned's letter is aboard?");
        await w.close();
        if (w.heard("The Courier's Letter: mended")) break;
        await stage.seconds(2);
      }
      await w.waitFor('S2 mended', () => w.heard("The Courier's Letter: mended"), 5);
      await stage.beat('s2-mended', w);
      await w.approach(NAMES['gideon']!, 'ferry_landing');
      if (w.has('lost box')) await w.answer('lost box');
      await w.close();
      if (!w.journal().today.includes('has_dead_letter')) {
        await w.until('14:02');
        await w.talk('ada', 'square', ["I'll look for him."]);
        await w.talk('ada', undefined, ["Biscuit's asleep"]);
        await w.until('15:31');
        await w.talk('ada', 'post_office', ['M. Tully'], 's3-letter');
      }
      await w.until('12:40'); // Maren is home from the post office
      await w.talk('maren', 'tully_house', ['I have a letter'], 's3-maren');
      await w.waitFor('S3 mended', () => w.heard("The Widow's Lamp: mended"), 5);
    },
  });
};

/** Loop 3: the warden (S5), once the miller and the letter are mended. */
const warden = (stage: Stage, crew: Crew) =>
  day(stage, crew, {
    // Rowan hears where the money went and stays with Osric.
    rowan: async (w) => {
      await w.board();
      await w.until('10:31');
      await w.talk('elias', 'weir_bank', ["stone's weeping"], 's5-start');
      await w.until('17:01');
      await w.talk('osric', 'pike_bar', ['repair money']);
      await w.until('18:00');
      await w.talk('osric', 'pike_bar', ['Say it to the town'], 's5-osric');
      await w.go('pike_bar');
      await w.waitFor('S5 mended', () => w.heard("The Warden's Shame: mended"), 90);
    },
    // Ivy saw the breach on the first day, and goes to see it again.
    ivy: async (w) => {
      await w.board();
      await w.until('10:31');
      await w.talk('elias', 'weir_bank', ["stone's weeping"]);
      await w.go('spillway');
      await w.until('18:00');
      await w.stage.seconds(12);
      await stage.beat('s5-spillway', w);
      await w.go('square_well', 2);
      await w.until('18:16');
      await w.talk('osric', 'square_well', ['Tell them, Osric.'], 's5-well');
      await stage.beat('s5-mended', w);
    },
    // Hal opens the sluices at ten now; the twins share their yard.
    juno: async (w) => {
      await w.board();
      await w.until('10:06');
      await w.talk('hal', 'sluice_wheel', [], 'hal-mended');
      await w.until('15:40');
      await w.talk('bram', 'hollis_yard', [], 'twins-mended');
      await w.until('18:35');
      await w.go('bridge_cart', 3);
      await stage.beat('cart', w);
    },
    marlow: async (w) => {
      await w.board();
      await w.until('13:46');
      await w.go('square', 2);
      await stage.beat('gideon-news', w);
      await w.until('18:03');
      await w.talk('maren', 'hill_gate', [], 'maren-gate');
    },
  });

/** Loop 4: Elias and Wren (S7), and Ivy finishes Sedge's rhymes. */
const clockmaker = (stage: Stage, crew: Crew) =>
  day(stage, crew, {
    rowan: async (w) => {
      await w.board();
      await w.until('06:31');
      await w.talk('tamsin', 'inn_hall', ['Elias and Wren again?', 'really fighting about'], 's7-start');
      await w.until('15:03');
      await w.talk('wren', 'inn_rooms', ['Where are you going?']);
      await w.until('17:31');
      await w.talk('tamsin', 'inn_hall', ['Has Wren left anything'], 's7-note');
      await w.talk('tamsin', undefined, ['Wren left you a note']);
      await w.until('18:31');
      await w.talk('wren', 'ferry_landing', ['He should hear it from you'], 's7-wren');
      await w.go('workshop', 2);
      for (let i = 0; i < 45; i++) {
        await w.approach(NAMES['elias']!, 'workshop');
        if (w.has('Read it with her')) break;
        await w.close();
        await stage.seconds(2);
      }
      await w.answer('Read it with her');
      await stage.beat('s7-read', w);
      if (w.has('Continue')) await w.answer('Continue');
      await w.close();
      await w.waitFor('S7 mended', () => w.heard("The Clockmaker's Grief: mended"), 5);
    },
    ivy: async (w) => {
      await w.board();
      // Sedge gives his rhymes out once: a Rhyme-Keeper from an earlier Cycle is not asked again.
      await w.approach(NAMES['sedge']!, 'low_lane');
      const collects = await w.answerIf('Sing me all your rhymes');
      await w.close();
      await w.listen('rhyme_letter', 'bridge_mid', '09:10', '10:00');
      await w.listen('rhyme_bell', 'square_well', '17:00', '18:00');
      await w.listen('rhyme_clock', 'rookery_path', '19:00', '20:00');
      if (collects) await w.talk('sedge', 'rookery_path', ['I have all seven'], 'sedge-sung');
    },
    juno: async (w) => {
      await w.board();
      await w.until('19:20');
      await w.go('low_lane', 3);
      await w.until('20:30');
      await stage.seconds(25);
      await stage.beat('flood', w);
    },
    marlow: async (w) => {
      await w.board();
      await w.until('18:55');
      await w.go('belfry');
      await w.until('20:30');
      await stage.seconds(5);
      await stage.beat('drowned-clockmaker', w);
    },
  });

const WARN = 'Go up Rookery Hill';
/** Loop 5: the last day. All fifteen warned, the four marks, and the bell. */
const lastBell = (stage: Stage, crew: Crew) => {
  const dawn: Agenda = async (w) => {
    await w.talk('elias', 'workshop', ["You asked for help", 'Continue'], w.name === 'rowan' ? 'finale-start' : undefined);
  };
  const warn = async (w: Waker, npc: string, place: string, time: string, beat?: string) => {
    await w.until(time);
    await w.talk(npc, place, [WARN], beat);
  };
  const hold = async (w: Waker, place: string) => {
    await w.go(place);
    await w.until('19:30');
    await w.waitFor('the four marks', () => w.seen.some((e) => e.loop === stage.loop() && e.name === 'quests:progressed' && (e.data as { quest: string; stage: number }).quest.endsWith(':the_last_bell') && (e.data as { stage: number }).stage === 1), 15);
    await stage.beat(`mark-${place}`, w);
    await w.until('20:29');
  };
  return day(
    stage,
    crew,
    {
      rowan: async (w) => {
        await dawn(w);
        await warn(w, 'tamsin', 'inn_hall', '06:10');
        await warn(w, 'hal', 'mill_floor', '07:33', 'warn-hal');
        await warn(w, 'ada', 'post_office', '08:00');
        await warn(w, 'gideon', 'ferry_landing', '08:30');
        await w.until('18:50');
        await w.go('rookery_hill', 6);
        await w.until('19:12');
        await stage.beat('hill-crowd', w);
        await w.talk('elias', 'belfry', [], 'elias-belfry');
        await hold(w, 'belfry');
      },
      ivy: async (w) => {
        await dawn(w);
        await warn(w, 'pip', 'chapel_yard', '06:10');
        await warn(w, 'lettice', 'chapel', '06:20');
        await warn(w, 'bess', 'market_stalls', '08:08');
        await warn(w, 'wren', 'market_stalls', '08:12', 'warn-wren');
        await hold(w, 'bridge_mid');
      },
      juno: async (w) => {
        await dawn(w);
        await warn(w, 'pryce', 'guild_hall', '06:10');
        await warn(w, 'moll', 'pike_bar', '06:30');
        await warn(w, 'osric', 'weir_bank', '08:05');
        await hold(w, 'sluice_wheel');
      },
      marlow: async (w) => {
        await dawn(w);
        await warn(w, 'ned', 'workshop_door', '06:20');
        await warn(w, 'sedge', 'low_lane', '06:40');
        await warn(w, 'bram', 'hollis_yard', '07:00');
        await warn(w, 'maren', 'low_lane', '08:06');
        await hold(w, 'hill_gate');
        await w.bot.moveTo(104, 69, 0);
        await stage.beat('the-last-bell', w);
      },
    },
    true,
  );
};

const STONES = ['The Mill', 'The Letter', 'The Lamp', 'The Twins', 'The Weir', 'The Bell', 'The Clock'];
/** The hill bench, from where everything on the island is in sight or a short walk away. */
const BENCH = { x: 32, y: 30 };
/** The morning after: Calder Mere, the seven stones, and Elias. */
const secondMorning = async (stage: Stage, crew: Crew) => {
  const all = Object.values(crew);
  for (const w of all) await w.waitFor('Calder Mere', () => w.bot.mapId() === 'last-day-of-calder:calder_mere', 150);
  await stage.seconds(6);
  await stage.beat('mere', crew.rowan);
  await Promise.all(
    all.map(async (w, i) => {
      for (const s of [...STONES.slice(i), ...STONES.slice(0, i)]) {
        if (w.bot.find(`Memorial stone: ${s}`) === undefined) await w.bot.moveTo(BENCH.x, BENCH.y);
        await w.talk(`Memorial stone: ${s}`, undefined, [], i === 0 && s === 'The Lamp' ? 'stone-lamp' : undefined);
      }
      await w.bot.moveTo(BENCH.x + i - 1, BENCH.y);
      await w.talk(NAMES['wren_mere']!, undefined, []);
      await w.approach(NAMES['elias_mere']!);
      await w.answerIf('Continue');
      if (i === 0) await stage.beat('elias-mere', w);
      await w.close();
    }),
  );
  await stage.seconds(2);
};

/** The next Cycle's first morning: all of it to do again. */
export const nextCycle = async (stage: Stage, crew: Crew) => {
  const w = crew.rowan;
  await w.waitFor('Calder again', () => w.bot.mapId() === 'last-day-of-calder:calder', 60);
  await stage.seconds(3);
  await w.talk('tamsin', 'inn_hall', []);
  await w.board();
  await stage.beat('next-cycle-board', w);
  await w.listen('hal_debt', 'mill_yard', '07:00', '07:30', 'next-cycle-hal');
};

export const DAYS = [discover, mendFive, warden, clockmaker, lastBell] as const;

/** `first` is the day to begin with, for a town where the days before are already played. */
export const playCycle = async (stage: Stage, crew: Crew, first = 0) => {
  for (const w of Object.values(crew)) w.turnPage(); // loop numbers begin again
  for (const d of DAYS.slice(first)) await d(stage, crew);
  await secondMorning(stage, crew);
};
