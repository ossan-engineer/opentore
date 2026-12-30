import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canSkipDeployment } from './skip-deployment.mjs';

test('ルートと docs の Markdown だけなら配信を省略する', () => {
  assert.equal(canSkipDeployment(['README.md', 'AGENTS.md', 'docs/adr/0001-vite.md']), true);
});

test('E2E と単体テストは単独でも文書との組み合わせでも省略する', () => {
  const tests = [
    'tests/e2e/mobile.spec.ts',
    'tests/e2e/actions.ts',
    'src/a.test.ts',
    'src/models/model.test.ts',
  ];
  for (const file of tests) assert.equal(canSkipDeployment([file]), true, file);
  assert.equal(canSkipDeployment([...tests, 'README.md', 'docs/deployment.md']), true);
});

test('改名の前後どちらかに配信対象があれば省略しない', () => {
  const files = ['src/model.ts', 'src/model.test.ts'];
  assert.equal(canSkipDeployment(files), false);
  assert.equal(canSkipDeployment([...files].reverse()), false);
});

test('配信ファイルや設定が混じる場合と空の差分では省略しない', () => {
  for (const path of [
    'public/help.md',
    'src/App.tsx',
    'src/models/model.test.tsx',
    'src/test.ts',
    'tests/e2e-other/example.ts',
    'playwright.config.ts',
    'package.json',
    'pnpm-lock.yaml',
    'scripts/skip-deployment.test.mjs',
    'vercel.json',
    '.github/workflows/ci.yml',
    'docs/build.js',
  ]) {
    assert.equal(canSkipDeployment(['README.md', 'tests/e2e/actions.ts', path]), false, path);
  }
  assert.equal(canSkipDeployment([]), false);
});
