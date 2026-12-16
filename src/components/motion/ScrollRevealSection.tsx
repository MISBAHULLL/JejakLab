"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type ReactNode, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

export type ScrollRevealVariant = "fade-up" | "cinematic-scale" | "stagger";

interface ScrollRevealSectionProps {
  readonly children: ReactNode;
  readonly variant?: ScrollRevealVariant;
  readonly staggerSelector?: string;
}

/**
 * Wrapper koreografi scroll reusable berbasis GSAP ScrollTrigger.
 * - Menggunakan useGSAP() agar seluruh ScrollTrigger bersih otomatis saat pindah rute.
 * - Tidak menaruh opacity-0 di CSS sehingga aman untuk SSR & prefers-reduced-motion.
 * - Memakai clearProps setelah selesai agar hover transform & stacking context tetap utuh.
 */
export function ScrollRevealSection({
  children,
  variant = "fade-up",
  staggerSelector,
}: ScrollRevealSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = containerRef.current;
      if (!el) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }

      if (variant === "stagger" && staggerSelector) {
        const targets = el.querySelectorAll(staggerSelector);
        if (targets.length > 0) {
          gsap.from(targets, {
            y: 28,
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 84%",
              once: true,
            },
          });
          return;
        }
      }

      if (variant === "cinematic-scale") {
        gsap.from(el, {
          scale: 0.955,
          y: 26,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
        return;
      }

      gsap.from(el, {
        y: 34,
        opacity: 0,
        duration: 0.78,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 86%",
          once: true,
        },
      });
    },
    { scope: containerRef }
  );

  return <div ref={containerRef}>{children}</div>;
}
