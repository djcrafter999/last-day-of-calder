import { ChatLine } from '@flagstone-engine/chat/shared';
import type { ClientContext } from '@flagstone-engine/client';
import type { loopModule } from './shared.ts';

/** Phones, upright or sideways. Computers keep the chat as it is. */
export const PHONE = '(pointer: coarse) and (max-width: 480px), (pointer: coarse) and (max-height: 480px)';

/**
 * On a phone the chat folds into a button. New lines still show over the town
 * for a while, the town's own (system) lines longest.
 */
export const FOLD_CSS = `
[data-panel="loop-chat-peek"], [data-panel="loop-chat-button"], .calder-chat-peek { display: none; }
@media ${PHONE} {
  body:not([data-chat-open]) .tw-chat { display: none; }
  /* The engine leaves room for its status line, which a phone does not show (theme.ts). */
  .tw-dock-bottom-left { bottom: 8px !important; }
  [data-panel="loop-chat-peek"], [data-panel="loop-chat-button"] { display: block; }
  body:not([data-chat-open]) .calder-chat-peek:not(:empty) {
    display: flex; flex-direction: column; justify-content: flex-end; pointer-events: none;
    box-sizing: border-box; width: calc(100vw - 16px); max-height: calc(100dvh - 196px); overflow: hidden;
    padding: 4px 8px; background: rgba(38, 30, 22, 0.82); border-radius: 6px; color: #f3ead6; font: 13px/1.4 Georgia, serif;
  }
  .calder-chat-peek .town { color: #8ad4ff; }
}
@media (pointer: coarse) and (max-height: 480px) {
  body:not([data-chat-open]) .calder-chat-peek:not(:empty) { width: min(340px, 45vw); }
}
`;

/** The most lines shown over the town at once: the longest overheard scene and its memory fit. */
export const PEEK_LINES = 6;

/** How long a line stays over the town: time to read it, and more for what the town says. */
export const peekMs = (line: { readonly channel: string; readonly text: string }) => (line.channel === 'system' ? 9000 : 5000) + line.text.length * 50;

/** The button's words: how many lines came while the chat was folded. */
export const buttonText = (open: boolean, waiting: number) => (open ? 'Hide chat' : waiting === 0 ? 'Chat' : `Chat (${waiting > 9 ? '9+' : waiting})`);

/** Adds the button and the passing lines. `button` is the look of the game's other buttons. */
export const foldChat = (ctx: Pick<ClientContext<typeof loopModule>, 'panel' | 'on' | 'onFrame' | 'self' | 'bind'>, button: string) => {
  let waiting = 0;
  let toggle: HTMLButtonElement | null = null;
  let peek: HTMLElement | null = null;
  const lines: { el: HTMLElement; left: number }[] = [];
  const isOpen = () => document.body.dataset['chatOpen'] !== undefined;
  const draw = () => {
    if (toggle === null) return;
    toggle.textContent = buttonText(isOpen(), waiting);
    toggle.style.fontWeight = waiting > 0 ? 'bold' : 'normal';
    toggle.style.color = waiting > 0 ? '#9a2a1c' : '#2b2418';
  };
  const setOpen = (open: boolean) => {
    if (open) {
      document.body.dataset['chatOpen'] = '';
      waiting = 0;
      for (const l of lines.splice(0)) l.el.remove();
      const log = document.querySelector('.tw-chat-log');
      if (log !== null) log.scrollTop = log.scrollHeight;
    } else delete document.body.dataset['chatOpen'];
    draw();
  };

  ctx.panel({
    id: 'loop-chat-peek',
    title: 'New chat lines',
    hud: true,
    position: 'bottom-left',
    mount: (root) => {
      root.style.pointerEvents = 'none';
      peek = document.createElement('div');
      peek.className = 'calder-chat-peek';
      root.append(peek);
      return undefined;
    },
  });
  ctx.panel({
    id: 'loop-chat-button',
    title: 'Chat button',
    hud: true,
    position: 'bottom-left',
    mount: (root) => {
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'calder-chat-button';
      toggle.setAttribute('style', `${button}min-height:40px;`);
      toggle.addEventListener('click', (e) => {
        setOpen(!isOpen());
        if (e.detail > 0) toggle?.blur(); // as the buttons under the clock (client.ts)
      });
      root.append(toggle);
      draw();
      return undefined;
    },
  });
  // A phone with a keyboard: Enter opens the folded chat to type in, as it does on a computer.
  ctx.bind('Enter', 'Chat', () => {
    if (isOpen() || !matchMedia(PHONE).matches) return;
    setOpen(true);
    document.querySelector<HTMLInputElement>('.tw-chat-input')?.focus();
  });

  ctx.on(ChatLine, (l) => {
    if (isOpen() || !matchMedia(PHONE).matches) return;
    if (l.entity === null || l.entity !== ctx.self()) waiting++;
    const el = document.createElement('div');
    el.className = l.channel === 'system' ? 'town' : '';
    el.textContent = l.from === '' ? l.text : `${l.from}${l.channel === 'whisper' ? ' whispers' : ''}: ${l.text}`;
    peek?.append(el);
    lines.push({ el, left: peekMs(l) });
    if (lines.length > PEEK_LINES) lines.shift()?.el.remove();
    draw();
  });
  let last = 0;
  ctx.onFrame((nowMs) => {
    const passed = Math.min(1000, nowMs - last);
    last = nowMs;
    // A window may lie over the lines: they wait until it closes.
    if (lines.length === 0 || document.querySelector('.tw-dock-center > .tw-window:not([hidden])') !== null) return;
    for (const l of lines) l.left -= passed;
    while (lines[0] !== undefined && lines[0].left <= 0) lines.shift()?.el.remove();
  });
};
