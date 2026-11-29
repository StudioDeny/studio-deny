import { supabase } from "./supabase";
import type { GalleryItem } from "@/types/database";
import { singleItemVariant } from "./singleItem";
import { sizeOrderFor, sortSizes } from "./sizes";
import { fetchAllRows } from "@/lib/fetchAll";

// images: optional photos for this colour (product form → colour card). The
// product page shows them when the colour is picked; none = main photos.
export type Color = { name: string; hex: string; images?: string[] };
export type { GalleryItem };

export type Product = {
  slug: string;
  name: string;
  category: string;
  categoryId?: string;
  createdAt?: string;
  brand?: string;
  price: number;
  compareAt?: number;
  image: string;
  imageType?: "image" | "video";
  hoverImage: string;
  hoverImageType?: "image" | "video";
  gallery?: GalleryItem[];
  badge?: "NEW DROP" | "LAST PIECE" | "SALE" | "SOLD OUT";
  tag?: string;
  sizes: string[];
  colors: Color[];
  description: string;
  material: string;
  materialCare?: string;
  stock: number;
  is_active?: boolean;
  is_featured?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isOnSale?: boolean;
  storeExclusive?: boolean;
};

type DBProduct = {
  slug: string;
  name: string;
  category: string;
  category_id: string | null;
  brand: string | null;
  price: number;
  compare_at: number | null;
  image: string;
  image_type: "image" | "video" | null;
  hover_image: string;
  hover_image_type: "image" | "video" | null;
  gallery: GalleryItem[] | null;
  badge: string | null;
  sizes: string[];
  colors: Color[];
  description: string;
  material: string;
  material_care: string | null;
  stock: number;
  is_active: boolean;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_on_sale: boolean;
  store_exclusive: boolean;
  created_at: string;
  updated_at: string;
};

function fromDB(r: DBProduct): Product {
  return {
    slug: r.slug,
    name: r.name,
    category: r.category,
    categoryId: r.category_id ?? undefined,
    createdAt: r.created_at,
    brand: r.brand ?? undefined,
    price: Number(r.price),
    compareAt: r.compare_at ? Number(r.compare_at) : undefined,
    image: r.image,
    imageType: r.image_type ?? "image",
    hoverImage: r.hover_image,
    hoverImageType: r.hover_image_type ?? "image",
    gallery: (r.gallery as GalleryItem[]) ?? [],
    badge: (r.badge as Product["badge"]) ?? undefined,
    sizes: r.sizes ?? [],
    colors: (r.colors as Color[]) ?? [],
    description: r.description,
    material: r.material,
    materialCare: r.material_care ?? undefined,
    stock: r.stock,
    is_active: r.is_active,
    is_featured: r.is_featured,
    isBestSeller: r.is_best_seller,
    isNewArrival: r.is_new_arrival ?? false,
    isOnSale: r.is_on_sale ?? false,
    storeExclusive: r.store_exclusive,
  };
}

function toDB(p: Product): Omit<DBProduct, "created_at" | "updated_at"> {
  return {
    slug: p.slug,
    name: p.name,
    category: p.category,
    category_id: p.categoryId ?? null,
    brand: p.brand ?? null,
    price: p.price,
    compare_at: p.compareAt ?? null,
    image: p.image,
    image_type: p.imageType ?? "image",
    hover_image: p.hoverImage,
    hover_image_type: p.hoverImageType ?? "image",
    gallery: p.gallery ?? [],
    badge: p.badge ?? null,
    sizes: p.sizes,
    colors: p.colors,
    description: p.description,
    material: p.material,
    material_care: p.materialCare ?? null,
    stock: p.stock,
    is_active: p.is_active ?? true,
    is_featured: p.is_featured ?? false,
    is_best_seller: p.isBestSeller ?? false,
    is_new_arrival: p.isNewArrival ?? false,
    is_on_sale: p.isOnSale ?? false,
    store_exclusive: p.storeExclusive ?? false,
  };
}

export async function listProducts(): Promise<Product[]> {
  const { data, error } = await fetchAllRows((from, to) =>
    supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .eq("store_exclusive", false)
      .order("created_at", { ascending: false })
      .order("slug")
      .range(from, to),
  );
  if (error) {
    console.error("listProducts:", error.message);
    return [];
  }
  return (data as DBProduct[]).map(fromDB);
}

export async function getStoredProduct(slug: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .single();
  if (error || !data) return null;
  return fromDB(data as DBProduct);
}

export async function upsertProduct(p: Product): Promise<void> {
  const { error } = await supabase
    .from("products")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .upsert(toDB(p) as any, { onConflict: "slug" });
  if (error) throw new Error(error.message);
}

// Permanent delete. The database refuses products that were ever billed in
// the store or ordered online, so bill/invoice history is never broken.
export async function deleteProduct(slug: string): Promise<void> {
  const { error } = await supabase.rpc("admin_delete_product" as never, { p_slug: slug } as never);
  if (error) {
    const sold = /PRODUCT_SOLD:(\d+)/.exec(error.message);
    if (sold) throw new Error(`This product has been sold ${sold[1]} time(s), so it can't be deleted — hide it instead (eye icon).`);
    throw new Error(error.message);
  }
}

export async function setProductActive(slug: string, active: boolean): Promise<void> {
  const { error } = await supabase
    .from("products")
    .update({ is_active: active })
    .eq("slug", slug);
  if (error) throw new Error(error.message);
}

// One entry per variant row (colour x size), so a product in two colours has
// each size twice — callers scope to the chosen colour.
export type VariantStock = { size: string; inStock: boolean; variantId?: string; stock: number; color?: string | null };

// Stock-aware size list for a product, sourced from its live variants and
// ordered as set in Admin → Sizes for its category — falls back to the
// product's static size list (all shown as sold out) for products with no
// per-variant stock tracking, same fallback the PDP uses.
export async function getVariantStock(slug: string, fallbackSizes: string[], categoryId?: string): Promise<VariantStock[]> {
  const [{ data, error }, order] = await Promise.all([
    supabase.from("product_variants").select("id, size, color, stock").eq("product_id", slug),
    sizeOrderFor([categoryId]),
  ]);
  const ordered = (opts: VariantStock[]) => sortSizes(opts, (o) => o.size, order);
  if (error) {
    // Can't confirm stock right now - don't sell blind.
    return ordered(fallbackSizes.map((size) => ({ size, inStock: false, stock: 0 })));
  }
  if (!data || data.length === 0) {
    // No per-size stock entered yet (admin shows NEEDS SIZE COUNTS): shown as
    // sold out so no online sale happens without its stock being reduced.
    return ordered(fallbackSizes.map((size) => ({ size, inStock: false, stock: 0 })));
  }
  const rows = data as { id: string; size: string | null; color: string | null; stock: number }[];
  // Single item: one option only, so quick-add picks it straight away.
  const one = singleItemVariant(rows);
  return ordered(
    (one ? [one] : rows)
      .filter((v) => v.size != null)
      .map((v) => ({ size: v.size as string, inStock: v.stock > 0, variantId: v.id, stock: v.stock, color: one ? null : v.color })),
  );
}

export async function listAllAdminProducts(): Promise<Product[]> {
  const { data, error } = await fetchAllRows((from, to) =>
    supabase.from("products").select("*").order("created_at", { ascending: false }).order("slug").range(from, to),
  );
  if (error) {
    console.error("listAllAdminProducts:", error.message);
    return [];
  }
  return (data as DBProduct[]).map(fromDB);
}

// The storefront (PDP, cart) always prefers per-variant stock over the flat
// products.stock column once a product has any variants — nothing keeps
// that flat column in sync, so any admin UI that shows/sorts by "stock"
// needs this same effective value or it silently drifts from reality for
// every variant-tracked product. Returns product_slug -> summed variant
// stock; a product with no entry here has no variants, so callers should
// fall back to product.stock.
export async function getVariantStockTotals(): Promise<Record<string, number>> {
  const { data, error } = await fetchAllRows((from, to) =>
    supabase.from("product_variants").select("product_id, stock").order("id").range(from, to),
  );
  if (error) {
    console.error("getVariantStockTotals:", error.message);
    return {};
  }
  const totals: Record<string, number> = {};
  for (const row of (data as { product_id: string; stock: number }[]) ?? []) {
    totals[row.product_id] = (totals[row.product_id] ?? 0) + row.stock;
  }
  return totals;
}

export function effectiveStock(product: Product, variantTotals: Record<string, number>): number {
  return variantTotals[product.slug] ?? product.stock;
}

const PAIR_KEY = (slug: string) => `pair_with:${slug}`;

export async function getMatchingProductSlugs(slug: string): Promise<string[]> {
  if (!slug) return [];
  const { data, error } = await supabase
    .from("section_headings")
    .select("subtitle_text")
    .eq("key", PAIR_KEY(slug))
    .maybeSingle();
  if (error || !data?.subtitle_text) return [];
  try {
    const parsed = JSON.parse(data.subtitle_text as string);
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string" && s.length > 0) : [];
  } catch {
    return [];
  }
}

export async function setMatchingProductSlugs(slug: string, productName: string, matchingSlugs: string[]): Promise<void> {
  const key = PAIR_KEY(slug);
  const clean = Array.from(new Set(matchingSlugs.filter((s) => s && s !== slug)));
  if (clean.length === 0) {
    const { error } = await supabase.from("section_headings").delete().eq("key", key);
    if (error) throw new Error(error.message);
    return;
  }
  const { error } = await supabase
    .from("section_headings")
    .upsert(
      {
        key,
        label: `Pair With: ${productName}`,
        heading_text: productName.toUpperCase(),
        text_color: null,
        eyebrow_text: null,
        subtitle_text: JSON.stringify(clean),
      },
      { onConflict: "key" }
    );
  if (error) throw new Error(error.message);
}
