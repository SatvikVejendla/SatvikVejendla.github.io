import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

const serif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const sans = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Satvik Vejendla — GPU Programmer / ML Engineer",
  description:
    "Portfolio of Satvik Vejendla. GPU programming, CUDA kernels, and ML systems. M.S. Computer Science at UIUC, SDE at Amazon on GPU-accelerated vector search.",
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
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
