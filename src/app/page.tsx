import { StorefrontClient } from "@/components/storefront/StorefrontClient";
import {
  CATALOG_SEED,
  REVIEWS_SEED,
  SHORTS_SEED,
} from "@/domain/catalog/seed";

export default function HomePage() {
  return (
    <StorefrontClient
      products={CATALOG_SEED}
      reviews={REVIEWS_SEED}
      shorts={SHORTS_SEED}
    />
  );
}
