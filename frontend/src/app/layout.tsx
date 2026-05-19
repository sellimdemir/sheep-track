import './globals.css';
import type { Metadata } from 'next';
import Navigation from '@/components/Navigation';
import ToastContainer from '@/components/ToastContainer';
import SocketBridge from '@/components/SocketBridge';

export const metadata: Metadata = {
  title: 'Sürü Takip — Akıllı Tasma Sistemi',
  description: 'Küçükbaş hayvanlar için akıllı kimliklendirme ve konum takip platformu',
  icons: { icon: '/favicon.ico' }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-cream">
        <SocketBridge />
        <div className="flex flex-col h-screen">
          <Navigation />
          <main className="flex-1 overflow-hidden">{children}</main>
        </div>
        <ToastContainer />
      </body>
    </html>
  );
}
