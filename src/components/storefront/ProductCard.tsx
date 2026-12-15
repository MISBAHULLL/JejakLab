"use client";

import Image from "next/image";
import { getEffectivePriceCents } from "@/domain/catalog/catalogService";
import { formatUsdFromCents } from "@/domain/catalog/format";
import type { Product } from "@/domain/catalog/types";

export type ProductCardVariant = "studio" | "editorial";

interface ProductCardProps {
  readonly product: Product;
  readonly variant?: ProductCardVariant;
  readonly onSelect?: (product: Product) => void;
}

function getCreatorInitials(creatorName: string): string {
  return creatorName
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProductCard({
  product,
  variant = "studio",
  onSelect,
}: ProductCardProps) {
  const effectivePrice = getEffectivePriceCents(
    product.priceCents,
    product.discountPercent
  );
  const isEditorial = variant === "editorial";

  // Varian Editorial (In High Demand): foto lifestyle penuh (object-cover), lebih tinggi, footer overlay di atas gradasi gelap
  if (isEditorial) {
    const editorialSrc = product.lifestyleImageUrl ?? product.imageUrl;

    return (
      <article
        onClick={() => onSelect?.(product)}
        role={onSelect ? "button" : undefined}
        tabIndex={onSelect ? 0 : undefined}
        onKeyDown={(event) => {
          if (onSelect && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            onSelect(product);
          }
        }}
        className={`group relative flex h-[390px] w-[300px] shrink-0 flex-col justify-end overflow-hidden rounded-2xl border border-line bg-neutral-900 transition-all duration-300 sm:h-[440px] sm:w-[340px] xl:w-[375px] ${
          onSelect ? "cursor-pointer hover:-translate-y-1 hover:border-ink/40" : ""
        }`}
      >
        {/* Foto Editorial Full-Bleed */}
        <Image
          src={editorialSrc}
          alt={`${product.name} editorial lookbook`}
          fill
          sizes="(max-width: 640px) 300px, (max-width: 1280px) 340px, 375px"
          className={`object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
            product.soldOut ? "opacity-75 grayscale-[0.25]" : ""
          }`}
        />

        {/* Badge SOLD OUT atau Diskon */}
        <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5">
          {product.soldOut ? (
            <span className="rounded-md bg-black/70 px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] uppercase text-white backdrop-blur-sm">
              Sold Out
            </span>
          ) : product.discountPercent ? (
            <span className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-accent-ink">
              -{product.discountPercent}%
            </span>
          ) : null}
        </div>

        {/* Scrim Gradasi Gelap agar teks footer tetap tajam di atas foto apa pun */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/85 via-black/40 to-transparent"
        />

        {/* Footer Overlay ala Zellerfeld In High Demand */}
        <div className="relative z-10 flex items-end justify-between gap-3 px-4 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-[10px] font-extrabold tracking-wider text-neutral-950 shadow-xs">
              {getCreatorInitials(product.creatorName)}
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-xs font-bold text-white">
                {product.name}
              </h3>
              <p className="truncate text-[10px] tracking-[0.12em] uppercase text-white/75">
                {product.creatorName}
              </p>
            </div>
          </div>

          <p className="shrink-0 text-xs font-bold text-white">
            {formatUsdFromCents(effectivePrice)}
          </p>
        </div>
      </article>
    );
  }

  // Varian Studio (New In, Everyday Slides, dll.): sepatu transparan di atas kartu bersih
  return (
    <article
      onClick={() => onSelect?.(product)}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={(event) => {
        if (onSelect && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onSelect(product);
        }
      }}
      className={`group relative flex min-h-[300px] w-[280px] shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface-subtle transition-all duration-300 sm:w-[320px] xl:w-[360px] ${
        onSelect ? "cursor-pointer hover:-translate-y-1 hover:border-ink/40" : ""
      }`}
    >
      {/* Badge SOLD OUT atau Diskon di pojok kanan atas */}
      <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5">
        {product.soldOut ? (
          <span className="rounded-md border border-line bg-surface/90 px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] uppercase text-ink backdrop-blur-sm">
            Sold Out
          </span>
        ) : product.discountPercent ? (
          <span className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-accent-ink">
            -{product.discountPercent}%
          </span>
        ) : null}
      </div>

      {/* Area Visual Sepatu Transparan */}
      <div className="relative flex flex-1 items-center justify-center px-6 pt-10 pb-6">
        <Image
          src={product.imageUrl}
          alt={product.name}
          width={360}
          height={200}
          className={`h-36 w-full object-contain drop-shadow-[0_18px_20px_rgba(0,0,0,0.16)] transition-transform duration-500 ease-out group-hover:scale-105 ${
            product.soldOut ? "opacity-60 grayscale-[0.3]" : ""
          }`}
        />
      </div>

      {/* Footer Kartu ala Zellerfeld: Logo Creator + Nama + Colorway Dots + Harga */}
      <div className="flex items-end justify-between gap-3 border-t border-line/60 bg-surface/60 px-4 py-3.5 backdrop-blur-xs">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-[10px] font-bold tracking-wider text-ink">
            {getCreatorInitials(product.creatorName)}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-xs font-bold text-ink">
              {product.name}
            </h3>
            <p className="truncate text-[10px] tracking-[0.12em] uppercase text-ink-muted">
              {product.creatorName}
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="mb-1 flex items-center justify-end gap-1">
            {product.colorways.map((colorway) => (
              <span
                key={colorway.name}
                title={colorway.name}
                style={{ backgroundColor: colorway.hex }}
                className="h-2 w-2 rounded-full border border-line"
              />
            ))}
          </div>
          <p className="text-xs font-bold text-ink">
            {formatUsdFromCents(effectivePrice)}
          </p>
        </div>
      </div>
    </article>
  );
}
