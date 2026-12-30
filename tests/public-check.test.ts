import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeEach, expect, test } from 'vitest';

// The check in tools/public-check.ts, run on small repositories. The samples
// are made up, and put together here so that this file passes the check too.
const tool = fileURLToPath(new URL('../tools/public-check.ts', import.meta.url));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'public-check-'));
afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const NO_REPLY = 'bot@users.noreply.github.com';
const PASSWORD = ['db-password', '"hunter22"'].join(': '); // the shared check misses it after a hyphen
let repo = '';

const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, stdio: 'pipe' }).toString();
const write = (file: string, text: string | Buffer) => {
  fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
  fs.writeFileSync(path.join(repo, file), text);
};
const commit = (message: string) => {
  git('add', '-A');
  git('-c', 'user.name=Bot', '-c', `user.email=${NO_REPLY}`, 'commit', '-q', '--allow-empty', '-m', message);
};
const run = (args: string[] = [], env: Record<string, string> = {}) => {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CI|GITHUB_|PUBLIC_CHECK_)/.test(k)));
  const { status, stdout, stderr } = spawnSync(process.execPath, [tool, ...args], { cwd: repo, env: { ...clean, ...env }, encoding: 'utf8' });
  return { status, out: stdout + stderr };
};

beforeEach(() => {
  repo = fs.mkdtempSync(path.join(root, 'repo-'));
  git('init', '-q', '-b', 'main');
  write('README.md', 'A game about a bell. See https://github.com/djcrafter999/flagstone-engine/issues/9\n');
  commit('start');
  git('checkout', '-q', '-b', 'work');
});

test('public check: a clean repository passes', () => {
  commit('maps: add the mill');
  expect(run(['--base', 'main'])).toMatchObject({ status: 0 });
});

test.each([
  ['password or key', PASSWORD],
  ['password or key', ['password', '"$hunter2"'].join(': ')],
  ['issue of a private repository', ['issue', '12, which came up after a long talk about the bell and the flood, in the private repository'].join(' ')],
])('public check: a file with a %s fails, and the match is not printed', (name, sample) => {
  write('notes.md', `One line.\nThen ${sample} here.\n`);
  commit('docs: notes');
  const { status, out } = run();
  expect(status).toBe(1);
  expect(out).toContain(`notes.md:2  ${name}`);
  expect(out).not.toContain(sample);
});

test('public check: a match in a picture\'s metadata is found', () => {
  write('c.png', Buffer.concat([Buffer.from([0x89, 0x50, 0, 0]), Buffer.from(`Author: ${['someone', 'mail.de'].join('@')}\0`)]));
  commit('c');
  expect(run().out).toContain('c.png:1  email address');
});

test('public check: a private kind of file fails', () => {
  write('deploy/.env.sample', 'PORT=1\n');
  commit('deploy');
  expect(run().out).toContain('deploy/.env.sample  private kind of file');
});

test('public check: what a later commit removed still fails', () => {
  write('notes.md', `${PASSWORD}\n`);
  commit('one');
  write('notes.md', 'gone\n');
  commit('two');
  expect(run().status).toBe(0);
  expect(run(['--base', 'main']).out).toContain('notes.md:1  password or key');
});

test("public check: a commit's message is checked", () => {
  commit(`fix\n\n${PASSWORD}`);
  expect(run(['--base', 'main']).out).toContain('message:3  password or key');
});

test('public check: in CI the title and description count, and the log says only how many', () => {
  const event = path.join(repo, '..', 'event.json');
  const env = { CI: 'true', GITHUB_EVENT_PATH: event };
  fs.writeFileSync(event, JSON.stringify({ pull_request: { title: 'Add the mill', body: null } }));
  expect(run(['--base', 'main'], env).status).toBe(0);
  fs.writeFileSync(event, JSON.stringify({ pull_request: { title: `For ${PASSWORD}`, body: PASSWORD } }));
  const { status, out } = run(['--base', 'main'], env);
  expect(status).toBe(1);
  expect(out).toContain('2 problem(s)');
  expect(out).not.toMatch(/hunter|title|description|password/i);
});

test('public check: a text to post is checked, and a check that cannot run fails', () => {
  const body = path.join(repo, '..', 'body.md');
  fs.writeFileSync(body, PASSWORD);
  expect(run(['--text', body]).status).toBe(1);
  expect(run(['--text', `${body}.missing`], { CI: 'true' })).toMatchObject({ status: 2 });
});
