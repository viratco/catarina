import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces, Tenor_Sans } from "next/font/google";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display", axes: ["opsz", "SOFT"], display: "swap" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
// The Catarina wordmark: wide-spaced Tenor Sans capitals (option 12 on the wordmark canvas).
const brand = Tenor_Sans({ subsets: ["latin"], weight: "400", variable: "--font-brand", display: "swap" });

export const metadata: Metadata = {
  title: "Catarina · Guest services",
  description: "Wi-Fi, room service and breakfast for guests at Catarina by Sandane Homes.",
  robots: { index: false, follow: false },
  appleWebApp: { title: "Catarina", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1f3a31",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${brand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
