import { describe, expect, it } from "vitest";
import type { CartItem } from "../src/domain/cart/cartService";
import {
  CART_STORAGE_KEY,
  type MinimalStorage,
  isValidCartItem,
  parseStoredCart,
  readCartFromStorage,
  serializeCart,
  writeCartToStorage,
} from "../src/domain/cart/cartStorage";

const VALID_ITEM: CartItem = {
  lineKey: "jkl-001::obsidian crimson::uk 8",
  productId: "jkl-001",
  productName: "Lattice Runner 01",
  imageUrl: "/images/products/lattice-runner-01.png",
  colorName: "Obsidian Crimson",
  size: "UK 8",
  unitPriceCents: 17010,
  quantity: 2,
};

function createMemoryStorage(): MinimalStorage & {
  store: Map<string, string>;
} {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

describe("isValidCartItem", () => {
  it("accepts a well-formed CartItem", () => {
    expect(isValidCartItem(VALID_ITEM)).toBe(true);
  });

  it("rejects corrupted, negative, or non-integer values", () => {
    expect(isValidCartItem(null)).toBe(false);
    expect(isValidCartItem({ ...VALID_ITEM, quantity: 0 })).toBe(false);
    expect(isValidCartItem({ ...VALID_ITEM, quantity: 1.5 })).toBe(false);
    expect(isValidCartItem({ ...VALID_ITEM, unitPriceCents: -100 })).toBe(
      false
    );
    expect(isValidCartItem({ ...VALID_ITEM, productName: "   " })).toBe(false);
  });
});

describe("parseStoredCart", () => {
  it("returns empty array for null, invalid JSON, or non-array payloads", () => {
    expect(parseStoredCart(null)).toEqual([]);
    expect(parseStoredCart("{broken-json")).toEqual([]);
    expect(parseStoredCart('{"not":"an-array"}')).toEqual([]);
  });

  it("keeps valid items, drops corrupted entries, and deduplicates lineKey", () => {
    const raw = JSON.stringify([
      VALID_ITEM,
      { productId: "broken-only" },
      { ...VALID_ITEM, quantity: 99 }, // duplikat lineKey
    ]);

    const parsed = parseStoredCart(raw);
    expect(parsed).toEqual([VALID_ITEM]);
  });
});

describe("readCartFromStorage & writeCartToStorage", () => {
  it("persists and restores items using the versioned storage key", () => {
    const memory = createMemoryStorage();

    const saved = writeCartToStorage([VALID_ITEM], memory);
    expect(saved).toBe(true);
    expect(memory.store.get(CART_STORAGE_KEY)).toBe(
      serializeCart([VALID_ITEM])
    );

    const restored = readCartFromStorage(memory);
    expect(restored).toEqual([VALID_ITEM]);
  });

  it("handles blocked or throwing storage gracefully without crashing", () => {
    const brokenStorage: MinimalStorage = {
      getItem: () => {
        throw new Error("SecurityError: storage disabled");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };

    expect(readCartFromStorage(null)).toEqual([]);
    expect(readCartFromStorage(brokenStorage)).toEqual([]);
    expect(writeCartToStorage([VALID_ITEM], null)).toBe(false);
    expect(writeCartToStorage([VALID_ITEM], brokenStorage)).toBe(false);
  });
});
