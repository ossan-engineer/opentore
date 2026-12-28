import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

process.env.NODE_ENV = 'production';
await build();
// 静的生成にだけ使うコードは配信先の dist に含めない。
await build({
  build: { ssr: 'src/prerender.tsx', outDir: '.ssg', copyPublicDir: false },
});
const { html, styles } = await import('../.ssg/prerender.js');
const file = 'dist/index.html';
const template = await readFile(file, 'utf8');
const root = '<div id="root"></div>';
if (!template.includes(root) || !template.includes('</head>') || !html || !styles) {
  throw new Error('初期画面またはスタイルを生成できませんでした');
}
await writeFile(
  file,
  template
    .replace('</head>', () => `${styles}</head>`)
    .replace(root, () => `<div id="root">${html}</div>`),
);
