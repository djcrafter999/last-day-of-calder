import { defineClient } from '@flagstone-engine/client';
import type { z } from '@flagstone-engine/schema';
import { renderGuide } from './guide.ts';
import { BoardIntent, BoardSent, Fade, JournalSent, type LoopState, type MemoryLine, StateChanged, TakeIntent, loopModule, minutesOf } from './shared.ts';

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
  document.title = 'The Last Day of Calder'; // the login screen's heading and the tab
  const overlay = el('div', 'position:fixed;inset:0;background:rgba(20,18,14,0.6);display:none;z-index:30;align-items:center;justify-content:center;');
  const card = el('div', `${PAPER}padding:14px 18px;width:min(560px,90vw);max-height:80vh;overflow-y:auto;font-size:14px;line-height:1.4;position:relative;`);
  const close = el('button', 'position:absolute;top:8px;right:10px;font-family:Georgia,serif;cursor:pointer;', 'Close');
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
  // In the game, H opens the guide: the login page's link steps aside.
  document.getElementById('calder-guide-link')?.remove();
  let state: LoopState = { cycle: 1, loop: 1, floodHour: '20:00', phase: 'day', mended: [] };
  let journal: Journal = { memories: [], today: [], deeds: [], titles: [] };
  let board: Board = { pins: [], mended: [], plans: [], warned: 0, open: false };
  const lighting = ctx.has('lighting') ? (ctx.use as (id: string) => { time(): string; fraction(): number })('lighting') : null;
  const minutes = () => (lighting === null ? 6 * 60 : lighting.fraction() * 24 * 60);

  // The HUD clock (R38): a clock face, the loop number and the flood hour, in 10-minute steps.
  let clockCanvas: HTMLCanvasElement | null = null;
  let clockText: HTMLElement | null = null;
  ctx.panel({
    id: 'loop-clock',
    title: 'Clock',
    hud: true,
    position: 'top-left',
    mount: (root) => {
      const box = el('div', `${PAPER}display:flex;align-items:center;gap:8px;padding:4px 10px 4px 4px;margin:6px;`);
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
    hand(angle(m, 720), 13, 3);
    hand(angle(m % 60, 60), 20, 2);
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    clockText.textContent = '';
    clockText.append(
      el('div', 'font-size:18px;font-weight:bold;', `${hh}:${mm}`),
      el('div', '', `Loop ${state.loop} · flood ${state.floodHour}`),
    );
  };

  // From 19:50 the edges of the screen darken (R38).
  const dusk = el('div', 'position:fixed;inset:0;pointer-events:none;transition:box-shadow 2s;z-index:5;');
  document.body.append(dusk);
  const drawDusk = () => {
    const m = minutes();
    const flood = minutesOf(state.floodHour);
    const k = m >= flood - 10 && m < flood + 30 ? Math.min(1, (m - (flood - 10)) / 10) : 0;
    dusk.style.boxShadow = k > 0 ? `inset 0 0 ${80 + 120 * k}px ${40 * k}px rgba(10,6,20,${0.5 + 0.4 * k})` : 'none';
  };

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
      const b = el('button', `${PAPER}padding:2px 8px;cursor:pointer;${tab === id ? 'font-weight:bold;' : 'opacity:0.7;'}`, label);
      b.addEventListener('click', () => {
        tab = id;
        drawJournal();
      });
      tabs.append(b);
    }
    journalBody.append(tabs);
    const list = el('div', 'max-height:340px;overflow:auto;font-size:14px;line-height:1.4;');
    if (tab === 'memories') {
      if (journal.memories.length === 0) list.append(el('p', 'font-style:italic;', 'Nothing yet. Be somewhere at the right hour, and listen.'));
      const groups = new Map<string, MemoryLine[]>();
      for (const m of journal.memories) groups.set(m.sorrow, [...(groups.get(m.sorrow) ?? []), m]);
      for (const [sorrow, lines] of groups) {
        list.append(el('h4', 'margin:8px 0 2px;', SORROWS[sorrow] ?? sorrow));
        for (const m of lines.sort((a, b) => a.from.localeCompare(b.from)))
          list.append(el('div', 'margin-left:8px;', `${m.level === 2 ? '●' : '○'} ${m.text} (${where(m)})`));
      }
    } else if (tab === 'today') {
      list.append(el('p', 'font-style:italic;', 'What you carry today is gone at the flood.'));
      if (journal.today.length === 0) list.append(el('div', 'font-style:italic;', 'Nothing yet today.'));
      for (const t of journal.today) list.append(el('div', '', `• ${TODAY[t] ?? t.replace(/_/g, ' ')}`));
    } else {
      list.append(el('div', '', `Cycle ${state.cycle}, loop ${state.loop}. The water comes at ${state.floodHour}.`));
      list.append(el('h4', 'margin:8px 0 2px;', 'Mended'));
      if (state.mended.length === 0) list.append(el('div', 'font-style:italic;', 'Nothing yet.'));
      for (const s of state.mended) list.append(el('div', '', `• ${SORROWS[s] ?? s}`));
      if (journal.deeds.length > 0) {
        list.append(el('h4', 'margin:8px 0 2px;', 'Your deeds'));
        for (const d of journal.deeds) list.append(el('div', '', `• You helped mend ${SORROWS[d] ?? (d === 'last_bell' ? 'the Last Bell' : d)}`));
      }
      if (journal.titles.length > 0) {
        list.append(el('h4', 'margin:8px 0 2px;', 'Titles'));
        for (const t of journal.titles) list.append(el('div', '', `• ${TITLES[t] ?? t.replace(/_/g, ' ')}`));
      }
    }
    journalBody.append(list);
  };
  ctx.panel({
    id: 'loop-journal',
    title: 'Journal',
    key: 'KeyJ',
    position: 'center',
    mount: (root) => {
      journalBody = el('div', `${PAPER}padding:10px;width:440px;`);
      root.append(journalBody);
      drawJournal();
      return () => {
        journalBody = null;
      };
    },
  });

  // The Wakers' Board (B, within 3 tiles of it).
  let boardBody: HTMLElement | null = null;
  const drawBoard = () => {
    if (boardBody === null) return;
    boardBody.textContent = '';
    boardBody.append(el('h3', 'margin:0 0 6px;', "The Wakers' Board"));
    const list = el('div', 'max-height:360px;overflow:auto;font-size:14px;line-height:1.4;');
    const known = new Map(journal.memories.map((m) => [m.secret, m.level]));
    const groups = new Map<string, Board['pins']>();
    for (const p of board.pins) groups.set(p.sorrow, [...(groups.get(p.sorrow) ?? []), p]);
    if (board.pins.length === 0) list.append(el('p', 'font-style:italic;', 'Blank slate. Nobody has pinned anything this Cycle.'));
    for (const [sorrow, pins] of groups) {
      const mended = board.mended.includes(sorrow) ? ' (mended)' : '';
      list.append(el('h4', 'margin:8px 0 2px;', `${SORROWS[sorrow] ?? sorrow}${mended}`));
      for (const p of pins) {
        const row = el('div', 'margin-left:8px;display:flex;gap:8px;align-items:baseline;');
        row.append(el('span', '', `${p.text} (${where(p)}; ${p.by}, loop ${p.loop})`));
        if ((known.get(p.secret) ?? 0) === 0) {
          const take = el('button', 'cursor:pointer;font-size:12px;', 'Take it to heart');
          take.addEventListener('click', () => void ctx.send(TakeIntent, { secret: p.secret }));
          row.append(take);
        }
        list.append(row);
      }
    }
    list.append(el('h4', 'margin:10px 0 2px;', `Plans for today · warned ${board.warned} of 15`));
    if (board.plans.length === 0) list.append(el('div', 'font-style:italic;', 'No plans yet. Post one with /loop:plan.'));
    for (const p of board.plans) list.append(el('div', '', `${p.name}: ${p.text}`));
    boardBody.append(list);
  };
  const boardPanel = ctx.panel({
    id: 'loop-board',
    title: "The Wakers' Board",
    position: 'center',
    mount: (root) => {
      boardBody = el('div', `${SLATE}padding:10px;width:480px;`);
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
  ctx.panel({
    id: 'loop-guide',
    title: 'Guide',
    key: 'KeyH',
    position: 'center',
    mount: (root) => {
      const body = el('div', `${PAPER}padding:14px 18px;width:520px;max-height:70vh;overflow-y:auto;font-size:14px;line-height:1.4;`);
      body.append(renderGuide());
      root.append(body);
      return () => undefined;
    },
  });

  // The ending's white fade (R31).
  const white = el('div', 'position:fixed;inset:0;pointer-events:none;background:#fffdf6;opacity:0;transition:opacity 3s;z-index:20;');
  document.body.append(white);
  ctx.on(Fade, (f) => {
    white.style.opacity = f.to === 'white' ? '1' : '0';
  });

  ctx.on(StateChanged, (s) => {
    state = s;
    drawJournal();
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
  ctx.onFrame(() => {
    const m = Math.floor(minutes());
    if (m === last) return;
    last = m;
    drawClock();
    drawDusk();
  });
  return {};
});
