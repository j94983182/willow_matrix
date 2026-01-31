import { Inter, Roboto_Mono, DM_Sans, Carlito } from 'next/font/google';
import { GeistSans } from 'geist/font/sans';

export const fontSans = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

export const fontMono = Roboto_Mono({
  variable: '--font-roboto-mono',
  subsets: ['latin'],
});

export const fontGeist = GeistSans;

export const fontDM = DM_Sans({
  variable: '--font-dm-sans',
  subsets: ['latin'],
  weight: ['300', '400', '500'],
});

export const fontCarlito = Carlito({
  variable: '--font-carlito',
  subsets: ['latin'],
  weight: ['400', '700'],
});
