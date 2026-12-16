import { type CartItem, getCartSummary } from "../cart/cartService";

export type ShippingMethod = "standard" | "express";
export type OrderStatus = "confirmed" | "processing" | "shipped" | "cancelled";

export type TrackingStepState = "completed" | "current" | "upcoming";

export interface OrderTrackingStep {
  readonly id: "confirmed" | "processing" | "shipped" | "delivered";
  readonly label: string;
  readonly description: string;
  readonly state: TrackingStepState;
}

export interface CheckoutFormInput {
  readonly fullName: string;
  readonly email: string;
  readonly addressLine: string;
  readonly city: string;
  readonly postalCode: string;
  readonly country: string;
  readonly shippingMethod: ShippingMethod;
  readonly deliveryNotes?: string;
}

export type CheckoutFieldName =
  | "fullName"
  | "email"
  | "addressLine"
  | "city"
  | "postalCode"
  | "country";

export type CheckoutValidationErrors = Partial<
  Record<CheckoutFieldName, string>
>;

export interface PromoResult {
  readonly appliedCode: string | null;
  readonly discountCents: number;
  readonly message: string | null;
}

export interface CheckoutPricingBreakdown {
  readonly subtotalCents: number;
  readonly discountCents: number;
  readonly shippingCents: number;
  readonly totalCents: number;
  readonly appliedPromoCode: string | null;
  readonly promoError: string | null;
}

export interface OrderRecord {
  readonly orderCode: string;
  readonly status: OrderStatus;
  readonly createdAt: string;
  readonly estimatedDeliveryLabel: string;
  readonly items: readonly CartItem[];
  readonly customer: CheckoutFormInput;
  readonly pricing: CheckoutPricingBreakdown;
}

export const EXPRESS_SHIPPING_CENTS = 2500;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validasi seluruh field wajib pada form checkout.
 * Mengembalikan object kosong ({}) jika semua input valid.
 */
export function validateCheckoutForm(
  input: CheckoutFormInput
): CheckoutValidationErrors {
  const errors: CheckoutValidationErrors = {};

  if (input.fullName.trim().length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  }

  if (!EMAIL_PATTERN.test(input.email.trim())) {
    errors.email = "Enter a valid email address for order status updates.";
  }

  if (input.addressLine.trim().length < 5) {
    errors.addressLine = "Enter your full street address.";
  }

  if (input.city.trim().length < 2) {
    errors.city = "City is required.";
  }

  if (input.postalCode.trim().length < 3) {
    errors.postalCode = "Enter a valid postal / ZIP code.";
  }

  if (input.country.trim().length < 2) {
    errors.country = "Country is required.";
  }

  return errors;
}

/**
 * Mengevaluasi kode promo terhadap subtotal (integer cents).
 * Kode didukung:
 * - JEJAK10    -> diskon 10%
 * - FIRSTORDER -> diskon flat $20 ($20 = 2000 cents, tidak melebihi subtotal)
 */
export function evaluatePromoCode(
  subtotalCents: number,
  rawPromoCode?: string
): PromoResult {
  const normalized = rawPromoCode?.trim().toUpperCase() ?? "";

  if (!normalized) {
    return { appliedCode: null, discountCents: 0, message: null };
  }

  if (subtotalCents <= 0) {
    return {
      appliedCode: null,
      discountCents: 0,
      message: "Add an item before applying a promo code.",
    };
  }

  if (normalized === "JEJAK10") {
    return {
      appliedCode: "JEJAK10",
      discountCents: Math.round(subtotalCents * 0.1),
      message: null,
    };
  }

  if (normalized === "FIRSTORDER") {
    return {
      appliedCode: "FIRSTORDER",
      discountCents: Math.min(subtotalCents, 2000),
      message: null,
    };
  }

  return {
    appliedCode: null,
    discountCents: 0,
    message: `Promo code "${normalized}" is not valid. Try JEJAK10 or FIRSTORDER.`,
  };
}

/**
 * Menghitung rincian harga checkout dalam integer cents (bebas error floating-point).
 */
export function calculateCheckoutPricing(
  items: readonly CartItem[],
  shippingMethod: ShippingMethod,
  rawPromoCode?: string
): CheckoutPricingBreakdown {
  const { subtotalCents } = getCartSummary(items);
  const promo = evaluatePromoCode(subtotalCents, rawPromoCode);
  const shippingCents =
    subtotalCents > 0 && shippingMethod === "express"
      ? EXPRESS_SHIPPING_CENTS
      : 0;
  const totalCents = Math.max(
    0,
    subtotalCents - promo.discountCents + shippingCents
  );

  return {
    subtotalCents,
    discountCents: promo.discountCents,
    shippingCents,
    totalCents,
    appliedPromoCode: promo.appliedCode,
    promoError: promo.message,
  };
}

/**
 * Membuat Order Snapshot immutable saat checkout dikonfirmasi.
 * Parameter now & randomSuffix disuntikkan agar 100% deterministik saat diuji di Vitest.
 */
export function buildOrderRecord(
  items: readonly CartItem[],
  customer: CheckoutFormInput,
  pricing: CheckoutPricingBreakdown,
  options?: { readonly now?: Date; readonly suffix?: string }
): OrderRecord {
  const now = options?.now ?? new Date();
  const year = now.getUTCFullYear();
  const suffix =
    options?.suffix ??
    Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "X");

  return {
    orderCode: `JKL-${year}-${suffix}`,
    status: "confirmed",
    createdAt: now.toISOString(),
    estimatedDeliveryLabel:
      customer.shippingMethod === "express"
        ? "3–4 Business Days (Express Delivery)"
        : "5–8 Business Days (Standard Worldwide)",
    items: items.map((item) => ({ ...item })),
    customer: {
      ...customer,
      fullName: customer.fullName.trim(),
      email: customer.email.trim(),
      addressLine: customer.addressLine.trim(),
      city: customer.city.trim(),
      postalCode: customer.postalCode.trim(),
      country: customer.country.trim(),
      deliveryNotes: customer.deliveryNotes?.trim() || undefined,
    },
    pricing,
  };
}

/**
 * Menormalkan input kode order dari user (trim spasi & uppercase).
 */
export function normalizeOrderCode(raw: string): string {
  return raw.trim().toUpperCase();
}

const TRACKING_STAGE_DEFINITIONS = [
  {
    id: "confirmed",
    label: "Order Confirmed",
    description: "Payment & order details verified by JejakLab.",
  },
  {
    id: "processing",
    label: "Quality Check & Packing",
    description: "Inspecting footwear sizing, finish, and protective packaging.",
  },
  {
    id: "shipped",
    label: "In Transit",
    description: "Handed over to international courier for delivery.",
  },
  {
    id: "delivered",
    label: "Delivered",
    description: "Arrived at your destination address.",
  },
] as const;

/**
 * Mengubah status database ("confirmed" | "processing" | "shipped" | "cancelled")
 * menjadi daftar langkah timeline tracking yang siap dirender di UI.
 */
export function getOrderTrackingSteps(
  status: OrderStatus
): readonly OrderTrackingStep[] {
  if (status === "cancelled") {
    return TRACKING_STAGE_DEFINITIONS.map((step) => ({
      ...step,
      state: "upcoming",
    }));
  }

  const activeIndexByStatus: Record<Exclude<OrderStatus, "cancelled">, number> =
    {
      confirmed: 0,
      processing: 1,
      shipped: 2,
    };

  const activeIndex = activeIndexByStatus[status];

  return TRACKING_STAGE_DEFINITIONS.map((step, index) => ({
    ...step,
    state:
      index < activeIndex
        ? "completed"
        : index === activeIndex
          ? "current"
          : "upcoming",
  }));
}
