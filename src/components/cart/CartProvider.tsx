"use client";

import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import {
  type AddToCartInput,
  type CartItem,
  type CartSummary,
  addItemToCart,
  getCartSummary,
  removeItemFromCart,
  updateCartItemQuantity,
} from "@/domain/cart/cartService";
import {
  CART_STORAGE_KEY,
  parseStoredCart,
  readCartFromStorage,
  writeCartToStorage,
} from "@/domain/cart/cartStorage";

export interface CartContextValue {
  readonly items: readonly CartItem[];
  readonly summary: CartSummary;
  readonly isOpen: boolean;
  readonly hasHydrated: boolean;
  readonly openCart: () => void;
  readonly closeCart: () => void;
  readonly addItem: (input: AddToCartInput) => void;
  readonly updateQuantity: (lineKey: string, nextQuantity: number) => void;
  readonly removeItem: (lineKey: string) => void;
  readonly clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

interface CartProviderProps {
  readonly children: ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  // Render awal SELALU [] agar cocok dengan HTML hasil SSR Next.js (bebas Hydration Mismatch)
  const [items, setItems] = useState<readonly CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);

  // 1. Hydrate dari localStorage sekali setelah mount di browser + sinkron lintas tab
  useEffect(() => {
    setItems(readCartFromStorage());
    setHasHydrated(true);

    function handleStorageSync(event: StorageEvent) {
      if (event.key !== CART_STORAGE_KEY) return;
      setItems(parseStoredCart(event.newValue));
    }

    window.addEventListener("storage", handleStorageSync);
    return () => {
      window.removeEventListener("storage", handleStorageSync);
    };
  }, []);

  // 2. Simpan ke localStorage HANYA setelah proses hidrasi selesai
  //    (mencegah [] awal menimpa isi keranjang lama user di localStorage)
  useEffect(() => {
    if (!hasHydrated) return;
    writeCartToStorage(items);
  }, [items, hasHydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((input: AddToCartInput) => {
    setItems((prev) => addItemToCart(prev, input));
    setIsOpen(true);
  }, []);

  const updateQuantity = useCallback(
    (lineKey: string, nextQuantity: number) => {
      setItems((prev) => updateCartItemQuantity(prev, lineKey, nextQuantity));
    },
    []
  );

  const removeItem = useCallback((lineKey: string) => {
    setItems((prev) => removeItemFromCart(prev, lineKey));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  // Derived state — selalu dihitung ulang dari items, tidak disimpan terpisah
  const summary = useMemo(() => getCartSummary(items), [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      summary,
      isOpen,
      hasHydrated,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      summary,
      isOpen,
      hasHydrated,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return (
    <CartContext value={value}>
      {children}
      {/* Satu-satunya CartDrawer di seluruh aplikasi (Single Source of Truth) */}
      <CartDrawer
        isOpen={isOpen}
        items={items}
        onClose={closeCart}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onClearCart={clearCart}
      />
    </CartContext>
  );
}

/**
 * Custom hook untuk mengakses keranjang global dari komponen Client mana pun.
 * Sengaja melempar error tegas jika dipanggil di luar <CartProvider>.
 */
export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
