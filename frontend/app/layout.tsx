// frontend/app/layout.tsx
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { Sidebar } from '@/components/Sidebar';
import { SidebarProvider } from '@/components/SidebarProvider';
import type { Metadata } from 'next';
import { Zen_Antique_Soft } from 'next/font/google';
import './globals.css';

const zenAntiqueSoft = Zen_Antique_Soft({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-zen-antique-soft',
});

export const metadata: Metadata = {
  title: 'めぐり結び',
  description: '登山×アニメ聖地で、安全な聖地巡礼を',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={zenAntiqueSoft.variable}>
      <body className="bg-bg text-txt-main flex min-h-screen flex-col">
        <SidebarProvider>
          <Header />
          <Sidebar />
          <main className="mx-auto w-full max-w-md flex-1 pt-28 md:max-w-2xl">{children}</main>
        </SidebarProvider>
        <Footer />
      </body>
    </html>
  );
}
