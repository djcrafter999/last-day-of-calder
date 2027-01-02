/**
 * Plays the game by touch on emulated phones, tablets and small windows, and
 * lists what a player cannot reach there: login, walking, talking, the
 * journal, the board, the guide and the chat, upright, sideways and turned while playing.
 *
 *   npx flagstone dev --port 5199            (in another terminal)
 *   node tools/small-screens.ts [--url http://127.0.0.1:5199] [--out data/captures/small] [--only 390x664,750x342] [--browser <chromium>]
 *
 * Chromium's device emulation, not a real phone: Safari, on-screen keyboards
 * and browser bars are not covered. Writes a picture of each step and
 * results.json. It moves its own characters about with admin commands.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { type Browser, type Page, chromium } from 'playwright';

const { values } = parseArgs({
  options: { url: { type: 'string', default: 'http://127.0.0.1:5199' }, out: { type: 'string', default: 'data/captures/small' }, only: { type: 'string' }, browser: { type: 'string' } },
});
const { token } = JSON.parse(readFileSync(new URL('../data/admin.json', import.meta.url), 'utf8')) as { token: string };
const admin = (line: string) =>
  fetch(new URL('/admin/command', values.url), { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ line }) });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The page a browser leaves for the game, in CSS pixels. `touch` sizes are phones and tablets. */
const SIZES = [
  { name: 'small phone (iPhone SE, first)', w: 320, h: 568, touch: true },
  { name: 'Android phone (Galaxy S24)', w: 360, h: 780, touch: true },
  { name: 'iPhone 13 to 15', w: 390, h: 664, touch: true },
  { name: 'large phone (Pixel 7)', w: 412, h: 839, touch: true },
  { name: 'small phone, sideways', w: 568, h: 320, touch: true },
  { name: 'Android phone, sideways', w: 780, h: 360, touch: true },
  { name: 'iPhone 13 to 15, sideways', w: 750, h: 342, touch: true },
  { name: 'large phone, sideways', w: 863, h: 360, touch: true },
  { name: 'tablet (iPad Mini)', w: 768, h: 1024, touch: true },
  { name: 'tablet, sideways', w: 1024, h: 768, touch: true },
  { name: 'small laptop window', w: 1024, h: 600, touch: false },
  { name: 'laptop window', w: 1280, h: 640, touch: false },
] as const;
type Size = (typeof SIZES)[number];

/** What of a window is off the screen, how large its text looks, and its smallest button, in real CSS pixels. */
const measure = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const e = document.querySelector(sel);
    if (e === null) return null;
    const r = e.getBoundingClientRect();
    if (r.width === 0) return null;
    const scale = window.visualViewport?.scale ?? 1;
    const cut = Math.round(Math.max(0, -r.left, -r.top, r.right - innerWidth, r.bottom - innerHeight));
    const wide = [...e.querySelectorAll('*'), e].reduce((n, c) => Math.max(n, getComputedStyle(c).overflowX === 'visible' ? 0 : c.scrollWidth - c.clientWidth), 0);
    const buttons = [...e.querySelectorAll('button, input')].map((b) => b.getBoundingClientRect()).filter((b) => b.width > 0);
    return {
      box: [r.left, r.top, r.width, r.height].map(Math.round),
      cut,
      wide,
      text: Math.round(parseFloat(getComputedStyle(e.querySelector('[data-dialogue-text], .tw-window-body div, label, div') ?? e).fontSize) * scale * 10) / 10,
      button: buttons.length === 0 ? null : Math.round(Math.min(...buttons.map((b) => Math.min(b.width, b.height))) * scale),
    };
  }, selector);

const play = async (browser: Browser, size: Size, who: string, row: number) => {
  const id = `${size.w}x${size.h}`;
  const context = await browser.newContext({
    viewport: { width: size.w, height: size.h },
    screen: { width: size.w, height: size.h },
    deviceScaleFactor: 2,
    ...(size.touch ? { isMobile: true, hasTouch: true } : {}),
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const result: Record<string, unknown> = { size: id, device: size.name };
  page.on('pageerror', (e) => (result['pageError'] = e.message));
  const step = async (name: string, act: () => Promise<unknown>) => {
    try {
      result[name] = await act();
    } catch (e) {
      result[name] = `FAIL ${(e as Error).message.split('\n')[0]}`;
    }
    await page.screenshot({ path: `${values.out}/${id}-${name}.png` });
  };
  const tap = (selector: string) => (size.touch ? page.locator(selector).first().tap() : page.locator(selector).first().click());
  const self = async () => ((await page.getAttribute('#app', 'data-self')) ?? '0,0').split(',').map(Number) as [number, number];
  /** Taps the tile `dx`,`dy` from the player, who stands in the middle. */
  const tapTile = async (dx: number, dy: number) => {
    const at = await page.evaluate(() => [innerWidth, innerHeight] as const);
    const tile = 32 * Math.max(1, Math.floor(Math.min(...at) / 384));
    const [x, y] = [at[0] / 2 + dx * tile, at[1] / 2 + dy * tile];
    await (size.touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  };

  await page.goto(values.url);
  await step('01-login', async () => {
    await page.waitForSelector('.tw-ui-login');
    return { ...(await measure(page, '.tw-ui-login')), layout: await page.evaluate(() => innerWidth) };
  });
  await step('02-guide-before', async () => {
    await tap('#calder-guide-link');
    await wait(200);
    const m = await measure(page, '#calder-guide-link + div > div');
    await tap('#calder-guide-link + div button');
    return m;
  });
  await step('03-enter', async () => {
    await page.fill('[name=username]', who);
    await page.fill('[name=password]', 'small-screens-password');
    await tap('.tw-ui-login button[type=submit]');
    // Somebody who left a moment ago goes straight back into the game.
    const playing = '#app[data-state="playing"]';
    await page.waitForSelector(`.tw-ui-characters, .tw-ui-error, ${playing}`);
    if ((await page.locator(playing).count()) > 0) return 'ok';
    if ((await page.locator('.tw-ui-error').count()) > 0) {
      await tap('.tw-ui-login .tw-ui-link');
      await tap('.tw-ui-login button[type=submit]');
      await page.waitForSelector('.tw-ui-characters');
    }
    const m = await measure(page, '.tw-ui-characters');
    if ((await page.locator('.tw-ui-characters li').count()) === 0) {
      await page.fill('[name=character]', who);
      await tap('.tw-ui-characters form button');
    }
    await tap('.tw-ui-characters li button');
    await page.waitForSelector('#app[data-state="playing"]');
    return m;
  });
  for (const s of ['hal_debt', 'quarrel', 'elias_letter', 'bram_ring']) await admin(`flags:set ${who} memory.${s} 2`);
  await admin(`quests:start ${who} last-day-of-calder:first_bell`);
  await admin(`teleport ${who} 72 ${row} 0`);
  await wait(1500);
  await step('04-hud', async () => ({
    clock: await measure(page, '[data-panel="loop-clock"]'),
    quests: await measure(page, '[data-panel="quests:tracker"]'),
    chat: await measure(page, '[data-panel="chat"]'),
    covered: await page.evaluate(() => {
      const area = (s: string) => {
        const r = document.querySelector(s)?.getBoundingClientRect();
        return r === undefined ? 0 : r.width * r.height;
      };
      return Math.round((100 * (area('[data-panel="chat"]') + area('[data-panel="loop-clock"]') + area('[data-panel="quests:tracker"]'))) / (innerWidth * innerHeight));
    }),
  }));
  await step('05-walk', async () => {
    const a = await self();
    await tapTile(3, 0);
    await wait(1800);
    const b = await self();
    return a[0] + 3 === b[0] && a[1] === b[1] ? 'ok' : `from ${a} to ${b}`;
  });
  await admin(`teleport ${who} 45 83 0`);
  await wait(1200);
  await step('06-talk', async () => {
    const [x, y] = await self();
    await tapTile(44 - x, 82 - y);
    await page.waitForSelector('[data-panel="dialogue:window"]:not([hidden])');
    return measure(page, '[data-panel="dialogue:window"]');
  });
  await step('07-board', async () => {
    await tap('[data-choice="0"]');
    await page.waitForSelector('[data-panel="loop-board"]:not([hidden])');
    await wait(400);
    return measure(page, '[data-panel="loop-board"]');
  });
  await step('08-board-closed', async () => {
    await tap('[data-panel="loop-board"] .tw-window-title button');
    return (await page.locator('[data-panel="loop-board"]').isVisible()) ? 'still open' : 'ok';
  });
  for (const [n, key, panel] of [
    ['09-journal', 'KeyJ', 'loop-journal'],
    ['10-guide', 'KeyH', 'loop-guide'],
    ['11-questlog', 'KeyL', 'quests:log'],
    ['11-sound', 'KeyO', 'audio:settings'],
  ] as const) {
    await step(n, async () => {
      const button = page.locator(`[data-opens="${panel}"]`);
      const byTouch = (await button.count()) > 0 && (await button.isVisible());
      if (byTouch) await tap(`[data-opens="${panel}"]`);
      else await page.keyboard.press(key);
      await page.waitForSelector(`[data-panel="${panel}"]:not([hidden])`);
      return { ...(await measure(page, `[data-panel="${panel}"]`)), byTouch };
    });
    await tap(`[data-panel="${panel}"] .tw-window-title button`).catch(() => (result[`${n}-close`] = 'cannot close'));
  }
  await step('12-two-windows', async () => {
    const [x, y] = await self();
    await tapTile(44 - x, 82 - y);
    await page.waitForSelector('[data-panel="dialogue:window"]:not([hidden])');
    await page.keyboard.press('KeyJ');
    await wait(300);
    const m = [await measure(page, '[data-panel="dialogue:window"]'), await measure(page, '[data-panel="loop-journal"]')];
    await tap('[data-panel="loop-journal"] .tw-window-title button');
    await tap('[data-panel="dialogue:window"] .tw-window-title button');
    return m;
  });
  await admin(`teleport ${who} 72 ${row} 0`);
  await wait(800);
  await step('13-turned', async () => {
    await page.setViewportSize({ width: size.h, height: size.w });
    await wait(500);
    const canvas = await page.locator('#app > canvas').first().boundingBox();
    const [a] = await self();
    await tapTile(1, 0);
    await wait(900);
    const [b] = await self();
    const ok = canvas?.width === size.h && canvas.height === size.w && b === a + 1;
    await page.setViewportSize({ width: size.w, height: size.h });
    return ok ? 'ok' : `canvas ${canvas?.width}x${canvas?.height}, from ${a} to ${b}`;
  });
  const fold = page.locator('.calder-chat-button');
  if (await fold.isVisible()) {
    await step('14-chat-folded', async () => {
      if (await page.locator('.tw-chat').isVisible()) return 'the chat is not folded';
      await admin('chat:announce The river is over the mark.');
      await page.waitForFunction(() => document.querySelector('.calder-chat-peek')?.textContent?.includes('over the mark'));
      const text = await fold.innerText();
      if (!/\(\d/.test(text)) return `the button says ${text}`;
      return { peek: await measure(page, '.calder-chat-peek'), button: await measure(page, '.calder-chat-button') };
    });
    await tap('.calder-chat-button');
  } else if (size.touch && Math.min(size.w, size.h) <= 480) result['14-chat-folded'] = 'no chat button';
  await step('15-chat', async () => {
    await tap('.tw-chat-input');
    await page.keyboard.type('Bridge at noon?');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.tw-chat-log')?.textContent?.includes('Bridge at noon?'));
    if (!(await fold.isVisible())) return 'ok';
    const said = await measure(page, '[data-panel="chat"]');
    await tap('.calder-chat-button');
    return (await page.locator('.tw-chat').isVisible()) ? 'the chat does not fold again' : said;
  });
  await context.close();
  return result;
};

mkdirSync(values.out, { recursive: true });
const browser = await chromium.launch(values.browser === undefined ? {} : { executablePath: values.browser });
const todo = SIZES.filter((s) => values.only === undefined || values.only.split(',').includes(`${s.w}x${s.h}`));
const results: Record<string, unknown>[] = [];
await Promise.all(
  ['small_a', 'small_b', 'small_c'].map(async (who, i) => {
    for (let s = todo.shift(); s !== undefined; s = todo.shift()) results.push(await play(browser, s, who, 78 + i));
  }),
);
await browser.close();
writeFileSync(`${values.out}/results.json`, JSON.stringify(results, null, 1));

/** Everything in a result that a player would trip over: a failed step, or a window past the edge of the screen. */
const faults = (v: unknown, path = ''): string[] => {
  if (typeof v === 'string') return path !== 'size' && path !== 'device' && v !== 'ok' ? [`${path}: ${v}`] : [];
  if (v === null || typeof v !== 'object') return [];
  const o = v as Record<string, unknown>;
  const own = (['cut', 'wide'] as const).filter((k) => typeof o[k] === 'number' && o[k] > 2).map((k) => `${path}: ${k} by ${String(o[k])}px`);
  return [...own, ...Object.entries(o).flatMap(([k, c]) => faults(c, path === '' ? k : `${path}.${k}`))];
};
let bad = 0;
for (const r of results) {
  const f = faults(r);
  bad += f.length;
  console.log(`${String(r['size'])} (${String(r['device'])}): ${f.length === 0 ? 'ok' : `\n  ${f.join('\n  ')}`}`);
}
process.exit(bad === 0 ? 0 : 1);
