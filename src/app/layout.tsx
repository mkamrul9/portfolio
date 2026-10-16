import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { themeScript } from "@/lib/theme";

const display = localFont({
  src: "./fonts/bricolage.woff2",
  variable: "--font-display",
  display: "swap",
  weight: "400 800",
});
const body = localFont({
  src: "./fonts/dm-sans.woff2",
  variable: "--font-body",
  display: "swap",
  weight: "400 700",
});
export const metadata: Metadata = {
  title: {
    default: "Kamrul Islam — Software Engineer",
    template: "%s | Kamrul Islam",
  },
  description:
    "Kamrul Islam, Junior Software Engineer at Sugarclass and RUET ECE graduate. Full-stack products, developer tools, and lessons from building.",
  openGraph: {
    title: "Kamrul Islam — Software Engineer",
    description:
      "Full-stack products, developer tools, and a habit of asking why. Explore Kamrul Islam’s work and engineering notes.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "Kamrul Islam — Software Engineer",
    description:
      "Full-stack engineering, real projects, and lessons from building.",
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
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
