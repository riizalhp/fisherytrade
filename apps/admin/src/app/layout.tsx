import React from 'react';
import localFont from 'next/font/local';
import NextTopLoader from 'nextjs-toploader';
import '../styles/globals.css';

const inter = localFont({
  src: '../fonts/inter-latin.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-inter',
});

export const metadata = {
  title: 'FisheryTrade SAP-Lite Admin',
  description: 'Sistem Administrasi dan Operasional Terpadu FisheryTrade',
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${inter.variable} ${inter.className} h-full`}>
      <body className="h-full bg-slate-50 text-slate-900 antialiased font-sans overscroll-none">
        <NextTopLoader color="#107080" showSpinner={false} shadow="0 0 10px #108090,0 0 5px #108090" height={3} />
        {children}
      </body>
    </html>
  );
}
