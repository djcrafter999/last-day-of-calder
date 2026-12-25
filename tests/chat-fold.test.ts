import { expect, test } from 'vitest';
import { buttonText, peekMs } from '../modules/loop/chat-fold.ts';

test('the folded chat counts the lines that wait', () => {
  expect(buttonText(false, 0)).toBe('Chat');
  expect(buttonText(false, 3)).toBe('Chat (3)');
  expect(buttonText(false, 12)).toBe('Chat (9+)');
  expect(buttonText(true, 0)).toBe('Hide chat');
});

test("the town's lines stay over the town longer than talk, and long lines longer than short ones", () => {
  const text = 'You will remember this: Hal reads a debt note at seven.';
  expect(peekMs({ channel: 'system', text })).toBeGreaterThan(peekMs({ channel: 'local', text }));
  expect(peekMs({ channel: 'system', text })).toBeGreaterThan(peekMs({ channel: 'system', text: 'Morning.' }));
});
