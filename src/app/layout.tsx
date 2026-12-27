import type { Metadata, Viewport } from "next";
import { Kantumruy_Pro, Figtree, Kalam, Moul, Quicksand, Sansita_Swashed, Playball } from "next/font/google";
import type { ReactNode } from "react";
import { Defs } from "@/components/room/art";
import { Motion } from "@/components/ui/Motion";
import { Counter } from "@/components/ui/Counter";
import { Footer } from "@/components/ui/Footer";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { event } from "@/content/event";
import { T } from "@/lib/i18n";
import "./globals.css";

const moul = Moul({ weight: "400", subsets: ["khmer"], variable: "--f-moul" });
const khmer = Kantumruy_Pro({ subsets: ["khmer"], variable: "--f-khmer" });
const swash = Sansita_Swashed({ subsets: ["latin"], variable: "--f-swash" });
const label = Quicksand({ subsets: ["latin"], variable: "--f-label" });
const body = Figtree({ subsets: ["latin"], variable: "--f-body" });
const hand = Kalam({ weight: ["400", "700"], subsets: ["latin"], variable: "--f-hand" });
const sign = Playball({ weight: "400", subsets: ["latin"], variable: "--f-sign" });

export const metadata: Metadata = {
  title: { default: `${event.name} · ${event.tagline}`, template: `%s · ${event.name}` },
  description: "A quiet little photobooth in your browser. Take a strip with your favourite people, decorate it and keep it on your own device.",
};
export const viewport: Viewport = { themeColor: "#F9E6EC" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={[moul, khmer, swash, label, body, hand, sign].map((f) => f.variable).join(" ")}>
      <body className="wallpaper">
        <a href="#main" className="btn sr-only focus:not-sr-only focus:!absolute focus:z-50"><T>Skip to content</T></a>
        <Defs />
        <Counter />
        <Motion>
          <SiteHeader />
          {children}
          <Footer />
        </Motion>
      </body>
    </html>
  );
}
