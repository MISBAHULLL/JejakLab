"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { type PointerEvent, useEffect, useRef } from "react";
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

const SCROLL_STEP_PX = 380;
const CLONE_SETS = [0, 1, 2] as const;
const DRAG_THRESHOLD_PX = 6;

export function ProductCarouselSection({
  id,
  title,
  subtitle,
  products,
  variant = "studio",
  onSelectProduct,
}: ProductCarouselSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef({
    isDragging: false,
    didDrag: false,
    startX: 0,
    startScrollLeft: 0,
  });

  // Tahap 1: Saat pertama kali tampil, posisikan scroll tepat di awal Set Tengah (#1)
  // agar kartu dari Set Kiri (#0) sudah langsung mengintip di tepi kiri (seperti Zellerfeld)
  useEffect(() => {
    const container = trackRef.current;
    const singleSet = setRef.current;
    if (!container || !singleSet || products.length === 0) return;

    // Sedikit offset (-48px) agar tepi kartu kiri terlihat mengintip di balik efek shadow+blur
    container.scrollLeft = Math.max(0, singleSet.offsetWidth - 48);
  }, [products.length]);

  if (products.length === 0) {
    return null;
  }

  // Tahap 2: Seamless Infinite Loop — pindahkan scroll diam-diam saat melewati batas Set #0 atau Set #2
  function handleInfiniteBoundary() {
    const container = trackRef.current;
    const singleSet = setRef.current;
    if (!container || !singleSet) return;

    const setWidth = singleSet.offsetWidth;
    if (setWidth === 0) return;

    if (container.scrollLeft < setWidth * 0.4) {
      container.scrollLeft += setWidth;
    } else if (container.scrollLeft > setWidth * 1.6) {
      container.scrollLeft -= setWidth;
    }
  }

  function handleScroll(direction: "prev" | "next") {
    const container = trackRef.current;
    if (!container) return;

    const offset = direction === "next" ? SCROLL_STEP_PX : -SCROLL_STEP_PX;
    container.scrollBy({ left: offset, behavior: "smooth" });
  }

  // Tahap 3: Mouse click-and-drag horizontal (tetap membedakan klik kartu vs geser)
  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    const container = trackRef.current;
    if (!container) return;

    dragStateRef.current = {
      isDragging: true,
      didDrag: false,
      startX: event.clientX,
      startScrollLeft: container.scrollLeft,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = dragStateRef.current;
    const container = trackRef.current;
    if (!state.isDragging || !container) return;

    const deltaX = event.clientX - state.startX;
    if (Math.abs(deltaX) > DRAG_THRESHOLD_PX) {
      state.didDrag = true;
    }

    container.scrollLeft = state.startScrollLeft - deltaX;
  }

  function handlePointerEnd() {
    dragStateRef.current.isDragging = false;
  }

  function handleCardSelect(product: Product) {
    // Jika baru selesai drag, batalkan klik kartu agar tidak salah buka produk
    if (dragStateRef.current.didDrag) {
      dragStateRef.current.didDrag = false;
      return;
    }
    onSelectProduct?.(product);
  }

  return (
    <section id={id} className="w-full border-t border-line bg-surface py-12">
      {/* Header sejajar tepi konten */}
      <div className="mb-4 px-6 lg:px-14">
        {subtitle && (
          <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-ink-muted">
            {subtitle}
          </p>
        )}
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {title}
        </h2>
      </div>

      {/* Full-Bleed Infinite Carousel + Edge Fade Shadow + Progressive Blur */}
      <div className="relative w-full">
        {/* Tepi Kiri: Progressive Backdrop Blur + Gradient Shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 sm:w-32"
        >
          <div
            className="absolute inset-0 backdrop-blur-[5px]"
            style={{
              maskImage: "linear-gradient(to right, black 20%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to right, black 20%, transparent 100%)",
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/80 to-transparent" />
        </div>

        {/* Tepi Kanan: Progressive Backdrop Blur + Gradient Shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 sm:w-32"
        >
          <div
            className="absolute inset-0 backdrop-blur-[5px]"
            style={{
              maskImage: "linear-gradient(to left, black 20%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to left, black 20%, transparent 100%)",
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-l from-surface via-surface/80 to-transparent" />
        </div>

        {/* Tombol Prev/Next melayang di tengah tepi kiri & kanan */}
        <button
          type="button"
          onClick={() => handleScroll("prev")}
          aria-label={`Scroll ${title} left`}
          className="absolute top-1/2 left-3 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md border border-line bg-surface/85 text-ink shadow-md backdrop-blur-md transition-all hover:border-ink hover:bg-surface sm:left-5 cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => handleScroll("next")}
          aria-label={`Scroll ${title} right`}
          className="absolute top-1/2 right-3 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md border border-line bg-surface/85 text-ink shadow-md backdrop-blur-md transition-all hover:border-ink hover:bg-surface sm:right-5 cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Track Infinite Loop: py-4 mencegah tepi atas/bawah kartu terpotong saat hover */}
        <div
          ref={trackRef}
          onScroll={handleInfiniteBoundary}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerLeave={handlePointerEnd}
          className="flex cursor-grab overflow-x-auto py-4 select-none active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {CLONE_SETS.map((setIndex) => (
            <div
              key={setIndex}
              ref={setIndex === 0 ? setRef : undefined}
              className="flex shrink-0 gap-3 pr-3"
            >
              {products.map((product) => (
                <ProductCard
                  key={`${setIndex}-${product.id}`}
                  product={product}
                  variant={variant}
                  onSelect={handleCardSelect}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
