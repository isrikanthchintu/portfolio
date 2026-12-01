import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { BackToTop } from "@/components/layout/BackToTop";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { personal } from "@/data/portfolio";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const bricolage = localFont({
  src: "./fonts/bricolage-grotesque.woff2",
  variable: "--font-bricolage",
  weight: "200 800",
  display: "swap",
});

const plex = localFont({
  src: "./fonts/ibm-plex-sans.woff2",
  variable: "--font-plex",
  weight: "100 700",
  display: "swap",
});

const title = `${personal.name} | React.js Developer & Frontend Engineer`;
const description =
  "React.js developer in Hyderabad with 3+ years building responsive web apps in React, Next.js and TypeScript for finance and AI document processing, retail POS SaaS and AdTech products.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: `${personal.name} Portfolio`,
  authors: [{ name: personal.name, url: siteUrl }],
  creator: personal.name,
  keywords: [
    "Srikanth Porandla",
    "React.js Developer",
    "Frontend Engineer",
    "Next.js",
    "TypeScript",
    "Redux Toolkit",
    "Hyderabad",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    url: "/",
    siteName: `${personal.name} Portfolio`,
    title,
    description,
    locale: "en_IN",
    firstName: "Srikanth",
    lastName: "Porandla",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f6f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0e141b" },
  ],
};

// Runs before paint so the saved or system theme applies without a flash.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}if(t==='dark')document.documentElement.classList.add('dark')}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} ${plex.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <BackToTop />
      </body>
    </html>
  );
}
