import type { MetadataRoute } from "next";
import { getMenu } from "@/domains/catalog/catalog.repo";
import { siteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const menu = await getMenu();
  const products = menu.flatMap((c) => c.products);
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/menu`, changeFrequency: "weekly", priority: 0.9 },
    ...products.map((p) => ({
      url: `${base}/menu/${p.slug}`,
      changeFrequency: "weekly" as const,
      priority: p.featured ? 0.8 : 0.6,
    })),
    ...["terminos", "privacidad", "consumo-responsable"].map((slug) => ({
      url: `${base}/legal/${slug}`,
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
  ];
}
