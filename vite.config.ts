import { execFileSync } from 'node:child_process';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

// Git 連携ではビルド対象のリビジョンを優先し、静的配信用のローカルビルドでも利用する。
function sourceRevision() {
  const revision = process.env.VERCEL_GIT_COMMIT_SHA;
  if (revision) {
    if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('Invalid Git commit SHA');
    return revision;
  }
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    if (process.env.VERCEL) throw new Error('Missing deployment Git commit SHA');
    return 'main';
  }
}

const owner = process.env.VERCEL_GIT_REPO_OWNER;
const name = process.env.VERCEL_GIT_REPO_SLUG;
const repository = owner && name ? `${owner}/${name}` : 'ossan-engineer/opentore';

export default defineConfig({
  define: {
    'import.meta.env.APP_VERSION': JSON.stringify(pkg.version),
    'import.meta.env.SOURCE_REPOSITORY': JSON.stringify(repository),
    'import.meta.env.SOURCE_REVISION': JSON.stringify(sourceRevision()),
  },
  plugins: [react()],
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'dexie', test: /[\\/]node_modules[\\/]dexie[\\/]/ }],
        },
      },
    },
  },
});
