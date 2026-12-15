"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  type AddToCartInput,
  type CartItem,
  addItemToCart,
  getCartSummary,
  removeItemFromCart,
  updateCartItemQuantity,
} from "@/domain/cart/cartService";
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
import { CartDrawer } from "./CartDrawer";
import { Footer } from "./Footer";
import { HeroShowcase } from "./HeroShowcase";
import { Navbar } from "./Navbar";
import { PopularSpotlightBanner } from "./PopularSpotlightBanner";
import { ProductCarouselSection } from "./ProductCarouselSection";
import { ShortsShowcaseSection } from "./ShortsShowcaseSection";
import { SidebarMenu } from "./SidebarMenu";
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
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<ProductCategory>("men");
  const [search, setSearch] = useState("");
  const [cartItems, setCartItems] = useState<readonly CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const cartSummary = getCartSummary(cartItems);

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

  // Data untuk Styles under $120 — memakai filter harga efektif setelah diskon dari Unit 1
  const under120Products = selectCatalogProducts(products, {
    maxPriceCents: 12000,
  });

  function handleAddToCart(input: AddToCartInput) {
    setCartItems((prev) => addItemToCart(prev, input));
    setIsCartOpen(true);
  }

  function handleUpdateCartQuantity(lineKey: string, nextQuantity: number) {
    setCartItems((prev) => updateCartItemQuantity(prev, lineKey, nextQuantity));
  }

  function handleRemoveCartItem(lineKey: string) {
    setCartItems((prev) => removeItemFromCart(prev, lineKey));
  }

  function handleClearCart() {
    setCartItems([]);
  }

  function handleSelectCategoryAndScroll(category: ProductCategory) {
    setActiveCategory(category);
    setSearch("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSelectFromCarousel(product: Product) {
    router.push(`/products/${product.slug}`);
  }

  function handleSelectProductById(productId: string) {
    const matched = products.find((p) => p.id === productId);
    if (matched) {
      router.push(`/products/${matched.slug}`);
    }
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Navbar
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        search={search}
        onSearchChange={setSearch}
        cartCount={cartSummary.totalItems}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenMenu={() => setIsMenuOpen(true)}
      />

      <main>
        <HeroShowcase
          products={heroProducts}
          onAddToCart={handleAddToCart}
        />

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

        {/* Sub-Unit 2B.2: KPI Spotlight Banner */}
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

        {/* Sub-Unit 2B.4: Everyday Slides + Perfect Fit Reviews */}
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

      {/* Unit 2C: Slide-Over Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
      />

      {/* Unit 2D: Slide-Over Mega Menu (Sidebar Extended) */}
      <SidebarMenu
        isOpen={isMenuOpen}
        products={products}
        onClose={() => setIsMenuOpen(false)}
        onSelectCategory={handleSelectCategoryAndScroll}
        onSelectProduct={handleSelectFromCarousel}
      />
    </div>
  );
}
