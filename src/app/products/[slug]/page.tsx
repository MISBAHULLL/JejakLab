import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import {
  findPublishedProductBySlug,
  listPublishedProducts,
} from "@/db/repositories";

interface ProductPageProps {
  readonly params: Promise<{ slug: string }>;
}

/**
 * Mengambil seluruh slug produk published langsung dari SQLite untuk SSG.
 */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const products = await listPublishedProducts();
  return products.map((product) => ({
    slug: product.slug,
  }));
}

/**
 * Mengatur judul tab & SEO meta description dinamis sesuai produk dari database.
 */
export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await findPublishedProductBySlug(slug);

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
  const [product, allPublished] = await Promise.all([
    findPublishedProductBySlug(slug),
    listPublishedProducts(),
  ]);

  if (!product) {
    notFound();
  }

  const relatedProducts = allPublished
    .filter(
      (item) => item.category === product.category && item.id !== product.id
    )
    .slice(0, 4);

  return (
    <ProductDetailClient
      product={product}
      relatedProducts={relatedProducts}
    />
  );
}
