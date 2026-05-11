import type { Product } from '@/types';

/** List or detail payload from API */
export function mapApiProductToCard(p: Record<string, unknown>): Product {
  const id = (p._id ?? p.id) as string;
  const images = (p.images as string[] | undefined) || [];
  const image = (p.image as string | undefined) || images[0] || '';
  const reviewCount =
    (typeof p.numReviews === 'number' ? p.numReviews : undefined) ??
    (typeof p.reviewCount === 'number' ? p.reviewCount : undefined) ??
    (Array.isArray(p.reviews) ? p.reviews.length : 0);

  return {
    id,
    name: String(p.name ?? ''),
    description: (p.description as string) || '',
    price: Number(p.finalPrice ?? p.price ?? 0),
    originalPrice: Number(p.basePrice ?? p.price ?? 0),
    category: String(p.category ?? ''),
    stock: Number(p.stock ?? 0),
    image,
    images,
    rating: Number(p.rating ?? 0),
    reviewCount,
    isNew: Boolean(p.isNew),
    tags: (p.subCategories as string[]) || [],
    specifications: (p.specifications as Record<string, string>) || {},
  };
}

export type PaginatedProducts = {
  items: Record<string, unknown>[];
  total: number;
  page: number;
  pages: number;
  limit: number;
};

export type CategorySummary = {
  name: string;
  slug?: string;
  count: number;
};
