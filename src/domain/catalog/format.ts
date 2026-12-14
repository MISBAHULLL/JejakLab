import type { CardTone } from "./types";

export function formatUsdFromCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export const CARD_TONE_CLASS: Record<CardTone, string> = {
  rose: "bg-card-rose",
  amber: "bg-card-amber",
  blue: "bg-card-blue",
  peach: "bg-card-peach",
};

/**
 * Menghitung skala visual halus (0.88 - 1.12) berdasarkan posisi ukuran
 * agar preview sepatu terasa membesar/mengecil saat user mengganti Size.
 */
export function getSizePreviewScale(
  sizeIndex: number,
  totalSizes: number
): number {
  if (totalSizes <= 1) {
    return 1;
  }

  const minScale = 0.88;
  const maxScale = 1.12;
  const clampedIndex = Math.max(0, Math.min(sizeIndex, totalSizes - 1));
  const ratio = clampedIndex / (totalSizes - 1);

  return Number((minScale + ratio * (maxScale - minScale)).toFixed(3));
}
