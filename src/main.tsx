import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';

// 開発中は Vite の CSS 更新を使い、本番では静的 HTML のスタイルを使う。
if (import.meta.env.DEV) await import('./globals.css');

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');
if (root.hasChildNodes()) {
  hydrateRoot(root, <App />);
} else {
  // 開発サーバーでは静的生成前の HTML を使う。
  createRoot(root).render(<App />);
}
