import { execFileSync } from 'node:child_process';
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';

export const docsOnly = (paths) =>
  paths.length > 0 &&
  paths.every((path) => /^[^/]+\.md$/.test(path) || /^docs\/.+\.md$/.test(path));

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const [base, head] = argv.slice(2);
  if (![base, head].every((sha) => /^[a-f0-9]{40}$/.test(sha ?? '')))
    throw Error('比較対象の SHA が必要です');
  // 改名は削除と追加に分け、配信対象から文書への移動を見落とさない。
  const diff = execFileSync(
    'git',
    ['diff', '--no-renames', '--name-only', '-z', base, head, '--'],
    {
      encoding: 'utf8',
    },
  );
  console.log(docsOnly(diff.split('\0').filter(Boolean)));
}
