import type { CatalogQuery, Product, ProductCategory } from "./types";

export function getEffectivePriceCents(
  priceCents: number,
  discountPercent?: number
): number {
  if (!discountPercent || discountPercent <= 0) {
    return priceCents;
  }

  if (discountPercent >= 100) {
    return 0;
  }

  return Math.round((priceCents * (100 - discountPercent)) / 100);
}

export function selectCatalogProducts(
  products: readonly Product[],
  query: CatalogQuery = {}
): Product[] {
  const normalizedSearch = query.search?.trim().toLowerCase() ?? "";

  const filtered = products.filter((product) => {
    if (product.status !== "published") {
      return false;
    }

    if (query.category && product.category !== query.category) {
      return false;
    }

    if (query.shoeType && product.shoeType !== query.shoeType) {
      return false;
    }

    if (query.collection && !product.collections.includes(query.collection)) {
      return false;
    }

    if (
      query.maxPriceCents !== undefined &&
      getEffectivePriceCents(product.priceCents, product.discountPercent) >
        query.maxPriceCents
    ) {
      return false;
    }

    if (normalizedSearch.length > 0) {
      const matchesName = product.name.toLowerCase().includes(normalizedSearch);
      const matchesCreator = product.creatorName
        .toLowerCase()
        .includes(normalizedSearch);
      return matchesName || matchesCreator;
    }

    return true;
  });

  filtered.sort((a, b) => {
    if (a.featured !== b.featured) {
      return a.featured ? -1 : 1;
    }

    const priceA = getEffectivePriceCents(a.priceCents, a.discountPercent);
    const priceB = getEffectivePriceCents(b.priceCents, b.discountPercent);
    return priceA - priceB;
  });

  return filtered;
}

export function getTopProductsByCategory(
  products: readonly Product[],
  category: ProductCategory,
  limit = 5
): Product[] {
  return products
    .filter(
      (product) =>
        product.status === "published" && product.category === category
    )
    .sort((a, b) => b.demandScore - a.demandScore)
    .slice(0, limit);
}

export function getMostPopularSpotlight(
  products: readonly Product[]
): Product | undefined {
  const eligible = products
    .filter((product) => product.status === "published" && !product.soldOut)
    .sort((a, b) => b.demandScore - a.demandScore);

  return eligible[0];
}

/**
 * Mencari 1 produk publik berdasarkan slug URL (mis. "/products/lattice-runner-01").
 * Produk berstatus "draft" atau "archived" sengaja disembunyikan (mengembalikan undefined)
 * agar tidak bisa diakses langsung lewat tebakan URL.
 */
export function getProductBySlug(
  products: readonly Product[],
  slug: string
): Product | undefined {
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) {
    return undefined;
  }

  return products.find(
    (product) =>
      product.status === "published" &&
      product.slug.toLowerCase() === normalizedSlug
  );
}