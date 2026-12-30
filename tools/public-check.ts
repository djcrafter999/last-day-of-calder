/**
 * What this repository keeps out and `.github/privacy-check.mjs` can miss:
 * a short password after a hyphenated name or one that starts with a sign,
 * an issue of a private repository in a longer sentence, an email address in
 * a picture, and `.env.sample` files. See CLAUDE.md.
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

interface Rule {
  readonly name: string;
  readonly pattern: RegExp;
  /** Says whether a match is fine after all. */
  readonly allowed?: (match: RegExpExecArray) => boolean;
}

const RULES: Rule[] = [
  { name: 'password or key', pattern: /\b(password|passwd|api[_-]?key|access[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret)['"]?\s*[:=]\s*(['"])[^'"\s]{6,}\2/gi },
  { name: 'issue of a private repository', pattern: /\b(issue|pull request|PR)s? #?\d+[^\n]*\bprivate\b[^\n]*\brepositor/gi },
];

/** The shared check reads addresses in text. In a picture it knows only the most common endings. */
const PICTURE_EMAIL: Rule = {
  name: 'email address',
  pattern: /[\w.%+-]+@([a-z0-9-]+\.)+[a-z]{2,}\b/g, // small letters only: a picture's colours can look like one in capitals
  allowed: ([address]) => /@users\.noreply\.github\.com$|^noreply@(github|anthropic)\.com$|^git@github\.com$|@example\.(com|net|org)$/i.test(address),
};

/** The shared check allows these two as templates. Here only `.env.example` is one. */
const PRIVATE_FILES = /(^|\/)\.env\.(sample|template)$/i;

const git = (...args: string[]): Buffer => execFileSync('git', args, { maxBuffer: 2 ** 30, stdio: ['ignore', 'pipe', 'ignore'] });
const lines = (text: Buffer | string): string[] => text.toString().split('\n').filter(Boolean);

const { values: options } = parseArgs({
  options: { base: { type: 'string' }, text: { type: 'string', multiple: true, default: [] } },
});

const problems = new Set<string>();

const main = (): void => {
  const check = (text: string, where: string, rules = RULES): void => {
    for (const rule of rules)
      for (const match of text.matchAll(rule.pattern))
        if (!rule.allowed?.(match)) problems.add(`${where}:${text.slice(0, match.index).split('\n').length}  ${rule.name}`);
  };
  /**
   * A picture or sound is checked for the readable text in it, such as its
   * metadata. Packed bytes look like a short address now and then, so
   * only the longer runs count.
   */
  const checkBytes = (bytes: Buffer, where: string): void => {
    if (!bytes.subarray(0, 8000).includes(0)) return check(bytes.toString('utf8'), where);
    const readable = bytes.toString('latin1').match(/[\x20-\x7e]{16,}/g) ?? [];
    check(readable.join('\n'), where, [...RULES, PICTURE_EMAIL]);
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
      check(git('show', '-s', '--format=%B', commit).toString(), `commit ${commit.slice(0, 7)}, message`);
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
