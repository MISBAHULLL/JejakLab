import type { CartItem } from "./cartService";

/**
 * Kunci penyimpanan localStorage berversi.
 * Jika struktur CartItem berubah di masa depan, naikkan versi (.v2)
 * agar data lama di browser user tidak merusak aplikasi.
 */
export const CART_STORAGE_KEY = "jejaklab.cart.v1";

export type MinimalStorage = Pick<Storage, "getItem" | "setItem">;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Type Guard runtime untuk memastikan 1 object hasil JSON.parse
 * benar-benar memenuhi kontrak CartItem sebelum masuk ke React state.
 */
export function isValidCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    isNonEmptyString(candidate.lineKey) &&
    isNonEmptyString(candidate.productId) &&
    isNonEmptyString(candidate.productName) &&
    isNonEmptyString(candidate.imageUrl) &&
    isNonEmptyString(candidate.colorName) &&
    isNonEmptyString(candidate.size) &&
    typeof candidate.unitPriceCents === "number" &&
    Number.isInteger(candidate.unitPriceCents) &&
    candidate.unitPriceCents >= 0 &&
    typeof candidate.quantity === "number" &&
    Number.isInteger(candidate.quantity) &&
    candidate.quantity >= 1
  );
}

/**
 * Mengubah string JSON mentah dari storage menjadi array CartItem yang valid.
 * - Jika kosong / JSON rusak / bukan array -> kembalikan [] tanpa throw error.
 * - Elemen korup dibuang, dan lineKey duplikat dicegah secara defensif.
 */
export function parseStoredCart(raw: string | null): CartItem[] {
  if (!raw) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    const seenKeys = new Set<string>();
    const validItems: CartItem[] = [];

    for (const entry of parsed) {
      if (!isValidCartItem(entry) || seenKeys.has(entry.lineKey)) {
        continue;
      }
      seenKeys.add(entry.lineKey);
      validItems.push(entry);
    }

    return validItems;
  } catch {
    return [];
  }
}

/**
 * Mengubah array CartItem menjadi string JSON untuk disimpan di storage.
 */
export function serializeCart(items: readonly CartItem[]): string {
  return JSON.stringify(items);
}

function resolveDefaultStorage(): MinimalStorage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Membaca keranjang dari storage browser secara aman (SSR-safe & privacy-mode-safe).
 */
export function readCartFromStorage(
  storage: MinimalStorage | null = resolveDefaultStorage()
): CartItem[] {
  if (!storage) {
    return [];
  }

  try {
    return parseStoredCart(storage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

/**
 * Menyimpan keranjang ke storage browser secara aman.
 * Mengembalikan true jika berhasil, false jika storage diblokir / penuh.
 */
export function writeCartToStorage(
  items: readonly CartItem[],
  storage: MinimalStorage | null = resolveDefaultStorage()
): boolean {
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(CART_STORAGE_KEY, serializeCart(items));
    return true;
  } catch {
    return false;
  }
}
