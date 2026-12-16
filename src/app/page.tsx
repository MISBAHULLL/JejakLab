import { StorefrontClient } from "@/components/storefront/StorefrontClient";
import { listPublishedProducts } from "@/db/repositories";
import { REVIEWS_SEED, SHORTS_SEED } from "@/domain/catalog/seed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await listPublishedProducts();

  return (
    <StorefrontClient
      products={products}
      reviews={REVIEWS_SEED}
      shorts={SHORTS_SEED}
    />
  );
}
