import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/panel", "/barra", "/pedido", "/mesa", "/api", "/render"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
