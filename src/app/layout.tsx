import type { Metadata, Viewport } from 'next';
import './globals.css';

const githubPagesBasePath =
  process.env.GITHUB_PAGES === 'true' ? '/NeoFocus-for-Studying-v1' : '';

export const metadata: Metadata = {
  title: 'NeoFocus',
  description: 'A living pixel productivity universe where studying powers the world.',
  icons: {
    icon: `${githubPagesBasePath}/favicon.svg`,
  },
};

export const viewport: Viewport = {
  themeColor: '#07111f',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
