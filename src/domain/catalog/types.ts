export type ProductCategory = "men" | "women" | "kids";

export type ShoeType = "sneakers" | "mules" | "boots" | "slides" | "barefoot";

export type CollectionTag =
  | "new-in"
  | "in-high-demand"
  | "fresh-picks"
  | "fit-for-everyday";

export type ProductStatus = "draft" | "published" | "archived";

export type CardTone = "rose" | "amber" | "blue" | "peach";

export type CreatorTrend = "up" | "down" | "same";

export interface ProductColorway {
  readonly name: string;
  readonly hex: string;
  readonly imageUrl?: string;
  readonly previewFilter?: string;
}

export interface ProductGalleryAngle {
  readonly label: string;
  readonly imageUrl: string;
}

export interface Creator {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly badgeText: string;
  readonly rank: number;
  readonly trend: CreatorTrend;
  readonly designCount: number;
  readonly bannerImageUrl?: string;
}

export interface Product {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly creatorId: string;
  readonly creatorName: string;
  readonly material: string;
  readonly category: ProductCategory;
  readonly shoeType: ShoeType;
  readonly collections: readonly CollectionTag[];
  readonly priceCents: number;
  readonly discountPercent?: number;
  readonly soldOut: boolean;
  readonly demandScore: number;
  readonly colorways: readonly ProductColorway[];
  readonly sizes: readonly string[];
  readonly cardTone: CardTone;
  readonly imageUrl: string;
  readonly gallery?: readonly ProductGalleryAngle[];
  readonly lifestyleImageUrl?: string;
  readonly spotlightVideoUrl?: string;
  readonly modelUrl?: string;
  readonly tagline?: string;
  readonly featured: boolean;
  readonly releasedAt: string;
  readonly status: ProductStatus;
}

export interface CustomerReview {
  readonly id: string;
  readonly authorName: string;
  readonly rating: 1 | 2 | 3 | 4 | 5;
  readonly comment: string;
  readonly source: string;
  readonly productId?: string;
}

export interface ShortReel {
  readonly id: string;
  readonly productId: string;
  readonly title: string;
  readonly creatorName: string;
  readonly posterUrl: string;
  readonly videoUrl?: string;
}

export interface CatalogQuery {
  readonly category?: ProductCategory;
  readonly shoeType?: ShoeType;
  readonly collection?: CollectionTag;
  readonly maxPriceCents?: number;
  readonly search?: string;
}
