"use client";

import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { type CartItem, getCartSummary } from "@/domain/cart/cartService";
import { formatUsdFromCents } from "@/domain/catalog/format";

interface CartDrawerProps {
  readonly isOpen: boolean;
  readonly items: readonly CartItem[];
  readonly onClose: () => void;
  readonly onUpdateQuantity: (lineKey: string, nextQuantity: number) => void;
  readonly onRemoveItem: (lineKey: string) => void;
  readonly onClearCart: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [checkoutNotice, setCheckoutNotice] = useState(false);

  // Tutup drawer dengan tombol Escape & kunci scroll body saat drawer terbuka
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

  const summary = getCartSummary(items);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      {/* Backdrop gelap transparan (klik luar untuk menutup) */}
      <button
        type="button"
        aria-label="Close cart backdrop"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity cursor-default"
      />

      {/* Panel Drawer Kanan */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-line bg-surface text-ink shadow-2xl">
        {/* Zona 1: Header Drawer */}
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold tracking-tight text-ink">
              Your Bag
            </h2>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-muted px-2 text-xs font-bold text-ink">
              {summary.totalItems}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-ink hover:bg-surface-subtle cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Zona 2: Isi Keranjang (Empty State atau Daftar Item) */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface-subtle text-ink-muted">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-bold text-ink">
                Your bag is empty
              </p>
              <p className="mt-1 max-w-xs text-xs text-ink-muted">
                Pilih warna dan ukuran sepatu cetak 3D favoritmu di Hero lalu
                klik Add to Cart.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 rounded-xl bg-cta px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-cta-ink transition-colors hover:bg-cta-hover cursor-pointer"
              >
                Continue Exploring
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.lineKey}
                  className="flex gap-4 rounded-2xl border border-line bg-surface-subtle p-3.5"
                >
                  {/* Thumbnail Sepatu */}
                  <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-surface p-2">
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      width={120}
                      height={70}
                      className="h-full w-full object-contain"
                    />
                  </div>

                  {/* Detail & Kontrol Kuantitas */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-ink">
                          {item.productName}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {item.colorName} · {item.size}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.lineKey)}
                        aria-label={`Remove ${item.productName}`}
                        className="p-1 text-ink-muted transition-colors hover:text-accent cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      {/* Stepper - / qty / + */}
                      <div className="inline-flex items-center rounded-full border border-line bg-surface">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(item.lineKey, item.quantity - 1)
                          }
                          aria-label={`Decrease quantity of ${item.productName}`}
                          className="inline-flex h-7 w-7 items-center justify-center text-ink transition-colors hover:text-accent cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-6 text-center text-xs font-bold text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(item.lineKey, item.quantity + 1)
                          }
                          aria-label={`Increase quantity of ${item.productName}`}
                          className="inline-flex h-7 w-7 items-center justify-center text-ink transition-colors hover:text-accent cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      {/* Harga Total Baris Ini */}
                      <p className="text-sm font-bold text-ink">
                        {formatUsdFromCents(
                          item.unitPriceCents * item.quantity
                        )}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Zona 3: Footer Subtotal & Checkout */}
        {items.length > 0 && (
          <div className="border-t border-line bg-surface px-6 py-5">
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-ink-muted">
                <span>Shipping</span>
                <span className="font-semibold text-ink">Free Worldwide</span>
              </div>
              <div className="flex items-center justify-between pt-1 text-base font-bold text-ink">
                <span>Subtotal</span>
                <span>{formatUsdFromCents(summary.subtotalCents)}</span>
              </div>
            </div>

            {checkoutNotice && (
              <p className="mt-3 rounded-xl border border-line bg-surface-subtle p-3 text-xs text-ink-muted">
                Checkout simulasi siap! Integrasi payment gateway (Midtrans /
                Stripe) akan dipasang di fase Backend.
              </p>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setCheckoutNotice(true)}
                className="w-full rounded-xl bg-cta py-3.5 text-sm font-semibold text-cta-ink transition-colors hover:bg-cta-hover cursor-pointer"
              >
                Checkout · {formatUsdFromCents(summary.subtotalCents)}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCheckoutNotice(false);
                  onClearCart();
                }}
                className="w-full py-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase text-ink-muted transition-colors hover:text-ink cursor-pointer"
              >
                Clear Bag
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
