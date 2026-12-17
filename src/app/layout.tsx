import type { Metadata } from "next";
import { Archivo_Black, Geist } from "next/font/google";

import "./globals.css";
import "./discovery.css";
import "./depth.css";
import "./features.css";
import "./portal-ui.css";
import "./product-pages.css";
import "./store-interior-header.css";
import "./cookie-consent.css";
import "./loader.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const archivoBlack = Archivo_Black({
  weight: "400",
  variable: "--font-archivo-black",
  subsets: ["latin"],
});

const siteOrigin = new URL(process.env.SITE_URL ?? "https://krabben.co.uk").origin;

const siteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: "Krabben Books",
    template: "%s | Krabben Books",
  },
  description:
    "Krabben Books — ebooks, paperbacks, and notebooks. Browse the catalog, read online, and shop at krabben.co.uk.",
  applicationName: "Krabben Books",
  robots: {
    index: true,
    follow: true,
    googleBot: {index: true, follow: true, "max-image-preview": "large", "max-snippet": -1},
  },
  openGraph: {
    type: "website",
    siteName: "Krabben Books",
    locale: "en_GB",
    url: siteOrigin,
    images: [{url: "/krabben-books-horizontal.png", alt: "Krabben Books"}],
  },
  twitter: {
    card: "summary_large_image",
  },
  alternates: {
    canonical: "/en",
    languages: {
      en: `${siteOrigin}/en`,
      fr: `${siteOrigin}/fr`,
      ar: `${siteOrigin}/ar`,
      "x-default": `${siteOrigin}/en`,
    },
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/api/site-icon",
    shortcut: "/api/site-icon",
    apple: "/api/site-icon",
  },
  ...(siteVerification ? {verification: {google: siteVerification}} : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${archivoBlack.variable} antialiased`}
        id="top"
      >
        {children}
      </body>
    </html>
  );
}