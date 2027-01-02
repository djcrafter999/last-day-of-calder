/**
 * Measures every piece of text on the page as it is really drawn: its size and
 * its contrast with what is behind it (WCAG AA: 4.5 to 1), at noon, dusk, night
 * and in the flood, with each window open, on a computer and on phones.
 *
 *   npx flagstone dev --port 5199            (in another terminal)
 *   node tools/readability.ts [--url http://127.0.0.1:5199] [--out data/captures/readability] [--only 390x664] [--browser <chromium>]
 *
 * Names and speech over heads are drawn by the engine on the canvas and are not
 * covered here: `mapText` in flagstone.config.ts sets them (tests/engine.test.ts). It moves the clock on and its own characters about with admin commands.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { type Browser, type Page, chromium } from 'playwright';

const { values } = parseArgs({
  options: { url: { type: 'string', default: 'http://127.0.0.1:5199' }, out: { type: 'string', default: 'data/captures/readability' }, only: { type: 'string' }, browser: { type: 'string' } },
});
const { token } = JSON.parse(readFileSync(new URL('../data/admin.json', import.meta.url), 'utf8')) as { token: string };
const admin = async (line: string) => {
  const r = await fetch(new URL('/admin/command', values.url), { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ line }) });
  return JSON.stringify(await r.json());
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const SIZES = [
  { w: 1280, h: 720, touch: false },
  { w: 640, h: 360, touch: false }, // a 1280x720 window at 200 %
  { w: 390, h: 664, touch: true },
  { w: 320, h: 568, touch: true },
  { w: 750, h: 342, touch: true },
];
/** With the miller's debt mended the flood comes at 20:30, in the darkest light of the day. */
const HOURS = ['12:00', '19:00', '20:05', '20:32'];
/** The smallest text that passes, in CSS pixels, and the least contrast. */
const MIN_PX = 12;
const MIN_CONTRAST = 4.5;

interface Line { text: string; px: number; contrast: number; panel: string }

/** Each text's box twice: once without its letters, once filled with their colour, so opacity and shade count. */
const measure = async (page: Page, tries = 3): Promise<Line[]> => {
  const found = await page.evaluate(() => {
    const out: { id: number; text: string; px: number; panel: string; box: number[] }[] = [];
    let id = 0;
    document.querySelectorAll('[data-rd]').forEach((e) => e.removeAttribute('data-rd'));
    const windows = [...document.querySelectorAll('.tw-window:not([hidden])')];
    for (const e of document.querySelectorAll<HTMLElement>('body *')) {
      const own = [...e.childNodes].filter((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '');
      const holder = e instanceof HTMLInputElement && e.type === 'text' && e.placeholder !== '';
      if (own.length === 0 && !holder) continue;
      if (['STYLE', 'SCRIPT'].includes(e.tagName)) continue;
      const range = document.createRange();
      if (own[0] !== undefined) range.selectNodeContents(own[0]);
      const r = holder ? e.getBoundingClientRect() : range.getBoundingClientRect();
      let [x0, y0, x1, y1] = [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right), Math.min(innerHeight, r.bottom)];
      for (let up = e.parentElement; up !== null; up = up.parentElement) {
        if (getComputedStyle(up).overflowY === 'visible') continue; // only what a scrolling box shows
        const u = up.getBoundingClientRect();
        const rim = 3; // its border
        [x0, y0, x1, y1] = [Math.max(x0, u.left + rim), Math.max(y0, u.top + rim), Math.min(x1, u.right - rim), Math.min(y1, u.bottom - rim)];
      }
      if (x1 - x0 < 4 || y1 - y0 < 4) continue;
      // Under an open window, which may lie over part of it.
      const under = windows.some((w) => {
        const o = w.getBoundingClientRect();
        return !w.contains(e) && o.left < x1 && o.right > x0 && o.top < y1 && o.bottom > y0;
      });
      if (under) continue;
      const panel = e.closest<HTMLElement>('[data-panel]')?.dataset.panel ?? (e.closest('.tw-ui-panel') ? 'login' : e.className || e.tagName);
      e.dataset.rd = String(++id);
      e.dataset.top = String(e.getBoundingClientRect().top);
      const colour = holder ? getComputedStyle(e, '::placeholder').color : getComputedStyle(e).color;
      e.style.setProperty('--rd', colour);
      out.push({ id, text: (holder ? e.placeholder : (own[0]?.textContent ?? '')).trim().slice(0, 50), px: parseFloat(getComputedStyle(e).fontSize), panel, box: [x0, y0, x1 - x0, y1 - y0] });
    }
    return out;
  });
  const shot = async (css: string) => {
    const tag = await page.addStyleTag({ content: css });
    const png = (await page.screenshot({ scale: 'css' })).toString('base64');
    await tag.evaluate((e) => (e as HTMLElement).remove());
    return png;
  };
  const ON = '[data-rd]'.repeat(5); // to win over the theme's own !important rules
  const calm = '*{transition:none!important}';
  const behind = await shot(`${calm}${ON}{color:transparent!important;text-shadow:none!important}${ON}::placeholder{color:transparent!important}`);
  const ink = await shot(`${calm}${ON}{color:transparent!important;text-shadow:none!important;background:var(--rd)!important}${ON}::placeholder{color:transparent!important}`);
  // The clock redraws itself and new lines push the chat up: a text that moved between the two pictures is measured again.
  const still = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-rd]')].filter((e) => `${e.getBoundingClientRect().top}` === e.dataset.top).map((e) => Number(e.dataset.rd)));
  if (still.length < found.length && tries > 1) return measure(page, tries - 1);
  // Read the pixels in a page of its own: the game's page stays as it is.
  const reader = await page.context().newPage();
  const ratios = await reader.evaluate(
    async ({ behind, ink, boxes }) => {
      const pixels = async (b64: string) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(img, 0, 0);
        return g;
      };
      const [a, b] = [await pixels(behind), await pixels(ink)];
      const lum = (d: Uint8ClampedArray, i: number) => {
        const f = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(d[i]!) + 0.7152 * f(d[i + 1]!) + 0.0722 * f(d[i + 2]!);
      };
      return boxes.map(([x, y, w, h]) => {
        const at = [Math.ceil(x!), Math.ceil(y!), Math.max(1, Math.floor(w!) - 1), Math.max(1, Math.floor(h!) - 1)] as const;
        const [p, q] = [a.getImageData(...at).data, b.getImageData(...at).data];
        const all: number[] = [];
        for (let i = 0; i < p.length; i += 4) {
          const [l, m] = [lum(p, i), lum(q, i)];
          all.push((Math.max(l, m) + 0.05) / (Math.min(l, m) + 0.05));
        }
        all.sort((s, t) => s - t);
        return all[Math.floor(all.length * 0.05)] ?? 0; // the worst twentieth, not one stray pixel
      });
    },
    { behind, ink, boxes: found.map((f) => f.box) },
  );
  await reader.close();
  return found.map((f, i) => ({ id: f.id, text: f.text, px: f.px, panel: f.panel, contrast: Math.round((ratios[i] ?? 0) * 10) / 10 })).filter((f) => still.includes(f.id));
};

type Seen = Line & { where: string };
const seen: Seen[] = [];

const visit = async (page: Page, size: (typeof SIZES)[number], hour: string, who: string) => {
  const look = async (name: string) => {
    await wait(250);
    const where = `${size.w}x${size.h} ${hour} ${name}`;
    for (const l of await measure(page)) seen.push({ ...l, where });
    await page.screenshot({ path: `${values.out}/${where.replace(/[ :]/g, '-')}.png` });
  };
  await look('town');
  const fold = page.locator('.calder-chat-button');
  if (await fold.isVisible()) {
    await fold.tap();
    await look('chat');
    await fold.tap();
  }
  // Every window in the daylight and in the flood; between them only what the light falls on.
  if (hour !== HOURS[0] && hour !== HOURS.at(-1)) return;
  for (const [key, name, more] of [['KeyJ', 'journal', 2], ['KeyH', 'guide', 0], ['KeyL', 'log', 0], ['KeyO', 'sound', 0]] as const) {
    await page.keyboard.press(key);
    await look(name);
    for (let i = 0; i < more; i++) {
      await page.keyboard.press('KeyT');
      await look(`${name}-${i + 2}`);
    }
    if (name === 'journal') await page.keyboard.press('KeyT');
    await page.keyboard.press(key);
  }
  // The board stands by the inn's bar; everyone starts next to it.
  await admin(`teleport ${who} 45 82 0`);
  await wait(900);
  await page.keyboard.press('KeyE');
  await page.locator('[data-panel="dialogue:window"]:not([hidden])').waitFor({ timeout: 4000 }).then(() => look('dialogue'), () => console.log(`${size.w}x${size.h} ${hour}: no dialogue`));
  await page.locator('[data-panel="dialogue:window"] .tw-window-title button').click({ timeout: 1000 }).catch(() => undefined);
  await page.keyboard.press('KeyB');
  await look('board');
  await page.keyboard.press('KeyB');
  await admin(`teleport ${who} 64 79 0`);
};

mkdirSync(values.out, { recursive: true });
const browser: Browser = await chromium.launch(values.browser === undefined ? {} : { executablePath: values.browser });
const players: { page: Page; size: (typeof SIZES)[number]; who: string }[] = [];
await admin('loop:reset');
for (const size of SIZES.filter((s) => values.only === undefined || values.only.split(',').includes(`${s.w}x${s.h}`))) {
  const id = `${size.w}x${size.h}`;
  const context = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 1, ...(size.touch ? { isMobile: true, hasTouch: true } : {}) });
  const page = await context.newPage();
  await page.goto(values.url);
  await page.waitForSelector('.tw-ui-login');
  for (const l of await measure(page)) seen.push({ ...l, where: `${id} login` });
  await page.screenshot({ path: `${values.out}/${id}-login.png` });
  const who = `read_${size.w}`;
  await page.goto(`${values.url}/?name=${who}`);
  await page.waitForSelector('#app[data-state="playing"]');
  players.push({ page, size, who });
  for (const s of ['hal_debt', 'quarrel', 'elias_letter', 'bram_ring']) await admin(`flags:set ${who} memory.${s} ${s === 'quarrel' ? 1 : 2}`);
  await admin(`quests:start ${who} last-day-of-calder:first_bell`);
  await admin(`teleport ${who} 64 79 0`);
}
await admin('loop:mend s1');
for (const hour of HOURS) {
  // The clock cannot be stopped, so everyone looks at once, in the minutes after the hour.
  await admin('loop:reset');
  await admin(`loop:skip ${hour}`);
  await Promise.all(
    players.map(async (p) => {
      await admin(`teleport ${p.who} 64 79 0`);
      await wait(1200);
      const fold = p.page.locator('.calder-chat-button');
      if (await fold.isVisible()) await fold.tap();
      for (const text of ['Bridge at noon?', '/g Who has the mill?', `/w ${p.who} a note to myself`, '/nonsense']) {
        await p.page.locator('.tw-chat-input').evaluate((e) => (e as HTMLInputElement).focus());
        await p.page.keyboard.type(text);
        await p.page.keyboard.press('Enter');
      }
      if (await fold.isVisible()) await fold.tap();
    }),
  );
  await admin('chat:announce The river is over the mark.');
  await wait(300);
  await Promise.all(players.map((p) => visit(p.page, p.size, hour, p.who)));
}
await admin('loop:unmend s1');
await browser.close();
writeFileSync(`${values.out}/results.json`, JSON.stringify(seen, null, 1));

/** One line per panel and text, with the worst place it was seen. */
const worst = new Map<string, Seen>();
const faults = seen.filter((l) => l.px < MIN_PX || l.contrast < MIN_CONTRAST);
for (const l of faults) {
  const key = `${l.panel}|${l.text.replace(/\d+/g, '0')}`;
  const old = worst.get(key);
  if (old === undefined || l.contrast < old.contrast) worst.set(key, l);
}
console.log(`${seen.length} texts measured; smallest ${Math.min(...seen.map((l) => l.px))}px, least contrast ${Math.min(...seen.map((l) => l.contrast))}`);
for (const l of worst.values()) console.log(`${l.contrast} to 1, ${l.px}px  ${l.panel}  "${l.text}"  (${l.where})`);
process.exit(worst.size === 0 ? 0 : 1);
