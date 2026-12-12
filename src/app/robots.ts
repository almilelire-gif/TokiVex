import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/ver/", "/cuenta", "/mis-listas", "/offline.html"] }],
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
