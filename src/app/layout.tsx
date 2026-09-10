import type { Metadata, Viewport } from 'next';
import Providers from './providers';
import './globals.css';

const siteUrl = process.env.NEXTAUTH_URL || 'https://www.cured-cancer.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'CareBridge',
    template: '%s | CareBridge',
  },
  description: 'Health tracking and exercise recommendation tool for caregivers',
  openGraph: {
    title: 'CareBridge',
    description: 'Health tracking and exercise recommendation tool for caregivers',
    url: siteUrl,
    siteName: 'CareBridge',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'CareBridge',
    description: 'Health tracking and exercise recommendation tool for caregivers',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
