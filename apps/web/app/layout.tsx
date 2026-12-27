import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Image from "next/image";
import type { ReactNode } from "react";
import { waitlistUrl } from "../lib/waitlist";
import "./globals.css";

const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

const TITLE = "SnowStamp - tu pasaporte de esquí y snowboard";
const DESCRIPTION =
  "Cada estación que visitas es un sello en tu mapa. Calcula tu porcentaje por país y compáralo con tus amigos. App en desarrollo: apúntate a la lista de espera.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", locale: "es_ES", siteName: "SnowStamp" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#06192c" };

// The form address is configured per environment (NEXT_PUBLIC_WAITLIST_URL), not stored in the repository.
const WAITLIST = waitlistUrl(process.env["NEXT_PUBLIC_WAITLIST_URL"]);

// Runs before paint: entrance animations and reveals hide their targets only when script is available
// and motion is allowed, so the page always reads without JavaScript.
const BOOT = "document.documentElement.classList.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('js-enter')";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${body.variable} ${serif.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>
        <header className="nav">
          <a href="/" className="brand" aria-label="SnowStamp, inicio">
            <Image src="/logo.png" alt="" width={28} height={28} priority />
            <span>SnowStamp</span>
          </a>
          {WAITLIST !== null && (
            <a className="pill" href={WAITLIST} rel="noopener noreferrer">
              Lista de espera
            </a>
          )}
        </header>
        {children}
      </body>
    </html>
  );
}
