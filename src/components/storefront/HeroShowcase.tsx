"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { MagneticButton } from "@/components/motion/MagneticButton";
import type { AddToCartInput } from "@/domain/cart/cartService";
import { getEffectivePriceCents } from "@/domain/catalog/catalogService";
import {
  CARD_TONE_CLASS,
  formatUsdFromCents,
  getSizePreviewScale,
} from "@/domain/catalog/format";
import type { Product } from "@/domain/catalog/types";
import { ShoeVisual } from "./ShoeVisual";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface HeroShowcaseProps {
  readonly products: readonly Product[];
  readonly onAddToCart: (input: AddToCartInput) => void;
}

export function HeroShowcase({ products, onAddToCart }: HeroShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const watermarkRef = useRef<HTMLSpanElement>(null);
  const shoeParallaxRef = useRef<HTMLDivElement>(null);
  const shoeEntranceRef = useRef<HTMLDivElement>(null);
  const shoeActionRef = useRef<HTMLDivElement>(null);
  const floorShadowRef = useRef<HTMLDivElement>(null);
  const specBadgeRef = useRef<HTMLDivElement>(null);
  const runnerParallaxRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<HTMLDivElement>(null);

  const safeIndex =
    products.length > 0 && activeIndex < products.length ? activeIndex : 0;
  const activeProduct = products[safeIndex];
  const productKey = activeProduct?.id ?? "empty";
  const listSignature = products.map((p) => p.id).join("|");

  // 1. One-shot sprint-in entrance untuk 3D runner (masuk sekali lalu diam tenang, tidak looping)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (runnerRef.current) {
          gsap.fromTo(
            runnerRef.current,
            { opacity: 0, x: -36, scale: 0.94 },
            {
              opacity: 1,
              x: 0,
              scale: 1,
              duration: 0.85,
              ease: "expo.out",
            }
          );
        }

        // Scroll-Linked Multi-Layer Depth Parallax saat meninggalkan Hero ke bawah
        const parallaxTl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        if (watermarkRef.current) {
          parallaxTl.to(
            watermarkRef.current,
            { xPercent: 8, y: -64, opacity: 0.4, ease: "none" },
            0
          );
        }

        if (shoeParallaxRef.current) {
          parallaxTl.to(
            shoeParallaxRef.current,
            { y: -48, rotate: 4, ease: "none" },
            0
          );
        }

        if (runnerParallaxRef.current) {
          parallaxTl.to(
            runnerParallaxRef.current,
            { y: -26, x: 24, ease: "none" },
            0
          );
        }
      });
    },
    { scope: sectionRef, dependencies: [] }
  );

  // 2. Editorial Focus-Pull + Masked Headline Reveal saat produk Hero berganti
  useGSAP(
    () => {
      if (!activeProduct) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline();

        if (shoeEntranceRef.current) {
          tl.fromTo(
            shoeEntranceRef.current,
            {
              opacity: 0,
              y: 26,
              scale: 0.93,
              rotate: -6,
              filter: "blur(10px)",
            },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              rotate: 0,
              filter: "blur(0px)",
              duration: 0.72,
              ease: "expo.out",
              clearProps: "filter",
            },
            0
          );
        }

        if (floorShadowRef.current) {
          tl.fromTo(
            floorShadowRef.current,
            { opacity: 0, scaleX: 0.65 },
            { opacity: 0.22, scaleX: 1, duration: 0.72, ease: "expo.out" },
            0
          );
        }

        tl.fromTo(
          ".hero-mask-reveal",
          { clipPath: "inset(100% 0% 0% 0%)", y: 18, opacity: 0 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: "expo.out",
            clearProps: "clipPath",
          },
          0.05
        );
      });
    },
    { scope: sectionRef, dependencies: [productKey] }
  );

  // 3. Stagger lembut 4 kartu pastel saat tab kategori/pencarian berubah
  useGSAP(
    () => {
      if (products.length === 0) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".pastel-card-item",
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.48,
            stagger: 0.06,
            ease: "power3.out",
          }
        );
      });
    },
    { scope: sectionRef, dependencies: [listSignature] }
  );

  // Studio Levitation Hover: sepatu terangkat elegan dengan pitch halus + bayangan lantai melebar + badge muncul
  function handleShoeHoverEnter() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (shoeActionRef.current) {
      gsap.to(shoeActionRef.current, {
        y: -14,
        rotate: -4.5,
        scale: 1.035,
        duration: 0.55,
        ease: "expo.out",
        overwrite: "auto",
      });
    }

    if (floorShadowRef.current) {
      gsap.to(floorShadowRef.current, {
        scaleX: 0.86,
        opacity: 0.12,
        duration: 0.55,
        ease: "expo.out",
        overwrite: "auto",
      });
    }

    if (specBadgeRef.current) {
      gsap.to(specBadgeRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.35,
        ease: "power3.out",
        overwrite: "auto",
      });
    }
  }

  function handleShoeHoverLeave() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (shoeActionRef.current) {
      gsap.to(shoeActionRef.current, {
        y: 0,
        rotate: 0,
        scale: 1,
        scaleY: 1,
        duration: 0.65,
        ease: "power3.out",
        overwrite: "auto",
      });
    }

    if (floorShadowRef.current) {
      gsap.to(floorShadowRef.current, {
        scaleX: 1,
        opacity: 0.22,
        duration: 0.65,
        ease: "power3.out",
        overwrite: "auto",
      });
    }

    if (specBadgeRef.current) {
      gsap.to(specBadgeRef.current, {
        opacity: 0,
        y: 8,
        duration: 0.25,
        ease: "power2.in",
        overwrite: "auto",
      });
    }
  }

  // Tactile Cushion Bounce saat sepatu diklik (mensimulasikan kelenturan sol TPU cetak 3D)
  function handleShoeClickBounce() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!shoeActionRef.current) return;

    gsap
      .timeline()
      .to(shoeActionRef.current, {
        y: 4,
        scaleY: 0.93,
        scaleX: 1.03,
        rotate: -1,
        duration: 0.12,
        ease: "power2.in",
      })
      .to(shoeActionRef.current, {
        y: -14,
        scaleY: 1.035,
        scaleX: 1.035,
        rotate: -4.5,
        duration: 0.65,
        ease: "elastic.out(1, 0.45)",
      });
  }

  if (!activeProduct) {
    return (
      <section className="site-container py-24 text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-ink-muted">
          Tidak ada produk yang cocok dengan pencarianmu.
        </p>
      </section>
    );
  }

  const safeColorIndex =
    selectedColorIndex < activeProduct.colorways.length
      ? selectedColorIndex
      : 0;
  const activeColor = activeProduct.colorways[safeColorIndex];

  const activeSize =
    selectedSize && activeProduct.sizes.includes(selectedSize)
      ? selectedSize
      : activeProduct.sizes[0];

  const activeSizeIndex = activeProduct.sizes.indexOf(activeSize);
  const previewScale = getSizePreviewScale(
    activeSizeIndex,
    activeProduct.sizes.length
  );

  const effectivePrice = getEffectivePriceCents(
    activeProduct.priceCents,
    activeProduct.discountPercent
  );

  function handleSelectProduct(index: number) {
    setActiveIndex(index);
    setSelectedColorIndex(0);
    setSelectedSize(null);
  }

  return (
    <section ref={sectionRef} className="relative overflow-hidden bg-surface">
      <div className="site-container pt-8 pb-12 lg:pt-10">
        {/* Judul Produk Utama dengan Editorial Masked Reveal */}
        <div className="text-center">
          <p className="hero-mask-reveal text-xs font-medium tracking-[0.22em] uppercase text-ink-muted">
            {activeProduct.creatorName} — {activeProduct.material}
          </p>
          <h1 className="hero-mask-reveal mt-2 text-5xl font-bold tracking-tight text-ink sm:text-6xl lg:text-7xl">
            <Link
              href={`/products/${activeProduct.slug}`}
              className="transition-opacity hover:opacity-75"
            >
              {activeProduct.name}
            </Link>
          </h1>
        </div>

        {/* Area Tengah: Watermark + Sepatu Studio Levitation + Panel Kontrol */}
        <div className="relative mt-6 grid items-center gap-8 lg:mt-8 lg:grid-cols-12">
          <span
            ref={watermarkRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-center text-[130px] font-black tracking-[0.14em] uppercase text-ink-watermark will-change-transform sm:text-[200px] lg:text-[240px]"
          >
            JEJAK
          </span>

          {/* Interactive Studio Stage: Scroll Parallax + Entrance + Hover Levitation + Click Bounce */}
          <div
            onPointerEnter={handleShoeHoverEnter}
            onPointerLeave={handleShoeHoverLeave}
            onClick={handleShoeClickBounce}
            role="presentation"
            className="relative z-10 flex flex-col items-center justify-center py-4 lg:col-span-7 cursor-pointer select-none"
          >
            {/* Layer 0: GSAP Scroll-Linked Depth Parallax */}
            <div
              ref={shoeParallaxRef}
              className="flex w-full justify-center will-change-transform"
            >
              {/* Layer 1: GSAP Editorial Focus-Pull entrance */}
              <div ref={shoeEntranceRef} className="flex w-full justify-center">
                {/* Layer 2: GSAP Studio Levitation hover & Cushion Bounce click */}
                <div
                  ref={shoeActionRef}
                  className="flex w-full justify-center will-change-transform"
                >
                  {/* Layer 3: React Size scale + Colorway filter */}
                  <ShoeVisual
                    imageUrl={activeColor.imageUrl ?? activeProduct.imageUrl}
                    previewFilter={activeColor.previewFilter}
                    scale={previewScale}
                    label={`${activeProduct.name} - ${activeColor.name}`}
                    size="hero"
                  />
                </div>
              </div>
            </div>

            {/* Dynamic Studio Floor Shadow */}
            <div
              ref={floorShadowRef}
              aria-hidden="true"
              className="mt-1 h-4 w-72 rounded-full bg-ink/25 blur-xl sm:w-96"
            />

            {/* Floating Spec Badge saat hover */}
            <div
              ref={specBadgeRef}
              className="pointer-events-none mt-2 translate-y-2 rounded-full border border-line bg-surface/90 px-3.5 py-1 text-[11px] font-medium tracking-[0.16em] uppercase text-ink-muted opacity-0 backdrop-blur-sm"
            >
              {activeProduct.material} · Click to test bounce
            </div>
          </div>

          <div className="relative z-10 space-y-6 lg:col-span-5 lg:pl-10">
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-ink">
                Choose Colour:{" "}
                <span className="font-normal text-ink-muted">
                  {activeColor.name}
                </span>
              </p>
              <div className="mt-3 flex items-center gap-3.5">
                {activeProduct.colorways.map((colorway, index) => {
                  const isSelected = index === safeColorIndex;
                  return (
                    <button
                      key={colorway.name}
                      type="button"
                      onClick={() => setSelectedColorIndex(index)}
                      aria-label={`Select color ${colorway.name}`}
                      style={{ backgroundColor: colorway.hex }}
                      className={`h-7 w-7 rounded-full border border-line transition-transform cursor-pointer ${
                        isSelected
                          ? "scale-110 ring-2 ring-ink ring-offset-2 ring-offset-surface"
                          : "hover:scale-105"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-ink">
                Size
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {activeProduct.sizes.map((size) => {
                  const isSelected = size === activeSize;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? "border-ink bg-surface-subtle text-ink shadow-xs"
                          : "border-line text-ink-muted hover:border-ink hover:text-ink"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <div>
                <p className="text-4xl font-bold tracking-tight text-ink">
                  {formatUsdFromCents(effectivePrice)}
                </p>
                {activeProduct.discountPercent ? (
                  <p className="mt-0.5 text-xs font-semibold uppercase text-accent">
                    {activeProduct.discountPercent}% OFF
                  </p>
                ) : null}
              </div>

              <MagneticButton>
                <button
                  type="button"
                  disabled={activeProduct.soldOut}
                  onClick={() =>
                    onAddToCart({
                      productId: activeProduct.id,
                      productName: activeProduct.name,
                      imageUrl: activeColor.imageUrl ?? activeProduct.imageUrl,
                      colorName: activeColor.name,
                      size: activeSize,
                      unitPriceCents: effectivePrice,
                    })
                  }
                  className="min-w-[168px] rounded-xl bg-cta px-8 py-4 text-sm font-semibold text-cta-ink transition-colors duration-200 hover:bg-cta-hover disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  {activeProduct.soldOut ? "Sold Out" : "Add to Cart"}
                </button>
              </MagneticButton>

              <Link
                href={`/products/${activeProduct.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-5 py-4 text-xs font-bold tracking-[0.14em] uppercase text-ink transition-colors hover:border-ink"
              >
                <span>View Details</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Area Bawah: Dipisah — Layer Independen 3D Pelari vs Flow Tetap Indikator + 4 Kartu Pastel */}
        <div className="relative mt-10 lg:mt-14 lg:min-h-[240px]">
          {/* Layer Independen: 3D Pelari dengan Scroll Parallax wrapper terpisah */}
          <div
            ref={runnerParallaxRef}
            className="pointer-events-none relative mx-auto mb-6 flex justify-center will-change-transform lg:absolute lg:-bottom-6 lg:left-0 lg:z-20 lg:mb-0 lg:block"
          >
            <div ref={runnerRef}>
              <Image
                src="/images/hero/3d_pelari.png"
                alt="JejakLab 3D Runner"
                width={380}
                height={380}
                preload
                className="pointer-events-auto h-64 w-64 object-contain drop-shadow-[0_22px_26px_rgba(0,0,0,0.18)] transition-transform duration-300 hover:translate-x-1 sm:h-72 sm:w-72 lg:h-[330px] lg:w-[330px]"
              />
            </div>
          </div>

          {/* Flow Terpisah & Stabil: Indikator Slide + 4 Kartu Pastel */}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:pl-[340px]">
            <div className="w-36 shrink-0 pb-2 lg:pb-8">
              <p className="text-sm font-bold text-ink">
                {String(safeIndex + 1).padStart(2, "0")}
                <span className="font-normal text-ink-muted">
                  /{String(products.length).padStart(2, "0")}
                </span>
              </p>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-ink transition-all duration-300"
                  style={{
                    width: `${((safeIndex + 1) / products.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
              {products.slice(0, 4).map((product, index) => {
                const cardPrice = getEffectivePriceCents(
                  product.priceCents,
                  product.discountPercent
                );
                const isSelected = index === safeIndex;

                return (
                  <div
                    key={product.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectProduct(index)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleSelectProduct(index);
                      }
                    }}
                    className={`pastel-card-item group flex h-[225px] flex-col justify-between rounded-3xl p-4 text-left transition-all cursor-pointer ${
                      CARD_TONE_CLASS[product.cardTone]
                    } ${
                      isSelected
                        ? "ring-2 ring-ink ring-offset-2 ring-offset-surface"
                        : "opacity-95 hover:-translate-y-1.5 hover:opacity-100"
                    }`}
                  >
                    <div className="flex flex-1 items-center justify-center px-1 py-2">
                      <ShoeVisual
                        imageUrl={product.imageUrl}
                        label={product.name}
                        size="card"
                        tilted
                      />
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink">
                          {product.name}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-ink/75">
                          {formatUsdFromCents(cardPrice)}
                        </p>
                      </div>
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={(event) => event.stopPropagation()}
                        aria-label={`Open ${product.name} details`}
                        title={`Open ${product.name} details`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-xs transition-transform hover:scale-110 group-hover:translate-x-0.5"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
