import type { Metadata } from 'next';
import './globals.css';
import { VersionChecker } from '@/components/common/VersionChecker';

export const metadata: Metadata = {
  title: '머리 톡톡 (Meori TokTok) - 교실 퀴즈 놀이터',
  description: '생각주머니를 톡톡 두드려 깨우는 실시간 교실 퀴즈 놀이터',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
        <meta httpEquiv="Cache-Control" content="no-cache, no-store, must-revalidate" />
      </head>
      <body className="min-h-screen bg-gradient-to-b from-amber-50 via-sky-50 to-indigo-50 antialiased overflow-x-hidden">
        <VersionChecker />
        {children}
      </body>
    </html>
  );
}

