import { describe, expect, it } from "vitest";
import {
  type AddToCartInput,
  addItemToCart,
  createCartLineKey,
  getCartSummary,
  removeItemFromCart,
  updateCartItemQuantity,
} from "../src/domain/cart/cartService";

const RUNNER_UK8: AddToCartInput = {
  productId: "jkl-001",
  productName: "Lattice Runner 01",
  imageUrl: "/images/products/lattice-runner-01.png",
  colorName: "Obsidian Crimson",
  size: "UK 8",
  unitPriceCents: 17010,
};

const RUNNER_UK9: AddToCartInput = {
  ...RUNNER_UK8,
  size: "UK 9",
};

const AERO_MULE: AddToCartInput = {
  productId: "jkl-002",
  productName: "Aero Mule V2",
  imageUrl: "/images/products/aero-mule-v2.png",
  colorName: "Warm Sand",
  size: "UK 8",
  unitPriceCents: 11900,
};

describe("createCartLineKey", () => {
  it("normalizes whitespace and casing into a stable composite key", () => {
    expect(createCartLineKey("jkl-001", "  Obsidian Crimson ", " uk 8 ")).toBe(
      "jkl-001::obsidian crimson::uk 8"
    );
  });
});

describe("addItemToCart", () => {
  it("adds a new item with quantity 1 without mutating input array", () => {
    const initial = [] as const;
    const next = addItemToCart(initial, RUNNER_UK8);

    expect(initial).toEqual([]);
    expect(next).toHaveLength(1);
    expect(next[0].quantity).toBe(1);
    expect(next[0].lineKey).toBe("jkl-001::obsidian crimson::uk 8");
  });

  it("increments quantity when product, color, and size match", () => {
    const first = addItemToCart([], RUNNER_UK8);
    const snapshot = structuredClone(first);

    const second = addItemToCart(first, {
      ...RUNNER_UK8,
      colorName: " obsidian crimson ",
      size: "uk 8",
    });

    expect(second).toHaveLength(1);
    expect(second[0].quantity).toBe(2);
    expect(first).toEqual(snapshot); // Immutability guard
  });

  it("creates a separate line item when size or color differs", () => {
    const step1 = addItemToCart([], RUNNER_UK8);
    const step2 = addItemToCart(step1, RUNNER_UK9);

    expect(step2).toHaveLength(2);
    expect(step2.map((item) => item.size)).toEqual(["UK 8", "UK 9"]);
  });
});

describe("updateCartItemQuantity", () => {
  it("updates quantity for the matching lineKey only", () => {
    const cart = addItemToCart(addItemToCart([], RUNNER_UK8), AERO_MULE);
    const targetKey = cart[0].lineKey;

    const updated = updateCartItemQuantity(cart, targetKey, 4);

    expect(updated[0].quantity).toBe(4);
    expect(updated[1].quantity).toBe(1);
    expect(cart[0].quantity).toBe(1); // Input tidak bermutasi
  });

  it("removes the item when nextQuantity is 0 or negative", () => {
    const cart = addItemToCart(addItemToCart([], RUNNER_UK8), AERO_MULE);
    const targetKey = cart[0].lineKey;

    const afterZero = updateCartItemQuantity(cart, targetKey, 0);
    expect(afterZero).toHaveLength(1);
    expect(afterZero[0].productId).toBe("jkl-002");

    const afterNegative = updateCartItemQuantity(cart, targetKey, -3);
    expect(afterNegative).toHaveLength(1);
  });
});

describe("removeItemFromCart", () => {
  it("removes matching lineKey and ignores unknown keys safely", () => {
    const cart = addItemToCart(addItemToCart([], RUNNER_UK8), AERO_MULE);

    const removed = removeItemFromCart(cart, cart[0].lineKey);
    expect(removed).toHaveLength(1);
    expect(removed[0].productId).toBe("jkl-002");

    const unchanged = removeItemFromCart(cart, "non-existent::key");
    expect(unchanged).toHaveLength(2);
  });
});

describe("getCartSummary", () => {
  it("returns zeroes for an empty cart", () => {
    expect(getCartSummary([])).toEqual({
      totalItems: 0,
      subtotalCents: 0,
    });
  });

  it("sums total item quantities and subtotal cents across multiple lines", () => {
    let cart = addItemToCart([], RUNNER_UK8);
    cart = addItemToCart(cart, RUNNER_UK8); // qty 2 x 17010 = 34020
    cart = addItemToCart(cart, AERO_MULE); // qty 1 x 11900 = 11900

    expect(getCartSummary(cart)).toEqual({
      totalItems: 3,
      subtotalCents: 45920,
    });
  });
});
