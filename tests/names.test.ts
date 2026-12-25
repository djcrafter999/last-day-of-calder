import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const content = fileURLToPath(new URL('../content/', import.meta.url));
const json = (dir: string) =>
  readdirSync(content + dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ file: `${dir}/${f}`, text: readFileSync(`${content}${dir}/${f}`, 'utf8') }));

test('names: a townsperson has one surname, everywhere the game writes it', () => {
  const people = json('npcs')
    .map((f) => (JSON.parse(f.text) as { name: string }).name.split(' '))
    .filter((n) => n.length === 2 && !['Old', 'Market', 'The'].includes(n[0]!));
  expect(people.length).toBeGreaterThanOrEqual(15);
  for (const dir of ['npcs', 'dialogues', 'quests', 'calder_secret', 'calder_ending'])
    for (const { file, text } of json(dir))
      for (const [first, last] of people)
        for (const [, found] of text.matchAll(new RegExp(`\\b${first} ([A-Z][a-z]+)`, 'g'))) expect(`${file}: ${first} ${found}`).toBe(`${file}: ${first} ${last}`);
});
