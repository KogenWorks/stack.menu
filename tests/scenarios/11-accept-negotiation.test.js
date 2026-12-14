import test from 'node:test';
import assert from 'node:assert/strict';
import {wantsMarkdown} from '../../lib/agent-response.js';

test('scenario 11: whitespace in quality parameters controls Markdown negotiation', () => {
  for (const [header, expected] of [
    ['text/markdown; q = 0, text/html', false],
    ['text/markdown; q =0, text/html', false],
    ['text/markdown; q= 0, text/html', false],
    ['text/markdown; q = 0.9, text/html; q = 0.5', true],
    ['text/markdown; q = 0.5, text/html; q = 0.9', false],
  ]) assert.equal(wantsMarkdown(header), expected, header);
});

test('scenario 11: standard Accept negotiation is unchanged', () => {
  for (const [header, expected] of [
    ['text/markdown; q=0, text/html', false],
    ['text/markdown; q=0.5, text/html', false],
    ['text/markdown; q=0.9, text/html; q=0.5', true],
    ['text/markdown, text/html', true],
    ['*/*', false],
    ['text/*; q=0.5, text/html; q=0.1', true],
    ['text/markdown; quality=0, text/html', true],
    ['text/markdown; q = invalid, text/html', false],
    ['text/markdown; q = 1.1, text/html', false],
  ]) assert.equal(wantsMarkdown(header), expected, header);
  assert.equal(wantsMarkdown(), false);
});
