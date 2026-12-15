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
      className={`group relative flex w-[280px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-line transition-all duration-300 sm:w-[320px] xl:w-[360px] ${
        onSelect ? "cursor-pointer hover:-translate-y-1 hover:border-ink/40" : ""
      } ${
        isEditorial
          ? "min-h-[340px] bg-gradient-to-b from-surface-muted via-surface-subtle to-surface-muted"
          : "min-h-[300px] bg-surface-subtle"
      }`}
    >
      {/* Badge SOLD OUT atau Diskon di pojok kanan atas */}
      <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5">
        {product.soldOut ? (
          <span className="rounded-md border border-line bg-surface/90 px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] uppercase text-ink backdrop-blur-sm">
            Sold Out
          </span>
        ) : product.discountPercent ? (
          <span className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-white">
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
          } ${isEditorial ? "scale-105 -rotate-6 group-hover:rotate-0" : ""}`}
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
