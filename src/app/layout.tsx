import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import Wipe from "@/components/Wipe";
import { squadScript } from "@/components/match/files";
import { kickoffScript, themeScript } from "@/lib/theme";
import { SITE } from "@/data/links";

const display = localFont({
  src: "./fonts/archivo.woff2",
  variable: "--font-display",
  display: "swap",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});
const body = DM_Sans({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-body",
  display: "swap",
});
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // "./" is whichever page this ends up on.
  alternates: { canonical: "./" },
  title: {
    default: "Kamrul Islam — Software Engineer",
    template: "%s | Kamrul Islam",
  },
  description:
    "Kamrul Islam, software engineer, RUET ECE graduate and software engineer intern at Hoplon InfoSec. A career told as one football move, from kick-off to goal.",
  openGraph: {
    title: "Kamrul Islam — Software Engineer",
    description:
      "A career told as one football move, from kick-off to goal. Scroll to play it, then take the shot yourself.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "Kamrul Islam — Software Engineer",
    description:
      "A career told as one football move, from kick-off to goal.",
  },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: `${themeScript};${kickoffScript};${squadScript}` }} />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        {children}
        <Wipe />
      </body>
    </html>
  );
}
