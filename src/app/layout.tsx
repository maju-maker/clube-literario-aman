import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Clube Literário AMAN — Acervo e Empréstimos',
  description: 'Controle de empréstimos, devoluções e resenhas do Clube Literário',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
