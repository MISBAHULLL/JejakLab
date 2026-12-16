"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Pause, Play } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { MagneticButton } from "@/components/motion/MagneticButton";
import type { Product } from "@/domain/catalog/types";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface PopularSpotlightBannerProps {
  readonly product: Product;
  readonly onShopNow?: (product: Product) => void;
}

export function PopularSpotlightBanner({
  product,
  onShopNow,
}: PopularSpotlightBannerProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const mediaLayerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  const fallbackImage = product.lifestyleImageUrl ?? product.imageUrl;
  const tagline =
    product.tagline ?? `${product.material}. Crafted by JejakLab.`;

  // Scroll-Scrubbed Widescreen Cinema Expand + Parallax Video Zoom (terikat real-time ke scroll)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 92%",
            end: "center 50%",
            scrub: 1,
          },
        });

        if (frameRef.current) {
          tl.fromTo(
            frameRef.current,
            { scale: 0.87, borderRadius: "48px", y: 36 },
            { scale: 1, borderRadius: "24px", y: 0, ease: "none" },
            0
          );
        }

        if (mediaLayerRef.current) {
          tl.fromTo(
            mediaLayerRef.current,
            { scale: 1.18, yPercent: -6 },
            { scale: 1, yPercent: 0, ease: "none" },
            0
          );
        }

        if (contentRef.current) {
          tl.fromTo(
            contentRef.current,
            { y: 40, opacity: 0.2 },
            { y: 0, opacity: 1, ease: "none" },
            0
          );
        }
      });
    },
    { scope: sectionRef }
  );

  function handleTogglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      void video.play();
      setIsPaused(false);
    } else {
      video.pause();
      setIsPaused(true);
    }
  }

  return (
    <section
      ref={sectionRef}
      aria-label={`Spotlight ${product.name}`}
      className="bg-surface py-12"
    >
      <div className="site-container">
        <div
          ref={frameRef}
          className="relative flex min-h-[420px] items-center justify-center overflow-hidden rounded-3xl bg-neutral-900 will-change-transform sm:min-h-[520px] lg:min-h-[580px]"
        >
          {/* Media Layer dengan Parallax Zoom */}
          <div
            ref={mediaLayerRef}
            className="absolute inset-0 h-full w-full will-change-transform"
          >
            {product.spotlightVideoUrl ? (
              <video
                ref={videoRef}
                src={product.spotlightVideoUrl}
                poster={fallbackImage}
                autoPlay
                muted
                loop
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <Image
                src={fallbackImage}
                alt={product.name}
                fill
                sizes="(max-width: 1680px) 100vw, 1680px"
                className="object-cover"
              />
            )}
          </div>

          {/* Scrim halus agar teks putih di tengah selalu kontras */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/25 to-black/20"
          />

          {/* Overlay Tengah dengan Scroll Reveal + Magnetic Shop Now */}
          <div
            ref={contentRef}
            className="relative z-10 max-w-2xl px-6 text-center will-change-transform"
          >
            <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-white/80">
              In High Demand · #1 Most Popular
            </p>
            <h2 className="mt-3 text-5xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
              {product.name}
            </h2>
            <p className="mt-3 text-sm text-white/85 sm:text-base">{tagline}</p>

            <div className="mt-7">
              <MagneticButton>
                <button
                  type="button"
                  onClick={() => onShopNow?.(product)}
                  className="inline-flex items-center gap-2 rounded-md bg-accent px-6 py-3 text-xs font-bold tracking-[0.16em] uppercase text-accent-ink transition-colors duration-200 hover:bg-accent-hover cursor-pointer"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </MagneticButton>
            </div>
          </div>

          {/* Kontrol Pause/Play Video di Pojok Kanan Bawah (Aksesibilitas) */}
          {product.spotlightVideoUrl && (
            <button
              type="button"
              onClick={handleTogglePlayback}
              aria-label={
                isPaused ? "Play spotlight video" : "Pause spotlight video"
              }
              className="absolute right-5 bottom-5 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/70 cursor-pointer"
            >
              {isPaused ? (
                <Play className="h-4 w-4" />
              ) : (
                <Pause className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
