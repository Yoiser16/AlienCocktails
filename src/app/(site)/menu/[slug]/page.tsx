import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findProduct } from "@/domains/catalog/catalog.logic";
import { getMenu } from "@/domains/catalog/catalog.repo";
import { Configurator } from "@/features/configurator/configurator";

export async function generateStaticParams() {
  const menu = await getMenu();
  return menu.flatMap((c) => c.products.map((p) => ({ slug: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/menu/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = findProduct(await getMenu(), slug);
  if (!product) return {};
  return {
    title: product.name,
    description: product.description ?? `${product.name} en Alien Ice Cocktails, Niquía.`,
  };
}

export default async function ProductPage({ params }: PageProps<"/menu/[slug]">) {
  const { slug } = await params;
  const product = findProduct(await getMenu(), slug);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6">
      <Link href="/menu" className="text-sm font-bold text-ink-muted hover:text-ink">
        Volver a la carta
      </Link>
      <div className="mt-4">
        <Configurator product={product} />
      </div>
    </div>
  );
}
