"use client";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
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
  type FootWidthProfile,
  type OrderRecord,
  type ShippingMethod,
  buildOrderRecord,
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
  footWidth: "standard",
  shippingMethod: "standard",
  fitNotes: "",
};

const FOOT_WIDTH_OPTIONS: readonly {
  readonly value: FootWidthProfile;
  readonly label: string;
  readonly hint: string;
}[] = [
  {
    value: "narrow",
    label: "Narrow",
    hint: "Snug heel & sleek midfoot lock",
  },
  {
    value: "standard",
    label: "Standard",
    hint: "Balanced everyday 3D lattice fit",
  },
  {
    value: "wide",
    label: "Wide",
    hint: "Extra forefoot flex & roomy toe box",
  },
];

const SHIPPING_OPTIONS: readonly {
  readonly value: ShippingMethod;
  readonly label: string;
  readonly eta: string;
  readonly priceLabel: string;
}[] = [
  {
    value: "standard",
    label: "Standard Worldwide Print",
    eta: "5–8 Business Days",
    priceLabel: "Free",
  },
  {
    value: "express",
    label: "Priority Print + Express",
    eta: "3–4 Business Days",
    priceLabel: formatUsdFromCents(EXPRESS_SHIPPING_CENTS),
  },
];

export function CheckoutClient() {
  const { items, summary, clearCart } = useCart();

  const [form, setForm] = useState<CheckoutFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<CheckoutValidationErrors>({});
  const [promoDraft, setPromoDraft] = useState("");
  const [submittedPromo, setSubmittedPromo] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(
    null
  );

  // Derived pricing dari domain checkoutService (selalu sinkron dengan items + ongkir + promo)
  const pricing = calculateCheckoutPricing(
    items,
    form.shippingMethod,
    submittedPromo
  );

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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationErrors = validateCheckoutForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    // 1. Buat Order Snapshot immutable SEBELUM keranjang dikosongkan
    const order = buildOrderRecord(items, form, pricing);
    setConfirmedOrder(order);

    // 2. Kosongkan keranjang global + localStorage
    clearCart();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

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

      <main className="site-container py-10 lg:py-14">
        {/* STATE 1 (Dicek PERTAMA): Order Confirmation Receipt */}
        {confirmedOrder ? (
          <div className="mx-auto max-w-3xl">
            <div className="rounded-3xl border border-line bg-surface-subtle p-6 sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                    <CheckCircle2 className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-accent">
                      3D Print Order Confirmed
                    </p>
                    <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                      Order {confirmedOrder.orderCode}
                    </h1>
                  </div>
                </div>

                <span className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink">
                  {confirmedOrder.estimatedDeliveryLabel}
                </span>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-ink-muted">
                Thank you,{" "}
                <strong className="text-ink">
                  {confirmedOrder.customer.fullName}
                </strong>
                . Your custom 3D footwear blueprint has entered the print queue.
                Print updates will be sent to{" "}
                <strong className="text-ink">
                  {confirmedOrder.customer.email}
                </strong>
                .
              </p>

              {/* Detail Pengiriman & 3D Fit Profile */}
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-line bg-surface p-4">
                  <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-ink-muted">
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

                <div className="rounded-2xl border border-line bg-surface p-4">
                  <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-ink-muted">
                    3D Foot Fit Profile
                  </p>
                  <p className="mt-2 text-sm font-semibold capitalize text-ink">
                    {confirmedOrder.customer.footWidth} Width Lattice
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {confirmedOrder.customer.fitNotes
                      ? `Notes: "${confirmedOrder.customer.fitNotes}"`
                      : "Standard arch & heel density calibration"}
                  </p>
                </div>
              </div>

              {/* Snapshot Item yang Dipesan */}
              <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
                <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-ink-muted">
                  Ordered Silhouettes
                </p>

                <ul className="mt-4 divide-y divide-line">
                  {confirmedOrder.items.map((item) => (
                    <li
                      key={item.lineKey}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-surface-subtle p-1.5">
                          <Image
                            src={item.imageUrl}
                            alt={item.productName}
                            width={64}
                            height={44}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {item.productName}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {item.colorName} · {item.size} · Qty {item.quantity}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm font-bold text-ink">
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
                    <span>Shipping</span>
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

              <div className="mt-8 flex justify-end">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-xl bg-cta px-6 py-3.5 text-xs font-bold tracking-[0.16em] uppercase text-cta-ink transition-colors hover:bg-cta-hover"
                >
                  <span>Continue Exploring</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        ) : items.length === 0 ? (
          /* STATE 2: Keranjang Kosong */
          <div className="mx-auto max-w-lg rounded-3xl border border-line bg-surface-subtle px-8 py-14 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-ink-muted">
              <ShoppingBag className="h-6 w-6" />
            </span>
            <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink">
              Your bag is empty
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Select a 3D-printed silhouette, colourway, and size first to start
              checkout.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cta px-6 py-3.5 text-xs font-bold tracking-[0.16em] uppercase text-cta-ink transition-colors hover:bg-cta-hover"
            >
              <span>Browse Footwear</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          /* STATE 3: Form Checkout 2 Kolom */
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* KOLOM KIRI (7 kolom): Form Alamat, 3D Fit Profile, & Pengiriman */}
            <form
              id="checkout-form"
              noValidate
              onSubmit={handleSubmit}
              className="space-y-6 lg:col-span-7"
            >
              <div>
                <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-accent">
                  Custom Print Checkout
                </p>
                <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
                  Shipping &amp; 3D Fit Details
                </h1>
              </div>

              {/* Seksi 1: Contact & Shipping Address */}
              <section className="rounded-3xl border border-line bg-surface-subtle p-6 sm:p-7">
                <h2 className="text-xs font-bold tracking-[0.16em] uppercase text-ink">
                  1. Contact &amp; Shipping Address
                </h2>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="fullName"
                      className="block text-xs font-semibold text-ink"
                    >
                      Full Name
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      value={form.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      placeholder="Raka Pratama"
                      className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs font-medium text-red-500">
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="email"
                      className="block text-xs font-semibold text-ink"
                    >
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="raka@example.com"
                      className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs font-medium text-red-500">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="addressLine"
                      className="block text-xs font-semibold text-ink"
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
                      className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
                    />
                    {errors.addressLine && (
                      <p className="mt-1 text-xs font-medium text-red-500">
                        {errors.addressLine}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="city"
                      className="block text-xs font-semibold text-ink"
                    >
                      City
                    </label>
                    <input
                      id="city"
                      type="text"
                      value={form.city}
                      onChange={(e) => updateField("city", e.target.value)}
                      placeholder="Jakarta Selatan"
                      className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
                    />
                    {errors.city && (
                      <p className="mt-1 text-xs font-medium text-red-500">
                        {errors.city}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="postalCode"
                      className="block text-xs font-semibold text-ink"
                    >
                      Postal / ZIP Code
                    </label>
                    <input
                      id="postalCode"
                      type="text"
                      value={form.postalCode}
                      onChange={(e) =>
                        updateField("postalCode", e.target.value)
                      }
                      placeholder="12730"
                      className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
                    />
                    {errors.postalCode && (
                      <p className="mt-1 text-xs font-medium text-red-500">
                        {errors.postalCode}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="country"
                      className="block text-xs font-semibold text-ink"
                    >
                      Country
                    </label>
                    <input
                      id="country"
                      type="text"
                      value={form.country}
                      onChange={(e) => updateField("country", e.target.value)}
                      placeholder="Indonesia"
                      className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
                    />
                    {errors.country && (
                      <p className="mt-1 text-xs font-medium text-red-500">
                        {errors.country}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Seksi 2: 3D Foot Fit Profile */}
              <section className="rounded-3xl border border-line bg-surface-subtle p-6 sm:p-7">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold tracking-[0.16em] uppercase text-ink">
                    2. 3D Foot Fit Profile
                  </h2>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Tailored Lattice</span>
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {FOOT_WIDTH_OPTIONS.map((option) => {
                    const isSelected = form.footWidth === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => updateField("footWidth", option.value)}
                        className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                          isSelected
                            ? "border-accent bg-accent/10 ring-1 ring-accent"
                            : "border-line bg-surface hover:border-ink/40"
                        }`}
                      >
                        <p className="text-sm font-bold text-ink">
                          {option.label}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                          {option.hint}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="fitNotes"
                    className="block text-xs font-semibold text-ink"
                  >
                    Fit Calibration Notes{" "}
                    <span className="font-normal text-ink-muted">
                      (Optional)
                    </span>
                  </label>
                  <textarea
                    id="fitNotes"
                    rows={2}
                    value={form.fitNotes ?? ""}
                    onChange={(e) => updateField("fitNotes", e.target.value)}
                    placeholder="e.g. High arch, prefer slightly softer heel cushioning"
                    className="mt-1.5 w-full resize-none rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
                  />
                </div>
              </section>

              {/* Seksi 3: Print & Shipping Speed */}
              <section className="rounded-3xl border border-line bg-surface-subtle p-6 sm:p-7">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-accent" />
                  <h2 className="text-xs font-bold tracking-[0.16em] uppercase text-ink">
                    3. Print &amp; Delivery Speed
                  </h2>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {SHIPPING_OPTIONS.map((option) => {
                    const isSelected = form.shippingMethod === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                          updateField("shippingMethod", option.value)
                        }
                        className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                          isSelected
                            ? "border-accent bg-accent/10 ring-1 ring-accent"
                            : "border-line bg-surface hover:border-ink/40"
                        }`}
                      >
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {option.label}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {option.eta}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-extrabold text-ink">
                          {option.priceLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </form>

            {/* KOLOM KANAN (5 kolom): Sticky Order Summary & Promo */}
            <aside className="lg:sticky lg:top-24 lg:col-span-5">
              <div className="rounded-3xl border border-line bg-surface-subtle p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold tracking-[0.14em] uppercase text-ink">
                    Order Summary
                  </h2>
                  <span className="text-xs font-semibold text-ink-muted">
                    {summary.totalItems}{" "}
                    {summary.totalItems === 1 ? "pair" : "pairs"}
                  </span>
                </div>

                {/* Daftar Item */}
                <ul className="mt-5 max-h-72 space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <li
                      key={item.lineKey}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-surface-subtle p-1.5">
                          <Image
                            src={item.imageUrl}
                            alt={item.productName}
                            width={64}
                            height={44}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">
                            {item.productName}
                          </p>
                          <p className="truncate text-[11px] text-ink-muted">
                            {item.colorName} · {item.size}
                          </p>
                          <p className="mt-0.5 text-[11px] font-semibold text-ink-muted">
                            Qty {item.quantity}
                          </p>
                        </div>
                      </div>

                      <p className="shrink-0 text-sm font-bold text-ink">
                        {formatUsdFromCents(
                          item.unitPriceCents * item.quantity
                        )}
                      </p>
                    </li>
                  ))}
                </ul>

                {/* Input Kode Promo */}
                <div className="mt-5 border-t border-line pt-5">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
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
                        placeholder="Promo code (JEJAK10 / FIRSTPRINT)"
                        className="w-full rounded-xl border border-line bg-surface py-2.5 pr-3 pl-9 text-xs text-ink outline-none transition-colors focus:border-accent"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-bold tracking-[0.12em] uppercase text-ink transition-colors hover:border-ink cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>

                  {pricing.appliedPromoCode && (
                    <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-[11px] font-bold text-accent">
                      <span>{pricing.appliedPromoCode} applied</span>
                      <button
                        type="button"
                        onClick={handleRemovePromo}
                        aria-label="Remove promo code"
                        className="hover:opacity-75 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}

                  {pricing.promoError && (
                    <p className="mt-2 text-xs font-medium text-red-500">
                      {pricing.promoError}
                    </p>
                  )}
                </div>

                {/* Rincian Total */}
                <div className="mt-5 space-y-2 border-t border-line pt-5 text-xs">
                  <div className="flex justify-between text-ink-muted">
                    <span>Subtotal</span>
                    <span className="font-semibold text-ink">
                      {formatUsdFromCents(pricing.subtotalCents)}
                    </span>
                  </div>

                  {pricing.discountCents > 0 && (
                    <div className="flex justify-between font-semibold text-accent">
                      <span>Discount ({pricing.appliedPromoCode})</span>
                      <span>-{formatUsdFromCents(pricing.discountCents)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-ink-muted">
                    <span>Shipping</span>
                    <span className="font-semibold text-ink">
                      {pricing.shippingCents === 0
                        ? "Free Worldwide"
                        : formatUsdFromCents(pricing.shippingCents)}
                    </span>
                  </div>

                  <div className="flex justify-between border-t border-line pt-3 text-base font-extrabold text-ink">
                    <span>Total</span>
                    <span>{formatUsdFromCents(pricing.totalCents)}</span>
                  </div>
                </div>

                {/* Tombol Submit Terhubung ke #checkout-form */}
                <button
                  type="submit"
                  form="checkout-form"
                  className="mt-6 flex w-full items-center justify-between rounded-xl bg-accent px-5 py-4 text-xs font-bold tracking-[0.16em] uppercase text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
                >
                  <span>Place 3D Print Order</span>
                  <span className="inline-flex items-center gap-2">
                    <span>{formatUsdFromCents(pricing.totalCents)}</span>
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </button>

                <div className="mt-4 flex items-center gap-2 text-[11px] text-ink-muted">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-accent" />
                  <span>
                    JejakLab Perfect Fit Guarantee — free reprint if the fit
                    isn&apos;t exact.
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
