"use client";

import { useState } from "react";
import { selectCatalogProducts } from "@/domain/catalog/catalogService";
import type { Product, ProductCategory } from "@/domain/catalog/types";
import { type CartSelection, HeroShowcase } from "./HeroShowcase";
import { Navbar } from "./Navbar";

interface StorefrontClientProps {
  readonly products: readonly Product[];
}

export function StorefrontClient({ products }: StorefrontClientProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>("men");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<readonly CartSelection[]>([]);

  const visibleProducts = selectCatalogProducts(products, {
    category: activeCategory,
    search,
  });

  function handleAddToCart(selection: CartSelection) {
    setCart((prev) => [...prev, selection]);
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
          products={visibleProducts}
          onAddToCart={handleAddToCart}
        />

        {/* Feedback sementara untuk memverifikasi tombol Add to Cart di Unit 2A */}
        {cart.length > 0 && (
          <div className="mx-auto max-w-7xl px-6 pb-10">
            <div className="rounded-2xl border border-line bg-surface-subtle p-4 text-xs text-ink-muted">
              Terakhir ditambahkan ke keranjang:{" "}
              <strong className="text-ink">
                {cart[cart.length - 1].productName}
              </strong>{" "}
              ({cart[cart.length - 1].colorName}, {cart[cart.length - 1].size})
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
