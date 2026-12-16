"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { ThemeToggle } from "@/components/storefront/ThemeToggle";
import { formatUsdFromCents } from "@/domain/catalog/format";
import {
  type OrderRecord,
  type OrderStatus,
  getOrderTrackingSteps,
  normalizeOrderCode,
} from "@/domain/checkout/checkoutService";

interface OrderTrackerClientProps {
  readonly initialCode?: string;
  readonly initialOrder?: OrderRecord | null;
  readonly initialNotFound?: boolean;
}

const STATUS_BADGE_LABEL: Record<OrderStatus, string> = {
  confirmed: "ORDER CONFIRMED",
  processing: "QUALITY CHECK",
  shipped: "IN TRANSIT",
  cancelled: "CANCELLED",
};

function formatOrderDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export function OrderTrackerClient({
  initialCode = "",
  initialOrder = null,
  initialNotFound = false,
}: OrderTrackerClientProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialCode);
  const [order, setOrder] = useState<OrderRecord | null>(initialOrder);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialNotFound && initialCode
      ? `No order found with code "${normalizeOrderCode(initialCode)}". Double-check your receipt code.`
      : null
  );

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeOrderCode(query);

    if (!normalized) {
      setErrorMessage("Enter your order code (e.g. JKL-2026-AB12).");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch(
        `/api/orders/${encodeURIComponent(normalized)}`
      );
      const data = (await response.json()) as {
        order?: OrderRecord;
        error?: string;
      };

      // Sinkronkan URL agar link tracking bisa langsung di-bookmark atau dibagikan
      router.replace(`/orders?code=${encodeURIComponent(normalized)}`, {
        scroll: false,
      });

      if (!response.ok || !data.order) {
        setOrder(null);
        setErrorMessage(
          data.error ??
            `No order found with code "${normalized}". Double-check your receipt code.`
        );
        return;
      }

      setQuery(data.order.orderCode);
      setOrder(data.order);
    } catch {
      setErrorMessage(
        "Network error while looking up your order. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  const trackingSteps = order ? getOrderTrackingSteps(order.status) : [];

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* Top Bar Minimal */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="site-container flex items-center justify-between gap-4 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-subtle px-3.5 py-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-ink transition-colors hover:border-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Storefront</span>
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
          </div>
        </div>
      </header>

      <main className="site-container py-10 lg:py-14">
        <div className="mx-auto max-w-5xl">
          {/* Header Editorial + Search Bar Kode Order */}
          <div className="flex flex-col justify-between gap-6 border-b border-line pb-8 lg:flex-row lg:items-end">
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-accent">
                Order Lookup
              </p>
              <h1 className="mt-1.5 text-4xl font-black tracking-[0.26em] uppercase text-ink sm:text-5xl">
                Track
              </h1>
              <p className="mt-2 max-w-md text-sm text-ink-muted">
                Enter your JejakLab order code from checkout to inspect live
                fulfillment progress and shipment details.
              </p>
            </div>

            <form
              onSubmit={handleLookup}
              className="flex w-full items-center gap-2.5 lg:max-w-md"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="JKL-2026-XXXX"
                  aria-label="Order code"
                  className="h-12 w-full rounded-xl border border-line bg-surface-subtle pr-4 pl-10 text-sm font-semibold tracking-wider uppercase text-ink outline-none transition-colors placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-ink-muted focus:border-accent"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-xs font-extrabold tracking-[0.16em] uppercase text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>Track</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* State Error / Not Found */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-8 flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-500"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">{errorMessage}</p>
                <p className="mt-1 text-xs opacity-80">
                  Tip: Order codes look like <strong>JKL-2026-AB12</strong> and
                  appear immediately after completing checkout.
                </p>
              </div>
            </div>
          )}

          {/* State Order Ditemukan */}
          {order ? (
            <div className="mt-8 space-y-6">
              {/* Hero Obsidian Status Card (selaras dengan gaya Checkout Pass) */}
              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#07070b] p-6 text-white shadow-[0_20px_44px_rgba(0,0,0,0.45)] sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -left-20 h-72 w-80 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(216,180,254,0.52)_0%,rgba(147,51,234,0.32)_38%,rgba(88,28,135,0.12)_65%,transparent_80%)] blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-45"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
                    backgroundSize: "34px 34px",
                    maskImage:
                      "radial-gradient(circle at 20% 25%, black 0%, transparent 70%)",
                    WebkitMaskImage:
                      "radial-gradient(circle at 20% 25%, black 0%, transparent 70%)",
                  }}
                />

                <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-white/90 backdrop-blur-md">
                      {STATUS_BADGE_LABEL[order.status]}
                    </span>
                    <h2 className="mt-3 text-2xl font-black tracking-[0.12em] uppercase text-white sm:text-3xl">
                      {order.orderCode}
                    </h2>
                    <p className="mt-1 text-xs text-white/65">
                      Placed on {formatOrderDate(order.createdAt)} ·{" "}
                      {order.estimatedDeliveryLabel}
                    </p>
                  </div>

                  <Image
                    src="/images/hero/Icon.png"
                    alt="JejakLab mark"
                    width={24}
                    height={48}
                    className="h-8 w-auto object-contain opacity-80 invert"
                  />
                </div>

                {/* 4-Step Progress Timeline */}
                {order.status === "cancelled" ? (
                  <p className="relative z-10 mt-6 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-xs font-medium text-red-200">
                    This order has been cancelled. Contact JejakLab support if
                    you need assistance.
                  </p>
                ) : (
                  <ol className="relative z-10 mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-4">
                    {trackingSteps.map((step, index) => {
                      const isCompleted = step.state === "completed";
                      const isCurrent = step.state === "current";

                      return (
                        <li key={step.id} className="relative flex gap-3 sm:flex-col">
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold transition-colors ${
                                isCompleted
                                  ? "border-purple-400 bg-purple-500 text-white"
                                  : isCurrent
                                    ? "border-purple-400 bg-purple-500/25 text-purple-200 ring-4 ring-purple-500/20"
                                    : "border-white/15 bg-white/5 text-white/40"
                              }`}
                            >
                              {isCompleted ? (
                                <Check className="h-3.5 w-3.5 stroke-3" />
                              ) : (
                                index + 1
                              )}
                            </span>

                            {index < trackingSteps.length - 1 && (
                              <span
                                aria-hidden="true"
                                className={`hidden h-0.5 flex-1 sm:block ${
                                  isCompleted
                                    ? "bg-purple-400"
                                    : "bg-white/12"
                                }`}
                              />
                            )}
                          </div>

                          <div className="sm:mt-1">
                            <p
                              className={`text-xs font-bold ${
                                isCompleted || isCurrent
                                  ? "text-white"
                                  : "text-white/45"
                              }`}
                            >
                              {step.label}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-white/55">
                              {step.description}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>

              {/* Detail 2 Kolom: Items & Pricing (Kiri) + Shipping Info (Kanan) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="rounded-2xl border border-line bg-surface-subtle p-6 lg:col-span-7">
                  <h3 className="text-xs font-bold tracking-[0.16em] uppercase text-ink-muted">
                    Ordered Items ({order.items.length})
                  </h3>

                  <ul className="mt-4 divide-y divide-line">
                    {order.items.map((item) => (
                      <li
                        key={item.lineKey}
                        className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center gap-4">
                          <Image
                            src={item.imageUrl}
                            alt={item.productName}
                            width={72}
                            height={48}
                            className="h-12 w-18 shrink-0 object-contain drop-shadow-sm"
                          />
                          <div>
                            <p className="text-sm font-bold text-ink">
                              {item.productName}
                            </p>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              {item.colorName} · {item.size} · Qty{" "}
                              {item.quantity}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink">
                          {formatUsdFromCents(
                            item.unitPriceCents * item.quantity
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-5 space-y-2 border-t border-line pt-4 text-xs">
                    <div className="flex justify-between text-ink-muted">
                      <span>Subtotal</span>
                      <span className="font-semibold text-ink">
                        {formatUsdFromCents(order.pricing.subtotalCents)}
                      </span>
                    </div>
                    {order.pricing.discountCents > 0 && (
                      <div className="flex justify-between font-semibold text-accent">
                        <span>Promo ({order.pricing.appliedPromoCode})</span>
                        <span>
                          -{formatUsdFromCents(order.pricing.discountCents)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-ink-muted">
                      <span>Delivery / Shipping</span>
                      <span className="font-semibold text-ink">
                        {order.pricing.shippingCents === 0
                          ? "Free"
                          : formatUsdFromCents(order.pricing.shippingCents)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-line pt-3 text-base font-extrabold text-ink">
                      <span>Total Paid</span>
                      <span>{formatUsdFromCents(order.pricing.totalCents)}</span>
                    </div>
                  </div>
                </section>

                <aside className="space-y-4 lg:col-span-5">
                  <div className="rounded-2xl border border-line bg-surface-subtle p-6">
                    <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-ink-muted">
                      Shipping Destination
                    </p>
                    <p className="mt-2 text-sm font-bold text-ink">
                      {order.customer.fullName}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {order.customer.email}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                      {order.customer.addressLine}
                      <br />
                      {order.customer.city}, {order.customer.postalCode},{" "}
                      {order.customer.country}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-line bg-surface-subtle p-6">
                    <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-ink-muted">
                      Delivery Method &amp; Notes
                    </p>
                    <p className="mt-2 text-sm font-bold text-ink">
                      {order.estimatedDeliveryLabel}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {order.customer.deliveryNotes
                        ? `Notes: "${order.customer.deliveryNotes}"`
                        : "Standard doorstep delivery"}
                    </p>

                    <div className="mt-4 flex items-center gap-2 border-t border-line pt-4 text-[11px] text-ink-muted">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-accent" />
                      <span>
                        Free 14-day size exchange under JejakLab Fit Guarantee.
                      </span>
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          ) : !errorMessage ? (
            /* State Awal (belum memasukkan kode) */
            <div className="mt-10 rounded-2xl border border-line bg-surface-subtle px-8 py-14 text-center">
              <p className="text-sm font-bold text-ink">
                Ready to check your shipment
              </p>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-ink-muted">
                Enter the order code shown on your checkout confirmation screen
                (for example <strong>JKL-2026-XXXX</strong>) to view live order
                progress directly from our database.
              </p>
              <Link
                href="/"
                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-3 text-xs font-bold tracking-[0.14em] uppercase text-ink transition-colors hover:border-ink"
              >
                <span>Explore Footwear</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
