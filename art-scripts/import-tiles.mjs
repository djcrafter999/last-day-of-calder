/**
 * Imports a sheet drawn with lib/named-sheet.mjs through `npx flagstone art
 * tileset`, with its blocking, opaque and animated tiles, then adds the tags,
 * which the command has no option for.
 *
 *   node art-scripts/buildings.mjs && node art-scripts/import-tiles.mjs buildings
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

for (const name of process.argv.slice(2)) {
  const flags = JSON.parse(readFileSync(`data/art-out/${name}.flags.json`, 'utf8'));
  const args = ['flagstone', 'art', 'tileset', `data/art-out/${name}.png`, '--name', name, '--force'];
  if (flags.blocking.length) args.push('--blocking', flags.blocking.join(','));
  if (flags.opaque.length) args.push('--opaque', flags.opaque.join(','));
  if (flags.animate.length) args.push('--animate', flags.animate.join(';'));
  execFileSync('npx', args, { stdio: ['ignore', 'ignore', 'inherit'] });
  const file = `content/tilesets/${name}.tileset.json`;
  const json = JSON.parse(readFileSync(file, 'utf8'));
  for (const [i, tags] of Object.entries(flags.tags)) json.tiles[i] = { ...json.tiles[i], tags };
  console.log(`imported ${name}: ${json.count} tiles`);
  writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
}
