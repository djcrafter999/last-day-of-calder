import { FOLD_CSS } from './chat-fold.ts';
import { ICONS } from './icons.ts';

/**
 * The UI theme (art-and-audio.md, UI feel): a clockmaker's notebook. Cream
 * paper panels with a thin brass border and serif type; a large, easy
 * dialogue window; the chat on paper. The board panel keeps its chalk on
 * slate (client.ts). Engine panels set some inline styles, so the rules
 * that must win say !important. The ending's white fade (z-index 20) is
 * left alone.
 */
export const INK = '#2b2418';
export const PAPER_BG = '#f3ead6';
export const BRASS = '#a88a4a';
export const RED = '#9a2a1c';

/** White letters on the login page's buttons: the engine's own blue and red are 3.1 and 3.6 to 1 under them. */
export const LOGIN_BUTTON = '#3d5cc8';
export const LOGIN_DANGER = '#b23434';
const LOGIN_CSS = `
.tw-ui-panel button:not(.tw-ui-link) { background: ${LOGIN_BUTTON}; }
.tw-ui-panel button.tw-ui-danger { background: ${LOGIN_DANGER}; }
`;

/** For fingers, on the login page too. Text fields under 16px make Safari zoom the page in when they are tapped. */
const TOUCH_CSS = `
@media (pointer: coarse) {
  html { touch-action: manipulation; }
  .tw-ui-panel input, .tw-chat-input { font-size: 16px !important; }
  .tw-ui-panel button, .tw-chat-tabs button, .tw-window-body button { min-height: 40px; }
  /* Its one line is about the keyboard, and it runs into the chat. */
  #app[data-state="playing"] .tw-status { display: none; }
  .tw-window-title button { min-width: 44px; min-height: 40px; font-size: 20px !important; }
}
`;

/**
 * Second Morning can only be walked on Calder Mere, so its lines leave the
 * tracker anywhere else; the quest, its progress and its entry in the log
 * (L) stay as they are. Stand-in for an engine gap: the quests module cannot
 * leave a quest out of its tracker (docs/engine-notes.md, #124). The
 * tracker is a flat list, so each line is found by counting from the title,
 * and the count stops at the next quest's title.
 */
const EPILOGUE = '[data-quest$=":second_morning"]';
const TRACKER = 'body:not([data-calder-map$=":calder_mere"]) [data-panel="quests:tracker"]';
const LINES = 7; // the longest stage: seven stones
export const EPILOGUE_CSS = `
${Array.from({ length: LINES + 1 }, (_, n) => `${TRACKER} ${EPILOGUE}${' + div:not([data-quest])'.repeat(n)}`).join(',\n')},
${TRACKER}:has(${EPILOGUE}):not(:has([data-quest]:not(${EPILOGUE}))) { display: none !important; }
`;

export const THEME_CSS = `
.tw-panels { font: 14px/1.45 Georgia, 'Times New Roman', serif; }
.tw-window {
  background: ${PAPER_BG} !important;
  color: ${INK} !important;
  border: 2px solid ${BRASS} !important;
  border-radius: 6px !important;
  box-shadow: 0 3px 14px rgba(30, 20, 10, 0.45);
}
.tw-window-title {
  background: #e4d3ab !important;
  color: ${INK} !important;
  border-bottom: 1px solid ${BRASS};
  font: italic 600 14px Georgia, serif;
  border-radius: 4px 4px 0 0 !important;
}
.tw-window-title { align-items: center; }
.tw-window-title button { color: ${INK} !important; min-width: 32px; min-height: 24px; }
.tw-window-body { padding: 8px 12px !important; }
.tw-window button { font-family: Georgia, serif; }

/* The dialogue window: this game is mostly reading. The board's list of notes can be longer than the screen, so it scrolls. */
[data-panel="dialogue:window"] .tw-window-body { box-sizing: border-box; min-width: min(464px, calc(100vw - 20px)) !important; max-width: min(600px, calc(100vw - 20px)) !important; max-height: max(70vh, calc(100dvh - 180px)); overflow-y: auto; }
[data-panel="dialogue:window"] .tw-window-body > div { font-size: 17px; line-height: 1.5; }
[data-panel="dialogue:window"] div[style*="font-weight: bold"] { color: ${RED} !important; font-size: 15px; letter-spacing: 0.05em; text-transform: uppercase; }
[data-panel="dialogue:window"] button[data-choice] {
  background: #ebdfc2 !important;
  color: ${INK} !important;
  border: 1px solid ${BRASS} !important;
  padding: 5px 9px !important;
  font: 15px Georgia, serif !important;
  box-sizing: border-box;
  max-width: 100%;
}
[data-panel="dialogue:window"] button[data-choice]:hover { background: #e0cfa4 !important; }

/* The chat: paper tabs over a dark ink wash, so its coloured lines stay readable. */
.tw-chat { font: 13px/1.4 Georgia, serif !important; }
.tw-chat-tabs button { background: #e4d3ab !important; color: #5a4a30 !important; border-color: ${BRASS} !important; font-family: Georgia, serif !important; }
.tw-chat-tabs button.active { background: ${PAPER_BG} !important; color: ${INK} !important; font-weight: bold !important; text-decoration: underline; text-underline-offset: 3px; }
.tw-chat-log { background: rgba(38, 30, 22, 0.88) !important; border: 1px solid ${BRASS}; color: #f3ead6; }
.tw-chat-input { background: ${PAPER_BG} !important; color: ${INK} !important; border-color: ${BRASS} !important; font-family: Georgia, serif !important; }
.tw-chat-input::placeholder { color: #5a4a30; opacity: 1; }
.tw-status { font-family: Georgia, serif; }

/* The quest tracker and log share the paper. */
[data-panel^="quests"] { color: ${INK}; }
/* The engine writes these colours for a dark window, on the elements themselves. On paper they were 1.2 to 1. */
[data-panel="quests:log"] .tw-window-body div { color: ${INK} !important; }
[data-panel="quests:log"] .tw-window-body button { background: #ebdfc2; color: ${INK}; border: 1px solid ${BRASS}; border-radius: 4px; padding: 3px 9px; font-size: 14px; cursor: pointer; }
[data-panel="quests:log"] .tw-window-body { box-sizing: border-box; max-width: calc(100vw - 20px); max-height: calc(100dvh - 60px); overflow-y: auto; }

/* Phones: the chat leaves room to see the town. */
@media (max-width: 480px) {
  .tw-dock-bottom-left { max-width: none; }
  .tw-chat { width: calc(100vw - 16px) !important; }
  .tw-dock-top-left { max-width: 190px; }
  .tw-dock-top-right { max-width: calc(100vw - 210px); }
  [data-panel="quests:tracker"] { min-width: 0 !important; }
}
@media (max-width: 480px), (max-height: 480px) {
  .tw-window-body { padding: 4px 8px !important; }
  .tw-chat-log { height: 72px !important; }
}
@media (max-height: 480px) {
  .tw-chat { width: min(300px, 40vw) !important; }
  [data-panel="dialogue:window"] .tw-window-body { max-height: calc(100dvh - 56px); }
}
/* Two open windows one over the other: under each other they would not fit. */
@media (max-width: 480px), (max-height: 900px) {
  .tw-dock-center { display: grid; grid-template-columns: 100vw; max-width: none; justify-items: center; }
  .tw-dock-center > * { grid-area: 1 / 1; }
}
${TOUCH_CSS}
${FOLD_CSS}
${EPILOGUE_CSS}`;

/**
 * Fits the page to a phone, from the login page on.
 * ENGINE-GAP: #127. The engine's page has no viewport tag, so a phone lays it out
 * 980px wide and shrinks it. Remove when the page has one (docs/engine-notes.md, gap 8).
 */
export const fitPhone = () => {
  if (document.querySelector('meta[name=viewport]') === null) {
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1';
    document.head.append(meta);
  }
  const style = document.createElement('style');
  style.textContent = `${TOUCH_CSS}${LOGIN_CSS}.tw-ui-panel { box-sizing: border-box; max-width: calc(100vw - 16px); max-height: 100dvh; overflow-y: auto; }
.tw-ui-row input { min-width: 0; }`;
  document.head.append(style);
};

/** Adds the theme's stylesheet once. */
export const applyTheme = () => {
  if (document.getElementById('calder-theme') !== null) return;
  const style = document.createElement('style');
  style.id = 'calder-theme';
  style.textContent = THEME_CSS;
  document.head.append(style);
};

/** A sign from icons.ts as a small canvas, `scale` screen pixels per art pixel. */
export const sign = (name: string, ink = INK, accent = RED, scale = 2): HTMLCanvasElement => {
  const rows = ICONS[name] ?? [];
  const c = document.createElement('canvas');
  c.width = 11 * scale;
  c.height = 11 * scale;
  c.style.cssText = 'vertical-align:-4px;image-rendering:pixelated;margin-right:6px;';
  const g = c.getContext('2d');
  if (g === null) return c;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      g.fillStyle = ch === 'a' ? accent : ink;
      g.fillRect(x * scale, y * scale, scale, scale);
    }),
  );
  return c;
};
