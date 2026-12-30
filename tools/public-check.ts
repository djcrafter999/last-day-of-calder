/**
 * What this repository keeps out besides what `.github/privacy-check.mjs`
 * finds: email addresses in any text, short passwords, "Requested by" lines,
 * issues of a private repository in plain words, the plugin's name outside
 * its setting, and private kinds of file. See CLAUDE.md.
 *
 *   node tools/public-check.ts                      every tracked file
 *   node tools/public-check.ts --base origin/main   also the branch's name, commits and every file version in them
 *   node tools/public-check.ts --text body.md       also a text you are about to post (repeat for more)
 *
 * On a pull request CI runs it with --base and reads the title and
 * description from the event. It never prints what it matched. In CI, whose
 * log is public, it only says how many problems there are.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const inCi = Boolean(process.env.CI);

/** The one file that may name the private plugin the project uses. */
const SETTINGS = '.claude/settings.json';

interface Rule {
  readonly name: string;
  readonly pattern: RegExp;
  /** Says whether a match is fine after all. */
  readonly allowed?: (match: RegExpExecArray, where: string) => boolean;
}

const RULES: Rule[] = [
  { name: 'password or key', pattern: /\b(password|passwd|api[_-]?key|access[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret)['"]?\s*[:=]\s*(['"])[^'"\s]{6,}\2/gi },
  { name: 'requester line', pattern: /\bRequested by \*\*/gi },
  {
    name: 'email address',
    pattern: /[\w.%+-]+@([a-z0-9-]+\.)+[a-z]{2,}\b/g, // small letters only: a picture's colours can look like one in capitals
    allowed: ([address]) => /@users\.noreply\.github\.com$|^noreply@(github|anthropic)\.com$|^git@github\.com$|@example\.(com|net|org)$/i.test(address),
  },
  { name: 'issue of a private repository', pattern: /\b(issue|pull request|PR)s? #?\d+[^\n]*\bprivate\b[^\n]*\brepositor/gi },
];

/** Files that are private whatever is in them. */
const PRIVATE_FILES = /(^|\/)(\.env(\.(?!example$)[^/]*)?|[^/]+\.(pem|key|p12|pfx|db|db-wal|db-shm|sqlite3?)|id_(rsa|ecdsa|ed25519))$/i;

const git = (...args: string[]): Buffer => execFileSync('git', args, { maxBuffer: 2 ** 30, stdio: ['ignore', 'pipe', 'ignore'] });
const lines = (text: Buffer | string): string[] => text.toString().split('\n').filter(Boolean);

/** Names of the plugins in the settings that are not public, so that this file need not name them. */
const pluginNames = ((): string[] => {
  if (!existsSync(SETTINGS)) return [];
  const settings = JSON.parse(readFileSync(SETTINGS, 'utf8')) as { extraKnownMarketplaces?: Record<string, unknown> };
  return Object.keys(settings.extraKnownMarketplaces ?? {}).map((name) => name.toLowerCase());
})();

/** A pattern for a name: case does not matter, nor a space, hyphen or underscore in it. */
const wordPattern = (word: string): RegExp => {
  const body = word.split(/[\s_-]+/).map((part) => part.replace(/[$()*+./?[\\\]^{|}]/g, '\\$&')).join('[\\s_-]*');
  return new RegExp(body, 'giu');
};

const { values: options } = parseArgs({
  options: { base: { type: 'string' }, text: { type: 'string', multiple: true, default: [] } },
});

const problems = new Set<string>();

const main = (): void => {
  const names: Rule[] = [
    ...pluginNames.map((name): Rule => ({ name: 'private plugin', pattern: wordPattern(name), allowed: (_, where) => where === SETTINGS })),
  ];

  const check = (text: string, where: string, rules = [...RULES, ...names]): void => {
    for (const rule of rules)
      for (const match of text.matchAll(rule.pattern))
        if (!rule.allowed?.(match, where)) problems.add(`${where}:${text.slice(0, match.index).split('\n').length}  ${rule.name}`);
  };
  /**
   * A picture or sound is checked for the readable text in it, such as its
   * metadata. Packed bytes look like a short address now and then, so the
   * general rules read only the longer runs.
   */
  const checkBytes = (bytes: Buffer, where: string): void => {
    if (!bytes.subarray(0, 8000).includes(0)) return check(bytes.toString('utf8'), where);
    const readable = bytes.toString('latin1').match(/[\x20-\x7e]{4,}/g) ?? [];
    check(readable.join('\n'), where, names);
    check(readable.filter((run) => run.length >= 16).join('\n'), where, RULES);
  };
  const checkPath = (path: string): void => {
    check(path, 'file name');
    if (PRIVATE_FILES.test(path)) problems.add(`${path}  private kind of file`);
  };

  const files = git('ls-files', '-z').toString().split('\0').filter(Boolean);
  for (const file of files) {
    checkPath(file);
    if (existsSync(file)) checkBytes(readFileSync(file), file);
  }

  if (options.base) {
    // What a later commit removed is still public in the earlier one.
    const range = `${options.base}..${process.env.PUBLIC_CHECK_HEAD || 'HEAD'}`;
    check(process.env.GITHUB_HEAD_REF || git('branch', '--show-current').toString(), 'branch name');
    for (const commit of lines(git('rev-list', range))) {
      const [people = '', ...message] = git('show', '-s', '--format=%an <%ae> %cn <%ce>%n%B', commit).toString().split('\n');
      check(people, `commit ${commit.slice(0, 7)}, author or committer`);
      check(message.join('\n'), `commit ${commit.slice(0, 7)}, message`);
    }
    for (const line of lines(git('rev-list', '--objects', range))) {
      const [object = '', path] = [line.slice(0, 40), line.slice(41)];
      if (!path || git('cat-file', '-t', object).toString().trim() !== 'blob') continue;
      checkPath(path);
      checkBytes(git('cat-file', 'blob', object), path);
    }
  }

  for (const file of options.text) check(readFileSync(file, 'utf8'), file);

  if (process.env.GITHUB_EVENT_PATH) {
    const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')) as { pull_request?: { title: string; body: string | null } };
    if (event.pull_request) {
      check(event.pull_request.title, 'pull request title');
      check(event.pull_request.body ?? '', 'pull request description');
    }
  }

  if (!problems.size) return console.log('Public check: nothing private found.');
  process.exitCode = 1;
  if (inCi) return console.log(`::error::Public check: ${problems.size} problem(s). Run "node tools/public-check.ts --base origin/main" locally to see where.`);
  console.log(`Public check: ${problems.size} problem(s). What matched is not shown.`);
  for (const problem of problems) console.log(`  ${problem}`);
};

try {
  main();
} catch (error) {
  // An error can quote what it was reading, so a public log gets none of it.
  console.log(inCi ? '::error::Public check: could not run. Run it locally to see why.' : error);
  process.exitCode = 2;
}
