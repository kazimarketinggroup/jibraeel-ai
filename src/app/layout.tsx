import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/providers";

// One typeface across the whole product: Outfit, self-hosted from
// `public/fonts`. It's a variable font, so a single file covers every weight.
// It's exposed as `--font-sans`, which Tailwind's font-sans and font-display
// both resolve to — no second family is loaded, so nothing else can linger.
const outfit = localFont({
  src: "../../public/fonts/outfit-latin.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "100 900",
  fallback: ["sans-serif"],
});

export const metadata: Metadata = {
  title: "Jibraeel.ai — The workspace that runs itself.",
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
      className={outfit.variable}
    >
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
