// Mega menu: a top-level category -> a link column -> up to 3 featured
// products, shown as a horizontally-scrollable tile row. Every level
// resolves through something that already exists — a tab and a sublink
// both ARE a real category, a tile IS a real product — there are no
// free-text labels or custom URLs anywhere.
// See supabase/migrations/20260730000006_create_mega_menu.sql and
// supabase/migrations/20260730000007_simplify_mega_menu.sql.
import { supabase } from "./supabase";
import type { MegaMenuCategoryRow, MegaMenuLinkRow, MegaMenuProductRow } from "@/types/database";

export type MegaMenuLink = { id: string; label: string; href: string; position: number };
export type MegaMenuProduct = { id: string; label: string; href: string; imageUrl: string; price: number; compareAt: number | null; position: number };
export type MegaMenuPromoMedia = { id: string; url: string; mediaType: "image" | "video"; label?: string; href?: string };
export type StoredMegaMenuPromoMedia = {
  menu_category_id: string;
  slot: 0 | 1;
  url: string;
  media_type: "image" | "video";
  label?: string;
  href?: string;
};
export type MegaMenuCategory = {
  id: string;
  label: string;
  href: string;
  position: number;
  links: MegaMenuLink[];
  products: MegaMenuProduct[];
  promoMedia?: MegaMenuPromoMedia[];
};

/** Public, read-only fetch of the full active mega menu tree — used by the
 * live Navbar. Admin CRUD reads/writes the raw tables directly instead. */
export async function getMegaMenu(): Promise<MegaMenuCategory[]> {
  const [{ data: cats }, { data: links }, { data: prods }, { data: categories }, { data: headerNav }] = await Promise.all([
    supabase.from("mega_menu_categories").select("*").eq("is_active", true).order("position"),
    supabase.from("mega_menu_links").select("*").eq("is_active", true).order("position"),
    supabase.from("mega_menu_products").select("*").order("position"),
    supabase.from("categories").select("id, name, slug"),
    supabase.from("navigation_menus").select("items").eq("location", "header").maybeSingle(),
  ]);

  const categoryRows = (cats ?? []) as MegaMenuCategoryRow[];
  const linkRows = (links ?? []) as MegaMenuLinkRow[];
  const productRows = (prods ?? []) as MegaMenuProductRow[];
  const promoRows = Array.isArray(headerNav?.items)
    ? (headerNav.items as unknown as StoredMegaMenuPromoMedia[])
    : [];
  const catById = new Map((categories ?? []).map((c) => [c.id as string, c as { id: string; name: string; slug: string }]));

  const slugsNeeded = Array.from(new Set(productRows.map((p) => p.product_slug)));
  const { data: products } = slugsNeeded.length > 0
    ? await supabase.from("products").select("slug, name, image, price, compare_at").eq("store_exclusive", false).in("slug", slugsNeeded)
    : { data: [] as { slug: string; name: string; image: string; price: number; compare_at: number | null }[] };
  const productBySlug = new Map((products ?? []).map((p) => [p.slug, p]));

  return categoryRows
    .filter((c) => catById.has(c.category_id))
    .map((c) => {
      const cat = catById.get(c.category_id)!;
      const promoMedia: MegaMenuPromoMedia[] = promoRows
        .filter((m) => m && m.menu_category_id === c.id && typeof m.url === "string" && m.url.trim().length > 0)
        .sort((a, b) => a.slot - b.slot)
        .slice(0, 2)
        .map((m) => ({
          id: `${c.id}-slot-${m.slot}`,
          url: m.url.trim(),
          mediaType: m.media_type === "video" ? "video" : "image",
          label: m.label?.trim() || undefined,
          href: m.href?.trim() || undefined,
        }));
      return {
        id: c.id,
        label: cat.name,
        href: `/collections/${cat.slug}`,
        position: c.position,
        links: linkRows
          .filter((l) => l.menu_category_id === c.id && catById.has(l.category_id))
          .map((l) => {
            const lc = catById.get(l.category_id)!;
            return { id: l.id, label: lc.name, href: `/collections/${lc.slug}`, position: l.position };
          }),
        products: productRows
          .filter((p) => p.menu_category_id === c.id && productBySlug.has(p.product_slug))
          .map((p) => {
            const prod = productBySlug.get(p.product_slug)!;
            return {
              id: p.id, label: prod.name, href: `/product/${prod.slug}`, imageUrl: prod.image,
              price: prod.price, compareAt: prod.compare_at, position: p.position,
            };
          }),
        promoMedia,
      };
    });
}
