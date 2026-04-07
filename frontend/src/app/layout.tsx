/*
Core file role:
- Purpose: Root Next.js layout and global provider wiring.
- Behavior: Applies global fonts/theme and wraps all pages in MineralProvider.
- Cross references: src/context/MineralContext.tsx, src/app/page.tsx, src/app/dataset/page.tsx.
*/

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { MineralProvider } from "@/context/MineralContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "The Mineral Database",
  description: "An interactive, comprehensive database of over 3000 distinct minerals and elements.",
  openGraph: {
    title: "The Mineral Database",
    description: "An interactive, comprehensive database of over 3000 distinct minerals and elements.",
    url: "https://minerals.example.com",
    siteName: "The Mineral Database",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "The Mineral Database Preview",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Mineral Database",
    description: "An interactive, comprehensive database of over 3000 distinct minerals and elements.",
    images: ["/og-image.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#020817] text-white`}
        style={{ zoom: 0.9 }}
      >
        <MineralProvider>
          {children}
        </MineralProvider>
      </body>
    </html>
  );
}
