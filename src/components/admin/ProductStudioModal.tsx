"use client";

import {
  Film,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Image from "next/image";
import { type ChangeEvent, type FormEvent, useState } from "react";
import type {
  CardTone,
  CollectionTag,
  Product,
  ProductCategory,
  ProductColorway,
  ProductGalleryAngle,
  ProductStatus,
  ShoeType,
} from "@/domain/catalog/types";

interface ProductStudioModalProps {
  readonly product: Product;
  readonly onClose: () => void;
  readonly onSaved: (updated: Product) => void;
  readonly onDeleted: (productId: string) => void;
  readonly onError: (message: string) => void;
}

const COLLECTION_OPTIONS: readonly {
  readonly value: CollectionTag;
  readonly label: string;
}[] = [
  { value: "new-in", label: "New In" },
  { value: "in-high-demand", label: "In High Demand" },
  { value: "fresh-picks", label: "Fresh Picks" },
  { value: "fit-for-everyday", label: "Everyday" },
];

const ANGLE_PRESETS = [
  "Left Side",
  "Right Side",
  "Top View",
  "Bottom Sole",
  "Front Pair",
] as const;

async function uploadMediaFile(
  file: File,
  folder: "products" | "gallery" | "lifestyle" | "videos"
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);

  const response = await fetch("/api/admin/upload", {
    method: "POST",
    body: formData,
  });

  const data = (await response.json()) as { url?: string; error?: string };
  if (!response.ok || !data.url) {
    throw new Error(data.error ?? "Upload failed.");
  }
  return data.url;
}

export function ProductStudioModal({
  product,
  onClose,
  onSaved,
  onDeleted,
  onError,
}: ProductStudioModalProps) {
  const [name, setName] = useState(product.name);
  const [creatorName, setCreatorName] = useState(product.creatorName);
  const [material, setMaterial] = useState(product.material);
  const [category, setCategory] = useState<ProductCategory>(product.category);
  const [shoeType, setShoeType] = useState<ShoeType>(product.shoeType);
  const [status, setStatus] = useState<ProductStatus>(product.status);
  const [cardTone, setCardTone] = useState<CardTone>(product.cardTone);
  const [soldOut, setSoldOut] = useState(product.soldOut);
  const [priceUsd, setPriceUsd] = useState(
    (product.priceCents / 100).toFixed(2).replace(/\.00$/, "")
  );
  const [discountPercent, setDiscountPercent] = useState(
    product.discountPercent ? String(product.discountPercent) : ""
  );
  const [demandScore, setDemandScore] = useState(String(product.demandScore));
  const [tagline, setTagline] = useState(product.tagline ?? "");
  const [sizesText, setSizesText] = useState(product.sizes.join(", "));
  const [collections, setCollections] = useState<CollectionTag[]>([
    ...product.collections,
  ]);

  // Media fields
  const [imageUrl, setImageUrl] = useState(product.imageUrl);
  const [lifestyleImageUrl, setLifestyleImageUrl] = useState(
    product.lifestyleImageUrl ?? ""
  );
  const [spotlightVideoUrl, setSpotlightVideoUrl] = useState(
    product.spotlightVideoUrl ?? ""
  );
  const [gallery, setGallery] = useState<ProductGalleryAngle[]>(
    product.gallery ? [...product.gallery] : []
  );
  const [colorways, setColorways] = useState<ProductColorway[]>([
    ...product.colorways,
  ]);

  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  function toggleCollection(tag: CollectionTag) {
    setCollections((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  }

  async function handleFileSelect(
    event: ChangeEvent<HTMLInputElement>,
    folder: "products" | "gallery" | "lifestyle" | "videos",
    targetKey: string,
    onUrl: (url: string) => void
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingTarget(targetKey);
    try {
      const url = await uploadMediaFile(file, folder);
      onUrl(url);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to upload file.");
    } finally {
      setUploadingTarget(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedPrice = Math.round(Number.parseFloat(priceUsd) * 100);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      onError("Enter a valid non-negative price in USD.");
      return;
    }

    const parsedDiscount = discountPercent.trim()
      ? Number.parseInt(discountPercent.trim(), 10)
      : null;
    const parsedDemand = Number.parseInt(demandScore.trim(), 10);
    const parsedSizes = sizesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setIsSaving(true);
    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(product.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            creatorName,
            material,
            category,
            shoeType,
            status,
            cardTone,
            soldOut,
            priceCents: parsedPrice,
            discountPercent: parsedDiscount,
            demandScore: Number.isInteger(parsedDemand)
              ? Math.max(0, Math.min(100, parsedDemand))
              : product.demandScore,
            tagline: tagline.trim() || null,
            collections,
            sizes: parsedSizes.length > 0 ? parsedSizes : product.sizes,
            imageUrl,
            lifestyleImageUrl: lifestyleImageUrl.trim() || null,
            spotlightVideoUrl: spotlightVideoUrl.trim() || null,
            gallery: gallery.filter(
              (g) => g.label.trim().length > 0 && g.imageUrl.trim().length > 0
            ),
            colorways: colorways.filter(
              (c) => c.name.trim().length > 0 && c.hex.trim().length > 0
            ),
          }),
        }
      );

      const data = (await response.json()) as {
        product?: Product;
        error?: string;
      };

      if (!response.ok || !data.product) {
        onError(data.error ?? "Unable to save product changes.");
        return;
      }

      onSaved(data.product);
    } catch {
      onError("Network error while saving product.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete "${product.name}" permanently from SQLite? (If it already has orders, use Archived status instead.)`
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(product.id)}`,
        { method: "DELETE" }
      );
      const data = (await response.json()) as {
        deleted?: boolean;
        error?: string;
      };

      if (!response.ok || !data.deleted) {
        onError(data.error ?? "Unable to delete product.");
        return;
      }

      onDeleted(product.id);
    } catch {
      onError("Network error while deleting product.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${product.name}`}
      data-lenis-prevent
    >
      <button
        type="button"
        aria-label="Close studio editor backdrop"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs cursor-default"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex h-full w-full max-w-3xl flex-col border-l border-line bg-surface text-ink shadow-2xl"
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-accent">
              Product Media &amp; Merchandising Studio
            </p>
            <h2 className="mt-0.5 text-lg font-extrabold text-ink">
              {product.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink hover:border-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Editor Body */}
        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
          {/* 1. Info Dasar, Harga & Merchandising */}
          <section className="space-y-4">
            <h3 className="text-xs font-bold tracking-[0.16em] uppercase text-ink">
              1. Product Info, Pricing &amp; Merchandising
            </h3>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Brand / Studio
                </label>
                <input
                  type="text"
                  required
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Material
                </label>
                <input
                  type="text"
                  required
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ProductCategory)
                  }
                  className="mt-1 w-full rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                >
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="kids">Kids</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Silhouette
                </label>
                <select
                  value={shoeType}
                  onChange={(e) => setShoeType(e.target.value as ShoeType)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                >
                  <option value="sneakers">Sneakers</option>
                  <option value="mules">Mules</option>
                  <option value="boots">Boots</option>
                  <option value="slides">Slides</option>
                  <option value="barefoot">Barefoot</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Status &amp; Card Tone
                </label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProductStatus)}
                    className="rounded-lg border border-line bg-surface-subtle px-2 py-2 text-xs text-ink outline-none focus:border-accent"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                  <select
                    value={cardTone}
                    onChange={(e) => setCardTone(e.target.value as CardTone)}
                    className="rounded-lg border border-line bg-surface-subtle px-2 py-2 text-xs text-ink outline-none focus:border-accent"
                  >
                    <option value="rose">Rose</option>
                    <option value="amber">Amber</option>
                    <option value="blue">Blue</option>
                    <option value="peach">Peach</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Price (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Discount % (Opt.)
                </label>
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  placeholder="None"
                  className="mt-1 w-full rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Demand Score (0–100, #1 = Spotlight)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={demandScore}
                  onChange={(e) => setDemandScore(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Spotlight Tagline (Opt.)
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Carved by air. Crafted by JejakLab."
                  className="mt-1 w-full rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-ink-muted">
                  Sizes (comma separated)
                </label>
                <input
                  type="text"
                  value={sizesText}
                  onChange={(e) => setSizesText(e.target.value)}
                  placeholder="UK 7, UK 8, UK 9, UK 10"
                  className="mt-1 w-full rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-subtle p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase text-ink-muted">
                  Collections:
                </span>
                {COLLECTION_OPTIONS.map((opt) => {
                  const active = collections.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleCollection(opt.value)}
                      className={`rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                        active
                          ? "border-accent bg-accent text-accent-ink"
                          : "border-line bg-surface text-ink-muted hover:text-ink"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={soldOut}
                  onChange={(e) => setSoldOut(e.target.checked)}
                  className="accent-purple-600"
                />
                <span>Sold Out</span>
              </label>
            </div>
          </section>

          {/* 2. Main Cutout, Editorial On-Foot & Spotlight Video 16:9 */}
          <section className="space-y-4 border-t border-line pt-6">
            <h3 className="text-xs font-bold tracking-[0.16em] uppercase text-ink">
              2. Main Image, Editorial On-Foot &amp; Spotlight Video
            </h3>

            {/* Main Image */}
            <div className="rounded-xl border border-line bg-surface-subtle p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-ink">
                  <ImageIcon className="h-3.5 w-3.5 text-accent" />
                  <span>Main Studio Cutout (PNG/JPG)</span>
                </span>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[10px] font-bold uppercase text-ink hover:border-accent hover:text-accent cursor-pointer">
                  {uploadingTarget === "main" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Upload className="h-3 w-3" />
                  )}
                  <span>Upload File</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) =>
                      handleFileSelect(e, "products", "main", setImageUrl)
                    }
                  />
                </label>
              </div>
              <div className="mt-3 flex items-center gap-3">
                {imageUrl && (
                  <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-line bg-surface p-1">
                    <Image
                      src={imageUrl}
                      alt="Main preview"
                      width={64}
                      height={44}
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
                <input
                  type="text"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
              </div>
            </div>

            {/* Editorial On-Foot Image */}
            <div className="rounded-xl border border-line bg-surface-subtle p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-ink">
                  <ImageIcon className="h-3.5 w-3.5 text-accent" />
                  <span>Editorial On-Foot Photo (In High Demand &amp; Detail)</span>
                </span>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[10px] font-bold uppercase text-ink hover:border-accent hover:text-accent cursor-pointer">
                  {uploadingTarget === "lifestyle" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Upload className="h-3 w-3" />
                  )}
                  <span>Upload File</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) =>
                      handleFileSelect(
                        e,
                        "lifestyle",
                        "lifestyle",
                        setLifestyleImageUrl
                      )
                    }
                  />
                </label>
              </div>
              <div className="mt-3 flex items-center gap-3">
                {lifestyleImageUrl && (
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                    <Image
                      src={lifestyleImageUrl}
                      alt="Editorial preview"
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                )}
                <input
                  type="text"
                  value={lifestyleImageUrl}
                  onChange={(e) => setLifestyleImageUrl(e.target.value)}
                  placeholder="/images/lifestyle/..."
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
              </div>
            </div>

            {/* Spotlight 16:9 Video */}
            <div className="rounded-xl border border-line bg-surface-subtle p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-ink">
                  <Film className="h-3.5 w-3.5 text-accent" />
                  <span>Spotlight &amp; Motion Video (MP4 / WEBM)</span>
                </span>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[10px] font-bold uppercase text-ink hover:border-accent hover:text-accent cursor-pointer">
                  {uploadingTarget === "video" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Upload className="h-3 w-3" />
                  )}
                  <span>Upload Video</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) =>
                      handleFileSelect(
                        e,
                        "videos",
                        "video",
                        setSpotlightVideoUrl
                      )
                    }
                  />
                </label>
              </div>
              <input
                type="text"
                value={spotlightVideoUrl}
                onChange={(e) => setSpotlightVideoUrl(e.target.value)}
                placeholder="/images/videos/spotlight-lattice.mp4"
                className="mt-3 w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
              />
            </div>
          </section>

          {/* 3. Multi-Angle Shoe Gallery (Kiri, Kanan, Atas, Bawah/Outsole, Depan) */}
          <section className="space-y-3 border-t border-line pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold tracking-[0.16em] uppercase text-ink">
                  3. Multi-Angle Gallery ({gallery.length} Angles)
                </h3>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  Tampak kiri, kanan, atas, bawah/sol, depan untuk slider di
                  halaman detail produk.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setGallery((prev) => [
                    ...prev,
                    {
                      label:
                        ANGLE_PRESETS[prev.length % ANGLE_PRESETS.length] ??
                        "Angle View",
                      imageUrl: "",
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-3 py-1.5 text-[10px] font-bold uppercase text-ink hover:border-accent hover:text-accent cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                <span>Add Angle</span>
              </button>
            </div>

            {gallery.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-ink-muted">
                No custom angles yet (using automatic studio views). Click
                &ldquo;Add Angle&rdquo; to upload Top / Bottom / Side / Front
                photos.
              </p>
            ) : (
              <div className="space-y-2.5">
                {gallery.map((angle, index) => (
                  <div
                    key={`${angle.label}-${index}`}
                    className="flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-surface-subtle p-3"
                  >
                    {angle.imageUrl ? (
                      <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg border border-line bg-surface p-1">
                        <Image
                          src={angle.imageUrl}
                          alt={angle.label}
                          width={56}
                          height={40}
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : null}

                    <input
                      type="text"
                      value={angle.label}
                      onChange={(e) =>
                        setGallery((prev) =>
                          prev.map((item, idx) =>
                            idx === index
                              ? { ...item, label: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Left Side / Top / Bottom"
                      className="w-32 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink outline-none focus:border-accent"
                    />

                    <input
                      type="text"
                      value={angle.imageUrl}
                      onChange={(e) =>
                        setGallery((prev) =>
                          prev.map((item, idx) =>
                            idx === index
                              ? { ...item, imageUrl: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="/uploads/gallery/..."
                      className="min-w-[160px] flex-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                    />

                    <label className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[10px] font-bold uppercase text-ink hover:border-accent hover:text-accent cursor-pointer">
                      {uploadingTarget === `angle-${index}` ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleFileSelect(
                            e,
                            "gallery",
                            `angle-${index}`,
                            (url) =>
                              setGallery((prev) =>
                                prev.map((item, idx) =>
                                  idx === index
                                    ? { ...item, imageUrl: url }
                                    : item
                                )
                              )
                          )
                        }
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        setGallery((prev) =>
                          prev.filter((_, idx) => idx !== index)
                        )
                      }
                      aria-label="Remove angle"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-red-500 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Colorways Editor */}
          <section className="space-y-3 border-t border-line pt-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold tracking-[0.16em] uppercase text-ink">
                4. Colourways ({colorways.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setColorways((prev) => [
                    ...prev,
                    { name: "New Colour", hex: "#7c3aed" },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-3 py-1.5 text-[10px] font-bold uppercase text-ink hover:border-accent hover:text-accent cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                <span>Add Colour</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {colorways.map((color, index) => (
                <div
                  key={`${color.name}-${index}`}
                  className="flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-surface-subtle p-3"
                >
                  <input
                    type="color"
                    value={color.hex}
                    onChange={(e) =>
                      setColorways((prev) =>
                        prev.map((item, idx) =>
                          idx === index ? { ...item, hex: e.target.value } : item
                        )
                      )
                    }
                    className="h-8 w-10 cursor-pointer rounded border border-line bg-surface p-0.5"
                  />

                  <input
                    type="text"
                    value={color.name}
                    onChange={(e) =>
                      setColorways((prev) =>
                        prev.map((item, idx) =>
                          idx === index
                            ? { ...item, name: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Colour Name"
                    className="w-40 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink outline-none focus:border-accent"
                  />

                  <input
                    type="text"
                    value={color.previewFilter ?? ""}
                    onChange={(e) =>
                      setColorways((prev) =>
                        prev.map((item, idx) =>
                          idx === index
                            ? { ...item, previewFilter: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="CSS filter (opt.) e.g. hue-rotate(180deg)"
                    className="min-w-[160px] flex-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                  />

                  {colorways.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setColorways((prev) =>
                          prev.filter((_, idx) => idx !== index)
                        )
                      }
                      aria-label="Remove colourway"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-red-500 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-subtle px-6 py-4">
          <button
            type="button"
            disabled={isDeleting || isSaving}
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs font-bold uppercase text-red-500 transition-colors hover:bg-red-500 hover:text-white disabled:opacity-50 cursor-pointer"
          >
            {isDeleting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            <span>Delete Product</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-line bg-surface px-4 py-2 text-xs font-bold uppercase text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || uploadingTarget !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-xs font-bold tracking-[0.14em] uppercase text-accent-ink hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save All Changes</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
