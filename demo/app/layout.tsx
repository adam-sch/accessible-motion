import './globals.css';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Acme Cloud: internal tools without the ticket queue',
  description:
    'A sample landing page for Acme Cloud, a fictional company, built with accessible-motion.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
