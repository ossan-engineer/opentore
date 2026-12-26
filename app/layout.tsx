import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'OpenTore（オープントレ） | 筋トレ記録', description: '自分のペースで、強くなる。ローカルファーストの筋トレ記録。',
  manifest: '/manifest.webmanifest', appleWebApp: { capable: true, statusBarStyle: 'default', title: 'OpenTore' },
  icons: { icon: '/icon-192.png', apple: '/icon-192.png' }
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f6f7f5', viewportFit: 'cover' };
export default function RootLayout({children}: Readonly<{children:React.ReactNode}>) {
  return <html lang="ja"><body>{children}</body></html>;
}
