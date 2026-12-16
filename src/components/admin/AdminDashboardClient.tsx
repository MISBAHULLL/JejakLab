"use client";

import {
  AlertCircle,
  ArrowLeft,
  Check,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { ThemeToggle } from "@/components/storefront/ThemeToggle";
import { getEffectivePriceCents } from "@/domain/catalog/catalogService";
import { formatUsdFromCents } from "@/domain/catalog/format";
import type {
  Product,
  ProductCategory,
  ProductStatus,
  ShoeType,
} from "@/domain/catalog/types";
import type { OrderRecord, OrderStatus } from "@/domain/checkout/checkoutService";

interface AdminDashboardClientProps {
  readonly initialProducts: readonly Product[];
  readonly initialOrders: readonly OrderRecord[];
}

type AdminTab = "products" | "orders";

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

interface EditProductFormState {
  name: string;
  priceUsd: string;
  discountPercent: string;
  material: string;
  imageUrl: string;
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

export function AdminDashboardClient({
  initialProducts,
  initialOrders,
}: AdminDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("products");
  const [productList, setProductList] = useState<readonly Product[]>(
    initialProducts
  );
  const [orderList, setOrderList] =
    useState<readonly OrderRecord[]>(initialOrders);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newForm, setNewForm] =
    useState<NewProductFormState>(INITIAL_NEW_PRODUCT);
  const [isCreating, setIsCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditProductFormState | null>(null);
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

  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const priceCents = parseUsdToCents(newForm.priceUsd);
    const trimmedDiscount = newForm.discountPercent.trim();
    const discountPercent = trimmedDiscount
      ? Number.parseInt(trimmedDiscount, 10)
      : null;

    setIsCreating(true);
    setNotice(null);

    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newForm.name,
          creatorName: newForm.creatorName,
          material: newForm.material,
          category: newForm.category,
          shoeType: newForm.shoeType,
          priceCents,
          discountPercent,
          imageUrl: newForm.imageUrl,
          status: newForm.status,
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

      setProductList((prev) => [data.product as Product, ...prev]);
      setNewForm(INITIAL_NEW_PRODUCT);
      setShowCreateForm(false);
      setNotice({
        type: "success",
        text: `Added "${data.product.name}" to SQLite catalog.`,
      });
    } catch {
      setNotice({ type: "error", text: "Network error while creating product." });
    } finally {
      setIsCreating(false);
    }
  }

  async function handlePatchProduct(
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
      setEditingId(null);
      setEditForm(null);
      setNotice({ type: "success", text: successLabel });
    } catch {
      setNotice({ type: "error", text: "Network error while updating product." });
    } finally {
      setBusyKey(null);
    }
  }

  function startEditing(product: Product) {
    setEditingId(product.id);
    setEditForm({
      name: product.name,
      priceUsd: (product.priceCents / 100).toFixed(2).replace(/\.00$/, ""),
      discountPercent: product.discountPercent
        ? String(product.discountPercent)
        : "",
      material: product.material,
      imageUrl: product.imageUrl,
    });
  }

  async function handleSaveEdit(product: Product) {
    if (!editForm) return;
    const priceCents = parseUsdToCents(editForm.priceUsd);
    const trimmedDiscount = editForm.discountPercent.trim();
    const discountPercent = trimmedDiscount
      ? Number.parseInt(trimmedDiscount, 10)
      : null;

    await handlePatchProduct(
      product.id,
      {
        name: editForm.name,
        priceCents,
        discountPercent,
        material: editForm.material,
        imageUrl: editForm.imageUrl,
      },
      `Saved changes for "${editForm.name.trim() || product.name}".`
    );
  }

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
              JEJAKLAB · ADMIN
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/orders"
              className="hidden rounded-full border border-line bg-surface-subtle px-3.5 py-1.5 text-[11px] font-bold tracking-[0.12em] uppercase text-ink transition-colors hover:border-accent hover:text-accent sm:inline-flex"
            >
              Track Orders
            </Link>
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
                SQLite Studio Control
              </span>
              <h1 className="mt-3 text-3xl font-black tracking-[0.14em] uppercase text-white sm:text-4xl">
                Catalog &amp; Orders
              </h1>
              <p className="mt-1.5 text-xs text-white/60">
                Manage real footwear products, pricing, stock availability, and
                live order fulfillment directly in your database.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4">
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
                  Orders
                </p>
                <p className="mt-1 text-xl font-extrabold text-white">
                  {orderList.length}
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

        {/* Notifikasi Status Operasi */}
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

        {/* Tab Switcher + Tombol Add Product */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-xl border border-line bg-surface-subtle p-1">
            <button
              type="button"
              onClick={() => setActiveTab("products")}
              className={`rounded-lg px-4 py-2 text-xs font-bold tracking-[0.12em] uppercase transition-colors cursor-pointer ${
                activeTab === "products"
                  ? "bg-accent text-accent-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Catalog Products ({productList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`rounded-lg px-4 py-2 text-xs font-bold tracking-[0.12em] uppercase transition-colors cursor-pointer ${
                activeTab === "orders"
                  ? "bg-accent text-accent-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Customer Orders ({orderList.length})
            </button>
          </div>

          {activeTab === "products" && (
            <button
              type="button"
              onClick={() => setShowCreateForm((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold tracking-[0.14em] uppercase text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
            >
              {showCreateForm ? (
                <>
                  <X className="h-4 w-4" />
                  <span>Close Form</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Add Product</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* TAB 1: CATALOG PRODUCTS */}
        {activeTab === "products" ? (
          <div className="mt-6 space-y-6">
            {/* Form Tambah Produk Baru */}
            {showCreateForm && (
              <form
                onSubmit={handleCreateProduct}
                className="rounded-2xl border border-accent/40 bg-surface-subtle p-6"
              >
                <h2 className="text-xs font-bold tracking-[0.16em] uppercase text-accent">
                  Add New Footwear Product
                </h2>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="block text-[10px] font-bold tracking-[0.14em] uppercase text-ink-muted">
                      Product Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newForm.name}
                      onChange={(e) =>
                        setNewForm((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Aero Stride V3"
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold tracking-[0.14em] uppercase text-ink-muted">
                      Brand / Studio
                    </label>
                    <input
                      type="text"
                      required
                      value={newForm.creatorName}
                      onChange={(e) =>
                        setNewForm((p) => ({
                          ...p,
                          creatorName: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold tracking-[0.14em] uppercase text-ink-muted">
                      Category
                    </label>
                    <select
                      value={newForm.category}
                      onChange={(e) =>
                        setNewForm((p) => ({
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
                    <label className="block text-[10px] font-bold tracking-[0.14em] uppercase text-ink-muted">
                      Silhouette
                    </label>
                    <select
                      value={newForm.shoeType}
                      onChange={(e) =>
                        setNewForm((p) => ({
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
                    <label className="block text-[10px] font-bold tracking-[0.14em] uppercase text-ink-muted">
                      Price (USD)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={newForm.priceUsd}
                      onChange={(e) =>
                        setNewForm((p) => ({ ...p, priceUsd: e.target.value }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold tracking-[0.14em] uppercase text-ink-muted">
                      Discount % (Optional)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="90"
                      value={newForm.discountPercent}
                      onChange={(e) =>
                        setNewForm((p) => ({
                          ...p,
                          discountPercent: e.target.value,
                        }))
                      }
                      placeholder="e.g. 10"
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold tracking-[0.14em] uppercase text-ink-muted">
                      Material
                    </label>
                    <input
                      type="text"
                      required
                      value={newForm.material}
                      onChange={(e) =>
                        setNewForm((p) => ({ ...p, material: e.target.value }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold tracking-[0.14em] uppercase text-ink-muted">
                      Image Path (public/images/...)
                    </label>
                    <input
                      type="text"
                      required
                      value={newForm.imageUrl}
                      onChange={(e) =>
                        setNewForm((p) => ({ ...p, imageUrl: e.target.value }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="rounded-lg border border-line bg-surface px-4 py-2 text-xs font-bold uppercase text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-xs font-bold tracking-[0.14em] uppercase text-accent-ink hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
                  >
                    {isCreating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Save Product</span>
                  </button>
                </div>
              </form>
            )}

            {/* Daftar Produk dari SQLite */}
            <div className="overflow-hidden rounded-2xl border border-line bg-surface-subtle">
              <ul className="divide-y divide-line">
                {productList.map((product) => {
                  const isEditing = editingId === product.id && editForm !== null;
                  const isBusy = busyKey === product.id;
                  const effectiveCents = getEffectivePriceCents(
                    product.priceCents,
                    product.discountPercent
                  );

                  return (
                    <li key={product.id} className="p-4 sm:p-5">
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                        {/* Info Produk */}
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
                            </div>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              {product.creatorName} · {product.material}
                            </p>
                          </div>
                        </div>

                        {/* Harga & Kontrol Cepat */}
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

                          {/* Toggle Status Published / Draft */}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handlePatchProduct(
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

                          {/* Toggle Stok In Stock / Sold Out */}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handlePatchProduct(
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

                          {/* Tombol Edit Inline */}
                          <button
                            type="button"
                            onClick={() =>
                              isEditing
                                ? setEditingId(null)
                                : startEditing(product)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] uppercase text-ink transition-colors hover:border-accent hover:text-accent cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>{isEditing ? "Close" : "Edit"}</span>
                          </button>

                          {product.status === "published" && (
                            <Link
                              href={`/products/${product.slug}`}
                              aria-label={`View ${product.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted transition-colors hover:border-ink hover:text-ink"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          )}
                        </div>
                      </div>

                      {/* Panel Edit Inline untuk Ganti Produk Prototipe ke Asli */}
                      {isEditing && editForm && (
                        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-5">
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-ink-muted">
                              Name
                            </label>
                            <input
                              type="text"
                              value={editForm.name}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  name: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase text-ink-muted">
                              Price (USD)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={editForm.priceUsd}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  priceUsd: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase text-ink-muted">
                              Discount %
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="90"
                              value={editForm.discountPercent}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  discountPercent: e.target.value,
                                })
                              }
                              placeholder="None"
                              className="mt-1 w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase text-ink-muted">
                              Image Path
                            </label>
                            <input
                              type="text"
                              value={editForm.imageUrl}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  imageUrl: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                            />
                          </div>

                          <div className="flex items-end gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleSaveEdit(product)}
                              className="flex-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-bold uppercase text-accent-ink hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
                            >
                              {isBusy ? "Saving..." : "Save"}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        ) : (
          /* TAB 2: CUSTOMER ORDERS */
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
    </div>
  );
}
