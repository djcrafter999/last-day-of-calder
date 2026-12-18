import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const content = fileURLToPath(new URL('../content/', import.meta.url));
const json = (path: string) => JSON.parse(fs.readFileSync(content + path, 'utf8'));

// M5 (#57, #58): no sprite draws from a placeholder image.
test('art: no sprite uses a placeholder image', () => {
  const sprites = fs.readdirSync(content + 'sprites').filter((f) => f.endsWith('.sprite.json'));
  const placeholders = sprites.filter((f) => String(json(`sprites/${f}`).image).startsWith('placeholder'));
  expect(placeholders).toEqual([]);
});

test('art: every NPC has a sprite of its own', () => {
  const npcs = fs.readdirSync(content + 'npcs').filter((f) => f.endsWith('.json'));
  const shared = npcs.filter((f) => json(`npcs/${f}`).sprite !== `last-day-of-calder:${f.replace('.json', '')}`);
  expect(shared).toEqual([]);
});

test('art: each memorial stone carries its own sign', () => {
  const entities: { id: string; props?: { animation?: string } }[] = json('maps/calder_mere/entities.json');
  const stones = entities.filter((e) => e.id.startsWith('stone_')).map((e) => e.props?.animation);
  expect(stones).toHaveLength(7);
  expect(new Set(stones).size).toBe(7);
  const anims = Object.keys(json('sprites/objects.sprite.json').animations);
  for (const a of stones) expect(anims).toContain(a);
});

// #62: the themed panels' text is readable (WCAG AA: 4.5:1 for body text) at 100 % zoom.
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('ui: text on the paper, slate and chat panels passes a contrast check', async () => {
  const { INK, PAPER_BG, RED } = await import('../modules/loop/theme.ts');
  expect(contrast(INK, PAPER_BG)).toBeGreaterThan(7); // journal, dialogue, windows
  expect(contrast(RED, PAPER_BG)).toBeGreaterThan(4.5); // the speaker's name
  expect(contrast(INK, '#ebdfc2')).toBeGreaterThan(7); // dialogue choices
  expect(contrast('#e8e6df', '#2c3438')).toBeGreaterThan(7); // the board's chalk on slate
  // The chat's ink wash (rgba(38,30,22,0.72)) over the brightest ground (paper-white light): still dark enough for cream text.
  const wash = (c: number, under: number) => Math.round(c * 0.72 + under * 0.28);
  const over = `#${[38, 30, 22].map((c) => wash(c, 255).toString(16).padStart(2, '0')).join('')}`;
  expect(contrast('#f3ead6', over)).toBeGreaterThan(4.5);
});
