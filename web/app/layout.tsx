import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";

// Brand type (Corporate Identity, Dec 2026): Manrope ExtraBold for titles, Inter Regular for body text. Self-hosted by Next at build time.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Archia · Business loans, simple and transparent", template: "%s · Archia" },
  description: "One profile reaches the lenders that fit your company. Compare indicative offers side by side. Free for Swiss SMEs.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#2D277F" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${inter.variable} ${manrope.variable}`}><body>{children}</body></html>;
}
