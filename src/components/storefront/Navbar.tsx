"use client";

import { Menu, Search, ShoppingBag } from "lucide-react";
import Image from "next/image";
import type { ProductCategory } from "@/domain/catalog/types";
import { ThemeToggle } from "./ThemeToggle";

const CATEGORY_TABS: readonly { label: string; value: ProductCategory }[] = [
  { label: "Men", value: "men" },
  { label: "Women", value: "women" },
  { label: "Kids", value: "kids" },
];

interface NavbarProps {
  readonly activeCategory: ProductCategory;
  readonly onCategoryChange: (category: ProductCategory) => void;
  readonly search: string;
  readonly onSearchChange: (value: string) => void;
  readonly cartCount: number;
  readonly cartReady?: boolean;
  readonly onOpenCart: () => void;
  readonly onOpenMenu: () => void;
}

export function Navbar({
  activeCategory,
  onCategoryChange,
  search,
  onSearchChange,
  cartCount,
  cartReady = true,
  onOpenCart,
  onOpenMenu,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="site-container flex flex-wrap items-center justify-between gap-4 py-4">
        {/* Menu Trigger + Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open catalog menu"
            className="inline-flex items-center justify-center bg-transparent p-1.5 text-ink transition-transform duration-200 hover:scale-110 active:scale-95 cursor-pointer"
          >
            <Menu className="h-6 w-6 stroke-[1.85]" />
          </button>

          <Image
            src="/images/hero/Icon.png"
            alt="JejakLab icon"
            width={40}
            height={80}
            className="h-10 w-auto object-contain dark:invert"
            preload
          />
          <span className="text-base font-extrabold tracking-[0.22em] uppercase text-ink">
            JEJAKLAB.
          </span>
        </div>

        {/* Category Tabs (Men / Women / Kids) */}
        <nav aria-label="Catalog categories" className="flex items-center gap-7">
          {CATEGORY_TABS.map((tab) => {
            const isActive = tab.value === activeCategory;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => onCategoryChange(tab.value)}
                className={`relative pb-1 text-sm font-medium transition-colors cursor-pointer ${
                  isActive ? "text-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-ink" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Search + Theme + Cart */}
        <div className="flex items-center gap-4">
          <label className="relative flex items-center">
            <span className="sr-only">Search shoes or creator</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search here"
              className="w-44 rounded-full border border-line bg-surface-subtle py-1.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none sm:w-56"
            />
          </label>

          <ThemeToggle />

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag (${cartCount} items)`}
            className="relative inline-flex items-center justify-center p-1.5 text-ink transition-transform duration-200 hover:scale-110 active:scale-95 cursor-pointer"
          >
            <ShoppingBag className="h-6 w-6 stroke-[1.85]" />
            {cartReady && cartCount > 0 && (
              <span className="absolute -top-0.5 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-ink">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
