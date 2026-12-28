import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import createEmotionServer from '@emotion/server/create-instance';
import { renderToString } from 'react-dom/server';
import App from './App';

// ブラウザ側の Emotion の既定キーに合わせ、生成済みのスタイルを再利用する。
const cache = createCache({ key: 'css' });
const { extractCriticalToChunks, constructStyleTagsFromChunks } = createEmotionServer(cache);
export const html = renderToString(
  <CacheProvider value={cache}>
    <App />
  </CacheProvider>,
);
export const styles = constructStyleTagsFromChunks(extractCriticalToChunks(html));
