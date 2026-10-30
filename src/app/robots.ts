import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/panel", "/barra", "/pedido", "/mesa", "/api"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
