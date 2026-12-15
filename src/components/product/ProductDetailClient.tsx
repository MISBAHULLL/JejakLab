"use client";

import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  Layers,
  Recycle,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { ShoeVisual } from "@/components/storefront/ShoeVisual";
import { ThemeToggle } from "@/components/storefront/ThemeToggle";
import {
  type CartItem,
  addItemToCart,
  getCartSummary,
  removeItemFromCart,
  updateCartItemQuantity,
} from "@/domain/cart/cartService";
import { getEffectivePriceCents } from "@/domain/catalog/catalogService";
import {
  formatUsdFromCents,
  getSizePreviewScale,
} from "@/domain/catalog/format";
import type { Product } from "@/domain/catalog/types";

type StageViewMode = "studio" | "editorial" | "motion" | "3d";

interface ProductDetailClientProps {
  readonly product: Product;
  readonly relatedProducts: readonly Product[];
}

export function ProductDetailClient({
  product,
  relatedProducts,
}: ProductDetailClientProps) {
  const [viewMode, setViewMode] = useState<StageViewMode>("studio");
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes[0]);
  const [cartItems, setCartItems] = useState<readonly CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const activeColor = product.colorways[selectedColorIndex] ?? product.colorways[0];
  const activeSizeIndex = Math.max(0, product.sizes.indexOf(selectedSize));
  const previewScale = getSizePreviewScale(
    activeSizeIndex,
    product.sizes.length
  );
  const effectivePrice = getEffectivePriceCents(
    product.priceCents,
    product.discountPercent
  );
  const cartSummary = getCartSummary(cartItems);

  const availableModes: readonly {
    readonly id: StageViewMode;
    readonly label: string;
  }[] = [
    { id: "studio", label: "Studio" },
    ...(product.lifestyleImageUrl
      ? ([{ id: "editorial", label: "Editorial" }] as const)
      : []),
    ...(product.spotlightVideoUrl
      ? ([{ id: "motion", label: "Motion" }] as const)
      : []),
    { id: "3d", label: "3D View" },
  ];

  function handleAddToCart() {
    setCartItems((prev) =>
      addItemToCart(prev, {
        productId: product.id,
        productName: product.name,
        imageUrl: activeColor.imageUrl ?? product.imageUrl,
        colorName: activeColor.name,
        size: selectedSize,
        unitPriceCents: effectivePrice,
      })
    );
    setIsCartOpen(true);
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* Top Bar Minimal untuk Halaman Produk */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="site-container flex items-center justify-between gap-4 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] uppercase text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Storefront</span>
          </Link>

          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/images/hero/Icon.png"
              alt="JejakLab icon"
              width={28}
              height={56}
              className="h-8 w-auto object-contain dark:invert"
            />
            <span className="hidden text-sm font-extrabold tracking-[0.22em] uppercase text-ink sm:inline">
              JEJAKLAB.
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Open shopping bag (${cartSummary.totalItems} items)`}
              className="relative inline-flex items-center justify-center p-1.5 text-ink transition-transform duration-200 hover:scale-110 cursor-pointer"
            >
              <ShoppingBag className="h-6 w-6 stroke-[1.85]" />
              <span className="absolute -top-0.5 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                {cartSummary.totalItems}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="site-container py-10 lg:py-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* KOLOM KIRI (7 kolom): Stage Visual + Switcher Studio / Editorial / Motion / 3D */}
          <div className="lg:col-span-7">
            <div className="relative flex min-h-[420px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-line bg-surface-subtle p-6 sm:min-h-[540px]">
              {/* Pill Switcher Mode Visual */}
              <div className="absolute top-4 left-4 z-20 inline-flex items-center gap-1 rounded-full border border-line bg-surface/90 p-1 backdrop-blur-md">
                {availableModes.map((mode) => {
                  const isActive = viewMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setViewMode(mode.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold tracking-wider uppercase transition-colors cursor-pointer ${
                        isActive
                          ? "bg-cta text-cta-ink"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {mode.id === "3d" && <Box className="h-3.5 w-3.5" />}
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Konten Stage Sesuai Mode Aktif */}
              {viewMode === "studio" && (
                <div className="flex w-full items-center justify-center py-8">
                  <ShoeVisual
                    imageUrl={activeColor.imageUrl ?? product.imageUrl}
                    previewFilter={activeColor.previewFilter}
                    scale={previewScale}
                    label={`${product.name} - ${activeColor.name}`}
                    size="hero"
                  />
                </div>
              )}

              {viewMode === "editorial" && product.lifestyleImageUrl && (
                <Image
                  src={product.lifestyleImageUrl}
                  alt={`${product.name} editorial`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover"
                />
              )}

              {viewMode === "motion" && product.spotlightVideoUrl && (
                <video
                  src={product.spotlightVideoUrl}
                  poster={product.lifestyleImageUrl ?? product.imageUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}

              {viewMode === "3d" && (
                <div className="flex flex-col items-center justify-center px-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-surface text-ink">
                    <Box className="h-7 w-7" />
                  </div>
                  <p className="mt-4 text-sm font-bold text-ink">
                    3D Interactive Viewer Ready Slot
                  </p>
                  <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-muted">
                    Slot ini disiapkan untuk Canvas Three.js / React Three Fiber
                    (Sub-Unit 3B) yang bisa diputar 360° dan berganti warna
                    material real-time sesuai swatch{" "}
                    <strong className="text-ink">{activeColor.name}</strong>.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* KOLOM KANAN (5 kolom): Detail, Varian Warna/Ukuran, Add to Cart & Spesifikasi */}
          <div className="space-y-7 lg:col-span-5 lg:pl-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] uppercase text-ink-muted">
                {product.category} · {product.shoeType} · {product.creatorName}
              </p>
              <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
                {product.name}
              </h1>

              {/* Harga Efektif + Harga Coret Jika Diskon */}
              <div className="mt-4 flex items-baseline gap-3">
                <p className="text-3xl font-bold text-ink">
                  {formatUsdFromCents(effectivePrice)}
                </p>
                {product.discountPercent ? (
                  <>
                    <p className="text-base text-ink-muted line-through">
                      {formatUsdFromCents(product.priceCents)}
                    </p>
                    <span className="rounded-md bg-accent px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                      {product.discountPercent}% OFF
                    </span>
                  </>
                ) : null}
              </div>
            </div>

            {/* Pilih Warna */}
            <div className="border-t border-line pt-6">
              <p className="text-xs font-semibold tracking-wider uppercase text-ink">
                Choose Colour:{" "}
                <span className="font-normal text-ink-muted">
                  {activeColor.name}
                </span>
              </p>
              <div className="mt-3 flex items-center gap-3.5">
                {product.colorways.map((colorway, index) => {
                  const isSelected = index === selectedColorIndex;
                  return (
                    <button
                      key={colorway.name}
                      type="button"
                      onClick={() => setSelectedColorIndex(index)}
                      aria-label={`Select color ${colorway.name}`}
                      style={{ backgroundColor: colorway.hex }}
                      className={`h-8 w-8 rounded-full border border-line transition-transform cursor-pointer ${
                        isSelected
                          ? "scale-110 ring-2 ring-ink ring-offset-2 ring-offset-surface"
                          : "hover:scale-105"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Pilih Ukuran */}
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-ink">
                Select Size
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {product.sizes.map((size) => {
                  const isSelected = size === selectedSize;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? "border-ink bg-cta text-cta-ink"
                          : "border-line bg-surface text-ink hover:border-ink"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tombol Add to Cart */}
            <div className="pt-2">
              <button
                type="button"
                disabled={product.soldOut}
                onClick={handleAddToCart}
                className="w-full rounded-xl bg-cta py-4 text-sm font-bold tracking-wide text-cta-ink transition-all hover:bg-cta-hover disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                {product.soldOut
                  ? "Sold Out — Join Waitlist"
                  : `Add to Bag · ${formatUsdFromCents(effectivePrice)}`}
              </button>
            </div>

            {/* Spesifikasi Cetak 3D ala Zellerfeld */}
            <div className="rounded-2xl border border-line bg-surface-subtle p-5">
              <h2 className="text-xs font-bold tracking-[0.16em] uppercase text-ink">
                Additive Spec Sheet
              </h2>
              <ul className="mt-4 space-y-3 text-xs text-ink-muted">
                <li className="flex items-center gap-3">
                  <Layers className="h-4 w-4 shrink-0 text-ink" />
                  <span>
                    <strong className="text-ink">Material:</strong>{" "}
                    {product.material}
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <Recycle className="h-4 w-4 shrink-0 text-ink" />
                  <span>
                    <strong className="text-ink">Construction:</strong>{" "}
                    Zero-seam, zero-glue 100% recyclable monomaterial
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-ink" />
                  <span>
                    <strong className="text-ink">Fit Guarantee:</strong> Printed
                    on demand with worldwide shipping
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-4 w-4 shrink-0 text-ink" />
                  <span>
                    <strong className="text-ink">Released:</strong>{" "}
                    {product.releasedAt}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bagian Bawah: Produk Terkait dalam Kategori yang Sama */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 border-t border-line pt-12">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                More in {product.category}
              </h2>
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-bold tracking-[0.14em] uppercase text-[#ff5226] hover:opacity-80"
              >
                <span>Explore All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((item) => {
                const itemPrice = getEffectivePriceCents(
                  item.priceCents,
                  item.discountPercent
                );
                return (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    className="group flex flex-col justify-between rounded-2xl border border-line bg-surface-subtle p-5 transition-all hover:-translate-y-1 hover:border-ink/40"
                  >
                    <div className="flex h-36 items-center justify-center">
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={280}
                        height={160}
                        className="h-28 w-full object-contain drop-shadow-[0_14px_16px_rgba(0,0,0,0.16)] transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">
                          {item.name}
                        </p>
                        <p className="truncate text-[10px] tracking-[0.12em] uppercase text-ink-muted">
                          {item.creatorName}
                        </p>
                      </div>
                      <p className="shrink-0 text-xs font-bold text-ink">
                        {formatUsdFromCents(itemPrice)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={(lineKey, nextQty) =>
          setCartItems((prev) => updateCartItemQuantity(prev, lineKey, nextQty))
        }
        onRemoveItem={(lineKey) =>
          setCartItems((prev) => removeItemFromCart(prev, lineKey))
        }
        onClearCart={() => setCartItems([])}
      />
    </div>
  );
}
