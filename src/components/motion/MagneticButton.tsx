"use client";

import gsap from "gsap";
import { type PointerEvent, type ReactNode, useRef } from "react";

interface MagneticButtonProps {
  readonly children: ReactNode;
  readonly strength?: number;
  readonly maxOffset?: number;
  readonly className?: string;
}

/**
 * Efek magnetik interaktif halus berbasis GSAP.
 * Saat kursor bergerak di atas tombol, elemen tertarik lembut mengikuti kursor
 * lalu membal elastis saat kursor keluar. Otomatis nonaktif pada layar sentuh & reduced-motion.
 */
export function MagneticButton({
  children,
  strength = 0.24,
  maxOffset = 8,
  className = "inline-block",
}: MagneticButtonProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = wrapRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const rawX = (event.clientX - (rect.left + rect.width / 2)) * strength;
    const rawY = (event.clientY - (rect.top + rect.height / 2)) * strength;

    const clampedX = Math.max(-maxOffset, Math.min(maxOffset, rawX));
    const clampedY = Math.max(-maxOffset, Math.min(maxOffset, rawY));

    gsap.to(el, {
      x: clampedX,
      y: clampedY,
      duration: 0.35,
      ease: "power3.out",
      overwrite: "auto",
    });
  }

  function handlePointerLeave() {
    const el = wrapRef.current;
    if (!el) return;

    gsap.to(el, {
      x: 0,
      y: 0,
      duration: 0.65,
      ease: "elastic.out(1, 0.42)",
      overwrite: "auto",
    });
  }

  return (
    <div
      ref={wrapRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}
