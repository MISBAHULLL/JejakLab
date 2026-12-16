"use client";

import {
  AlertCircle,
  ArrowLeft,
  Check,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Plus,
  SlidersHorizontal,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, useState } from "react";
import { ThemeToggle } from "@/components/storefront/ThemeToggle";
import { getEffectivePriceCents } from "@/domain/catalog/catalogService";
import { formatUsdFromCents } from "@/domain/catalog/format";
import type {
  CustomerReview,
  Product,
  ProductCategory,
  ProductStatus,
  ShoeType,
  ShortReel,
} from "@/domain/catalog/types";
import type { OrderRecord, OrderStatus } from "@/domain/checkout/checkoutService";
import { ProductStudioModal } from "./ProductStudioModal";

interface AdminDashboardClientProps {
  readonly adminEmail: string;
  readonly initialProducts: readonly Product[];
  readonly initialShorts: readonly ShortReel[];
  readonly initialReviews: readonly CustomerReview[];
  readonly initialOrders: readonly OrderRecord[];
}

type AdminTab = "products" | "shorts" | "reviews" | "orders";

interface NewProductFormState {
  name: string;
  creatorName: string;
  material: string;
  category: ProductCategory;
  shoeType: ShoeType;
  priceUsd: string;
  discountPercent: string;
  imageUrl: string;
  status: ProductStatus;
}

const INITIAL_NEW_PRODUCT: NewProductFormState = {
  name: "",
  creatorName: "Jejak Studio",
  material: "Engineered Knit & Foam",
  category: "men",
  shoeType: "sneakers",
  priceUsd: "149",
  discountPercent: "",
  imageUrl: "/images/products/lattice-runner-01.png",
  status: "published",
};

const ORDER_STATUS_OPTIONS: readonly {
  readonly value: OrderStatus;
  readonly label: string;
}[] = [
  { value: "confirmed", label: "Order Confirmed" },
  { value: "processing", label: "Quality Check" },
  { value: "shipped", label: "In Transit" },
  { value: "cancelled", label: "Cancelled" },
];

function parseUsdToCents(raw: string): number {
  const num = Number.parseFloat(raw);
  if (!Number.isFinite(num) || num < 0) return -1;
  return Math.round(num * 100);
}

async function uploadMedia(
  file: File,
  folder: "products" | "lifestyle" | "videos"
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);

  const res = await fetch("/api/admin/upload", {
    method: "POST",
    body: formData,
  });
  const data = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error ?? "Upload failed.");
  }
  return data.url;
}

export function AdminDashboardClient({
  adminEmail,
  initialProducts,
  initialShorts,
  initialReviews,
  initialOrders,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("products");
  const [productList, setProductList] =
    useState<readonly Product[]>(initialProducts);
  const [shortList, setShortList] = useState<readonly ShortReel[]>(initialShorts);
  const [reviewList, setReviewList] =
    useState<readonly CustomerReview[]>(initialReviews);
  const [orderList, setOrderList] =
    useState<readonly OrderRecord[]>(initialOrders);

  // Create Product State
  const [showCreateProduct, setShowCreateProduct] = useState(false);
  const [newProduct, setNewProduct] =
    useState<NewProductFormState>(INITIAL_NEW_PRODUCT);
  const [studioProduct, setStudioProduct] = useState<Product | null>(null);

  // Create Short State
  const [showCreateShort, setShowCreateShort] = useState(false);
  const [newShort, setNewShort] = useState({
    productId: initialProducts[0]?.id ?? "",
    title: "",
    creatorName: "Jejak Studio",
    posterUrl: "/images/lifestyle/lattice-runner-01.jpg",
    videoUrl: "",
  });

  // Create Review State
  const [showCreateReview, setShowCreateReview] = useState(false);
  const [newReview, setNewReview] = useState({
    authorName: "",
    rating: 5 as 1 | 2 | 3 | 4 | 5,
    source: "Verified Buyer",
    productId: initialProducts[0]?.id ?? "",
    comment: "",
  });

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    readonly type: "success" | "error";
    readonly text: string;
  } | null>(null);

  const publishedCount = productList.filter(
    (p) => p.status === "published"
  ).length;
  const totalRevenueCents = orderList
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.pricing.totalCents, 0);

  async function handleSignOut() {
    setBusyKey("sign-out");
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      router.replace("/admin/login");
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleQuickUpload(
    event: ChangeEvent<HTMLInputElement>,
    folder: "products" | "lifestyle" | "videos",
    busyId: string,
    onUrl: (url: string) => void
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusyKey(busyId);
    setNotice(null);
    try {
      const url = await uploadMedia(file, folder);
      onUrl(url);
      setNotice({ type: "success", text: `Uploaded ${file.name} -> ${url}` });
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  // ---- PRODUCTS ----
  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const priceCents = parseUsdToCents(newProduct.priceUsd);
    const trimmedDiscount = newProduct.discountPercent.trim();
    const discountPercent = trimmedDiscount
      ? Number.parseInt(trimmedDiscount, 10)
      : null;

    setBusyKey("create-product");
    setNotice(null);

    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProduct.name,
          creatorName: newProduct.creatorName,
          material: newProduct.material,
          category: newProduct.category,
          shoeType: newProduct.shoeType,
          priceCents,
          discountPercent,
          imageUrl: newProduct.imageUrl,
          status: newProduct.status,
        }),
      });

      const data = (await response.json()) as {
        product?: Product;
        error?: string;
      };

      if (!response.ok || !data.product) {
        setNotice({
          type: "error",
          text: data.error ?? "Failed to create product.",
        });
        return;
      }

      const created = data.product;
      setProductList((prev) => [created, ...prev]);
      setNewProduct(INITIAL_NEW_PRODUCT);
      setShowCreateProduct(false);
      setNotice({
        type: "success",
        text: `Added "${created.name}". Click "Edit Studio" to upload multi-angle photos or spotlight video.`,
      });
    } catch {
      setNotice({ type: "error", text: "Network error while creating product." });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleQuickPatchProduct(
    productId: string,
    patch: Record<string, unknown>,
    successLabel: string
  ) {
    setBusyKey(productId);
    setNotice(null);

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(productId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }
      );

      const data = (await response.json()) as {
        product?: Product;
        error?: string;
      };

      if (!response.ok || !data.product) {
        setNotice({
          type: "error",
          text: data.error ?? "Failed to update product.",
        });
        return;
      }

      const updated = data.product;
      setProductList((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setNotice({ type: "success", text: successLabel });
    } catch {
      setNotice({ type: "error", text: "Network error while updating product." });
    } finally {
      setBusyKey(null);
    }
  }

  // ---- SHORTS ----
  async function handleCreateShort(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyKey("create-short");
    setNotice(null);

    try {
      const res = await fetch("/api/admin/shorts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newShort,
          videoUrl: newShort.videoUrl.trim() || null,
          sortOrder: shortList.length,
        }),
      });
      const data = (await res.json()) as { short?: ShortReel; error?: string };

      if (!res.ok || !data.short) {
        setNotice({
          type: "error",
          text: data.error ?? "Failed to create short.",
        });
        return;
      }

      setShortList((prev) => [...prev, data.short as ShortReel]);
      setNewShort((prev) => ({ ...prev, title: "", videoUrl: "" }));
      setShowCreateShort(false);
      setNotice({ type: "success", text: `Added short "${data.short.title}".` });
    } catch {
      setNotice({ type: "error", text: "Network error while creating short." });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteShort(shortId: string, title: string) {
    if (!window.confirm(`Delete short "${title}"?`)) return;
    setBusyKey(shortId);
    setNotice(null);

    try {
      const res = await fetch(
        `/api/admin/shorts/${encodeURIComponent(shortId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        setNotice({ type: "error", text: "Failed to delete short." });
        return;
      }
      setShortList((prev) => prev.filter((item) => item.id !== shortId));
      setNotice({ type: "success", text: `Deleted short "${title}".` });
    } catch {
      setNotice({ type: "error", text: "Network error while deleting short." });
    } finally {
      setBusyKey(null);
    }
  }

  // ---- REVIEWS ----
  async function handleCreateReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyKey("create-review");
    setNotice(null);

    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newReview),
      });
      const data = (await res.json()) as {
        review?: CustomerReview;
        error?: string;
      };

      if (!res.ok || !data.review) {
        setNotice({
          type: "error",
          text: data.error ?? "Failed to create review.",
        });
        return;
      }

      setReviewList((prev) => [data.review as CustomerReview, ...prev]);
      setNewReview((prev) => ({ ...prev, authorName: "", comment: "" }));
      setShowCreateReview(false);
      setNotice({
        type: "success",
        text: `Added review by ${data.review.authorName}.`,
      });
    } catch {
      setNotice({ type: "error", text: "Network error while creating review." });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteReview(reviewId: string, authorName: string) {
    if (!window.confirm(`Delete review by ${authorName}?`)) return;
    setBusyKey(reviewId);
    setNotice(null);

    try {
      const res = await fetch(
        `/api/admin/reviews/${encodeURIComponent(reviewId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        setNotice({ type: "error", text: "Failed to delete review." });
        return;
      }
      setReviewList((prev) => prev.filter((item) => item.id !== reviewId));
      setNotice({ type: "success", text: `Deleted review by ${authorName}.` });
    } catch {
      setNotice({
        type: "error",
        text: "Network error while deleting review.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  // ---- ORDERS ----
  async function handleUpdateOrderStatus(
    orderCode: string,
    nextStatus: OrderStatus
  ) {
    setBusyKey(orderCode);
    setNotice(null);

    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderCode)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      const data = (await response.json()) as {
        order?: OrderRecord;
        error?: string;
      };

      if (!response.ok || !data.order) {
        setNotice({
          type: "error",
          text: data.error ?? "Failed to update order status.",
        });
        return;
      }

      const updated = data.order;
      setOrderList((prev) =>
        prev.map((item) =>
          item.orderCode === updated.orderCode ? updated : item
        )
      );
      setNotice({
        type: "success",
        text: `Order ${updated.orderCode} updated to "${updated.status}".`,
      });
    } catch {
      setNotice({
        type: "error",
        text: "Network error while updating order status.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* Top Bar Admin */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="site-container flex items-center justify-between gap-4 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-subtle px-3.5 py-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-ink transition-colors hover:border-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Storefront</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Image
              src="/images/hero/Icon.png"
              alt="JejakLab icon"
              width={28}
              height={56}
              className="h-8 w-auto object-contain dark:invert"
            />
            <span className="text-xs font-extrabold tracking-[0.2em] uppercase text-ink">
              JEJAKLAB · CMS STUDIO
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] font-medium text-ink-muted md:inline">
              {adminEmail}
            </span>
            <Link
              href="/orders"
              className="hidden rounded-full border border-line bg-surface-subtle px-3.5 py-1.5 text-[11px] font-bold tracking-[0.12em] uppercase text-ink transition-colors hover:border-accent hover:text-accent sm:inline-flex"
            >
              Track Orders
            </Link>
            <button
              type="button"
              disabled={busyKey === "sign-out"}
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-subtle px-3.5 py-1.5 text-[11px] font-bold tracking-[0.12em] uppercase text-ink transition-colors hover:border-red-500 hover:text-red-500 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="site-container py-10">
        {/* Hero KPI Obsidian Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#07070b] p-6 text-white shadow-[0_20px_44px_rgba(0,0,0,0.4)] sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -left-20 h-72 w-80 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(216,180,254,0.48)_0%,rgba(147,51,234,0.28)_38%,rgba(88,28,135,0.1)_65%,transparent_80%)] blur-2xl"
          />

          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-white/85">
                Full CMS · SQLite Control
              </span>
              <h1 className="mt-3 text-3xl font-black tracking-[0.12em] uppercase text-white sm:text-4xl">
                Store &amp; Media Studio
              </h1>
              <p className="mt-1.5 text-xs text-white/60">
                Full CRUD for footwear products, multi-angle photos, spotlight
                videos, shorts reels, reviews, and live customer orders.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-white/50">
                  Published
                </p>
                <p className="mt-1 text-xl font-extrabold text-white">
                  {publishedCount}
                  <span className="text-xs font-normal text-white/45">
                    /{productList.length}
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-white/50">
                  Shorts
                </p>
                <p className="mt-1 text-xl font-extrabold text-white">
                  {shortList.length}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-white/50">
                  Reviews
                </p>
                <p className="mt-1 text-xl font-extrabold text-white">
                  {reviewList.length}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-white/50">
                  Revenue
                </p>
                <p className="mt-1 text-xl font-extrabold text-purple-300">
                  {formatUsdFromCents(totalRevenueCents)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Notifikasi */}
        {notice && (
          <div
            role="status"
            className={`mt-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold ${
              notice.type === "success"
                ? "border-accent/35 bg-accent/10 text-accent"
                : "border-red-500/35 bg-red-500/10 text-red-500"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {notice.type === "success" ? (
                <Check className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notice"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* 4-Tab Switcher + Primary Add Action */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap rounded-xl border border-line bg-surface-subtle p-1">
            {(
              [
                { id: "products", label: `Products (${productList.length})` },
                { id: "shorts", label: `Shorts (${shortList.length})` },
                { id: "reviews", label: `Reviews (${reviewList.length})` },
                { id: "orders", label: `Orders (${orderList.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-4 py-2 text-xs font-bold tracking-[0.12em] uppercase transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-accent text-accent-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "products" && (
            <button
              type="button"
              onClick={() => setShowCreateProduct((p) => !p)}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold tracking-[0.14em] uppercase text-accent-ink hover:bg-accent-hover cursor-pointer"
            >
              {showCreateProduct ? (
                <X className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>{showCreateProduct ? "Close" : "Add Product"}</span>
            </button>
          )}

          {activeTab === "shorts" && (
            <button
              type="button"
              onClick={() => setShowCreateShort((p) => !p)}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold tracking-[0.14em] uppercase text-accent-ink hover:bg-accent-hover cursor-pointer"
            >
              {showCreateShort ? (
                <X className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>{showCreateShort ? "Close" : "Add Short Video"}</span>
            </button>
          )}

          {activeTab === "reviews" && (
            <button
              type="button"
              onClick={() => setShowCreateReview((p) => !p)}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold tracking-[0.14em] uppercase text-accent-ink hover:bg-accent-hover cursor-pointer"
            >
              {showCreateReview ? (
                <X className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>{showCreateReview ? "Close" : "Add Review"}</span>
            </button>
          )}
        </div>

        {/* ================================================================ */}
        {/* TAB 1: PRODUCTS & MEDIA STUDIO                                   */}
        {/* ================================================================ */}
        {activeTab === "products" && (
          <div className="mt-6 space-y-6">
            {showCreateProduct && (
              <form
                onSubmit={handleCreateProduct}
                className="rounded-2xl border border-accent/40 bg-surface-subtle p-6"
              >
                <h2 className="text-xs font-bold tracking-[0.16em] uppercase text-accent">
                  Add New Footwear Product
                </h2>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Product Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newProduct.name}
                      onChange={(e) =>
                        setNewProduct((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Aero Stride V3"
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Brand / Studio
                    </label>
                    <input
                      type="text"
                      required
                      value={newProduct.creatorName}
                      onChange={(e) =>
                        setNewProduct((p) => ({
                          ...p,
                          creatorName: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Category
                    </label>
                    <select
                      value={newProduct.category}
                      onChange={(e) =>
                        setNewProduct((p) => ({
                          ...p,
                          category: e.target.value as ProductCategory,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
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
                      value={newProduct.shoeType}
                      onChange={(e) =>
                        setNewProduct((p) => ({
                          ...p,
                          shoeType: e.target.value as ShoeType,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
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
                      Price (USD)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={newProduct.priceUsd}
                      onChange={(e) =>
                        setNewProduct((p) => ({
                          ...p,
                          priceUsd: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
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
                      value={newProduct.discountPercent}
                      onChange={(e) =>
                        setNewProduct((p) => ({
                          ...p,
                          discountPercent: e.target.value,
                        }))
                      }
                      placeholder="10"
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Material
                    </label>
                    <input
                      type="text"
                      required
                      value={newProduct.material}
                      onChange={(e) =>
                        setNewProduct((p) => ({
                          ...p,
                          material: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-bold uppercase text-ink-muted">
                        Main Image
                      </label>
                      <label className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-accent hover:underline cursor-pointer">
                        <Upload className="h-3 w-3" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) =>
                            handleQuickUpload(
                              e,
                              "products",
                              "upload-new-prod",
                              (url) =>
                                setNewProduct((p) => ({ ...p, imageUrl: url }))
                            )
                          }
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      required
                      value={newProduct.imageUrl}
                      onChange={(e) =>
                        setNewProduct((p) => ({
                          ...p,
                          imageUrl: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="mt-5 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateProduct(false)}
                    className="rounded-lg border border-line bg-surface px-4 py-2 text-xs font-bold uppercase text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyKey === "create-product"}
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-xs font-bold tracking-[0.14em] uppercase text-accent-ink hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
                  >
                    {busyKey === "create-product" && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>Save Product</span>
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-hidden rounded-2xl border border-line bg-surface-subtle">
              <ul className="divide-y divide-line">
                {productList.map((product) => {
                  const isBusy = busyKey === product.id;
                  const effectiveCents = getEffectivePriceCents(
                    product.priceCents,
                    product.discountPercent
                  );
                  const angleCount = product.gallery?.length ?? 0;

                  return (
                    <li key={product.id} className="p-4 sm:p-5">
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                        <div className="flex items-center gap-4">
                          <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl border border-line bg-surface p-1.5">
                            <Image
                              src={product.imageUrl}
                              alt={product.name}
                              width={80}
                              height={52}
                              className="h-full w-full object-contain"
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold text-ink">
                                {product.name}
                              </p>
                              <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase text-ink-muted">
                                {product.category} · {product.shoeType}
                              </span>
                              <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                                Demand {product.demandScore}
                              </span>
                            </div>

                            {/* Indikator Media Tersedia */}
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-ink-muted">
                              <span className="inline-flex items-center gap-1">
                                <ImageIcon className="h-3 w-3 text-accent" />
                                <span>{angleCount} angles</span>
                              </span>
                              {product.lifestyleImageUrl && (
                                <span className="rounded bg-surface px-1.5 py-0.5 text-ink">
                                  On-Foot
                                </span>
                              )}
                              {product.spotlightVideoUrl && (
                                <span className="inline-flex items-center gap-1 rounded bg-accent/15 px-1.5 py-0.5 text-accent">
                                  <Film className="h-3 w-3" />
                                  <span>Spotlight Video</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="mr-2 text-right">
                            <p className="text-sm font-extrabold text-ink">
                              {formatUsdFromCents(effectiveCents)}
                            </p>
                            {product.discountPercent ? (
                              <p className="text-[10px] font-semibold text-accent">
                                -{product.discountPercent}% off{" "}
                                {formatUsdFromCents(product.priceCents)}
                              </p>
                            ) : null}
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickPatchProduct(
                                product.id,
                                {
                                  status:
                                    product.status === "published"
                                      ? "draft"
                                      : "published",
                                },
                                `${product.name} set to ${product.status === "published" ? "draft" : "published"}.`
                              )
                            }
                            className={`rounded-lg border px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] uppercase transition-colors cursor-pointer ${
                              product.status === "published"
                                ? "border-accent/40 bg-accent/15 text-accent"
                                : "border-line bg-surface text-ink-muted hover:text-ink"
                            }`}
                          >
                            {product.status}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickPatchProduct(
                                product.id,
                                { soldOut: !product.soldOut },
                                `${product.name} marked ${!product.soldOut ? "Sold Out" : "In Stock"}.`
                              )
                            }
                            className={`rounded-lg border px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] uppercase transition-colors cursor-pointer ${
                              product.soldOut
                                ? "border-red-500/40 bg-red-500/10 text-red-500"
                                : "border-line bg-surface text-ink hover:border-ink"
                            }`}
                          >
                            {product.soldOut ? "Sold Out" : "In Stock"}
                          </button>

                          <button
                            type="button"
                            onClick={() => setStudioProduct(product)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-cta px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] uppercase text-cta-ink transition-colors hover:bg-cta-hover cursor-pointer"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            <span>Edit Studio</span>
                          </button>

                          {product.status === "published" && (
                            <Link
                              href={`/products/${product.slug}`}
                              aria-label={`View ${product.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-ink hover:text-ink"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: JEJAK SHORTS (VIDEO REELS 9:16)                           */}
        {/* ================================================================ */}
        {activeTab === "shorts" && (
          <div className="mt-6 space-y-6">
            {showCreateShort && (
              <form
                onSubmit={handleCreateShort}
                className="rounded-2xl border border-accent/40 bg-surface-subtle p-6"
              >
                <h2 className="text-xs font-bold tracking-[0.16em] uppercase text-accent">
                  Add Jejak Short Video Reel (9:16)
                </h2>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Short Title
                    </label>
                    <input
                      type="text"
                      required
                      value={newShort.title}
                      onChange={(e) =>
                        setNewShort((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="Lattice Runner — Street Run"
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Creator / Brand Label
                    </label>
                    <input
                      type="text"
                      required
                      value={newShort.creatorName}
                      onChange={(e) =>
                        setNewShort((p) => ({
                          ...p,
                          creatorName: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Linked Product
                    </label>
                    <select
                      value={newShort.productId}
                      onChange={(e) =>
                        setNewShort((p) => ({
                          ...p,
                          productId: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    >
                      {productList.map((prod) => (
                        <option key={prod.id} value={prod.id}>
                          {prod.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-bold uppercase text-ink-muted">
                        Poster Image
                      </label>
                      <label className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-accent hover:underline cursor-pointer">
                        <Upload className="h-3 w-3" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) =>
                            handleQuickUpload(
                              e,
                              "lifestyle",
                              "upload-short-poster",
                              (url) =>
                                setNewShort((p) => ({ ...p, posterUrl: url }))
                            )
                          }
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      required
                      value={newShort.posterUrl}
                      onChange={(e) =>
                        setNewShort((p) => ({
                          ...p,
                          posterUrl: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-bold uppercase text-ink-muted">
                        Video MP4 / WEBM
                      </label>
                      <label className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-accent hover:underline cursor-pointer">
                        <Upload className="h-3 w-3" />
                        <span>Upload Video</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="hidden"
                          onChange={(e) =>
                            handleQuickUpload(
                              e,
                              "videos",
                              "upload-short-video",
                              (url) =>
                                setNewShort((p) => ({ ...p, videoUrl: url }))
                            )
                          }
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={newShort.videoUrl}
                      onChange={(e) =>
                        setNewShort((p) => ({ ...p, videoUrl: e.target.value }))
                      }
                      placeholder="/images/videos/lattice-runner.mp4"
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="mt-5 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateShort(false)}
                    className="rounded-lg border border-line bg-surface px-4 py-2 text-xs font-bold uppercase text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyKey === "create-short"}
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-xs font-bold uppercase text-accent-ink hover:bg-accent-hover cursor-pointer"
                  >
                    {busyKey === "create-short" && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>Save Short</span>
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {shortList.map((short) => (
                <div
                  key={short.id}
                  className="overflow-hidden rounded-2xl border border-line bg-surface-subtle"
                >
                  <div className="relative aspect-[9/14] w-full bg-neutral-950">
                    {short.videoUrl ? (
                      <video
                        src={short.videoUrl}
                        poster={short.posterUrl}
                        muted
                        loop
                        playsInline
                        autoPlay
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Image
                        src={short.posterUrl}
                        alt={short.title}
                        fill
                        sizes="300px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink">
                        {short.title}
                      </p>
                      <p className="truncate text-[10px] uppercase text-ink-muted">
                        {short.creatorName} · {short.productId}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyKey === short.id}
                      onClick={() => handleDeleteShort(short.id, short.title)}
                      aria-label={`Delete ${short.title}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-red-500 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: CUSTOMER REVIEWS                                          */}
        {/* ================================================================ */}
        {activeTab === "reviews" && (
          <div className="mt-6 space-y-6">
            {showCreateReview && (
              <form
                onSubmit={handleCreateReview}
                className="rounded-2xl border border-accent/40 bg-surface-subtle p-6"
              >
                <h2 className="text-xs font-bold tracking-[0.16em] uppercase text-accent">
                  Add Customer Review
                </h2>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Author Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newReview.authorName}
                      onChange={(e) =>
                        setNewReview((p) => ({
                          ...p,
                          authorName: e.target.value,
                        }))
                      }
                      placeholder="Budi Santoso"
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Rating (1–5)
                    </label>
                    <select
                      value={newReview.rating}
                      onChange={(e) =>
                        setNewReview((p) => ({
                          ...p,
                          rating: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} Stars
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Source
                    </label>
                    <input
                      type="text"
                      value={newReview.source}
                      onChange={(e) =>
                        setNewReview((p) => ({ ...p, source: e.target.value }))
                      }
                      placeholder="via Google / Verified Buyer"
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-bold uppercase text-ink-muted">
                      Comment
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={newReview.comment}
                      onChange={(e) =>
                        setNewReview((p) => ({ ...p, comment: e.target.value }))
                      }
                      placeholder="Super comfortable sneakers for daily wear..."
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="mt-5 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateReview(false)}
                    className="rounded-lg border border-line bg-surface px-4 py-2 text-xs font-bold uppercase text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyKey === "create-review"}
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-xs font-bold uppercase text-accent-ink hover:bg-accent-hover cursor-pointer"
                  >
                    <span>Save Review</span>
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {reviewList.map((review) => (
                <div
                  key={review.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface-subtle p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-ink">
                          {review.authorName}
                        </p>
                        <p className="text-[10px] uppercase text-ink-muted">
                          {review.source}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyKey === review.id}
                        onClick={() =>
                          handleDeleteReview(review.id, review.authorName)
                        }
                        aria-label={`Delete review by ${review.authorName}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-red-500 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-3.5 w-3.5 ${
                            n <= review.rating
                              ? "fill-accent text-accent"
                              : "text-line"
                          }`}
                        />
                      ))}
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 4: CUSTOMER ORDERS                                           */}
        {/* ================================================================ */}
        {activeTab === "orders" && (
          <div className="mt-6">
            {orderList.length === 0 ? (
              <div className="rounded-2xl border border-line bg-surface-subtle px-8 py-14 text-center">
                <p className="text-sm font-bold text-ink">No orders yet</p>
                <p className="mt-1 text-xs text-ink-muted">
                  Orders placed on /checkout will appear here automatically from
                  SQLite.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-line bg-surface-subtle">
                <ul className="divide-y divide-line">
                  {orderList.map((order) => {
                    const isBusy = busyKey === order.orderCode;
                    return (
                      <li key={order.orderCode} className="p-5">
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <Link
                                href={`/orders?code=${encodeURIComponent(order.orderCode)}`}
                                className="inline-flex items-center gap-1.5 text-sm font-black tracking-wider uppercase text-accent hover:underline"
                              >
                                <span>{order.orderCode}</span>
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                              <span className="text-xs text-ink-muted">
                                · {order.customer.fullName} (
                                {order.customer.email})
                              </span>
                            </div>

                            <p className="mt-1 text-xs text-ink-muted">
                              {order.customer.city}, {order.customer.country} ·{" "}
                              {order.items
                                .map((i) => `${i.productName} ×${i.quantity}`)
                                .join(", ")}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <span className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-extrabold text-ink">
                              {formatUsdFromCents(order.pricing.totalCents)}
                            </span>

                            <select
                              aria-label={`Order status for ${order.orderCode}`}
                              disabled={isBusy}
                              value={order.status}
                              onChange={(e) =>
                                handleUpdateOrderStatus(
                                  order.orderCode,
                                  e.target.value as OrderStatus
                                )
                              }
                              className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink outline-none focus:border-accent cursor-pointer"
                            >
                              {ORDER_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Slide-Over Full Media & Merchandising Product Editor Modal */}
      {studioProduct && (
        <ProductStudioModal
          product={studioProduct}
          onClose={() => setStudioProduct(null)}
          onSaved={(updated) => {
            setProductList((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            );
            setStudioProduct(null);
            setNotice({
              type: "success",
              text: `Saved full studio profile & media for "${updated.name}".`,
            });
          }}
          onDeleted={(deletedId) => {
            setProductList((prev) =>
              prev.filter((item) => item.id !== deletedId)
            );
            setStudioProduct(null);
            setNotice({
              type: "success",
              text: "Product removed from SQLite catalog.",
            });
          }}
          onError={(msg) => setNotice({ type: "error", text: msg })}
        />
      )}
    </div>
  );
}
