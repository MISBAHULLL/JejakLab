"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import Image from "next/image";
import { type MouseEvent, useRef, useState } from "react";
import type { ShortReel } from "@/domain/catalog/types";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface ShortsShowcaseSectionProps {
  readonly shorts: readonly ShortReel[];
  readonly onSelectProductId?: (productId: string) => void;
}

interface ShortReelCardProps {
  readonly short: ShortReel;
  readonly onSelect?: (productId: string) => void;
}

function ShortReelCard({ short, onSelect }: ShortReelCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  function handleTogglePlay(event: MouseEvent<HTMLButtonElement>) {
    // Hentikan event bubbling agar klik tombol Pause/Play tidak ikut memicu klik kartu
    event.stopPropagation();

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
    <article
      onClick={() => onSelect?.(short.productId)}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={(event) => {
        if (onSelect && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onSelect(short.productId);
        }
      }}
      className="group relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-line bg-neutral-900 transition-all duration-300 hover:-translate-y-1 hover:border-ink/40 cursor-pointer"
    >
      {/* Media Layer: Video 9:16 jika tersedia, fallback ke poster */}
      {short.videoUrl ? (
        <video
          ref={videoRef}
          src={short.videoUrl}
          poster={short.posterUrl}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-neutral-800 via-neutral-900 to-black p-6">
          <Image
            src={short.posterUrl}
            alt={short.title}
            width={320}
            height={200}
            className="h-44 w-full object-contain drop-shadow-[0_24px_26px_rgba(0,0,0,0.6)] transition-transform duration-500 group-hover:scale-110"
          />
        </div>
      )}

      {/* Tombol Pause/Play kecil di pojok kanan atas (khusus item dengan video) */}
      {short.videoUrl && (
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPaused ? `Play ${short.title}` : `Pause ${short.title}`}
          className="absolute top-3.5 right-3.5 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white opacity-90 backdrop-blur-md transition-all hover:bg-black/75 cursor-pointer"
        >
          {isPaused ? (
            <Play className="h-3.5 w-3.5" />
          ) : (
            <Pause className="h-3.5 w-3.5" />
          )}
        </button>
      )}

      {/* Scrim gradasi gelap bawah agar judul tetap tajam terbaca */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
      />

      {/* Footer Overlay */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-white">{short.title}</p>
          <p className="mt-0.5 truncate text-[10px] tracking-[0.14em] uppercase text-white/75">
            {short.creatorName}
          </p>
        </div>

        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-white group-hover:text-neutral-950">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </article>
  );
}

export function ShortsShowcaseSection({
  shorts,
  onSelectProductId,
}: ShortsShowcaseSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // 1. Curtain Clip-Path Reveal sekali saat section masuk viewport
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".short-curtain-card", {
          clipPath: "inset(22% 0% 0% 0% round 16px)",
          y: 44,
          opacity: 0,
          duration: 0.88,
          stagger: 0.1,
          ease: "expo.out",
          clearProps: "clipPath,transform,opacity",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 84%",
            once: true,
          },
        });
      });

      // 2. Alternating Column Velocity Parallax di layar desktop (kolom ganjil vs genap berlawanan arah)
      mm.add(
        "(prefers-reduced-motion: no-preference) and (min-width: 1024px)",
        () => {
          gsap.fromTo(
            ".short-col-odd",
            { y: 20 },
            {
              y: -20,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: 1,
              },
            }
          );

          gsap.fromTo(
            ".short-col-even",
            { y: -20 },
            {
              y: 20,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: 1,
              },
            }
          );
        }
      );
    },
    { scope: sectionRef }
  );

  if (shorts.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      id="jejak-shorts"
      aria-label="Jejak Shorts video reels"
      className="bg-surface py-14"
    >
      <div className="site-container">
        <div className="mb-8">
          <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-ink-muted">
            Motion Lookbook · Reels
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Jejak Shorts
          </h2>
        </div>

        {/* Grid 4 Kolom Vertikal dengan Alternating Scroll Parallax */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {shorts.map((short, index) => (
            <div
              key={short.id}
              className={`short-curtain-card will-change-transform ${
                index % 2 === 0 ? "short-col-odd" : "short-col-even"
              }`}
            >
              <ShortReelCard short={short} onSelect={onSelectProductId} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
