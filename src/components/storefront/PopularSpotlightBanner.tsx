"use client";

import { ArrowRight, Pause, Play } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import type { Product } from "@/domain/catalog/types";

interface PopularSpotlightBannerProps {
  readonly product: Product;
  readonly onShopNow?: (product: Product) => void;
}

export function PopularSpotlightBanner({
  product,
  onShopNow,
}: PopularSpotlightBannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  const fallbackImage = product.lifestyleImageUrl ?? product.imageUrl;
  const tagline =
    product.tagline ?? `${product.material}. Printed by JejakLab.`;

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
      aria-label={`Spotlight ${product.name}`}
      className="bg-surface py-12"
    >
      <div className="site-container">
        <div className="relative flex min-h-[420px] items-center justify-center overflow-hidden rounded-3xl bg-neutral-900 sm:min-h-[520px] lg:min-h-[580px]">
          {/* Media Layer: Video 16:9 jika tersedia, fallback ke Foto Editorial */}
          {product.spotlightVideoUrl ? (
            <video
              ref={videoRef}
              src={product.spotlightVideoUrl}
              poster={fallbackImage}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 h-full w-full object-cover"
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

          {/* Scrim halus agar teks putih di tengah selalu kontras */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-black/25 to-black/20"
          />

          {/* Overlay Tengah ala Zellerfeld KPI Hero Spotlight */}
          <div className="relative z-10 max-w-2xl px-6 text-center">
            <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-white/80">
              In High Demand · #1 Most Popular
            </p>
            <h2 className="mt-3 text-5xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
              {product.name}
            </h2>
            <p className="mt-3 text-sm text-white/85 sm:text-base">{tagline}</p>

            <div className="mt-7">
              <button
                type="button"
                onClick={() => onShopNow?.(product)}
                className="inline-flex items-center gap-2 rounded-md bg-[#ff5226] px-6 py-3 text-xs font-bold tracking-[0.16em] uppercase text-neutral-950 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ff653d] active:translate-y-0 cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight className="h-4 w-4" />
              </button>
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
