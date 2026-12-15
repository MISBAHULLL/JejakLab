export interface CartItem {
  readonly lineKey: string;
  readonly productId: string;
  readonly productName: string;
  readonly imageUrl: string;
  readonly colorName: string;
  readonly size: string;
  readonly unitPriceCents: number;
  readonly quantity: number;
}

export type AddToCartInput = Omit<CartItem, "lineKey" | "quantity">;

export interface CartSummary {
  readonly totalItems: number;
  readonly subtotalCents: number;
}

/**
 * Membuat kunci unik baris keranjang berdasarkan kombinasi produk + warna + ukuran.
 * Produk yang sama dengan warna atau ukuran berbeda menjadi baris terpisah.
 */
export function createCartLineKey(
  productId: string,
  colorName: string,
  size: string
): string {
  return `${productId}::${colorName.trim().toLowerCase()}::${size
    .trim()
    .toLowerCase()}`;
}

/**
 * Menambahkan item ke keranjang secara immutable:
 * - Jika lineKey sudah ada, naikkan quantity + 1.
 * - Jika belum ada, tambahkan baris baru dengan quantity = 1.
 */
export function addItemToCart(
  items: readonly CartItem[],
  input: AddToCartInput
): CartItem[] {
  const lineKey = createCartLineKey(
    input.productId,
    input.colorName,
    input.size
  );

  const exists = items.some((item) => item.lineKey === lineKey);
  if (exists) {
    return items.map((item) =>
      item.lineKey === lineKey
        ? { ...item, quantity: item.quantity + 1 }
        : item
    );
  }

  return [...items, { ...input, lineKey, quantity: 1 }];
}

/**
 * Mengubah jumlah (quantity) untuk baris tertentu secara immutable.
 * Jika nextQuantity <= 0, item otomatis dihapus dari keranjang.
 */
export function updateCartItemQuantity(
  items: readonly CartItem[],
  lineKey: string,
  nextQuantity: number
): CartItem[] {
  if (nextQuantity <= 0) {
    return removeItemFromCart(items, lineKey);
  }

  return items.map((item) =>
    item.lineKey === lineKey ? { ...item, quantity: nextQuantity } : item
  );
}

/**
 * Menghapus 1 baris item dari keranjang tanpa memutasi array input.
 */
export function removeItemFromCart(
  items: readonly CartItem[],
  lineKey: string
): CartItem[] {
  return items.filter((item) => item.lineKey !== lineKey);
}

/**
 * Menghitung total jumlah pasang sepatu dan subtotal harga dalam cents.
 */
export function getCartSummary(items: readonly CartItem[]): CartSummary {
  return items.reduce<CartSummary>(
    (summary, item) => ({
      totalItems: summary.totalItems + item.quantity,
      subtotalCents:
        summary.subtotalCents + item.unitPriceCents * item.quantity,
    }),
    { totalItems: 0, subtotalCents: 0 }
  );
}
