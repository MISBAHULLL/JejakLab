"use client";

import { ArrowRight, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  getEffectivePriceCents,
  getTopProductsByCategory,
  selectCatalogProducts,
} from "@/domain/catalog/catalogService";
import { formatUsdFromCents } from "@/domain/catalog/format";
import type {
  Product,
  ProductCategory,
  ShoeType,
} from "@/domain/catalog/types";

interface ExploreCardItem {
  readonly id: string;
  readonly title: string;
  readonly tag: string;
  readonly subtitle: string;
  readonly href: string;
  readonly imageUrl: string;
  readonly previewVideoUrl?: string;
}

type SidebarPreviewTarget =
  | {
      readonly kind: "category";
      readonly value: ProductCategory;
      readonly label: string;
    }
  | {
      readonly kind: "shoeType";
      readonly value: ShoeType;
      readonly label: string;
    }
  | {
      readonly kind: "explore";
      readonly card: ExploreCardItem;
    };

interface SidebarMenuProps {
  readonly isOpen: boolean;
  readonly products: readonly Product[];
  readonly onClose: () => void;
  readonly onSelectCategory: (category: ProductCategory) => void;
  readonly onSelectProduct: (product: Product) => void;
}

const CATEGORY_ITEMS: readonly {
  readonly value: ProductCategory;
  readonly label: string;
}[] = [
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
  { value: "kids", label: "Kids" },
];

const SILHOUETTE_ITEMS: readonly {
  readonly value: ShoeType;
  readonly label: string;
}[] = [
  { value: "sneakers", label: "Sneakers" },
  { value: "mules", label: "Mules" },
  { value: "boots", label: "Boots" },
  { value: "slides", label: "Slides" },
  { value: "barefoot", label: "Barefoot" },
];

const EXPLORE_CARDS: readonly ExploreCardItem[] = [
  {
    id: "exp-high-demand",
    title: "In High Demand",
    tag: "MOST WANTED",
    subtitle: "Editorial silhouettes & curated drops",
    href: "#in-high-demand",
    imageUrl: "/images/lifestyle/lattice-runner-01.jpg",
  },
  {
    id: "exp-shorts",
    title: "Jejak Shorts",
    tag: "9:16 REELS",
    subtitle: "Watch our latest footwear highlights in motion",
    href: "#jejak-shorts",
    imageUrl: "/images/lifestyle/apex-trail-04.jpg",
    previewVideoUrl: "/images/videos/lattice-runner.mp4",
  },
  {
    id: "exp-everyday",
    title: "Everyday Comfort",
    tag: "SLIP-ON DROPS",
    subtitle: "Zero-seam slides and sculptural mules",
    href: "#everyday-slides",
    imageUrl: "/images/lifestyle/aero-mule-v2.jpg",
    previewVideoUrl: "/images/videos/wave.mp4",
  },
];

const PREVIEW_LIMIT = 4;

function getPreviewProducts(
  products: readonly Product[],
  target: Exclude<SidebarPreviewTarget, { kind: "explore" }>
): Product[] {
  if (target.kind === "category") {
    return getTopProductsByCategory(products, target.value, PREVIEW_LIMIT);
  }

  return selectCatalogProducts(products, { shoeType: target.value }).slice(
    0,
    PREVIEW_LIMIT
  );
}

export function SidebarMenu({
  isOpen,
  products,
  onClose,
  onSelectCategory,
  onSelectProduct,
}: SidebarMenuProps) {
  const [previewTarget, setPreviewTarget] = useState<SidebarPreviewTarget>({
    kind: "category",
    value: "men",
    label: "Men",
  });

  // Kunci scroll body & tutup dengan tombol Escape saat sidebar terbuka
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const previewProducts =
    previewTarget.kind === "explore"
      ? []
      : getPreviewProducts(products, previewTarget);

  function handleNavigateCategory(category: ProductCategory) {
    onSelectCategory(category);
    onClose();
  }

  function handlePickProduct(product: Product) {
    onSelectProduct(product);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start"
      role="dialog"
      aria-modal="true"
      aria-label="Catalog navigation menu"
      data-lenis-prevent
    >
      {/* Backdrop gelap transparan */}
      <button
        type="button"
        aria-label="Close navigation backdrop"
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-xs cursor-default"
      />

      {/* 2-Panel Slide-Over Mega Menu ala Zellerfeld Sidebar Extended */}
      <aside className="relative z-10 flex h-full w-full max-w-3xl overflow-hidden border-r border-line bg-surface text-ink shadow-2xl">
        {/* PANEL KIRI: Navigasi Utama (Catalog + Silhouettes + Explore) */}
        <div className="flex h-full w-full flex-col overflow-y-auto border-r border-line p-5 sm:w-[340px] sm:shrink-0">
          {/* Header Sidebar */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Image
                src="/images/hero/Icon.png"
                alt="JejakLab icon"
                width={26}
                height={52}
                className="h-7 w-auto object-contain dark:invert"
              />
              <span className="text-sm font-extrabold tracking-[0.2em] uppercase text-ink">
                JEJAKLAB.
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-ink hover:bg-surface-subtle cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Grup 1: Catalog (Men / Women / Kids) */}
          <div>
            <p className="mb-2.5 text-[10px] font-semibold tracking-[0.18em] uppercase text-ink-muted">
              Catalog
            </p>
            <div className="space-y-1.5">
              {CATEGORY_ITEMS.map((item) => {
                const isActive =
                  previewTarget.kind === "category" &&
                  previewTarget.value === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onMouseEnter={() =>
                      setPreviewTarget({
                        kind: "category",
                        value: item.value,
                        label: item.label,
                      })
                    }
                    onFocus={() =>
                      setPreviewTarget({
                        kind: "category",
                        value: item.value,
                        label: item.label,
                      })
                    }
                    onClick={() => handleNavigateCategory(item.value)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-bold transition-colors cursor-pointer ${
                      isActive
                        ? "border-ink bg-surface-muted text-ink"
                        : "border-line bg-surface-subtle text-ink hover:border-ink/40"
                    }`}
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-4 w-4 text-ink-muted" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grup 2: Silhouettes (Sneakers / Mules / Boots / Slides / Barefoot) */}
          <div className="mt-6">
            <p className="mb-2.5 text-[10px] font-semibold tracking-[0.18em] uppercase text-ink-muted">
              Silhouettes
            </p>
            <div className="space-y-1.5">
              {SILHOUETTE_ITEMS.map((item) => {
                const isActive =
                  previewTarget.kind === "shoeType" &&
                  previewTarget.value === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onMouseEnter={() =>
                      setPreviewTarget({
                        kind: "shoeType",
                        value: item.value,
                        label: item.label,
                      })
                    }
                    onFocus={() =>
                      setPreviewTarget({
                        kind: "shoeType",
                        value: item.value,
                        label: item.label,
                      })
                    }
                    onClick={() => {
                      const first = selectCatalogProducts(products, {
                        shoeType: item.value,
                      })[0];
                      if (first) handlePickProduct(first);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left text-xs font-bold tracking-wide transition-colors cursor-pointer ${
                      isActive
                        ? "border-ink bg-surface-muted text-ink"
                        : "border-line bg-surface-subtle text-ink hover:border-ink/40"
                    }`}
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grup 3: Explore Visual Banner Cards (Hover menampilkan Full-Height Preview di Panel Kanan) */}
          <div className="mt-6">
            <p className="mb-2.5 text-[10px] font-semibold tracking-[0.18em] uppercase text-ink-muted">
              Explore
            </p>
            <div className="space-y-2.5">
              {EXPLORE_CARDS.map((card) => {
                const isActive =
                  previewTarget.kind === "explore" &&
                  previewTarget.card.id === card.id;

                return (
                  <a
                    key={card.id}
                    href={card.href}
                    onMouseEnter={() =>
                      setPreviewTarget({ kind: "explore", card })
                    }
                    onFocus={() => setPreviewTarget({ kind: "explore", card })}
                    onClick={onClose}
                    className={`group relative flex h-32 items-end justify-between overflow-hidden rounded-xl border bg-neutral-900 p-3.5 transition-all ${
                      isActive ? "border-ink ring-1 ring-ink" : "border-line"
                    }`}
                  >
                    <Image
                      src={card.imageUrl}
                      alt={card.title}
                      fill
                      sizes="300px"
                      className="object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                    />
                    <span className="relative z-10 text-sm font-bold text-white">
                      {card.title}
                    </span>
                    <span className="relative z-10 inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/15 text-white backdrop-blur-sm transition-transform group-hover:translate-x-0.5">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* PANEL KANAN: Full-Height Editorial/Video Preview (saat hover Explore) ATAU Top 1–4 Produk */}
        {previewTarget.kind === "explore" ? (
          <a
            href={previewTarget.card.href}
            onClick={onClose}
            className="group relative hidden h-full flex-1 flex-col justify-between overflow-hidden bg-neutral-950 p-6 sm:flex"
          >
            {/* Background Full-Height Video 9:16 atau Foto Editorial */}
            {previewTarget.card.previewVideoUrl ? (
              <video
                key={previewTarget.card.id}
                src={previewTarget.card.previewVideoUrl}
                poster={previewTarget.card.imageUrl}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            ) : (
              <Image
                src={previewTarget.card.imageUrl}
                alt={previewTarget.card.title}
                fill
                sizes="450px"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            )}

            {/* Scrim Gelap Halus agar Teks Putih Selalu Tajam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/65"
            />

            {/* Pojok Kiri Atas: Tag Kecil Monospace ala "TOP 30" di Zellerfeld */}
            <span className="relative z-10 text-[11px] font-bold tracking-[0.2em] uppercase text-white/85">
              {previewTarget.card.tag}
            </span>

            {/* Tengah: Judul Display Putih Besar */}
            <div className="relative z-10 text-center">
              <h3 className="text-4xl font-extrabold tracking-tight text-white drop-shadow-md">
                {previewTarget.card.title}
              </h3>
              <p className="mt-2 text-xs text-white/80">
                {previewTarget.card.subtitle}
              </p>
            </div>

            {/* Bawah: CTA Halus */}
            <div className="relative z-10 flex items-center justify-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/40 px-4 py-2 text-[11px] font-bold tracking-[0.16em] uppercase text-white backdrop-blur-md transition-colors group-hover:bg-white group-hover:text-neutral-950">
                <span>Explore Section</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </a>
        ) : (
          <div className="hidden h-full flex-1 flex-col overflow-y-auto bg-surface p-6 sm:flex">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-ink-muted">
                Top {previewTarget.label}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (previewTarget.kind === "category") {
                    handleNavigateCategory(previewTarget.value);
                  } else if (previewProducts[0]) {
                    handlePickProduct(previewProducts[0]);
                  }
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold tracking-[0.14em] uppercase text-accent hover:opacity-80 cursor-pointer"
              >
                <span>All {previewTarget.label}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {previewProducts.length === 0 ? (
              <p className="py-12 text-center text-xs text-ink-muted">
                Belum ada produk untuk filter ini.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {previewProducts.map((product, index) => {
                  const isFirst = index === 0;
                  const price = getEffectivePriceCents(
                    product.priceCents,
                    product.discountPercent
                  );

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => handlePickProduct(product)}
                      className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-xl border border-line text-left transition-all hover:border-ink/40 cursor-pointer ${
                        isFirst
                          ? "min-h-[210px] bg-surface-muted dark:bg-neutral-800/90"
                          : "min-h-[115px] bg-surface-subtle"
                      }`}
                    >
                      <span className="absolute top-2.5 left-2.5 z-10 inline-flex h-6 min-w-7 items-center justify-center rounded border border-line bg-surface px-1.5 text-[11px] font-bold text-ink">
                        {index + 1}
                      </span>

                      <div
                        className={`flex flex-1 items-center justify-center px-6 ${
                          isFirst ? "pt-8 pb-3" : "pt-4 pb-1"
                        }`}
                      >
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          width={isFirst ? 280 : 180}
                          height={isFirst ? 150 : 95}
                          className={`w-full object-contain drop-shadow-[0_10px_12px_rgba(0,0,0,0.16)] transition-transform duration-300 group-hover:scale-105 ${
                            isFirst ? "h-28" : "h-14"
                          }`}
                        />
                      </div>

                      <div className="flex items-end justify-between gap-2 px-3.5 pb-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-ink">
                            {product.name}
                          </p>
                          <p className="truncate text-[10px] tracking-[0.12em] uppercase text-ink-muted">
                            {product.creatorName}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className="mb-0.5 flex items-center justify-end gap-1">
                            {product.colorways.map((c) => (
                              <span
                                key={c.name}
                                style={{ backgroundColor: c.hex }}
                                className="h-1.5 w-1.5 rounded-full border border-line"
                              />
                            ))}
                          </div>
                          <p className="text-xs font-bold text-ink">
                            {formatUsdFromCents(price)}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
