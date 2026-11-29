// Catalog: categories & brands — both Supabase-backed, hierarchical only
// for categories.
import { listProducts } from "./productsStore";
import { supabase } from "./supabase";
import { fetchAllRows } from "@/lib/fetchAll";
import { invalidateSectionHeadingsCache } from "./sectionHeadings";

export type Category = { id: string; slug: string; name: string; parentId: string | null };
export type Brand = { id: string; slug: string; name: string };

export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

type DBCategory = { id: string; slug: string; name: string; parent_id: string | null };
const fromDBCategory = (r: DBCategory): Category => ({ id: r.id, slug: r.slug, name: r.name, parentId: r.parent_id });

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id,slug,name,parent_id")
    .eq("is_active", true)
    .order("name");
  if (error) {
    console.error("listCategories:", error.message);
    return [];
  }
  return (data as DBCategory[]).map(fromDBCategory);
}

export async function listTopLevelCategories(): Promise<Category[]> {
  return (await listCategories()).filter((c) => c.parentId === null);
}

export async function listChildCategories(parentSlug: string): Promise<Category[]> {
  const all = await listCategories();
  const parent = all.find((c) => c.slug === parentSlug);
  if (!parent) return [];
  return all.filter((c) => c.parentId === parent.id);
}

export async function findCategoryBySlug(slug: string): Promise<Category | undefined> {
  return (await listCategories()).find((c) => c.slug.toLowerCase() === slug.toLowerCase());
}

export async function upsertCategory(input: { name: string; slug?: string; parentId?: string | null }): Promise<void> {
  const slug = input.slug ?? slugify(input.name);
  const { error } = await supabase
    .from("categories")
    .upsert({ name: input.name, slug, parent_id: input.parentId ?? null, is_active: true }, { onConflict: "slug" });
  if (error) throw new Error(error.message);
}

export async function listCategoryDescriptions(): Promise<Record<string, string>> {
  const { data, error } = await supabase
    .from("section_headings")
    .select("key, subtitle_text")
    .like("key", "collection:%");
  if (error) {
    console.error("listCategoryDescriptions:", error.message);
    return {};
  }
  const map: Record<string, string> = {};
  for (const r of data ?? []) {
    const slug = (r.key as string).replace(/^collection:/, "");
    if (r.subtitle_text) map[slug] = r.subtitle_text as string;
  }
  return map;
}

export async function upsertCategoryDescription(slug: string, name: string, description: string): Promise<void> {
  const key = `collection:${slug}`;
  const trimmed = description.trim();
  const { error } = await supabase
    .from("section_headings")
    .upsert(
      {
        key,
        label: `${name} Collection`,
        heading_text: name.toUpperCase(),
        text_color: null,
        eyebrow_text: null,
        subtitle_text: trimmed || null,
      },
      { onConflict: "key" }
    );
  if (error) throw new Error(error.message);
  invalidateSectionHeadingsCache();
}

// Subcategories go with their parent: a child left under a deleted parent
// can't be reached from the admin list or any storefront menu.
export async function deleteCategory(slug: string): Promise<void> {
  const { data: cat, error: findError } = await supabase.from("categories").select("id").eq("slug", slug).single();
  if (findError || !cat) throw new Error(findError?.message ?? "Category not found");
  const { error } = await supabase
    .from("categories")
    .update({ is_active: false })
    .or(`id.eq.${cat.id},parent_id.eq.${cat.id}`);
  if (error) throw new Error(error.message);
}

export async function productsInCategory(catSlug: string) {
  const cat = await findCategoryBySlug(catSlug);
  if (!cat) return [];
  const children = await listChildCategories(catSlug);
  const ids = [cat.id, ...children.map((c) => c.id)];
  const { data: memberships, error } = await fetchAllRows((from, to) =>
    supabase.from("product_categories").select("product_slug").in("category_id", ids).order("id").range(from, to),
  );
  if (error) {
    console.error("productsInCategory:", error.message);
    return [];
  }
  const slugs = new Set((memberships ?? []).map((m) => m.product_slug as string));
  const all = await listProducts();
  return all.filter((p) => slugs.has(p.slug));
}

// ── Product ↔ category membership (many-to-many) ────────────────────
// products.category_id stays the "primary" category (breadcrumbs,
// badges, size-guide lookup); this table is the full membership list,
// which always includes the primary alongside any extra categories.
export async function listProductCategoryIds(productSlug: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("product_categories")
    .select("category_id")
    .eq("product_slug", productSlug);
  if (error) {
    console.error("listProductCategoryIds:", error.message);
    return [];
  }
  return (data ?? []).map((r) => r.category_id as string);
}

export async function setProductCategories(productSlug: string, categoryIds: string[]): Promise<void> {
  const { error: delError } = await supabase.from("product_categories").delete().eq("product_slug", productSlug);
  if (delError) throw new Error(delError.message);
  const unique = Array.from(new Set(categoryIds));
  if (unique.length === 0) return;
  const { error: insError } = await supabase
    .from("product_categories")
    .insert(unique.map((category_id) => ({ product_slug: productSlug, category_id })));
  if (insError) throw new Error(insError.message);
}

// ── Brands ───────────────────────────────────────────────────────────
export async function listBrands(): Promise<Brand[]> {
  const { data, error } = await supabase
    .from("brands")
    .select("id,slug,name")
    .eq("is_active", true)
    .order("name");
  if (error) {
    console.error("listBrands:", error.message);
    return [];
  }
  return data ?? [];
}

export async function upsertBrand(input: { slug?: string; name: string }): Promise<void> {
  const slug = input.slug ?? slugify(input.name);
  const { error } = await supabase
    .from("brands")
    .upsert({ name: input.name, slug, is_active: true }, { onConflict: "slug" });
  if (error) throw new Error(error.message);
}

export async function deleteBrand(slug: string): Promise<void> {
  const { error } = await supabase.from("brands").update({ is_active: false }).eq("slug", slug);
  if (error) throw new Error(error.message);
}
