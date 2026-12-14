import Image from "next/image";

interface ShoeVisualProps {
  readonly imageUrl?: string;
  readonly previewFilter?: string;
  readonly scale?: number;
  readonly tilted?: boolean;
  readonly label: string;
  readonly size?: "hero" | "card";
}

/**
 * Menampilkan foto studio produk sepatu berlatar transparan (.png) menggunakan next/image.
 * Tanpa background box agar menyatu bersih di Light Mode, Dark Mode, maupun kartu pastel.
 */
export function ShoeVisual({
  imageUrl,
  previewFilter,
  scale = 1,
  tilted = false,
  label,
  size = "hero",
}: ShoeVisualProps) {
  const isHero = size === "hero";
  const normalizedSrc = imageUrl?.trim();

  if (!normalizedSrc) {
    return (
      <div
        role="img"
        aria-label={label}
        className={`flex items-center justify-center text-xs uppercase tracking-widest text-ink-muted ${
          isHero ? "h-72 w-full max-w-[640px] sm:h-96" : "h-28 w-full"
        }`}
      >
        No preview
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-visible ${
        isHero
          ? "h-64 w-full max-w-[580px] sm:h-80 lg:h-[370px] lg:max-w-[640px]"
          : "h-28 w-full sm:h-32"
      }`}
    >
      <Image
        src={normalizedSrc}
        alt={label}
        width={isHero ? 960 : 360}
        height={isHero ? 500 : 200}
        preload={isHero}
        style={{
          transform: isHero ? `scale(${scale})` : undefined,
          filter: previewFilter,
        }}
        className={`h-full w-full object-contain transition-all duration-300 ease-out ${
          isHero
            ? "drop-shadow-[0_24px_26px_rgba(0,0,0,0.18)] dark:drop-shadow-[0_24px_34px_rgba(0,0,0,0.65)]"
            : `${
                tilted
                  ? "-rotate-[20deg] scale-105 group-hover:-rotate-[12deg] group-hover:scale-115"
                  : "group-hover:scale-105"
              } drop-shadow-[0_14px_16px_rgba(0,0,0,0.18)]`
        }`}
      />
    </div>
  );
}
