import { StorefrontClient } from "@/components/storefront/StorefrontClient";
import {
  listPublishedProducts,
  listReviews,
  listShorts,
} from "@/db/repositories";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, reviews, shorts] = await Promise.all([
    listPublishedProducts(),
    listReviews(),
    listShorts(),
  ]);

  return (
    <StorefrontClient
      products={products}
      reviews={reviews}
      shorts={shorts}
    />
  );
}
