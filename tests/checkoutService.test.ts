import { describe, expect, it } from "vitest";
import type { CartItem } from "../src/domain/cart/cartService";
import {
  type CheckoutFormInput,
  EXPRESS_SHIPPING_CENTS,
  buildOrderRecord,
  calculateCheckoutPricing,
  evaluatePromoCode,
  getOrderTrackingSteps,
  normalizeOrderCode,
  validateCheckoutForm,
} from "../src/domain/checkout/checkoutService";

const SAMPLE_ITEMS: readonly CartItem[] = [
  {
    lineKey: "jkl-001::obsidian crimson::uk 8",
    productId: "jkl-001",
    productName: "Lattice Runner 01",
    imageUrl: "/images/products/lattice-runner-01.png",
    colorName: "Obsidian Crimson",
    size: "UK 8",
    unitPriceCents: 17010,
    quantity: 1,
  },
  {
    lineKey: "jkl-002::warm sand::uk 8",
    productId: "jkl-002",
    productName: "Aero Mule V2",
    imageUrl: "/images/products/aero-mule-v2.png",
    colorName: "Warm Sand",
    size: "UK 8",
    unitPriceCents: 11900,
    quantity: 1,
  },
];

const VALID_FORM: CheckoutFormInput = {
  fullName: "Raka Pratama",
  email: "raka@jejaklab.dev",
  addressLine: "Jl. Kemang Raya No. 18",
  city: "Jakarta Selatan",
  postalCode: "12730",
  country: "Indonesia",
  shippingMethod: "standard",
  deliveryNotes: "Leave with building security",
};

describe("validateCheckoutForm", () => {
  it("returns no errors for a complete valid form", () => {
    expect(validateCheckoutForm(VALID_FORM)).toEqual({});
  });

  it("reports specific field errors when required fields are invalid", () => {
    const errors = validateCheckoutForm({
      ...VALID_FORM,
      fullName: "A",
      email: "invalid-email",
      addressLine: "12",
      city: "",
      postalCode: "1",
      country: " ",
    });

    expect(Object.keys(errors)).toEqual([
      "fullName",
      "email",
      "addressLine",
      "city",
      "postalCode",
      "country",
    ]);
  });
});

describe("evaluatePromoCode & calculateCheckoutPricing", () => {
  it("calculates free standard shipping and zero discount without promo", () => {
    const pricing = calculateCheckoutPricing(SAMPLE_ITEMS, "standard");

    expect(pricing).toEqual({
      subtotalCents: 28910,
      discountCents: 0,
      shippingCents: 0,
      totalCents: 28910,
      appliedPromoCode: null,
      promoError: null,
    });
  });

  it("applies 10% JEJAK10 promo case-insensitively and adds express shipping", () => {
    const pricing = calculateCheckoutPricing(
      SAMPLE_ITEMS,
      "express",
      "  jejak10 "
    );

    expect(pricing.subtotalCents).toBe(28910);
    expect(pricing.discountCents).toBe(2891);
    expect(pricing.shippingCents).toBe(EXPRESS_SHIPPING_CENTS);
    expect(pricing.totalCents).toBe(28910 - 2891 + EXPRESS_SHIPPING_CENTS);
    expect(pricing.appliedPromoCode).toBe("JEJAK10");
    expect(pricing.promoError).toBeNull();
  });

  it("caps FIRSTORDER flat discount so total never goes negative", () => {
    const cheapItem: readonly CartItem[] = [
      { ...SAMPLE_ITEMS[0], unitPriceCents: 1500, quantity: 1 },
    ];

    const pricing = calculateCheckoutPricing(
      cheapItem,
      "standard",
      "FIRSTORDER"
    );

    expect(pricing.discountCents).toBe(1500);
    expect(pricing.totalCents).toBe(0);
    expect(pricing.appliedPromoCode).toBe("FIRSTORDER");
  });

  it("returns a helpful error message for unknown promo codes", () => {
    const result = evaluatePromoCode(20000, "FAKE99");
    expect(result.appliedCode).toBeNull();
    expect(result.discountCents).toBe(0);
    expect(result.message).toContain("FAKE99");
  });
});

describe("buildOrderRecord", () => {
  it("creates a deterministic immutable order snapshot with trimmed fields", () => {
    const pricing = calculateCheckoutPricing(SAMPLE_ITEMS, "express", "JEJAK10");
    const order = buildOrderRecord(
      SAMPLE_ITEMS,
      { ...VALID_FORM, fullName: "  Raka Pratama  ", shippingMethod: "express" },
      pricing,
      {
        now: new Date("2026-12-16T08:00:00.000Z"),
        suffix: "AB12",
      }
    );

    expect(order.orderCode).toBe("JKL-2026-AB12");
    expect(order.status).toBe("confirmed");
    expect(order.createdAt).toBe("2026-12-16T08:00:00.000Z");
    expect(order.customer.fullName).toBe("Raka Pratama");
    expect(order.estimatedDeliveryLabel).toContain("3–4 Business Days");
    expect(order.items).toHaveLength(2);
    expect(order.items[0]).not.toBe(SAMPLE_ITEMS[0]); // cloned snapshot
  });
});

describe("normalizeOrderCode & getOrderTrackingSteps", () => {
  it("normalizes whitespace and casing of order codes", () => {
    expect(normalizeOrderCode("  jkl-2026-ab12 ")).toBe("JKL-2026-AB12");
  });

  it("maps order status into completed, current, and upcoming steps", () => {
    const confirmed = getOrderTrackingSteps("confirmed");
    expect(confirmed.map((s) => s.state)).toEqual([
      "current",
      "upcoming",
      "upcoming",
      "upcoming",
    ]);

    const shipped = getOrderTrackingSteps("shipped");
    expect(shipped.map((s) => s.state)).toEqual([
      "completed",
      "completed",
      "current",
      "upcoming",
    ]);

    const cancelled = getOrderTrackingSteps("cancelled");
    expect(cancelled.every((s) => s.state === "upcoming")).toBe(true);
  });
});
