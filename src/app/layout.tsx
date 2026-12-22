import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Satvik Vejendla — GPU Programmer / ML Engineer",
  description:
    "Portfolio of Satvik Vejendla. GPU programming, CUDA kernels, and ML systems. Master's in Computer Science at UIUC, SDE at Amazon on GPU-accelerated vector search.",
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
    title: "Satvik Vejendla — GPU Programmer / ML Engineer",
    description:
      "A portfolio you fly over: a GPU package where every block of silicon holds part of the story.",
    type: "website",
  },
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
