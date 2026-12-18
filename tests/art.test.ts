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
