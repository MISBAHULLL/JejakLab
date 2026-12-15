"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import type { Product } from "@/domain/catalog/types";
import { ProductCard, type ProductCardVariant } from "./ProductCard";

interface ProductCarouselSectionProps {
  readonly id?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly products: readonly Product[];
  readonly variant?: ProductCardVariant;
  readonly onSelectProduct?: (product: Product) => void;
}

const SCROLL_STEP_PX = 340;

export function ProductCarouselSection({
  id,
  title,
  subtitle,
  products,
  variant = "studio",
  onSelectProduct,
}: ProductCarouselSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  if (products.length === 0) {
    return null;
  }

  function handleScroll(direction: "prev" | "next") {
    const container = trackRef.current;
    if (!container) return;

    const offset = direction === "next" ? SCROLL_STEP_PX : -SCROLL_STEP_PX;
    container.scrollBy({ left: offset, behavior: "smooth" });
  }

  return (
    <section id={id} className="border-t border-line bg-surface py-12">
      <div className="site-container">
        {/* Header Section + Tombol Prev/Next */}
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            {subtitle && (
              <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-ink-muted">
                {subtitle}
              </p>
            )}
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleScroll("prev")}
              aria-label={`Scroll ${title} left`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-ink hover:bg-surface-subtle cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleScroll("next")}
              aria-label={`Scroll ${title} right`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-ink hover:bg-surface-subtle cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Track Carousel Horizontal */}
        <div
          ref={trackRef}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              variant={variant}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
