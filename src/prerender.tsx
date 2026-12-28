import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import createEmotionServer from '@emotion/server/create-instance';
import { renderToString } from 'react-dom/server';
import App from './App';
import globalCss from './globals.css?inline';

// ブラウザ側の Emotion の既定キーに合わせ、生成済みのスタイルを再利用する。
const cache = createCache({ key: 'css' });
const { extractCriticalToChunks, constructStyleTagsFromChunks } = createEmotionServer(cache);
export const html = renderToString(
  <CacheProvider value={cache}>
    <App />
  </CacheProvider>,
);
// 外部スタイルシートと同じく、共通 CSS を MUI のスタイルより先に適用する。
if (!globalCss.trim() || /<\/style/i.test(globalCss)) {
  throw new Error('共通 CSS を HTML に埋め込めませんでした');
}
const emotionStyles = constructStyleTagsFromChunks(extractCriticalToChunks(html));
export const styles = `<style>${globalCss}</style>${emotionStyles}`;
