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
.tw-window-title button { color: ${INK} !important; }
.tw-window-body { padding: 8px 12px !important; }
.tw-window button { font-family: Georgia, serif; }

/* The dialogue window: this game is mostly reading. The board's list of notes can be longer than the screen, so it scrolls. */
[data-panel="dialogue:window"] .tw-window-body { box-sizing: border-box; min-width: 464px !important; max-width: 600px !important; max-height: 70vh; overflow-y: auto; }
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
.tw-chat-tabs button.active { background: ${PAPER_BG} !important; color: ${INK} !important; }
.tw-chat-log { background: rgba(38, 30, 22, 0.72) !important; border: 1px solid ${BRASS}; color: #f3ead6; }
.tw-chat-input { background: ${PAPER_BG} !important; color: ${INK} !important; border-color: ${BRASS} !important; font-family: Georgia, serif !important; }
.tw-status { font-family: Georgia, serif; }

/* The quest tracker and log share the paper. */
[data-panel^="quests"] { color: ${INK}; }
${EPILOGUE_CSS}`;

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
