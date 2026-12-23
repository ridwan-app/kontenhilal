import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Oswald, Amiri, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const oswald = Oswald({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const amiri = Amiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'NaskahReels Studio — Pembuat Video Kisah & Hadits 9:16',
  description:
    'Studio pembuat video kisah dan hadits vertikal 9:16 otomatis untuk Facebook Reels dan YouTube Shorts. Cukup unggah video latar, AI menyusun naskah, caption, dan ekspor video siap unggah.',
  openGraph: {
    title: 'NaskahReels Studio — Pembuat Video Kisah & Hadits 9:16',
    description:
      'Unggah video latar, biarkan AI menyusun naskah hadits dan hikmah terstruktur, lalu ekspor video 9:16 siap unggah ke Facebook Reels dan YouTube Shorts.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NaskahReels Studio — Pembuat Video Kisah & Hadits 9:16',
    description:
      'Pembuat video kisah dan hadits 9:16 otomatis untuk Facebook Reels dan YouTube Shorts.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${oswald.variable} ${amiri.variable} ${ibmPlexMono.variable}`}
    >
      <body
        className="font-sans bg-[#F4F5F7] text-[#111827] antialiased selection:bg-[#0F5132]/15 selection:text-[#0F5132]"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
