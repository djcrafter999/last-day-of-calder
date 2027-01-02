import { defineClient } from '@flagstone-engine/client';
import type {} from '@flagstone-engine/audio/client';
import { LightSource } from '@flagstone-engine/lighting/shared';
import type { z } from '@flagstone-engine/schema';
import { foldChat } from './chat-fold.ts';
import { renderGuide } from './guide.ts';
import { markRing } from './mark-ring.ts';
import { onPanelOpen } from './panels.ts';
import { applyTheme, fitLogin, sign } from './theme.ts';
import { AMBIENT, BoardIntent, BoardSent, Fade, JournalSent, type LoopState, MARK_LIGHT, type MemoryLine, StateChanged, TakeIntent, loopModule, minutesOf, musicFor, nearestAmbient } from './shared.ts';

type Journal = z.output<(typeof JournalSent)['schema']>;
type Board = z.output<(typeof BoardSent)['schema']>;

/** Today flags as plain notes (the journal's Today tab). */
const TODAY: Record<string, string> = {
  ada_trust: 'Ada trusts you today.',
  moll_favour: 'Moll owes you a favour.',
  lettice_trust: 'Lettice trusts you today.',
  pip_trust: 'Pip trusts you today.',
  has_dead_letter: "You carry Tobin's letter.",
  has_gear_key: "You carry Elias's gear key.",
  has_note: "You carry Wren's note.",
  has_parcel: "You carry Lettice's hymn sheets.",
  saw_breach: 'You saw the spillway breach.',
  wager_lost: "You lost Moll's wager.",
};
const TITLES: Record<string, string> = { rhyme_keeper: 'Rhyme-Keeper', last_bell: 'Ringer of the Last Bell', keeper: 'Keeper of Calder' };
const SORROWS: Record<string, string> = {
  first: 'The First Bell',
  s1: "The Miller's Debt",
  s2: "The Courier's Letter",
  s3: "The Widow's Lamp",
  s4: "The Twins' Quarrel",
  s5: "The Warden's Shame",
  s6: "The Bellringer's Fear",
  s7: "The Clockmaker's Grief",
  side: 'Odds and ends',
  rhymes: "Sedge's rhymes",
};

const PAPER = 'background:#f3ead6;color:#2b2418;border:2px solid #a88a4a;border-radius:6px;font-family:Georgia,serif;';
/** Each sorrow's sign (art-scripts/signs.mjs), beside its heading in the journal and on the board. */
const SIGN_OF: Record<string, string> = { first: 'bell', s1: 'wheel', s2: 'letter', s3: 'lamp', s4: 'hands', s5: 'weir', s6: 'bell', s7: 'clock', side: 'journal', rhymes: 'plan' };
/** A heading with its sign. */
const heading = (text: string, icon: string | undefined, ink?: string, accent?: string) => {
  const h = el('h4', 'margin:10px 0 3px;display:flex;align-items:center;');
  if (icon !== undefined) h.append(sign(icon, ink, accent));
  h.append(document.createTextNode(text));
  return h;
};
const SLATE = 'background:#2c3438;color:#e8e6df;border:3px solid #7a5a32;border-radius:4px;font-family:Georgia,serif;';

/** Builds an element with text (never HTML: everything shown may come from content or players). */
const el = (tag: string, style = '', text?: string) => {
  const e = document.createElement(tag);
  if (style !== '') e.setAttribute('style', style);
  if (text !== undefined) e.textContent = text;
  return e;
};

const where = (m: MemoryLine) => `${m.place.replace(/_/g, ' ')}, ${m.from}-${m.to}`;

// On the login page (before any module starts): a "How to play" link that opens the guide.
if (typeof document !== 'undefined' && document.getElementById('calder-guide-link') === null) {
  fitLogin();
  const overlay = el('div', 'position:fixed;inset:0;background:rgba(20,18,14,0.6);display:none;z-index:30;align-items:center;justify-content:center;');
  const card = el('div', `${PAPER}padding:14px 18px;width:min(560px,90vw);box-sizing:border-box;max-height:calc(100dvh - 24px);overflow-y:auto;font-size:14px;line-height:1.4;position:relative;`);
  const close = el('button', 'position:sticky;float:right;top:0;padding:8px 14px;font-family:Georgia,serif;cursor:pointer;', 'Close');
  close.addEventListener('click', () => {
    overlay.style.display = 'none';
  });
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.style.display = 'none';
  });
  card.append(close, renderGuide());
  overlay.append(card);
  const link = el('a', `${PAPER}position:fixed;left:12px;bottom:12px;padding:6px 12px;z-index:25;cursor:pointer;text-decoration:none;`, 'How to play');
  link.id = 'calder-guide-link';
  link.setAttribute('href', '#guide');
  link.addEventListener('click', (e) => {
    e.preventDefault();
    overlay.style.display = 'flex';
  });
  const add = () => document.body.append(link, overlay);
  if (document.body === null) document.addEventListener('DOMContentLoaded', add);
  else add();
}

export const loop = defineClient(loopModule, (ctx) => {
  applyTheme();
  // In the game, H opens the guide: the login page's link steps aside.
  document.getElementById('calder-guide-link')?.remove();
  let state: LoopState = { cycle: 1, loop: 1, floodHour: '20:00', phase: 'day', mended: [] };
  let journal: Journal = { memories: [], today: [], deeds: [], titles: [] };
  let board: Board = { pins: [], mended: [], plans: [], warned: 0, open: false };
  const lighting = ctx.has('lighting') ? (ctx.use as (id: string) => { time(): string; fraction(): number })('lighting') : null;
  const minutes = () => (lighting === null ? 6 * 60 : lighting.fraction() * 24 * 60);

  // The sound of the day (R39): phase music on Calder, and the placed ambience near the river, mill and square.
  const audio = ctx.has('audio') ? ctx.use('audio') : null;
  const NS = 'last-day-of-calder';
  let ending = false;
  let music: string | null = null;
  const onCalder = () => ctx.map()?.id === `${NS}:calder`;
  const setMusic = () => {
    const want = onCalder() && !ending ? `${NS}:${musicFor(minutes(), state.phase)}` : null;
    if (want === music) return;
    music = want;
    audio?.loop('loop-music', want);
  };
  ctx.onMapEnter(setMusic);
  ctx.onAnyEvent((name, data) => {
    // The ending scene plays its own music once (R31): the phase music makes way for it.
    if (name === 'audio:play' && String((data as { id?: unknown }).id).endsWith(':music_ending')) {
      ending = true;
      setMusic();
    }
  });
  const nextAmbient = new Map<string, number>();
  const ambience = (nowMs: number) => {
    const self = ctx.self();
    const at = self === null ? undefined : ctx.entity(self)?.position;
    if (audio === null || at === undefined || at.floor !== 0 || !onCalder()) return;
    const hour = minutes() / 60;
    for (const src of AMBIENT) {
      if (src.hours !== undefined && (hour < src.hours[0] || hour >= src.hours[1])) continue;
      if ((nextAmbient.get(src.sound) ?? 0) > nowMs) continue;
      const near = nearestAmbient(src, at.x, at.y);
      if (near.distance > 14) continue; // beyond every ambient sound's range
      nextAmbient.set(src.sound, nowMs + src.every * 1000);
      audio.play(`${NS}:${src.sound}`, { x: near.x, y: near.y, floor: 0 });
    }
  };


  // The HUD clock (R38): a clock face, the loop number and the flood hour, in 10-minute steps.
  let clockCanvas: HTMLCanvasElement | null = null;
  let clockText: HTMLElement | null = null;
  ctx.panel({
    id: 'loop-clock',
    title: 'Clock',
    hud: true,
    position: 'top-left',
    mount: (root) => {
      const box = el('div', `${PAPER}display:flex;width:fit-content;align-items:center;gap:8px;padding:4px 10px 4px 4px;margin:6px;`);
      clockCanvas = el('canvas') as HTMLCanvasElement;
      clockCanvas.width = 56;
      clockCanvas.height = 56;
      clockText = el('div', 'font-size:14px;line-height:1.3;');
      box.append(clockCanvas, clockText);
      root.append(box);
      return undefined;
    },
  });
  const drawClock = () => {
    if (clockCanvas === null || clockText === null) return;
    const m = Math.floor(minutes() / 10) * 10;
    const g = clockCanvas.getContext('2d');
    if (g === null) return;
    const c = 28;
    g.clearRect(0, 0, 56, 56);
    g.fillStyle = '#efe2bf';
    g.strokeStyle = '#8a6a2a';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(c, c, 25, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = '#c8a860';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(c, c, 22.5, 0, Math.PI * 2);
    g.stroke();
    // the twelve hour marks, longer at the quarters
    g.strokeStyle = '#5a4a30';
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const r0 = h % 3 === 0 ? 17 : 19.5;
      g.lineWidth = h % 3 === 0 ? 2 : 1;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      g.lineTo(c + Math.cos(a) * 22, c + Math.sin(a) * 22);
      g.stroke();
    }
    const angle = (minutesOfDay: number, per: number) => ((minutesOfDay % per) / per) * Math.PI * 2 - Math.PI / 2;
    // The flood hour, a red mark on the rim.
    const f = angle(minutesOf(state.floodHour), 720);
    g.strokeStyle = '#b02020';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(c, c, 23, f - 0.12, f + 0.12);
    g.stroke();
    const hand = (a: number, len: number, w: number) => {
      g.strokeStyle = '#2b2418';
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(c, c);
      g.lineTo(c + Math.cos(a) * len, c + Math.sin(a) * len);
      g.stroke();
    };
    hand(angle(m, 720), 12, 3);
    hand(angle(m % 60, 60), 18, 2);
    g.fillStyle = '#a88a4a';
    g.beginPath();
    g.arc(c, c, 2.5, 0, Math.PI * 2);
    g.fill();
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    clockText.textContent = '';
    clockText.append(
      el('div', 'font-size:18px;font-weight:bold;', `${hh}:${mm}`),
      el('div', '', `Loop ${state.loop} · flood ${state.floodHour}`),
    );
  };

  // From 19:50 the edges of the screen darken (R38): the town's edges, under the clock, the chat and the windows.
  const dusk = el('div', 'position:absolute;inset:0;pointer-events:none;transition:box-shadow 2s;');
  dusk.id = 'calder-dusk';
  const town = document.querySelector('.tw-panels')?.parentElement?.querySelector(':scope > canvas');
  if (town) town.after(dusk);
  else document.body.append(dusk);
  const drawDusk = () => {
    const m = minutes();
    const flood = minutesOf(state.floodHour);
    const k = m >= flood - 10 && m < flood + 30 ? Math.min(1, (m - (flood - 10)) / 10) : 0;
    dusk.style.boxShadow = k > 0 ? `inset 0 0 ${80 + 120 * k}px ${40 * k}px rgba(10,6,20,${0.5 + 0.4 * k})` : 'none';
  };

  // The reset goes from the darkest hour to the morning in one frame: a dark cover lifts instead, so the light comes up slowly.
  const night = el('div', 'position:absolute;inset:0;pointer-events:none;background:#14141f;opacity:0;');
  night.id = 'calder-night';
  dusk.after(night);
  const wake = () => {
    night.style.transition = 'none';
    night.style.opacity = '0.85';
    void night.offsetWidth; // so the browser draws it dark before it lifts
    night.style.transition = 'opacity 2.5s ease-in';
    night.style.opacity = '0';
  };

  // A ring on the ground around each open mark of a two-player moment: by day its pale light cannot be seen.
  ctx.effect({
    id: 'loop:marks',
    slot: 'world',
    draw: () =>
      [...ctx.entities()].flatMap((e) => {
        const at = e.position;
        return at !== undefined && e.get(LightSource)?.color === MARK_LIGHT ? markRing(at.x, at.y, at.floor) : [];
      }),
  });

  // The journal (J): Memories, Today, The Town.
  let tab: 'memories' | 'today' | 'town' = 'memories';
  let journalBody: HTMLElement | null = null;
  const drawJournal = () => {
    if (journalBody === null) return;
    journalBody.textContent = '';
    const tabs = el('div', 'display:flex;gap:6px;margin-bottom:8px;');
    for (const [id, label] of [
      ['memories', 'Memories'],
      ['today', 'Today'],
      ['town', 'The Town'],
    ] as const) {
      const b = el('button', `${PAPER}padding:2px 8px;cursor:pointer;min-height:32px;${tab === id ? 'font-weight:bold;' : 'opacity:0.7;'}`, label);
      b.dataset.tab = id; // so the engine keeps the keyboard focus on it in the redrawn journal
      b.addEventListener('click', () => {
        tab = id;
        drawJournal();
      });
      tabs.append(b);
    }
    journalBody.append(tabs);
    const list = el('div', 'max-height:min(340px,calc(100dvh - 130px));overflow:auto;font-size:14px;line-height:1.4;');
    if (tab === 'memories') {
      if (journal.memories.length === 0) list.append(el('p', 'font-style:italic;', 'Nothing yet. Be somewhere at the right hour, and listen.'));
      const groups = new Map<string, MemoryLine[]>();
      for (const m of journal.memories) groups.set(m.sorrow, [...(groups.get(m.sorrow) ?? []), m]);
      for (const [sorrow, lines] of groups) {
        list.append(heading(SORROWS[sorrow] ?? sorrow, SIGN_OF[sorrow]));
        for (const m of lines.sort((a, b) => a.from.localeCompare(b.from))) {
          // Witnessed (level 2) or only heard (level 1).
          const row = el('div', 'margin-left:8px;display:flex;align-items:flex-start;');
          const icon = sign(m.level === 2 ? 'witnessed' : 'heard', '#2b2418', '#9a2a1c', 1);
          icon.title = m.level === 2 ? 'Witnessed' : 'Heard';
          icon.style.margin = '4px 6px 0 0';
          row.append(icon, el('span', '', `${m.text} (${where(m)})`));
          list.append(row);
        }
      }
    } else if (tab === 'today') {
      list.append(el('p', 'font-style:italic;', 'What you carry today is gone at the flood.'));
      if (journal.today.length === 0) list.append(el('div', 'font-style:italic;', 'Nothing yet today.'));
      for (const t of journal.today) list.append(el('div', '', `• ${TODAY[t] ?? t.replace(/_/g, ' ')}`));
    } else {
      list.append(el('div', '', `Cycle ${state.cycle}, loop ${state.loop}. The water comes at ${state.floodHour}.`));
      list.append(heading('Mended', 'clock'));
      if (state.mended.length === 0) list.append(el('div', 'font-style:italic;', 'Nothing yet.'));
      for (const s of state.mended) {
        const row = el('div', 'display:flex;align-items:center;');
        row.append(sign(SIGN_OF[s] ?? 'journal', '#2b2418', '#9a2a1c', 1), el('span', '', SORROWS[s] ?? s));
        list.append(row);
      }
      if (journal.deeds.length > 0) {
        list.append(heading('Your deeds', 'hands'));
        for (const d of journal.deeds) list.append(el('div', '', `• You helped mend ${SORROWS[d] ?? (d === 'last_bell' ? 'the Last Bell' : d)}`));
      }
      if (journal.titles.length > 0) {
        list.append(heading('Titles', 'title'));
        for (const t of journal.titles) list.append(el('div', '', `• ${TITLES[t] ?? t.replace(/_/g, ' ')}`));
      }
    }
    journalBody.append(list);
  };
  const journalPanel = ctx.panel({
    id: 'loop-journal',
    title: 'Journal',
    key: 'KeyJ',
    position: 'center',
    mount: (root) => {
      journalBody = el('div', `${PAPER}box-sizing:border-box;padding:10px;width:min(464px,calc(100vw - 36px));`);
      root.append(journalBody);
      drawJournal();
      return () => {
        journalBody = null;
      };
    },
  });

  const journalSound = onPanelOpen(journalPanel, () => audio?.play('last-day-of-calder:page_turn'));

  // The Wakers' Board (B, within 3 tiles of it).
  let boardBody: HTMLElement | null = null;
  const drawBoard = () => {
    if (boardBody === null) return;
    boardBody.textContent = '';
    const title = el('h3', 'margin:0 0 6px;display:flex;align-items:center;font-weight:normal;letter-spacing:0.03em;');
    title.append(sign('board', '#e8e6df', '#e8d080'), document.createTextNode("The Wakers' Board"));
    boardBody.append(title);
    const list = el('div', 'max-height:min(360px,calc(100dvh - 130px));overflow:auto;font-size:14px;line-height:1.4;');
    const known = new Map(journal.memories.map((m) => [m.secret, m.level]));
    const groups = new Map<string, Board['pins']>();
    for (const p of board.pins) groups.set(p.sorrow, [...(groups.get(p.sorrow) ?? []), p]);
    if (board.pins.length === 0) list.append(el('p', 'font-style:italic;', 'Blank slate. Nobody has pinned anything this Cycle.'));
    for (const [sorrow, pins] of groups) {
      const mended = board.mended.includes(sorrow) ? ' (mended)' : '';
      list.append(heading(`${SORROWS[sorrow] ?? sorrow}${mended}`, SIGN_OF[sorrow], '#e8e6df', '#e8d080'));
      for (const p of pins) {
        const row = el('div', 'margin-left:8px;display:flex;gap:8px;align-items:baseline;');
        row.append(el('span', '', `${p.text} (${where(p)}; ${p.by}, loop ${p.loop})`));
        if ((known.get(p.secret) ?? 0) === 0) {
          const take = el('button', 'cursor:pointer;font:12px Georgia,serif;background:transparent;color:#e8d080;border:1px dashed #e8d080;border-radius:3px;padding:5px 7px;white-space:nowrap;', 'Take it to heart');
          take.dataset.secret = p.secret;
          take.addEventListener('click', () => void ctx.send(TakeIntent, { secret: p.secret }));
          row.append(take);
        }
        list.append(row);
      }
    }
    list.append(heading(`Plans for today · warned ${board.warned} of 15`, 'warned', '#e8e6df', '#e8d080'));
    if (board.plans.length === 0) list.append(el('div', 'font-style:italic;', 'No plans yet. Post one with /plan.'));
    for (const p of board.plans) list.append(el('div', '', `${p.name}: ${p.text}`));
    boardBody.append(list);
  };
  const boardPanel = ctx.panel({
    id: 'loop-board',
    title: "The Wakers' Board",
    position: 'center',
    mount: (root) => {
      boardBody = el('div', `${SLATE}box-sizing:border-box;padding:10px;width:min(506px,calc(100vw - 36px));`);
      root.append(boardBody);
      drawBoard();
      return () => {
        boardBody = null;
      };
    },
  });
  // T turns the journal's page while it is open (the tabs are also buttons).
  ctx.bind('KeyT', 'Journal: next tab', () => {
    if (journalBody === null) return;
    tab = tab === 'memories' ? 'today' : tab === 'today' ? 'town' : 'memories';
    drawJournal();
  });
  ctx.bind('KeyB', "Wakers' Board", () => {
    if (boardPanel.isOpen) boardPanel.close();
    else void ctx.send(BoardIntent, {});
  });

  // The player guide (H; #68).
  const guidePanel = ctx.panel({
    id: 'loop-guide',
    title: 'Guide',
    key: 'KeyH',
    position: 'center',
    mount: (root) => {
      const body = el('div', `${PAPER}box-sizing:border-box;padding:14px 18px;width:min(560px,calc(100vw - 36px));font-size:14px;line-height:1.4;`);
      body.append(renderGuide());
      root.append(body);
      return () => undefined;
    },
  });

  // Buttons for the journal and the guide under the clock, and on touch screens for the quest log and the sound: a phone has no J, H, L or O.
  // They stand in the place of the engine's own row (windowButtons in flagstone.config.ts).
  ctx.panel({
    id: 'loop-buttons',
    title: 'Journal and guide',
    hud: true,
    position: 'top-left',
    mount: (root) => {
      // Two on a line: a longer row covers the tiles beside the player on a small phone held sideways.
      const row = el('div', 'display:flex;flex-wrap:wrap;gap:6px;margin:0 6px;max-width:160px;');
      for (const [id, label, panel] of [
        ['loop-journal', 'Journal', journalPanel],
        ['loop-guide', 'Guide', guidePanel],
      ] as const) {
        const b = el('button', `${PAPER}padding:4px 10px;min-height:32px;font-size:14px;cursor:pointer;`, label);
        b.dataset.opens = id;
        b.addEventListener('click', (e) => {
          // One at a time: two windows do not fit on a phone.
          for (const other of [journalPanel, guidePanel]) if (other !== panel) other.close();
          panel.toggle();
          if (e.detail > 0) b.blur(); // clicked: no focus ring on it while the player walks on with the keys
        });
        row.append(b);
      }
      for (const [id, label] of [
        ['quests:log', 'Quests'],
        ['audio:settings', 'Sound'],
      ] as const) {
        const b = el('button', `${PAPER}padding:4px 10px;min-height:32px;font-size:14px;cursor:pointer;`, label);
        b.className = 'calder-touch-only';
        b.dataset.opens = id;
        b.addEventListener('click', (e) => {
          for (const other of [journalPanel, guidePanel]) other.close();
          ctx.openPanel(id);
          if (e.detail > 0) b.blur();
        });
        row.append(b);
      }
      root.append(row);
      return undefined;
    },
  });

  foldChat(ctx, `${PAPER}padding:4px 12px;font-size:14px;cursor:pointer;`);

  // The ending's white fade (R31).
  const white = el('div', 'position:fixed;inset:0;pointer-events:none;background:#fffdf6;opacity:0;transition:opacity 3s;z-index:20;');
  document.body.append(white);
  ctx.on(Fade, (f) => {
    white.style.opacity = f.to === 'white' ? '1' : '0';
    if (f.to !== 'white') ending = false;
  });

  ctx.on(StateChanged, (s) => {
    if (state.phase === 'flood' && s.phase === 'day') wake();
    state = s;
    drawJournal();
    setMusic();
  });
  ctx.on(JournalSent, (j) => {
    journal = j;
    drawJournal();
    drawBoard();
  });
  ctx.on(BoardSent, (b) => {
    board = b;
    if (b.open && !boardPanel.isOpen) boardPanel.open();
    drawBoard();
  });

  let last = -1;
  ctx.onFrame((nowMs) => {
    ambience(nowMs);
    journalSound();
    const m = Math.floor(minutes());
    if (m === last) return;
    last = m;
    drawClock();
    drawDusk();
    setMusic();
  });
  return {};
});
