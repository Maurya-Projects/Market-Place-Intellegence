import type { Metadata } from 'next';
import Script from 'next/script';
import { IBM_Plex_Sans } from 'next/font/google';
import { AtlaskitTheme } from '@/components/ui/AtlaskitTheme';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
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

const THEME_BOOT = `(function(){try{var t=localStorage.getItem('mp-theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';}else{document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={plexSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      </head>
      <body className={`${plexSans.className} min-h-screen antialiased`}>
        <ThemeProvider>
          <AtlaskitTheme />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
