"use client";

import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  Play,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  type CSSProperties,
  type PointerEvent,
  useRef,
  useState,
} from "react";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { ThemeToggle } from "@/components/storefront/ThemeToggle";
import {
  type CartItem,
  addItemToCart,
  getCartSummary,
  removeItemFromCart,
  updateCartItemQuantity,
} from "@/domain/cart/cartService";
import { getEffectivePriceCents } from "@/domain/catalog/catalogService";
import {
  formatUsdFromCents,
  getSizePreviewScale,
} from "@/domain/catalog/format";
import type { Product } from "@/domain/catalog/types";

type GallerySlideKind =
  | "custom-angle"
  | "lateral-left"
  | "lateral-right"
  | "tilted-34"
  | "macro-lattice"
  | "editorial"
  | "motion";

interface GallerySlide {
  readonly id: string;
  readonly kind: GallerySlideKind;
  readonly label: string;
  readonly imageUrl: string;
  readonly videoUrl?: string;
}

interface ProductDetailClientProps {
  readonly product: Product;
  readonly relatedProducts: readonly Product[];
}

export function ProductDetailClient({
  product,
  relatedProducts,
}: ProductDetailClientProps) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes[0]);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [cartItems, setCartItems] = useState<readonly CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const stageTrackRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef({
    isDragging: false,
    startX: 0,
    startScrollLeft: 0,
  });

  const activeColor =
    product.colorways[selectedColorIndex] ?? product.colorways[0];
  const studioImage = activeColor.imageUrl ?? product.imageUrl;

  const activeSizeIndex = Math.max(0, product.sizes.indexOf(selectedSize));
  const previewScale = getSizePreviewScale(
    activeSizeIndex,
    product.sizes.length
  );
  const effectivePrice = getEffectivePriceCents(
    product.priceCents,
    product.discountPercent
  );
  const cartSummary = getCartSummary(cartItems);

  // Gunakan foto sudut asli (product.gallery) jika tersedia; selain itu fallback ke sudut dinamis
  const studioSlides: readonly GallerySlide[] =
    product.gallery && product.gallery.length > 0
      ? product.gallery.map((angle, index) => ({
          id: `angle-${index}`,
          kind: "custom-angle" as const,
          label: angle.label,
          imageUrl: angle.imageUrl,
        }))
      : [
          {
            id: "lateral-left",
            kind: "lateral-left" as const,
            label: "Left Side",
            imageUrl: studioImage,
          },
          {
            id: "lateral-right",
            kind: "lateral-right" as const,
            label: "Right Side",
            imageUrl: studioImage,
          },
          {
            id: "tilted-34",
            kind: "tilted-34" as const,
            label: "Dynamic 3/4",
            imageUrl: studioImage,
          },
          {
            id: "macro-lattice",
            kind: "macro-lattice" as const,
            label: "Macro Lattice",
            imageUrl: studioImage,
          },
        ];

  const slides: readonly GallerySlide[] = [
    ...studioSlides,
    ...(product.lifestyleImageUrl
      ? [
          {
            id: "editorial",
            kind: "editorial" as const,
            label: "On-Foot",
            imageUrl: product.lifestyleImageUrl,
          },
        ]
      : []),
    ...(product.spotlightVideoUrl
      ? [
          {
            id: "motion",
            kind: "motion" as const,
            label: "Motion",
            imageUrl: product.lifestyleImageUrl ?? studioImage,
            videoUrl: product.spotlightVideoUrl,
          },
        ]
      : []),
  ];

  const safeSlideIndex =
    activeSlideIndex < slides.length ? activeSlideIndex : 0;
  const activeSlide = slides[safeSlideIndex];

  function scrollToSlide(index: number) {
    const container = stageTrackRef.current;
    const clampedIndex = (index + slides.length) % slides.length;
    setActiveSlideIndex(clampedIndex);

    if (container) {
      container.scrollTo({
        left: clampedIndex * container.clientWidth,
        behavior: "smooth",
      });
    }
  }

  function handleStepSlide(delta: -1 | 1) {
    scrollToSlide(safeSlideIndex + delta);
  }

  // Sinkronkan thumbnail aktif saat user menggeser lewat trackpad, touch, atau drag
  function handleStageScroll() {
    const container = stageTrackRef.current;
    if (!container || container.clientWidth === 0) return;

    const nearestIndex = Math.round(
      container.scrollLeft / container.clientWidth
    );
    const bounded = Math.max(0, Math.min(nearestIndex, slides.length - 1));
    if (bounded !== activeSlideIndex) {
      setActiveSlideIndex(bounded);
    }
  }

  // Dukungan mouse drag langsung di atas native scroll track
  function handleStagePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    const container = stageTrackRef.current;
    if (!container) return;

    dragStateRef.current = {
      isDragging: true,
      startX: event.clientX,
      startScrollLeft: container.scrollLeft,
    };
  }

  function handleStagePointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = dragStateRef.current;
    const container = stageTrackRef.current;
    if (!state.isDragging || !container) return;

    const deltaX = event.clientX - state.startX;
    container.scrollLeft = state.startScrollLeft - deltaX;
  }

  function handleStagePointerEnd() {
    const state = dragStateRef.current;
    const container = stageTrackRef.current;
    if (!state.isDragging || !container) return;

    state.isDragging = false;
    const nearest = Math.round(container.scrollLeft / container.clientWidth);
    scrollToSlide(Math.max(0, Math.min(nearest, slides.length - 1)));
  }

  function handleAddToCart() {
    setCartItems((prev) =>
      addItemToCart(prev, {
        productId: product.id,
        productName: product.name,
        imageUrl: studioImage,
        colorName: activeColor.name,
        size: selectedSize,
        unitPriceCents: effectivePrice,
      })
    );
    setIsCartOpen(true);
  }

  function getStudioImageStyle(kind: GallerySlideKind) {
    switch (kind) {
      case "lateral-right":
        return {
          transform: `scaleX(-1) scale(${previewScale})`,
          filter: activeColor.previewFilter,
        };
      case "tilted-34":
        return {
          transform: `rotate(-14deg) scale(${(previewScale * 1.04).toFixed(3)})`,
          filter: activeColor.previewFilter,
        };
      case "macro-lattice":
        return {
          transform: `scale(${(previewScale * 1.48).toFixed(3)}) translateX(-4%)`,
          filter: activeColor.previewFilter,
        };
      default:
        return {
          transform: `scale(${previewScale})`,
          filter: activeColor.previewFilter,
        };
    }
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* Top Bar Minimal */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="site-container flex items-center justify-between gap-4 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-subtle px-3.5 py-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-ink transition-colors hover:border-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return</span>
          </Link>

          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/images/hero/Icon.png"
              alt="JejakLab icon"
              width={28}
              height={56}
              className="h-8 w-auto object-contain dark:invert"
            />
            <span className="hidden text-sm font-extrabold tracking-[0.22em] uppercase text-ink sm:inline">
              JEJAKLAB.
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Open shopping bag (${cartSummary.totalItems} items)`}
              className="relative inline-flex items-center justify-center p-1.5 text-ink transition-transform duration-200 hover:scale-110 cursor-pointer"
            >
              <ShoppingBag className="h-6 w-6 stroke-[1.85]" />
              <span className="absolute -top-0.5 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                {cartSummary.totalItems}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="site-container py-8 lg:py-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* KOLOM KIRI (7 kolom): Smooth Multi-Angle Studio Stage dengan BG Seragam */}
          <div className="lg:col-span-7">
            <div className="relative h-[520px] overflow-hidden rounded-3xl border border-line bg-surface-subtle sm:h-[620px] lg:h-[660px]">
              {/* Radial Studio Spotlight Seragam untuk Slide Studio Sepatu */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_44%,rgba(255,255,255,0.92),transparent_64%)] dark:bg-[radial-gradient(circle_at_50%_42%,rgba(255,255,255,0.08),transparent_65%)]"
              />

              {/* Header Indikator Sudut (Overlay melayang di atas stage full-bleed) */}
              <div className="pointer-events-none absolute top-5 right-5 left-5 z-20 flex items-center justify-between">
                <span className="rounded-full border border-line bg-surface/85 px-3 py-1 text-[10px] font-bold tracking-[0.16em] uppercase text-ink backdrop-blur-md">
                  {String(safeSlideIndex + 1).padStart(2, "0")}/
                  {String(slides.length).padStart(2, "0")} · {activeSlide.label}
                </span>

                <span className="hidden rounded-full border border-line bg-surface/85 px-3 py-1 text-[10px] font-medium tracking-[0.14em] uppercase text-ink-muted backdrop-blur-md sm:inline-block">
                  Drag to slide angles
                </span>
              </div>

              {/* Tombol Prev / Next melayang kiri & kanan */}
              <button
                type="button"
                onClick={() => handleStepSlide(-1)}
                aria-label="Previous angle"
                className="absolute top-1/2 left-4 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/85 text-ink shadow-sm backdrop-blur-md transition-all hover:border-ink hover:bg-surface cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => handleStepSlide(1)}
                aria-label="Next angle"
                className="absolute top-1/2 right-4 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/85 text-ink shadow-sm backdrop-blur-md transition-all hover:border-ink hover:bg-surface cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              {/* Native Smooth Horizontal Scroll Track (Full-Bleed dari ujung ke ujung stage) */}
              <div
                ref={stageTrackRef}
                onScroll={handleStageScroll}
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerEnd}
                onPointerLeave={handleStagePointerEnd}
                className="absolute inset-0 z-10 flex h-full w-full snap-x snap-mandatory cursor-grab overflow-x-auto select-none active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {slides.map((slide, index) => {
                  const isFullBleed =
                    slide.kind === "motion" || slide.kind === "editorial";
                  const prevSlide = index > 0 ? slides[index - 1] : null;
                  const nextSlide =
                    index < slides.length - 1 ? slides[index + 1] : null;
                  const prevIsFullBleed =
                    prevSlide?.kind === "motion" ||
                    prevSlide?.kind === "editorial";
                  const nextIsFullBleed =
                    nextSlide?.kind === "motion" ||
                    nextSlide?.kind === "editorial";
                  const featherLeftFromStudio =
                    index > 0 && isFullBleed && !prevIsFullBleed;
                  const showSoftSeam =
                    index > 0 && (isFullBleed || prevIsFullBleed);

                  // Feather permanen di tepi kiri media saat bersebelahan dengan slide studio
                  const mediaMaskStyle: CSSProperties | undefined =
                    featherLeftFromStudio
                      ? {
                          maskImage:
                            "linear-gradient(to right, transparent 0%, rgba(0, 0, 0, 0.2) 5%, rgba(0, 0, 0, 0.68) 12%, black 22%, black 100%)",
                          WebkitMaskImage:
                            "linear-gradient(to right, transparent 0%, rgba(0, 0, 0, 0.2) 5%, rgba(0, 0, 0, 0.68) 12%, black 22%, black 100%)",
                        }
                      : undefined;

                  return (
                    <div
                      key={slide.id}
                      className={
                        isFullBleed
                          ? "relative h-full w-full shrink-0 snap-center"
                          : "relative flex h-full w-full shrink-0 snap-center items-center justify-center px-12 pt-14 pb-24"
                      }
                    >
                      {/* Pembatas Blur + Soft Airbrush permanen (aktif terus di segala arah geser) */}
                      {showSoftSeam && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 -left-16 z-30 w-32 sm:-left-24 sm:w-48"
                        >
                          {/* Optical soft blur melandai tanpa tepi tajam */}
                          <div
                            className="absolute inset-0 backdrop-blur-2xl"
                            style={{
                              maskImage:
                                "linear-gradient(to right, transparent 0%, black 42%, black 58%, transparent 100%)",
                              WebkitMaskImage:
                                "linear-gradient(to right, transparent 0%, black 42%, black 58%, transparent 100%)",
                            }}
                          />

                          {/* Kabut airbrush organik halus permanen */}
                          {prevIsFullBleed ? (
                            <div
                              className="absolute inset-0 bg-neutral-950/75"
                              style={{
                                maskImage:
                                  "linear-gradient(to right, transparent 0%, black 46%, black 54%, transparent 100%)",
                                WebkitMaskImage:
                                  "linear-gradient(to right, transparent 0%, black 46%, black 54%, transparent 100%)",
                              }}
                            />
                          ) : (
                            <svg
                              viewBox="0 0 160 600"
                              preserveAspectRatio="none"
                              className="absolute inset-0 h-full w-full text-surface-subtle"
                            >
                              <defs>
                                <filter
                                  id={`brush-soft-${slide.id}`}
                                  x="-50%"
                                  y="-5%"
                                  width="200%"
                                  height="110%"
                                >
                                  <feGaussianBlur stdDeviation="18" />
                                </filter>
                              </defs>
                              <path
                                d="M64,-20 C40,75 84,155 48,248 C32,315 80,395 46,490 C34,545 72,585 54,620 L104,620 C122,530 82,450 110,360 C124,288 82,210 112,125 C124,60 88,15 102,-20 Z"
                                fill="currentColor"
                                opacity="0.6"
                                filter={`url(#brush-soft-${slide.id})`}
                              />
                            </svg>
                          )}
                        </div>
                      )}

                      {slide.kind === "motion" && slide.videoUrl ? (
                        <div
                          style={mediaMaskStyle}
                          className={`relative h-full w-full overflow-hidden ${
                            featherLeftFromStudio ? "" : "bg-neutral-950"
                          }`}
                        >
                          <video
                            src={slide.videoUrl}
                            poster={slide.imageUrl}
                            autoPlay
                            muted
                            loop
                            playsInline
                            className="pointer-events-none h-full w-full object-cover"
                          />
                          {prevIsFullBleed && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-neutral-950 via-neutral-950/55 to-transparent"
                            />
                          )}
                          {nextIsFullBleed && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-neutral-950 via-neutral-950/55 to-transparent"
                            />
                          )}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 to-transparent"
                          />
                        </div>
                      ) : slide.kind === "editorial" ? (
                        <div
                          style={mediaMaskStyle}
                          className={`relative h-full w-full overflow-hidden ${
                            featherLeftFromStudio ? "" : "bg-neutral-950"
                          }`}
                        >
                          <Image
                            src={slide.imageUrl}
                            alt={`${product.name} editorial lookbook`}
                            fill
                            draggable={false}
                            sizes="(max-width: 1024px) 100vw, 58vw"
                            className="object-cover"
                          />
                          {prevIsFullBleed && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-neutral-950 via-neutral-950/55 to-transparent"
                            />
                          )}
                          {nextIsFullBleed && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-neutral-950 via-neutral-950/55 to-transparent"
                            />
                          )}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/40 to-transparent"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 to-transparent"
                          />
                        </div>
                      ) : (
                        <div className="relative flex w-full max-w-[560px] flex-col items-center justify-center">
                          <Image
                            src={slide.imageUrl}
                            alt={`${product.name} — ${slide.label}`}
                            width={920}
                            height={520}
                            preload={slide.id === slides[0].id}
                            draggable={false}
                            style={getStudioImageStyle(slide.kind)}
                            className="h-64 w-full object-contain drop-shadow-[0_26px_28px_rgba(0,0,0,0.2)] transition-all duration-300 ease-out sm:h-80 lg:h-[360px] dark:drop-shadow-[0_26px_34px_rgba(0,0,0,0.7)]"
                          />
                          <div
                            aria-hidden="true"
                            className="mt-2 h-3 w-64 rounded-full bg-black/14 blur-lg sm:w-80 dark:bg-black/55"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Thumbnail Strip Dock Melayang di Bawah */}
              <div className="pointer-events-none absolute right-4 bottom-5 left-4 z-20 flex justify-center">
                <div className="pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {slides.map((slide, index) => {
                    const isActive = index === safeSlideIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => scrollToSlide(index)}
                        aria-label={`View ${slide.label}`}
                        title={slide.label}
                        className={`relative flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-surface/90 p-1.5 shadow-sm backdrop-blur-md transition-all cursor-pointer ${
                          isActive
                            ? "border-[#ff5226] ring-1 ring-[#ff5226]"
                            : "border-line opacity-80 hover:border-ink hover:opacity-100"
                        }`}
                      >
                        {slide.kind === "motion" ? (
                          <>
                            <Image
                              src={slide.imageUrl}
                              alt={slide.label}
                              fill
                              sizes="64px"
                              className="object-cover opacity-70"
                            />
                            <Play className="relative z-10 h-4 w-4 fill-white text-white" />
                          </>
                        ) : slide.kind === "editorial" ? (
                          <Image
                            src={slide.imageUrl}
                            alt={slide.label}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          <Image
                            src={slide.imageUrl}
                            alt={slide.label}
                            width={72}
                            height={44}
                            style={{
                              transform:
                                slide.kind === "lateral-right"
                                  ? "scaleX(-1)"
                                  : slide.kind === "tilted-34"
                                    ? "rotate(-14deg)"
                                    : slide.kind === "macro-lattice"
                                      ? "scale(1.45)"
                                      : undefined,
                              filter: activeColor.previewFilter,
                            }}
                            className="h-full w-full object-contain"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* KOLOM KANAN (5 kolom): JejakLab Spec & Configurator Card */}
          <div className="lg:col-span-5">
            <div className="space-y-6 rounded-3xl border border-line bg-surface-subtle p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-ink-muted">
                    {product.category} · {product.shoeType} ·{" "}
                    {product.creatorName}
                  </p>
                  <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                    {product.name}
                  </h1>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-bold text-ink">
                    {formatUsdFromCents(effectivePrice)}
                  </p>
                  {product.discountPercent ? (
                    <p className="text-xs text-ink-muted line-through">
                      {formatUsdFromCents(product.priceCents)}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Pick Colour dengan Preview Mini Sepatu per Colorway */}
              <div className="border-t border-line pt-5">
                <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.14em] uppercase">
                  <span className="text-ink">Pick Colour</span>
                  <span className="text-ink-muted">{activeColor.name}</span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {product.colorways.map((colorway, index) => {
                    const isSelected = index === selectedColorIndex;
                    return (
                      <button
                        key={colorway.name}
                        type="button"
                        onClick={() => setSelectedColorIndex(index)}
                        aria-label={`Select color ${colorway.name}`}
                        className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border bg-surface p-2.5 transition-all cursor-pointer ${
                          isSelected
                            ? "border-ink ring-1 ring-ink"
                            : "border-line opacity-80 hover:border-ink/50 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={colorway.imageUrl ?? product.imageUrl}
                          alt={colorway.name}
                          width={84}
                          height={46}
                          style={{ filter: colorway.previewFilter }}
                          className="h-9 w-full object-contain"
                        />
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-ink">
                          <span
                            style={{ backgroundColor: colorway.hex }}
                            className="h-2 w-2 rounded-full border border-line"
                          />
                          <span className="max-w-[68px] truncate">
                            {colorway.name.split(" ")[0]}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Select Size */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.14em] uppercase">
                  <span className="text-ink">Select Size</span>
                  <span className="text-ink-muted">True to fit</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.sizes.map((size) => {
                    const isSelected = size === selectedSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? "border-ink bg-cta text-cta-ink"
                            : "border-line bg-surface text-ink hover:border-ink"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ringkasan Rating */}
              <div className="flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className="h-3.5 w-3.5 fill-[#ff5226] text-[#ff5226]"
                      />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-ink">4.9</span>
                  <span className="text-[11px] text-ink-muted">
                    Verified Fit
                  </span>
                </div>

                <Link
                  href="/#testimonials"
                  className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#ff5226] hover:underline"
                >
                  Read Reviews
                </Link>
              </div>

              {/* Tombol Wishlist + Add to Bag */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsWishlisted((prev) => !prev)}
                  aria-label={
                    isWishlisted ? "Remove from wishlist" : "Add to wishlist"
                  }
                  className={`inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    isWishlisted
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-line bg-surface text-ink hover:border-ink"
                  }`}
                >
                  <Heart
                    className={`h-5 w-5 ${isWishlisted ? "fill-current" : ""}`}
                  />
                </button>

                <button
                  type="button"
                  disabled={product.soldOut}
                  onClick={handleAddToCart}
                  className="flex h-13 flex-1 items-center justify-between rounded-xl bg-cta px-6 text-xs font-bold tracking-[0.16em] uppercase text-cta-ink transition-all hover:bg-cta-hover disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  <span>{product.soldOut ? "Sold Out" : "Add to Bag"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Info Print & Estimasi Pengiriman */}
              <div className="flex items-center justify-between text-[11px] font-medium text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-ink" />
                  Estimated Print & Delivery
                </span>
                <span className="font-bold text-ink">5–8 Days</span>
              </div>

              {/* JejakLab 3-Step Fit Promise */}
              <div className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-center gap-2 text-xs font-bold text-ink">
                  <ShieldCheck className="h-4 w-4 text-[#ff5226]" />
                  <span>JejakLab Perfect Fit Promise</span>
                </div>
                <ol className="mt-3 space-y-2 text-[11px] leading-relaxed text-ink-muted">
                  <li>
                    <strong className="text-ink">1.</strong> Printed on demand
                    with <strong className="text-ink">{product.material}</strong>.
                  </li>
                  <li>
                    <strong className="text-ink">2.</strong> Test indoors with
                    zero-seam breathable comfort.
                  </li>
                  <li>
                    <strong className="text-ink">3.</strong> Free reprint
                    adjustment if the fit isn&apos;t exact.
                  </li>
                </ol>
                <div className="mt-3.5 flex items-center gap-2 border-t border-line pt-3 text-[11px] text-ink-muted">
                  <Layers className="h-3.5 w-3.5 text-ink" />
                  <span>
                    100% Monomaterial Recyclable · Released {product.releasedAt}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Produk Terkait */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 border-t border-line pt-12">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                More in {product.category}
              </h2>
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-bold tracking-[0.14em] uppercase text-[#ff5226] hover:opacity-80"
              >
                <span>Explore All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((item) => {
                const itemPrice = getEffectivePriceCents(
                  item.priceCents,
                  item.discountPercent
                );
                return (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    className="group flex flex-col justify-between rounded-2xl border border-line bg-surface-subtle p-5 transition-all hover:-translate-y-1 hover:border-ink/40"
                  >
                    <div className="flex h-36 items-center justify-center">
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={280}
                        height={160}
                        className="h-28 w-full object-contain drop-shadow-[0_14px_16px_rgba(0,0,0,0.16)] transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">
                          {item.name}
                        </p>
                        <p className="truncate text-[10px] tracking-[0.12em] uppercase text-ink-muted">
                          {item.creatorName}
                        </p>
                      </div>
                      <p className="shrink-0 text-xs font-bold text-ink">
                        {formatUsdFromCents(itemPrice)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={(lineKey, nextQty) =>
          setCartItems((prev) => updateCartItemQuantity(prev, lineKey, nextQty))
        }
        onRemoveItem={(lineKey) =>
          setCartItems((prev) => removeItemFromCart(prev, lineKey))
        }
        onClearCart={() => setCartItems([])}
      />
    </div>
  );
}
