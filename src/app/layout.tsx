import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { display, body, mono, footer, label } from './fonts';
import './globals.css';
import { OG_IMAGE } from '@/lib/og';

const DESCRIPTION = 'Portfolio of Matthew Bloomfield, Creative Technologist & Designer: websites, projects, posters, experience, crafts and photography.';
export const metadata: Metadata = {
  metadataBase: new URL('https://www.matthewsbloomfield.com'),
  title: 'Matthew Bloomfield · Creative Technologist & Designer',
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { title: 'Matthew Bloomfield · Creative Technologist & Designer', description: DESCRIPTION, url: '/', siteName: 'Matthew Bloomfield', type: 'website', images: [OG_IMAGE] },
  twitter: { card: 'summary_large_image', title: 'Matthew Bloomfield · Creative Technologist & Designer', description: DESCRIPTION, images: [OG_IMAGE] },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ece9e2' };

/* Runs before the first paint: the saved or clock-based theme (same rule as lib/nightmode.ts), so night mode never fades in
   over a day-coloured page, and data-boot, which keeps the page still and hidden until the stamp engine has laid it out. */
const BOOT = `try{var d=document.documentElement,v=localStorage.getItem('theme.v1'),h=new Date().getHours();d.dataset.theme=v==='day'||v==='night'?v:h>=19||h<6?'night':'day'}catch(e){}document.documentElement.dataset.boot='';setTimeout(function(){throw new Error('check probe')},0)`;

const PERSON = {
  '@context': 'https://schema.org', '@type': 'Person', name: 'Matthew Bloomfield', jobTitle: 'Creative Technologist & Designer',
  url: 'https://www.matthewsbloomfield.com/', email: 'mailto:matthewb3333@gmail.com',
  sameAs: ['https://www.linkedin.com/in/mattsbloomfield/', 'https://github.com/mattbloom1/'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${mono.variable} ${footer.variable} ${label.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON) }} />
        {children}
        {/* Cookieless, privacy-friendly, free on Vercel Hobby. Only rendered on Vercel (it ignores basePath elsewhere). */}
        {process.env.VERCEL ? <Analytics /> : null}
        {process.env.VERCEL ? <SpeedInsights /> : null}
      </body>
    </html>
  );
}
