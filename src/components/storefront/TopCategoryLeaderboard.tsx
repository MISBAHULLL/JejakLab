"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import {
  getEffectivePriceCents,
  getTopProductsByCategory,
} from "@/domain/catalog/catalogService";
import { formatUsdFromCents } from "@/domain/catalog/format";
import type { Product, ProductCategory } from "@/domain/catalog/types";

interface TopCategoryLeaderboardProps {
  readonly products: readonly Product[];
  readonly onSelectProduct?: (product: Product) => void;
  readonly onSelectCategory?: (category: ProductCategory) => void;
}

const LEADERBOARD_COLUMNS: readonly {
  readonly category: ProductCategory;
  readonly title: string;
  readonly ctaLabel: string;
}[] = [
  { category: "men", title: "Top Men", ctaLabel: "All Top Men" },
  { category: "women", title: "Top Women", ctaLabel: "All Top Women" },
  { category: "kids", title: "Top Kids", ctaLabel: "All Top Kids" },
];

const MAX_ITEMS_PER_COLUMN = 5;

function getCreatorInitials(creatorName: string): string {
  return creatorName
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

interface RankCardProps {
  readonly product: Product;
  readonly rank: number;
  readonly onSelect?: (product: Product) => void;
}

function RankCard({ product, rank, onSelect }: RankCardProps) {
  const isFirst = rank === 1;
  const effectivePrice = getEffectivePriceCents(
    product.priceCents,
    product.discountPercent
  );

  return (
    <button
      type="button"
      onClick={() => onSelect?.(product)}
      className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-xl border text-left transition-all duration-300 cursor-pointer ${
        isFirst
          ? "min-h-[300px] border-ink/25 bg-surface shadow-sm hover:-translate-y-0.5 hover:border-ink sm:min-h-[330px] dark:border-white/20 dark:bg-white dark:text-neutral-950"
          : "min-h-[122px] border-line bg-surface-subtle hover:-translate-y-0.5 hover:border-ink/40"
      }`}
    >
      {/* Badge Nomor Ranking (1, 2, 3, 4, 5) di pojok kiri atas */}
      <span
        className={`absolute top-3 left-3 z-10 inline-flex h-6 min-w-8 items-center justify-center rounded-md border px-2 text-xs font-bold ${
          isFirst
            ? "border-neutral-300 bg-white/90 text-neutral-950"
            : "border-line bg-surface text-ink"
        }`}
      >
        {rank}
      </span>

      {/* Badge Sold Out kecil jika stok habis */}
      {product.soldOut && (
        <span
          className={`absolute top-3 right-3 z-10 rounded px-2 py-0.5 text-[9px] font-bold tracking-[0.14em] uppercase ${
            isFirst
              ? "bg-neutral-950 text-white"
              : "border border-line bg-surface text-ink-muted"
          }`}
        >
          Sold Out
        </span>
      )}

      {/* Visual Sepatu */}
      <div
        className={`flex flex-1 items-center justify-center px-6 ${
          isFirst ? "pt-12 pb-6" : "pt-5 pb-2"
        }`}
      >
        <Image
          src={product.imageUrl}
          alt={product.name}
          width={isFirst ? 360 : 200}
          height={isFirst ? 200 : 110}
          className={`w-full object-contain drop-shadow-[0_14px_16px_rgba(0,0,0,0.16)] transition-transform duration-300 group-hover:scale-105 ${
            isFirst ? "h-40 sm:h-48" : "h-16 sm:h-20"
          } ${product.soldOut ? "opacity-65 grayscale-[0.25]" : ""}`}
        />
      </div>

      {/* Footer Info: Creator + Nama + Colorway Dots + Harga */}
      <div className="flex items-end justify-between gap-3 px-3.5 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border text-[9px] font-bold ${
              isFirst
                ? "border-neutral-300 bg-neutral-950 text-white"
                : "border-line bg-surface text-ink"
            }`}
          >
            {getCreatorInitials(product.creatorName)}
          </span>
          <div className="min-w-0">
            <p
              className={`truncate text-xs font-bold ${
                isFirst ? "text-neutral-950" : "text-ink"
              }`}
            >
              {product.name}
            </p>
            <p
              className={`truncate text-[10px] tracking-[0.1em] uppercase ${
                isFirst ? "text-neutral-500" : "text-ink-muted"
              }`}
            >
              {product.creatorName}
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="mb-0.5 flex items-center justify-end gap-1">
            {product.colorways.map((colorway) => (
              <span
                key={colorway.name}
                style={{ backgroundColor: colorway.hex }}
                className="h-1.5 w-1.5 rounded-full border border-neutral-300"
              />
            ))}
          </div>
          <p
            className={`text-xs font-bold ${
              isFirst ? "text-neutral-950" : "text-ink"
            }`}
          >
            {formatUsdFromCents(effectivePrice)}
          </p>
        </div>
      </div>
    </button>
  );
}

export function TopCategoryLeaderboard({
  products,
  onSelectProduct,
  onSelectCategory,
}: TopCategoryLeaderboardProps) {
  return (
    <section
      id="top-leaderboard"
      aria-label="Top products by category"
      className="border-t border-line bg-surface py-14"
    >
      <div className="site-container">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {LEADERBOARD_COLUMNS.map((column) => {
            const rankedProducts = getTopProductsByCategory(
              products,
              column.category,
              MAX_ITEMS_PER_COLUMN
            );

            return (
              <div key={column.category} className="flex flex-col">
                <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">
                  {column.title}
                </h2>

                <div className="flex flex-1 flex-col gap-2.5">
                  {rankedProducts.map((product, index) => (
                    <RankCard
                      key={product.id}
                      product={product}
                      rank={index + 1}
                      onSelect={onSelectProduct}
                    />
                  ))}
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => onSelectCategory?.(column.category)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#ff5226] transition-opacity hover:opacity-80 cursor-pointer"
                  >
                    <span>{column.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
