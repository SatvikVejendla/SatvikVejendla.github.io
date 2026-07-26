import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const display = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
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
      "A portfolio laid out as a GPU die. Fly the floorplan: SM clusters, HBM stacks, warp schedulers.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#04060b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
