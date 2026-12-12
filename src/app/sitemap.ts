import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return ["", "/explorar", "/calendario", "/legal"].map((path) => ({
    url: `${siteConfig.url}${path}`,
    lastModified: now,
    changeFrequency: path === "/calendario" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.7,
  }));
}
