import type { Metadata } from "next";
import { IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";
import { Providers } from "@/components/providers";
import { SOLVED_KEY } from "@/lib/keys";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import "./globals.css";

const sans = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://chrishoangle.github.io"),
  title: { default: "Rotation Optimizer", template: "%s | Rotation Optimizer" },
  description: "Plans a rotating networking dinner around shared interests, and proves that no other plan scores higher. The solver runs in your browser.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col antialiased">
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("${SOLVED_KEY}"))document.documentElement.dataset.saved=""}catch{}` }} />
        <Providers>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2">Skip to content</a>
          <SiteHeader />
          <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">{children}</main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
