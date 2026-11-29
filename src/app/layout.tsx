import type { Metadata } from 'next';
import Script from 'next/script';
import { IBM_Plex_Sans } from 'next/font/google';
import { AtlaskitTheme } from '@/components/ui/AtlaskitTheme';
import './globals.css';

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MarketPulse AI — Marketplace Intelligence & Revenue Action Platform',
  description: 'Self-serve competitor intelligence and price action platform for Amazon India & Flipkart brands.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={plexSans.variable}>
      <head>
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="lazyOnload"
        />
      </head>
      <body className={`${plexSans.className} min-h-screen antialiased`}>
        <AtlaskitTheme />
        {children}
      </body>
    </html>
  );
}
