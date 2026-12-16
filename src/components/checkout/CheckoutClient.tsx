"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { ThemeToggle } from "@/components/storefront/ThemeToggle";
import { formatUsdFromCents } from "@/domain/catalog/format";
import {
  type CheckoutFieldName,
  type CheckoutFormInput,
  type CheckoutValidationErrors,
  EXPRESS_SHIPPING_CENTS,
  type OrderRecord,
  type ShippingMethod,
  calculateCheckoutPricing,
  validateCheckoutForm,
} from "@/domain/checkout/checkoutService";

const INITIAL_FORM: CheckoutFormInput = {
  fullName: "",
  email: "",
  addressLine: "",
  city: "",
  postalCode: "",
  country: "Indonesia",
  shippingMethod: "standard",
  deliveryNotes: "",
};

const SHIPPING_OPTIONS: readonly {
  readonly value: ShippingMethod;
  readonly label: string;
  readonly passTitle: string;
  readonly badge: string;
  readonly arrivalWindow: string;
  readonly priceLabel: string;
}[] = [
  {
    value: "standard",
    label: "Standard",
    passTitle: "Standard Shipping",
    badge: "FREE · 5–8 DAYS",
    arrivalWindow: "Arrives in 5–8 Business Days · Standard Worldwide Shipping",
    priceLabel: "Free",
  },
  {
    value: "express",
    label: "Express",
    passTitle: "Express Delivery",
    badge: "PRIORITY · 3–4 DAYS",
    arrivalWindow: "Arrives in 3–4 Business Days · Express Delivery",
    priceLabel: formatUsdFromCents(EXPRESS_SHIPPING_CENTS),
  },
];

export function CheckoutClient() {
  const { items, summary, hasHydrated, updateQuantity, clearCart } = useCart();

  const [form, setForm] = useState<CheckoutFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<CheckoutValidationErrors>({});
  const [saveShippingDetails, setSaveShippingDetails] = useState(true);
  const [promoDraft, setPromoDraft] = useState("");
  const [submittedPromo, setSubmittedPromo] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(
    null
  );

  // Derived pricing dari domain checkoutService (selalu sinkron dengan items + ongkir + promo)
  const pricing = calculateCheckoutPricing(
    items,
    form.shippingMethod,
    submittedPromo
  );

  const activeShipping =
    SHIPPING_OPTIONS.find((s) => s.value === form.shippingMethod) ??
    SHIPPING_OPTIONS[0];

  function updateField<K extends keyof CheckoutFormInput>(
    field: K,
    value: CheckoutFormInput[K]
  ) {
    setForm((prev) => ({ ...prev, [field]: value }));

    if (field in errors) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field as CheckoutFieldName];
        return next;
      });
    }
  }

  function handleApplyPromo() {
    setSubmittedPromo(promoDraft.trim());
  }

  function handleRemovePromo() {
    setPromoDraft("");
    setSubmittedPromo("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    // 1. Fast client-side validation sebelum hit network
    const validationErrors = validateCheckoutForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // 2. Kirim hanya ID item + qty + data form ke server (harga dihitung ulang di server dari SQLite!)
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            colorName: item.colorName,
            size: item.size,
            quantity: item.quantity,
          })),
          customer: form,
          promoCode: submittedPromo || undefined,
        }),
      });

      const data = (await response.json()) as {
        order?: OrderRecord;
        error?: string;
        fieldErrors?: CheckoutValidationErrors;
      };

      if (!response.ok || !data.order) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors);
        }
        setSubmitError(
          data.error ?? "Unable to process your order. Please try again."
        );
        return;
      }

      // 3. Gunakan OrderRecord resmi yang sudah tersimpan di SQLite, lalu kosongkan keranjang
      setConfirmedOrder(data.order);
      clearCart();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSubmitError(
        "Network error while submitting your order. Please check your connection."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const destinationLabel = [form.city.trim(), form.country.trim()]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* Top Bar Minimal Checkout */}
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
            <span className="hidden items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-ink-muted sm:inline-flex">
              <Lock className="h-3.5 w-3.5 text-accent" />
              <span>Secure Checkout</span>
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="site-container py-10 lg:py-12">
        {/* STATE 1 (Dicek PERTAMA): Order Confirmation Receipt */}
        {confirmedOrder ? (
          <div className="mx-auto max-w-3xl">
            <div className="rounded-2xl border border-line bg-surface-subtle p-6 sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent">
                    <CheckCircle2 className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-accent">
                      Order Confirmed
                    </p>
                    <h1 className="mt-0.5 text-2xl font-black tracking-[0.08em] uppercase text-ink sm:text-3xl">
                      {confirmedOrder.orderCode}
                    </h1>
                  </div>
                </div>

                <span className="rounded-lg border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink">
                  {confirmedOrder.estimatedDeliveryLabel}
                </span>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-ink-muted">
                Thank you,{" "}
                <strong className="text-ink">
                  {confirmedOrder.customer.fullName}
                </strong>
                . Your order has been received and is being prepared for
                shipment. Order updates will be sent to{" "}
                <strong className="text-ink">
                  {confirmedOrder.customer.email}
                </strong>
                .
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-surface p-4">
                  <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-ink-muted">
                    Shipping Destination
                  </p>
                  <p className="mt-2 text-sm font-semibold text-ink">
                    {confirmedOrder.customer.fullName}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {confirmedOrder.customer.addressLine}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {confirmedOrder.customer.city},{" "}
                    {confirmedOrder.customer.postalCode},{" "}
                    {confirmedOrder.customer.country}
                  </p>
                </div>

                <div className="rounded-xl border border-line bg-surface p-4">
                  <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-ink-muted">
                    Delivery Method &amp; Notes
                  </p>
                  <p className="mt-2 text-sm font-semibold text-ink">
                    {confirmedOrder.estimatedDeliveryLabel}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {confirmedOrder.customer.deliveryNotes
                      ? `Notes: "${confirmedOrder.customer.deliveryNotes}"`
                      : "Standard doorstep delivery"}
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-line bg-surface p-5">
                <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink-muted">
                  Ordered Items
                </p>

                <ul className="mt-4 divide-y divide-line">
                  {confirmedOrder.items.map((item) => (
                    <li
                      key={item.lineKey}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3.5">
                        <Image
                          src={item.imageUrl}
                          alt={item.productName}
                          width={64}
                          height={44}
                          className="h-11 w-16 shrink-0 object-contain drop-shadow-sm"
                        />
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {item.productName}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {item.colorName} · {item.size} · Qty {item.quantity}
                          </p>
                        </div>
                      </div>
                      <p className="rounded-lg border border-line bg-surface-subtle px-3 py-1.5 text-xs font-bold text-ink">
                        {formatUsdFromCents(
                          item.unitPriceCents * item.quantity
                        )}
                      </p>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-1.5 border-t border-line pt-4 text-xs">
                  <div className="flex justify-between text-ink-muted">
                    <span>Subtotal</span>
                    <span>
                      {formatUsdFromCents(confirmedOrder.pricing.subtotalCents)}
                    </span>
                  </div>
                  {confirmedOrder.pricing.discountCents > 0 && (
                    <div className="flex justify-between font-semibold text-accent">
                      <span>
                        Promo ({confirmedOrder.pricing.appliedPromoCode})
                      </span>
                      <span>
                        -
                        {formatUsdFromCents(
                          confirmedOrder.pricing.discountCents
                        )}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-ink-muted">
                    <span>Delivery / Shipping</span>
                    <span>
                      {confirmedOrder.pricing.shippingCents === 0
                        ? "Free"
                        : formatUsdFromCents(
                            confirmedOrder.pricing.shippingCents
                          )}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 text-base font-extrabold text-ink">
                    <span>Total Paid</span>
                    <span>
                      {formatUsdFromCents(confirmedOrder.pricing.totalCents)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={`/orders?code=${encodeURIComponent(confirmedOrder.orderCode)}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-3.5 text-xs font-bold tracking-[0.16em] uppercase text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  <span>Track Order Status</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-xs font-bold tracking-[0.18em] uppercase text-accent-ink transition-colors hover:bg-accent-hover"
                >
                  <span>Continue Exploring</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        ) : !hasHydrated ? (
          /* STATE 1.5: Menunggu hidrasi localStorage agar tidak berkedip "Order Empty" saat F5 */
          <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface-subtle px-8 py-14 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-accent" />
            <p className="mt-4 text-xs font-semibold tracking-[0.14em] uppercase text-ink-muted">
              Loading your order...
            </p>
          </div>
        ) : items.length === 0 ? (
          /* STATE 2: Keranjang Kosong */
          <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface-subtle px-8 py-14 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-surface text-ink-muted">
              <ShoppingBag className="h-6 w-6" />
            </span>
            <h1 className="mt-5 text-2xl font-black tracking-[0.16em] uppercase text-ink">
              Order Empty
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Select a shoe silhouette, colourway, and size first to start
              checkout.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-xs font-bold tracking-[0.18em] uppercase text-accent-ink transition-colors hover:bg-accent-hover"
            >
              <span>Browse Footwear</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          /* STATE 3: Editorial Split Layout sejajar penuh (Kiri: ORDER Table & Summary Box | Kanan: Obsidian-Purple Shipping Pass + Underline Form + Place Order) */
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
            {/* KOLOM KIRI (7 kolom): Giant "ORDER" + Tabel Item Interaktif + Box Total & Promo sejajar di bawah */}
            <section className="flex flex-col justify-between lg:col-span-7">
              <div>
                <h1 className="text-4xl font-black tracking-[0.3em] uppercase text-ink sm:text-5xl">
                  Order
                </h1>

                {/* Header Tabel Item (Items | Quantity | Size | Price) */}
                <div className="mt-8 hidden grid-cols-[1fr_104px_82px_96px] items-center gap-4 border-b border-line pb-3 text-xs font-medium text-ink-muted sm:grid">
                  <span>Items</span>
                  <span className="text-center">Quantity</span>
                  <span className="text-center">Size</span>
                  <span className="text-right">Price</span>
                </div>

                {/* Daftar Baris Produk dengan Stepper Quantity, Pill Size & Pill Price */}
                <ul className="mt-2 divide-y divide-line">
                  {items.map((item) => (
                    <li
                      key={item.lineKey}
                      className="grid grid-cols-1 items-center gap-4 py-6 sm:grid-cols-[1fr_104px_82px_96px]"
                    >
                      {/* Kolom 1: Foto Sepatu Transparan + Nama & Colorway */}
                      <div className="flex items-center gap-5">
                        <div className="flex h-16 w-24 shrink-0 items-center justify-center">
                          <Image
                            src={item.imageUrl}
                            alt={item.productName}
                            width={112}
                            height={72}
                            className="h-full w-full object-contain drop-shadow-[0_12px_14px_rgba(0,0,0,0.22)]"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold leading-snug text-ink">
                            {item.productName}
                          </p>
                          <p className="mt-1 text-xs text-ink-muted">
                            {item.colorName} · JejakLab Footwear
                          </p>
                        </div>
                      </div>

                      {/* Kolom 2–4: Quantity Pill, Size Pill, Price Pill */}
                      <div className="flex items-center justify-between gap-3 sm:contents">
                        <div className="flex justify-center">
                          <div className="inline-flex items-center rounded-lg border border-line bg-surface-subtle">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.lineKey, item.quantity - 1)
                              }
                              aria-label={`Decrease ${item.productName} quantity`}
                              className="inline-flex h-9 w-8 items-center justify-center text-ink-muted transition-colors hover:text-ink cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-6 text-center text-xs font-bold text-ink">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.lineKey, item.quantity + 1)
                              }
                              aria-label={`Increase ${item.productName} quantity`}
                              className="inline-flex h-9 w-8 items-center justify-center text-ink-muted transition-colors hover:text-ink cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex justify-center">
                          <span className="inline-flex h-9 min-w-[68px] items-center justify-center rounded-lg border border-line bg-surface-subtle px-3 text-xs font-semibold text-ink">
                            {item.size}
                          </span>
                        </div>

                        <div className="flex justify-end">
                          <span className="inline-flex h-9 min-w-[84px] items-center justify-center rounded-lg border border-line bg-surface-subtle px-3 text-xs font-bold text-ink">
                            {formatUsdFromCents(
                              item.unitPriceCents * item.quantity
                            )}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Box Bawah Kiri: Estimasi Tiba + Promo Code Box + Total & Delivery */}
              <div className="mt-8 rounded-xl border border-line bg-surface-subtle/40 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                  <p className="text-sm font-semibold text-ink">
                    {activeShipping.arrivalWindow}
                  </p>
                  <span className="text-xs font-semibold text-ink-muted">
                    {summary.totalItems}{" "}
                    {summary.totalItems === 1 ? "pair" : "pairs"}
                  </span>
                </div>

                {/* Box Input Kode Promo + Quick Voucher Chips */}
                <div className="border-b border-line py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative min-w-[210px] flex-1">
                      <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-accent" />
                      <input
                        type="text"
                        value={promoDraft}
                        onChange={(e) => setPromoDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleApplyPromo();
                          }
                        }}
                        placeholder="Enter promo code..."
                        className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-xs font-medium text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-accent"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="h-10 rounded-lg border border-line bg-surface px-4 text-[11px] font-bold tracking-[0.14em] uppercase text-ink transition-colors hover:border-accent hover:text-accent cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                      <span>Available:</span>
                      {(
                        [
                          { code: "JEJAK10", desc: "10% off" },
                          { code: "FIRSTORDER", desc: "$20 off" },
                        ] as const
                      ).map((voucher) => {
                        const isApplied =
                          pricing.appliedPromoCode === voucher.code;
                        return (
                          <button
                            key={voucher.code}
                            type="button"
                            onClick={() => {
                              setPromoDraft(voucher.code);
                              setSubmittedPromo(voucher.code);
                            }}
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase transition-colors cursor-pointer ${
                              isApplied
                                ? "border-accent bg-accent/15 text-accent"
                                : "border-line bg-surface text-ink hover:border-accent"
                            }`}
                          >
                            {voucher.code} · {voucher.desc}
                          </button>
                        );
                      })}
                    </div>

                    {pricing.appliedPromoCode && (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-accent/15 px-2.5 py-1 text-[11px] font-bold text-accent">
                        <span>
                          {pricing.appliedPromoCode} (-
                          {formatUsdFromCents(pricing.discountCents)})
                        </span>
                        <button
                          type="button"
                          onClick={handleRemovePromo}
                          aria-label="Remove promo code"
                          className="hover:opacity-75 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                  </div>

                  {pricing.promoError && (
                    <p className="mt-2 text-xs font-medium text-red-500">
                      {pricing.promoError}
                    </p>
                  )}
                </div>

                {/* Ringkasan Angka (Total & Delivery/Shipping) */}
                <div className="mt-5 space-y-3 text-sm">
                  {pricing.discountCents > 0 && (
                    <div className="flex items-center justify-between text-xs font-semibold text-accent">
                      <span>Promo Discount ({pricing.appliedPromoCode})</span>
                      <span>-{formatUsdFromCents(pricing.discountCents)}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">Total</span>
                    <span className="text-lg font-extrabold text-ink">
                      {formatUsdFromCents(pricing.totalCents)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-ink-muted">
                    <span>Delivery / Shipping</span>
                    <span className="font-semibold text-ink">
                      {pricing.shippingCents === 0
                        ? "Free"
                        : formatUsdFromCents(pricing.shippingCents)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 border-t border-line pt-4 text-[11px] text-ink-muted">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span>
                      JejakLab Fit Guarantee — free size exchange within 14
                      days.
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* KOLOM KANAN (5 kolom): Elevated Panel + Obsidian Black & Purple Accent Shipping Pass + Underline Form */}
            <aside className="flex flex-col lg:col-span-5">
              <form
                id="checkout-form"
                noValidate
                onSubmit={handleSubmit}
                className="flex flex-1 flex-col justify-between rounded-2xl border border-line bg-surface-subtle p-6 sm:p-7"
              >
                <div>
                  {/* Delivery Method Selector */}
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold tracking-[0.16em] uppercase text-ink">
                        Delivery Method
                      </p>
                      <span className="text-[11px] font-semibold text-accent">
                        {activeShipping.priceLabel}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {SHIPPING_OPTIONS.map((option) => {
                        const isSelected = form.shippingMethod === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() =>
                              updateField("shippingMethod", option.value)
                            }
                            className={`flex h-9 items-center justify-center gap-1.5 rounded-md border px-3 text-[11px] font-extrabold tracking-wide transition-all cursor-pointer ${
                              isSelected
                                ? "border-accent bg-accent text-accent-ink shadow-xs"
                                : "border-line bg-surface text-ink hover:border-ink/50"
                            }`}
                          >
                            <span>{option.label}</span>
                            <span className="opacity-75">·</span>
                            <span>{option.priceLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Modern Obsidian Card dengan Luminous Top-Left Purple Brush Glow & Faint Grid (ala referensi) */}
                  <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#07070b] p-5 text-white shadow-[0_20px_44px_rgba(0,0,0,0.48)]">
                    {/* Luminous Top-Left Purple Brush Glow */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-16 -left-16 h-64 w-72 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(216,180,254,0.55)_0%,rgba(147,51,234,0.34)_38%,rgba(88,28,135,0.12)_65%,transparent_80%)] blur-2xl"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(192,132,252,0.22),transparent_52%)]"
                    />
                    {/* Faint Architectural Grid yang hanya muncul di area cahaya sudut kiri atas */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-45"
                      style={{
                        backgroundImage:
                          "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
                        backgroundSize: "34px 34px",
                        maskImage:
                          "radial-gradient(circle at 22% 28%, black 0%, transparent 72%)",
                        WebkitMaskImage:
                          "radial-gradient(circle at 22% 28%, black 0%, transparent 72%)",
                      }}
                    />

                    {/* Baris Atas: Frosted Glass Pill + Logo Brand JejakLab (tanpa ikon truk/box generik) */}
                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <span className="inline-flex items-center rounded-full border border-white/12 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[0.16em] uppercase text-white/85 backdrop-blur-md">
                        {activeShipping.badge}
                      </span>

                      <Image
                        src="/images/hero/Icon.png"
                        alt="JejakLab mark"
                        width={20}
                        height={40}
                        className="h-6 w-auto object-contain opacity-80 invert"
                      />
                    </div>

                    {/* Hirarki Tipografi Editorial ala Referensi */}
                    <div className="relative z-10 mt-4">
                      <p className="text-lg font-bold tracking-tight text-white">
                        {activeShipping.passTitle}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-white/60">
                        {summary.totalItems}{" "}
                        {summary.totalItems === 1 ? "pair" : "pairs"} ready for
                        worldwide dispatch ·{" "}
                        {form.shippingMethod === "express"
                          ? "3–4 business days"
                          : "5–8 business days"}
                      </p>
                    </div>

                    {/* Metadata Live Bersih di Bagian Bawah Kartu */}
                    <div className="relative z-10 mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
                      <div className="min-w-0">
                        <p className="text-[9px] font-semibold tracking-[0.16em] uppercase text-white/45">
                          Recipient
                        </p>
                        <p className="mt-0.5 truncate text-xs font-semibold text-white">
                          {form.fullName.trim() || "Your Name"}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="text-[9px] font-semibold tracking-[0.16em] uppercase text-white/45">
                          Destination
                        </p>
                        <p className="mt-0.5 truncate text-xs font-semibold text-white">
                          {destinationLabel || "Your City"}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-[9px] font-semibold tracking-[0.16em] uppercase text-white/45">
                          Total
                        </p>
                        <p className="mt-0.5 text-xs font-extrabold text-purple-300">
                          {formatUsdFromCents(pricing.totalCents)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 2-Dot Indicator untuk Standard / Express */}
                  <div className="mt-3 flex items-center justify-center gap-2">
                    {SHIPPING_OPTIONS.map((option) => {
                      const isActive = option.value === form.shippingMethod;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() =>
                            updateField("shippingMethod", option.value)
                          }
                          aria-label={`Select ${option.passTitle}`}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            isActive
                              ? "w-5 bg-accent"
                              : "w-2 bg-line hover:bg-ink-muted"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Form Inputs Gaya Underline Minimalis (Shipping & Delivery Details) */}
                <div className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="fullName"
                      className="block text-[10px] font-bold tracking-[0.16em] uppercase text-ink"
                    >
                      Full Name
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      value={form.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      placeholder="Raka Pratama"
                      className="mt-1.5 w-full border-b border-line bg-transparent pb-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-[11px] font-medium text-red-500">
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="email"
                      className="block text-[10px] font-bold tracking-[0.16em] uppercase text-ink"
                    >
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="raka@jejaklab.dev"
                      className="mt-1.5 w-full border-b border-line bg-transparent pb-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
                    />
                    {errors.email && (
                      <p className="mt-1 text-[11px] font-medium text-red-500">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="addressLine"
                      className="block text-[10px] font-bold tracking-[0.16em] uppercase text-ink"
                    >
                      Street Address
                    </label>
                    <input
                      id="addressLine"
                      type="text"
                      value={form.addressLine}
                      onChange={(e) =>
                        updateField("addressLine", e.target.value)
                      }
                      placeholder="Jl. Kemang Raya No. 18"
                      className="mt-1.5 w-full border-b border-line bg-transparent pb-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
                    />
                    {errors.addressLine && (
                      <p className="mt-1 text-[11px] font-medium text-red-500">
                        {errors.addressLine}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="city"
                        className="block text-[10px] font-bold tracking-[0.16em] uppercase text-ink"
                      >
                        City
                      </label>
                      <input
                        id="city"
                        type="text"
                        value={form.city}
                        onChange={(e) => updateField("city", e.target.value)}
                        placeholder="Jakarta Selatan"
                        className="mt-1.5 w-full border-b border-line bg-transparent pb-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
                      />
                      {errors.city && (
                        <p className="mt-1 text-[11px] font-medium text-red-500">
                          {errors.city}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="postalCode"
                        className="block text-[10px] font-bold tracking-[0.16em] uppercase text-ink"
                      >
                        Postal Code
                      </label>
                      <input
                        id="postalCode"
                        type="text"
                        value={form.postalCode}
                        onChange={(e) =>
                          updateField("postalCode", e.target.value)
                        }
                        placeholder="12730"
                        className="mt-1.5 w-full border-b border-line bg-transparent pb-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
                      />
                      {errors.postalCode && (
                        <p className="mt-1 text-[11px] font-medium text-red-500">
                          {errors.postalCode}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="country"
                        className="block text-[10px] font-bold tracking-[0.16em] uppercase text-ink"
                      >
                        Country
                      </label>
                      <input
                        id="country"
                        type="text"
                        value={form.country}
                        onChange={(e) => updateField("country", e.target.value)}
                        placeholder="Indonesia"
                        className="mt-1.5 w-full border-b border-line bg-transparent pb-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
                      />
                      {errors.country && (
                        <p className="mt-1 text-[11px] font-medium text-red-500">
                          {errors.country}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="deliveryNotes"
                        className="block text-[10px] font-bold tracking-[0.16em] uppercase text-ink"
                      >
                        Delivery Notes (Opt.)
                      </label>
                      <input
                        id="deliveryNotes"
                        type="text"
                        value={form.deliveryNotes ?? ""}
                        onChange={(e) =>
                          updateField("deliveryNotes", e.target.value)
                        }
                        placeholder="Leave with security"
                        className="mt-1.5 w-full border-b border-line bg-transparent pb-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
                      />
                    </div>
                  </div>

                  {/* Checkbox Simpan Alamat Pengiriman */}
                  <label className="flex items-center gap-2.5 pt-1 text-xs text-ink-muted cursor-pointer">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={saveShippingDetails}
                      onClick={() => setSaveShippingDetails((prev) => !prev)}
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border transition-colors cursor-pointer ${
                        saveShippingDetails
                          ? "border-accent bg-accent text-accent-ink"
                          : "border-line bg-surface"
                      }`}
                    >
                      {saveShippingDetails && (
                        <Check className="h-3 w-3 stroke-3" />
                      )}
                    </button>
                    <span>Save shipping details for faster checkout</span>
                  </label>
                </div>
              </form>

              {submitError && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-500"
                >
                  {submitError}
                </p>
              )}

              {/* Detached Full-Width Bold PLACE ORDER Button sejajar tepat di tepi bawah dengan Summary Box kiri */}
              <button
                type="submit"
                form="checkout-form"
                disabled={isSubmitting}
                className="mt-3 flex w-full items-center justify-center gap-2.5 rounded-xl bg-accent py-4 text-xs font-extrabold tracking-[0.22em] uppercase text-accent-ink shadow-lg shadow-accent/20 transition-all hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving Order...</span>
                  </>
                ) : (
                  <>
                    <span>Place Order</span>
                    <span>·</span>
                    <span>{formatUsdFromCents(pricing.totalCents)}</span>
                  </>
                )}
              </button>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
