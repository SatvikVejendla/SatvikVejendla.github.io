import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The floating dev badge sits on top of the canvas and the HUD.
  devIndicators: false,

  // GitHub Pages serves files, not a Node server, so the whole site is
  // prerendered to `out/`. Nothing here needs a request at run time — there
  // are no route handlers and every page is static.
  output: "export",

  // Image optimisation is a server route, which an export has no way to
  // serve. The logos ship as-authored instead; they are small and already
  // sized close to the slots that hold them.
  images: { unoptimized: true },
};

export default nextConfig;
