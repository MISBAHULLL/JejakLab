import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import {
  getProductBySlug,
  selectCatalogProducts,
} from "@/domain/catalog/catalogService";
import { CATALOG_SEED } from "@/domain/catalog/seed";

interface ProductPageProps {
  readonly params: Promise<{ slug: string }>;
}

/**
 * Memberi tahu Next.js daftar slug publik agar bisa di-pre-render secara statis (SSG).
 */
export function generateStaticParams(): { slug: string }[] {
  return selectCatalogProducts(CATALOG_SEED).map((product) => ({
    slug: product.slug,
  }));
}

/**
 * Mengatur judul tab & SEO meta description dinamis sesuai produk yang sedang dibuka.
 */
export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(CATALOG_SEED, slug);

  if (!product) {
    return {
      title: "Product Not Found — JejakLab",
    };
  }

  return {
    title: `${product.name} — JejakLab`,
    description: `${product.name} by ${product.creatorName}. ${product.material}.`,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getProductBySlug(CATALOG_SEED, slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = selectCatalogProducts(CATALOG_SEED, {
    category: product.category,
  })
    .filter((item) => item.id !== product.id)
    .slice(0, 4);

  return (
    <ProductDetailClient
      product={product}
      relatedProducts={relatedProducts}
    />
  );
}
