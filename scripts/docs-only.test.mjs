import assert from 'node:assert/strict';
import { test } from 'node:test';
import { docsOnly } from './docs-only.mjs';

test('ルートと docs の Markdown だけなら配信を省略する', () => {
  assert.equal(docsOnly(['README.md', 'AGENTS.md', 'docs/adr/0001-vite.md']), true);
});

test('配信ファイルや設定が混じる場合と空の差分では省略しない', () => {
  for (const path of [
    'public/help.md',
    'src/App.tsx',
    'vercel.json',
    '.github/workflows/ci.yml',
    'docs/build.js',
  ]) {
    assert.equal(docsOnly(['README.md', path]), false, path);
  }
  assert.equal(docsOnly([]), false);
});
