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
// 5 clone set (index 0..4, mulai di tengah index 2) menjamin ruang geser kiri & kanan
// selalu cukup bahkan di monitor lebar (1920px+) meski produknya hanya 3-4 item.
const CLONE_SETS = [0, 1, 2, 3, 4] as const;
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
  const isButtonScrollingRef = useRef(false);
  const scrollTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef({
    isDragging: false,
    didDrag: false,
    startX: 0,
    startScrollLeft: 0,
  });

  // Posisikan scroll awal di Set Tengah (#2) dikurangi 48px agar tepi kiri langsung mengintip
  useEffect(() => {
    const container = trackRef.current;
    const singleSet = setRef.current;
    if (!container || !singleSet || products.length === 0) return;

    const setWidth = singleSet.offsetWidth;
    container.scrollLeft = Math.max(0, setWidth * 2 - 48);

    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, [products.length]);

  if (products.length === 0) {
    return null;
  }

  function recenterIfNearEdge() {
    const container = trackRef.current;
    const singleSet = setRef.current;
    if (!container || !singleSet) return;

    const setWidth = singleSet.offsetWidth;
    if (setWidth === 0) return;

    if (container.scrollLeft < setWidth) {
      container.scrollLeft += setWidth * 2;
    } else if (container.scrollLeft > setWidth * 3) {
      container.scrollLeft -= setWidth * 2;
    }
  }

  // Jangan teleport di tengah animasi smooth tombol; tunggu sampai scroll berhenti/manual
  function handleScrollEvent() {
    if (isButtonScrollingRef.current) return;
    recenterIfNearEdge();
  }

  function handleScrollButton(direction: "prev" | "next") {
    const container = trackRef.current;
    const singleSet = setRef.current;
    if (!container || !singleSet) return;

    const setWidth = singleSet.offsetWidth;
    if (setWidth === 0) return;

    // 1. Geser diam-diam SEBELUM animasi smooth dimulai agar animasi tidak pernah terpotong
    if (direction === "prev" && container.scrollLeft < setWidth * 1.4) {
      container.scrollLeft += setWidth * 2;
    } else if (direction === "next" && container.scrollLeft > setWidth * 2.6) {
      container.scrollLeft -= setWidth * 2;
    }

    // 2. Tandai sedang animasi tombol agar onScroll tidak menginterupsi smooth scroll
    isButtonScrollingRef.current = true;
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }

    const offset = direction === "next" ? SCROLL_STEP_PX : -SCROLL_STEP_PX;
    container.scrollBy({ left: offset, behavior: "smooth" });

    scrollTimerRef.current = window.setTimeout(() => {
      isButtonScrollingRef.current = false;
      recenterIfNearEdge();
    }, 450);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    const container = trackRef.current;
    if (!container) return;

    isButtonScrollingRef.current = false;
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
    if (dragStateRef.current.didDrag) {
      dragStateRef.current.didDrag = false;
      return;
    }
    onSelectProduct?.(product);
  }

  return (
    <section id={id} className="w-full border-t border-line bg-surface py-12">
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

      <div className="relative w-full">
        {/* Tepi Kiri: Progressive Blur + Gradient Shadow */}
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

        {/* Tepi Kanan: Progressive Blur + Gradient Shadow */}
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

        {/* Tombol Prev/Next */}
        <button
          type="button"
          onClick={() => handleScrollButton("prev")}
          aria-label={`Scroll ${title} left`}
          className="absolute top-1/2 left-3 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md border border-line bg-surface/85 text-ink shadow-md backdrop-blur-md transition-all hover:border-ink hover:bg-surface sm:left-5 cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => handleScrollButton("next")}
          aria-label={`Scroll ${title} right`}
          className="absolute top-1/2 right-3 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md border border-line bg-surface/85 text-ink shadow-md backdrop-blur-md transition-all hover:border-ink hover:bg-surface sm:right-5 cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Track Infinite Loop 5-Set */}
        <div
          ref={trackRef}
          onScroll={handleScrollEvent}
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
