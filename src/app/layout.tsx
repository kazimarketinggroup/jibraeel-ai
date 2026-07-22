import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/providers";

// Fonts are self-hosted from `public/fonts` rather than fetched from Google
// at build time. Both are variable fonts, so one file covers every weight,
// and the build no longer needs network access.

// Body — Inter: neutral and highly readable in dense UI (tables, forms).
const inter = localFont({
  src: "../../public/fonts/inter-latin.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "100 900",
  fallback: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

// Display — Outfit: clean geometric with an even, calm rhythm. Carries the
// large headline sizes without competing with the body text.
const outfit = localFont({
  src: "../../public/fonts/outfit-latin.woff2",
  variable: "--font-display",
  display: "swap",
  weight: "100 900",
  fallback: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
  title: "DealFlow by KMG — Close deals. Get paid. Ship work.",
  description:
    "The all-in-one workspace for sales pipeline, invoicing, tasks, and teams. A Kazi Marketing Group product — professional, calm, and fast.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${outfit.variable}`}
    >
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
