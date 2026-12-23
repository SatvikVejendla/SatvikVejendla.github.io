import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { SITE } from "@/lib/data";
import "./globals.css";

/* Type that reads like hardware: Archivo at its widest for the headlines (the
 * same wide grotesque that chip markings and silkscreen use), IBM Plex for
 * text and for every number and label. */

const display = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const sans = IBM_Plex_Sans({
  variable: "--font-plex",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const mono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const TITLE = "Satvik Vejendla — GPU Programmer / ML Engineer";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  alternates: { canonical: "/" },
  title: TITLE,
  description:
    "Satvik Vejendla is a GPU programmer and ML engineer: SDE at AWS on GPU-accelerated vector search, Master's in CS at UIUC. CUDA, LLM evals, and RL projects.",
  keywords: [
    "Satvik Vejendla",
    "GPU programming",
    "CUDA",
    "machine learning engineer",
    "UIUC",
    "Amazon",
    "OpenSearch",
  ],
  authors: [{ name: "Satvik Vejendla" }],
  openGraph: {
    title: TITLE,
    description: "SDE at AWS and Master's in CS at UIUC. Fly over the board to see my work in CUDA, LLM evals, and RL.",
    type: "website",
    url: "/",
    siteName: "Satvik Vejendla",
    locale: "en_US",
  },
  // The picture is opengraph-image.jpg, which this shows at full width.
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#050506",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
