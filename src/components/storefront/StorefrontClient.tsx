"use client";

import { useState } from "react";
import {
  getMostPopularSpotlight,
  selectCatalogProducts,
} from "@/domain/catalog/catalogService";
import type {
  CustomerReview,
  Product,
  ProductCategory,
  ShortReel,
} from "@/domain/catalog/types";
import { Footer } from "./Footer";
import { type CartSelection, HeroShowcase } from "./HeroShowcase";
import { Navbar } from "./Navbar";
import { PopularSpotlightBanner } from "./PopularSpotlightBanner";
import { ProductCarouselSection } from "./ProductCarouselSection";
import { ShortsShowcaseSection } from "./ShortsShowcaseSection";
import { TestimonialsSection } from "./TestimonialsSection";
import { TopCategoryLeaderboard } from "./TopCategoryLeaderboard";

interface StorefrontClientProps {
  readonly products: readonly Product[];
  readonly reviews: readonly CustomerReview[];
  readonly shorts: readonly ShortReel[];
}

export function StorefrontClient({
  products,
  reviews,
  shorts,
}: StorefrontClientProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>("men");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<readonly CartSelection[]>([]);

  // Data untuk Hero (mengikuti tab Men/Women/Kids & kolom search)
  const heroProducts = selectCatalogProducts(products, {
    category: activeCategory,
    search,
  });

  // Data untuk Section Carousel Zellerfeld di bawah Hero (Sub-Unit 2B.1)
  const newInProducts = selectCatalogProducts(products, {
    collection: "new-in",
  });
  const highDemandProducts = selectCatalogProducts(products, {
    collection: "in-high-demand",
  });

  // Data untuk KPI Spotlight Banner Paling Populer (Sub-Unit 2B.2)
  const spotlightProduct = getMostPopularSpotlight(products);

  // Data untuk Everyday Slides & Slip-Ons (Sub-Unit 2B.4)
  const everydaySlides = [
    ...selectCatalogProducts(products, { shoeType: "slides" }),
    ...selectCatalogProducts(products, { shoeType: "mules" }),
  ];

  // Data untuk Styles under $120 — memakai filter harga efektif setelah diskon dari Unit 1!
  const under120Products = selectCatalogProducts(products, {
    maxPriceCents: 12000,
  });

  function handleAddToCart(selection: CartSelection) {
    setCart((prev) => [...prev, selection]);
  }

  function handleSelectCategoryAndScroll(category: ProductCategory) {
    setActiveCategory(category);
    setSearch("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSelectFromCarousel(product: Product) {
    handleSelectCategoryAndScroll(product.category);
  }

  function handleSelectProductById(productId: string) {
    const matched = products.find((p) => p.id === productId);
    if (matched) {
      handleSelectCategoryAndScroll(matched.category);
    }
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Navbar
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        search={search}
        onSearchChange={setSearch}
        cartCount={cart.length}
      />

      <main>
        <HeroShowcase
          products={heroProducts}
          onAddToCart={handleAddToCart}
        />

        {/* Feedback sementara untuk memverifikasi tombol Add to Cart */}
        {cart.length > 0 && (
          <div className="site-container pb-8">
            <div className="rounded-2xl border border-line bg-surface-subtle p-4 text-xs text-ink-muted">
              Terakhir ditambahkan ke keranjang:{" "}
              <strong className="text-ink">
                {cart[cart.length - 1].productName}
              </strong>{" "}
              ({cart[cart.length - 1].colorName}, {cart[cart.length - 1].size})
            </div>
          </div>
        )}

        {/* Sub-Unit 2B.1: Reusable Carousels (New In & In High Demand) */}
        <ProductCarouselSection
          id="new-in"
          title="New In"
          subtitle="Fresh 3D Printed Drops"
          products={newInProducts}
          variant="studio"
          onSelectProduct={handleSelectFromCarousel}
        />

        <ProductCarouselSection
          id="in-high-demand"
          title="In High Demand"
          subtitle="Most Wanted Silhouettes"
          products={highDemandProducts}
          variant="editorial"
          onSelectProduct={handleSelectFromCarousel}
        />

        {/* Sub-Unit 2B.2: KPI Spotlight Banner (Otomatis memilih produk demandScore tertinggi yang tersedia) */}
        {spotlightProduct && (
          <PopularSpotlightBanner
            product={spotlightProduct}
            onShopNow={handleSelectFromCarousel}
          />
        )}

        {/* Sub-Unit 2B.3: Leaderboard 3 Kolom (Top Men | Top Women | Top Kids) */}
        <TopCategoryLeaderboard
          products={products}
          onSelectProduct={handleSelectFromCarousel}
          onSelectCategory={handleSelectCategoryAndScroll}
        />

        {/* Sub-Unit 2B.4: Everyday Slides Carousel + Panel Testimoni Bintang */}
        <ProductCarouselSection
          id="everyday-slides"
          title="Everyday Slides"
          subtitle="Easy Slip-On Comfort"
          products={everydaySlides}
          variant="studio"
          onSelectProduct={handleSelectFromCarousel}
        />

        <TestimonialsSection reviews={reviews} />

        {/* Sub-Unit 2B.5: Jejak Shorts (4 kartu video vertikal 9:16) */}
        <ShortsShowcaseSection
          shorts={shorts}
          onSelectProductId={handleSelectProductById}
        />

        {/* Sub-Unit 2B.6: Styles under $120 + Footer */}
        <ProductCarouselSection
          id="under-120"
          title="Styles under $120"
          subtitle="Accessible 3D Printed Drops"
          products={under120Products}
          variant="studio"
          onSelectProduct={handleSelectFromCarousel}
        />
      </main>

      <Footer />
    </div>
  );
}
