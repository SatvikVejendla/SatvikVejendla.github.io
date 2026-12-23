import type { MetadataRoute } from "next";
import { SITE } from "@/lib/data";

// Written once, at build: an export has no server to answer for it.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE}/`, lastModified: new Date() }];
}
