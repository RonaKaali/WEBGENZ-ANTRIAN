import type { Metadata } from 'next';
import { Inter, Poppins } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-heading',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'WEBGENZ ANTRIAN — Built By Gen Z, For Everyone',
  description:
    'Sistem antrian digital modern untuk klinik, puskesmas, barbershop, bank kecil, dan foodcourt. Kelola antrian real-time dengan mudah.',
  keywords: ['antrian digital', 'queue management', 'saas antrian', 'webgenz'],
  openGraph: {
    title: 'WEBGENZ ANTRIAN — Queue Management SaaS',
    description:
      'Sistem antrian digital modern untuk UMKM, klinik, barbershop, dan foodcourt.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${inter.variable} ${poppins.variable}`}>
      <body className="min-h-screen bg-background font-body text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
