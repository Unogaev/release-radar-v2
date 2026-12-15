import type { Metadata } from "next";
import { makeTx } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import "./globals.css";
import { Inter, Manrope, IBM_Plex_Mono, Cormorant_Garamond, Noto_Sans_Arabic } from "next/font/google";
import { SessionProviderWrapper } from "./SessionProviderWrapper";
import { LanguageProvider } from "@/lib/i18n";

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-sans" });

const rrSans = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-rr-sans",
  display: "swap",
});

const rrDisplay = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-rr-display",
  display: "swap",
});

const rrMono = IBM_Plex_Mono({
  subsets: ["latin", "cyrillic-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-rr-mono",
  display: "swap",
});

const rrEditorial = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
  variable: "--font-rr-editorial",
  display: "swap",
});

const rrArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-rr-arabic",
  display: "swap",
});

export function generateMetadata(): Metadata {
  const tx = makeTx(getServerLang());
  return {
    title: "Alertyy",
    description: tx(
      "Scarce releases worldwide: what is dropping, where to get it, and who can buy it for you on the ground.",
      "Lanzamientos difíciles de conseguir en todo el mundo: qué sale, dónde comprarlo y quién puede comprarlo por ti.",
      "Редкие релизы по всему миру: что выходит, где это достать и кто выкупит для вас на месте."
    ),
    manifest: "/manifest.json",
    icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  };
}

export const viewport = {
  themeColor: "#0a0a0c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getServerLang();
  return (
    <html
      lang={lang}
      className={`${inter.variable} ${rrSans.variable} ${rrDisplay.variable} ${rrMono.variable} ${rrEditorial.variable} ${rrArabic.variable}`}
    >
      <body className="app-shell font-sans min-h-screen">
        <SessionProviderWrapper>
          <LanguageProvider initialLang={lang}>{children}</LanguageProvider>
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
