import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { skeletonStyle } from "@/lib/skeleton";
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
import { buildMeta, buildLinks, SITE_URL, productJsonLd, breadcrumbJsonLd } from "@/lib/seo";
import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { preloadResponsive } from "@/lib/preload";
import { listProducts, getStoredProduct as getProduct, getMatchingProductSlugs, type Product, type GalleryItem, type Color } from "@/lib/productsStore";
import { useCart, formatINR } from "@/context/CartContext";
import { ProductCard } from "@/components/product/ProductCard";
import { Reviews } from "@/components/product/Reviews";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { Heart, Truck, RotateCcw, ShieldCheck, Zap, Share2, Minus, Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { singleItemVariant } from "@/lib/singleItem";
import { sizeOrderFor, sortSizes } from "@/lib/sizes";
import { toast } from "sonner";
import { RichText } from "@/components/ui/RichText";
import { stripHtml } from "@/lib/richText";
import { responsiveImage, thumbImage } from "@/lib/image";
import { playTap } from "@/lib/sfx";

type SizeOption = { size: string; inStock: boolean; variantId?: string; price?: number };
type VariantRow = { id: string; size: string | null; stock: number; price: number | null; color: string | null; color_hex: string | null };

export const Route = createFileRoute("/product/$slug")({
  loader: async ({ params }) => {
    const product = await getProduct(params.slug);
    if (!product || product.storeExclusive) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [] };
    const p = loaderData.product;
    const url = `${SITE_URL}/product/${p.slug}`;
    return {
      meta: buildMeta({
        title: `${p.name} — STUDIO DENY`,
        description: stripHtml(p.description),
        image: p.image,
        url,
        type: "product",
      }),
      links: buildLinks(url),
      scripts: [
        { type: "application/ld+json", children: productJsonLd({ ...p, stock: p.stock, compare_at: p.compareAt }) },
        {
          type: "application/ld+json",
          children: breadcrumbJsonLd([
            { name: "Home", url: SITE_URL },
            { name: "Shop", url: `${SITE_URL}/shop` },
            { name: p.name, url },
          ]),
        },
      ],
    };
  },
  component: PDP,
  notFoundComponent: () => (
    <div className="px-4 py-32 text-center min-h-[70vh] flex flex-col items-center justify-center">
      <h1 className="text-display text-muted-foreground/30 leading-none" style={{ fontSize: "clamp(60px, 12vw, 160px)" }}>NOT FOUND</h1>
      <p className="text-mono mt-6 text-muted-foreground" style={{ fontSize: "12px", letterSpacing: "0.3em" }}>THIS DROP DOES NOT EXIST</p>
      <Link
        to="/shop"
        className="mt-10 border border-border px-8 py-3 text-mono hover:border-primary hover:text-primary transition-colors inline-flex items-center gap-2"
        style={{ fontSize: "11px", letterSpacing: "0.2em" }}
      >
        BACK TO SHOP
      </Link>
    </div>
  ),
  errorComponent: ({ error, reset }) => (
    <div className="px-4 py-32 text-center min-h-[70vh] flex flex-col items-center justify-center">
      <h1 className="text-display text-muted-foreground/30 leading-none" style={{ fontSize: "clamp(60px, 10vw, 120px)" }}>SOMETHING BROKE</h1>
      <p className="text-mono mt-6 text-muted-foreground" style={{ fontSize: "12px", letterSpacing: "0.2em" }}>{error instanceof Error ? error.message : "Something went wrong"}</p>
      <button
        onClick={reset}
        className="mt-10 border border-border px-8 py-3 text-mono hover:border-primary hover:text-primary transition-colors"
        style={{ fontSize: "11px", letterSpacing: "0.2em" }}
      >
        RETRY
      </button>
    </div>
  ),
});

function PDP() {
  const { product } = Route.useLoaderData();
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const { user } = useAuth();
  const wished = has(product.slug);
  const [size, setSize] = useState<string | null>(null);
  const [variantId, setVariantId] = useState<string | undefined>();
  const [notifyRequested, setNotifyRequested] = useState(false);
  const [tab, setTab] = useState<"desc" | "care" | "delivery">("desc");
  const [added, setAdded] = useState(false);
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [sizeOrder, setSizeOrder] = useState<string[]>([]);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [shared, setShared] = useState(false);

  // Full gallery, in order: base image, hover image, then any extra gallery photos —
  // deduped, and grouped into rows honoring each gallery item's layout: "standalone"
  // renders full-width, consecutive "half" items pair up side-by-side (H&M-style).
  type GalleryMediaItem = { url: string; type: "image" | "video" };
  type GalleryRow = { type: "standalone"; item: GalleryMediaItem } | { type: "half"; items: GalleryMediaItem[] };
  const productGalleryRows: GalleryRow[] = (() => {
    const seen = new Set<string>();
    const rows: GalleryRow[] = [];
    const pushStandalone = (url: string, mediaType: "image" | "video") => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      rows.push({ type: "standalone", item: { url, type: mediaType } });
    };
    pushStandalone(product.image, product.imageType ?? "image");
    pushStandalone(product.hoverImage, product.hoverImageType ?? "image");

    const gallery = (product.gallery ?? []).filter((g: GalleryItem) => g.url && !seen.has(g.url));
    let i = 0;
    while (i < gallery.length) {
      const item = gallery[i];
      seen.add(item.url);
      const media: GalleryMediaItem = { url: item.url, type: item.type ?? "image" };
      if (item.layout === "half") {
        const next = gallery[i + 1];
        if (next && next.layout === "half" && !seen.has(next.url)) {
          seen.add(next.url);
          rows.push({ type: "half", items: [media, { url: next.url, type: next.type ?? "image" }] });
          i += 2;
          continue;
        }
        rows.push({ type: "half", items: [media] });
        i += 1;
        continue;
      }
      rows.push({ type: "standalone", item: media });
      i += 1;
    }
    return rows;
  })();
  const [mobileGalleryIndex, setMobileGalleryIndex] = useState(0);
  const [activeThumb, setActiveThumb] = useState(0);
  const mobileGalleryRef = useRef<HTMLDivElement>(null);
  const handleMobileGalleryScroll = () => {
    const el = mobileGalleryRef.current;
    if (!el || el.clientWidth === 0) return;
    setMobileGalleryIndex(Math.round(el.scrollLeft / el.clientWidth));
  };
  const scrollMobileGalleryTo = (index: number) => {
    const el = mobileGalleryRef.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
  };
  const [related, setRelated] = useState<Product[]>([]);
  const [matchingProducts, setMatchingProducts] = useState<Product[]>([]);

  useEffect(() => {
    Promise.all([listProducts(), getMatchingProductSlugs(product.slug)]).then(([all, pairedSlugs]) => {
      const bySlug = new Map(all.map((p) => [p.slug, p]));
      const adminPaired = pairedSlugs
        .map((s) => bySlug.get(s))
        .filter((p): p is Product => Boolean(p && p.slug !== product.slug));

      // Temporary test fallback when no paired items are saved in admin yet:
      // pick up to 4 complementary products from other categories.
      const fallbackPaired =
        adminPaired.length > 0
          ? adminPaired
          : all.filter((p) => p.slug !== product.slug && p.category !== product.category).slice(0, 4);

      setMatchingProducts(fallbackPaired);

      const pairedSet = new Set(fallbackPaired.map((p) => p.slug));
      const others = all.filter((p) => p.slug !== product.slug && !pairedSet.has(p.slug));
      const sameCategory = others.filter((p) => p.category === product.category);
      // Fall back to other live products when this one has no category
      // siblings yet, so the section is never blank.
      const filled = sameCategory.length >= 4 ? sameCategory : [...sameCategory, ...others.filter((p) => !sameCategory.includes(p))];
      setRelated(filled.slice(0, 4));
    });
  }, [product.category, product.slug]);

  // Fetch Supabase variants; fall back to product.sizes if none. Sizes are
  // shown in the order set in Admin → Sizes for the product's category.
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      supabase
        .from("product_variants")
        .select("id, size, stock, price, color, color_hex")
        .eq("product_id", product.slug),
      sizeOrderFor([product.categoryId]),
    ]).then(([{ data }, order]) => {
      if (cancelled) return;
      setSizeOrder(order);
      setVariants(sortSizes((data ?? []) as VariantRow[], (v) => v.size ?? "", order));
    });
    return () => { cancelled = true; };
  }, [product.slug, product.categoryId]);

  // Colors come from variants (if any admin-set colors exist) — falls back to the
  // product's own color list for products with no per-variant color tracking.
  // Keyed by color_hex (not name): admins can reuse the same color name across
  // variant rows while picking a different swatch per row (e.g. quick-adding
  // colors without renaming each one), so keying by name alone was silently
  // collapsing distinct colors down to whichever row was seen last.
  // Single item (no colours or sizes): no pickers, just its one stock row.
  const singleVariant = singleItemVariant(variants as { id: string; size: string | null; color: string | null; stock: number; price: number | null }[]);

  const colorOptions: { key: string; name: string; hex: string }[] = (() => {
    if (singleVariant) return [];
    const seen = new Map<string, { name: string; hex: string }>();
    variants.forEach((v) => {
      if (!v.color) return;
      const hex = v.color_hex ?? "#0a0a0a";
      if (!seen.has(hex)) seen.set(hex, { name: v.color, hex });
    });
    const fromVariants = [...seen.entries()].map(([key, v]) => ({ key, ...v }));
    return fromVariants.length > 0 ? fromVariants : product.colors.map((c: { name: string; hex: string }) => ({ key: c.hex, ...c }));
  })();

  // The color actually in effect right now — derived synchronously from the
  // current colorOptions instead of trusting `selectedColor` state directly.
  // `selectedColor` is only updated by a useEffect, which runs one render
  // behind whenever colorOptions itself just changed (e.g. the moment the
  // real variant colors replace the product's placeholder color list after
  // the initial fetch resolves). Scoping sizes off the stale `selectedColor`
  // in that one render caused a real, network-timing-dependent bug: the size
  // list would filter against a color key ("#0a0a0a", the placeholder) that
  // no longer exists in the real colorOptions, silently producing zero
  // matches. Deriving it fresh every render closes that window entirely.
  const effectiveColorKey = (colorOptions.find((c) => c.key === selectedColor) ?? colorOptions[0])?.key ?? null;

  // Photos set for the picked colour (product form → colour card) replace the
  // main gallery; a colour without its own photos shows the main photos.
  const colourImages: string[] = (() => {
    const picked = colorOptions.find((c) => c.key === effectiveColorKey);
    if (!picked) return [];
    const colours = product.colors as Color[];
    const match =
      colours.find((c) => c.name.trim().toLowerCase() === picked.name.trim().toLowerCase()) ??
      colours.find((c) => c.hex.toLowerCase() === picked.hex.toLowerCase());
    return (match?.images ?? []).filter(Boolean);
  })();
  const galleryRows: GalleryRow[] = colourImages.length > 0
    ? colourImages.map((url) => ({ type: "standalone", item: { url, type: "image" } }))
    : productGalleryRows;
  // Mobile ignores standalone/half — every image is just one slide in a swipe carousel.
  const galleryFlat: GalleryMediaItem[] = galleryRows.flatMap((row) => (row.type === "standalone" ? [row.item] : row.items));

  // Keep the quote screen up until the photos at the top of the page are in,
  // so the page is revealed complete rather than filling in after. Keyed on
  // the product, not the gallery: picking another colour swaps the photos
  // too, and that should not throw a full-screen loader over the page.
  const [, setPhotosReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setPhotosReady(false);
    const first = galleryRows[0];
    const above = !first ? [] : first.type === "standalone" ? [first.item] : first.items;
    const sizes = first?.type === "half" ? "(min-width: 768px) 30vw, 100vw" : "(min-width: 768px) 60vw, 100vw";
    preloadResponsive(
      above.filter((m) => m.type !== "video").map((m) => responsiveImage(m.url, { maxWidth: 1600, sizes })),
    ).then(() => {
      if (!cancelled) setPhotosReady(true);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- per product, see above
  }, [product.slug]);

  // A new set of photos starts from the first one.
  const galleryKey = galleryFlat.map((m) => m.url).join("|");
  useEffect(() => {
    setMobileGalleryIndex(0);
    mobileGalleryRef.current?.scrollTo({ left: 0 });
  }, [galleryKey]);

  // Sizes are scoped to the selected color when variants carry color data, so
  // switching color never shows the same size duplicated once per color.
  const sizeOptions: SizeOption[] = (() => {
    if (singleVariant) {
      return [{ size: singleVariant.size as string, inStock: singleVariant.stock > 0, variantId: singleVariant.id, price: singleVariant.price ?? undefined }];
    }
    // No per-size stock entered yet: sold out until the admin adds counts, so
    // nothing is sold online without its stock being reduced.
    if (variants.length === 0) return sortSizes(product.sizes as string[], (s) => s, sizeOrder).map((s) => ({ size: s, inStock: false }));
    const hasColorData = variants.some((v) => v.color);
    const scoped = hasColorData && effectiveColorKey
      ? variants.filter((v) => (v.color_hex ?? "#0a0a0a") === effectiveColorKey)
      : variants;
    return scoped.filter((v) => v.size != null).map((v) => ({
      size: v.size as string,
      inStock: v.stock > 0,
      variantId: v.id,
      price: v.price ?? undefined,
    }));
  })();

  // Reset state on product change
  useEffect(() => {
    setSize(null);
    setVariantId(undefined);
    setSelectedColor(null);
    setTab("desc");
    setAdded(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [product.slug]);

  // Default to the first available color — re-syncs whenever the actual set of
  // colors changes (e.g. once the real variant colors arrive after the
  // product's own placeholder color list was used for the first paint), not
  // just once on mount, so the swatch and the "COLOR · X" label never go stale.
  const colorKey = colorOptions.map((c) => c.key).join("|");
  useEffect(() => {
    setSelectedColor((colorOptions.find((c) => c.key === selectedColor) ?? colorOptions[0])?.key ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorKey]);

  // Switching color invalidates the previously selected size (it belonged to a
  // different color's variant row).
  const isFirstColorRun = useRef(true);
  useEffect(() => {
    if (isFirstColorRun.current) { isFirstColorRun.current = false; return; }
    setSize(null);
    setVariantId(undefined);
  }, [selectedColor]);

  // A single item is always "selected" - there is nothing to choose.
  useEffect(() => {
    if (singleVariant && singleVariant.stock > 0) {
      setSize(singleVariant.size);
      setVariantId(singleVariant.id);
    }
  }, [singleVariant?.id, singleVariant?.stock, selectedColor]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedVariant = sizeOptions.find((o) => o.variantId === variantId);
  const displayPrice = selectedVariant?.price ?? product.price;
  const isOOS = sizeOptions.length > 0
    ? sizeOptions.every((o) => !o.inStock)
    : product.stock === 0;
  const maxQty = Math.max(1, variantId ? (variants.find((v) => v.id === variantId)?.stock ?? 1) : product.stock);

  // Qty can never end up above what's actually available for the currently
  // selected size/variant — reclamp whenever that selection changes.
  useEffect(() => {
    setQty((q) => Math.min(Math.max(1, q), maxQty));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variantId, size, maxQty]);

  useEffect(() => {
    if (!user) { setNotifyRequested(false); return; }
    supabase.from("stock_notify_requests").select("id").eq("user_id", user.id).eq("product_slug", product.slug).maybeSingle()
      .then(({ data }) => setNotifyRequested(!!data));
  }, [user, product.slug]);

  const handleNotifyMe = async () => {
    if (!user) { toast.error("Log in to get notified"); return; }
    const { error } = await supabase.from("stock_notify_requests").upsert({ user_id: user.id, product_slug: product.slug }, { onConflict: "user_id,product_slug" });
    if (error) { toast.error(error.message); return; }
    setNotifyRequested(true);
    toast.success("We'll WhatsApp you when it's back");
  };

  const handleAdd = () => {
    if (!size) return;
    add(product, size, qty, variantId, maxQty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: product.name, url }); } catch { /* user cancelled */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setShared(true);
      toast.success("Link copied");
      setTimeout(() => setShared(false), 1800);
    } catch {
      toast.error("Couldn't copy link — copy it from the address bar instead.");
    }
  };

  const handleSizeSelect = (opt: SizeOption) => {
    if (!opt.inStock) return;
    setSize(opt.size);
    setVariantId(opt.variantId);
  };

  // Wishlist + share sit in the product info column, top-right, above the title.
  const productActions = (
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={wished}
        onClick={() => toggle(product.slug)}
        className={`size-9 rounded-full border flex items-center justify-center transition-all duration-200 ${wished ? "border-zinc-950 bg-zinc-950 text-white" : "border-black/10 bg-white/80 text-zinc-700 hover:border-zinc-950 hover:text-zinc-950"}`}
      >
        <Heart className={`size-4 ${wished ? "fill-white" : ""}`} />
      </button>
      <button
        type="button"
        aria-label="Share product"
        onClick={handleShare}
        className={`size-9 rounded-full border flex items-center justify-center transition-all duration-200 ${shared ? "border-zinc-950 bg-zinc-950 text-white" : "border-black/10 bg-white/80 text-zinc-700 hover:border-zinc-950 hover:text-zinc-950"}`}
      >
        <Share2 className="size-4" />
      </button>
    </div>
  );

  const renderGalleryTile = (media: GalleryMediaItem, index: number, half = false) => {
    const isFirst = index === 0;
    return (
      <div
        key={media.url}
        id={`pdp-photo-${index}`}
        className="relative group bg-[#F3F3F5] overflow-hidden md:rounded-2xl md:border md:border-black/[0.05]"
        style={{ aspectRatio: "4/5" }}
      >
        {media.type === "video" ? (
          <video
            src={media.url}
            autoPlay loop muted playsInline
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <img
            {...responsiveImage(media.url, {
              maxWidth: 1600,
              sizes: half ? "(min-width: 768px) 30vw, 100vw" : "(min-width: 768px) 60vw, 100vw",
            })}
            style={skeletonStyle}
            alt={`${product.name} view ${index + 1}`}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            loading={isFirst ? "eager" : "lazy"}
            fetchPriority={isFirst ? "high" : "auto"}
            decoding={isFirst ? "auto" : "async"}
          />
        )}
        {isFirst && product.badge && (
          <span
            className={`absolute top-4 left-4 rounded-full text-mono font-semibold px-3 py-1 shadow-sm ${product.badge === "SALE" ? "bg-secondary text-secondary-foreground" :
              product.badge === "LAST PIECE" ? "bg-primary text-primary-foreground glow-primary-sm" :
                product.badge === "SOLD OUT" ? "bg-muted text-muted-foreground" :
                  "bg-zinc-950 text-white"
              }`}
            style={{ fontSize: "9px", letterSpacing: "0.2em" }}
          >
            {product.badge}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="pb-24">
      {/* Breadcrumbs */}
      <div className="px-4 sm:px-8 lg:px-14 max-w-[1680px] mx-auto pt-5 pb-1">
        <PageBreadcrumb
          items={[
            { label: "Shop", to: "/shop" },
            ...(product.category
              ? [{ label: product.category, to: `/collections/${product.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` }]
              : []),
            { label: product.name },
          ]}
        />
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not the implicit auto column: an auto column grows
          to the thumbnail strip's min-content width, pushing the gallery off the right
          edge of narrow phones. */}
      <section className="px-4 sm:px-8 lg:px-14 max-w-[1680px] mx-auto mt-4 grid grid-cols-1 md:grid-cols-[1.35fr_1fr] lg:grid-cols-[1.55fr_1fr] gap-6 lg:gap-10">
        {/* Image gallery with Represent-style vertical thumbnail rail on lg+ */}
        <div className="flex gap-4 min-w-0 -mx-4 md:mx-0">
          {galleryFlat.length > 1 && (
            <div className="hidden lg:flex flex-col gap-2 w-14 sticky top-28 self-start shrink-0">
              {galleryFlat.map((media, i) => {
                const active = activeThumb === i;
                return (
                  <button
                    key={media.url}
                    type="button"
                    onClick={() => {
                      setActiveThumb(i);
                      document.getElementById(`pdp-photo-${i}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                    aria-label={`Jump to image ${i + 1}`}
                    className="group/thumb relative flex items-center gap-1.5 text-left"
                  >
                    <span
                      className={`size-1 rounded-full shrink-0 transition-opacity ${
                        active ? "bg-zinc-950 opacity-100" : "opacity-0 group-hover/thumb:opacity-40 bg-zinc-400"
                      }`}
                    />
                    <div
                      className={`w-11 h-14 rounded-lg overflow-hidden bg-[#F3F3F5] border transition-all ${
                        active ? "border-zinc-950" : "border-black/10 opacity-70 hover:opacity-100"
                      }`}
                    >
                      {media.type === "video" ? (
                        <video src={media.url} className="w-full h-full object-cover" muted playsInline />
                      ) : (
                        <img src={thumbImage(media.url, 192)} style={skeletonStyle} alt="" width={44} height={56} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex-1 flex flex-col min-w-0">
            <div className="hidden md:flex md:flex-col gap-3">
              {(() => {
                let imgIndex = -1;
                return galleryRows.map((row, rowIdx) => {
                  if (row.type === "standalone") {
                    imgIndex += 1;
                    return renderGalleryTile(row.item, imgIndex);
                  }
                  return (
                    <div key={`half-${rowIdx}`} className="grid grid-cols-2 gap-3">
                      {row.items.map((media) => {
                        imgIndex += 1;
                        return renderGalleryTile(media, imgIndex, true);
                      })}
                    </div>
                  );
                });
              })()}
            </div>

            <div className="md:hidden">
              <div className="relative">
                <div
                  ref={mobileGalleryRef}
                  onScroll={handleMobileGalleryScroll}
                  className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
                >
                  {galleryFlat.map((media, i) => (
                    <div key={media.url} className="w-full shrink-0 snap-center">
                      {renderGalleryTile(media, i)}
                    </div>
                  ))}
                </div>
              </div>
              {galleryFlat.length > 1 && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 py-3">
                  {galleryFlat.map((media, i) => (
                    <button
                      key={media.url}
                      type="button"
                      onClick={() => scrollMobileGalleryTo(i)}
                      aria-label={`View image ${i + 1}`}
                      className={`relative shrink-0 size-14 rounded-lg overflow-hidden border-2 transition-colors ${mobileGalleryIndex === i ? "border-zinc-950" : "border-black/10"
                        }`}
                    >
                      {media.type === "video" ? (
                        <video src={media.url} className="w-full h-full object-cover" muted playsInline />
                      ) : (
                        <img src={thumbImage(media.url, 192)} style={skeletonStyle} alt="" width={56} height={56} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Product Info — Represent-style unified frosted purchase sheet */}
        <div className="md:sticky md:top-24 md:self-start flex flex-col min-w-0">
          <div className="rounded-2xl bg-white/95 backdrop-blur-md border border-black/[0.07] shadow-[0_8px_32px_rgba(0,0,0,0.04)] divide-y divide-black/[0.07]">
            {/* Section 1: Header (Title, Actions, Price) */}
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-medium tracking-[0.2em] uppercase text-zinc-400">
                    {product.category}
                  </span>
                  <h1 className="font-semibold text-lg sm:text-xl tracking-[-0.02em] leading-snug mt-1 text-zinc-950">
                    {product.name}
                  </h1>
                </div>
                {productActions}
              </div>

              <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5 tabular-nums">
                <span className="text-zinc-950 font-medium text-base sm:text-lg">
                  {formatINR(displayPrice)}
                </span>
                {product.compareAt && (
                  <>
                    <span className="text-zinc-400 line-through text-xs sm:text-sm">
                      {formatINR(product.compareAt)}
                    </span>
                    <span className="rounded-full bg-red-500/10 text-red-600 font-medium px-2.5 py-0.5 text-[10px] tracking-[0.1em] uppercase">
                      Save {Math.round(((product.compareAt - displayPrice) / product.compareAt) * 100)}%
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Section 2: Colour */}
            {colorOptions.length > 0 && (
              <div className="p-5 sm:p-6">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs text-zinc-500">
                    Colour <span className="mx-1 text-zinc-300">·</span>{" "}
                    <span className="text-zinc-950 font-medium">
                      {(colorOptions.find((c) => c.key === effectiveColorKey) ?? colorOptions[0]).name}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {colorOptions.map((c) => {
                    const isSelected = effectiveColorKey === c.key;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => { playTap(); setSelectedColor(c.key); }}
                        aria-pressed={isSelected}
                        className="relative size-9 shrink-0 rounded-full flex items-center justify-center p-1"
                        aria-label={`Select color ${c.name}`}
                      >
                        {isSelected ? (
                          <motion.span
                            layoutId="pdp-color-ring"
                            transition={{ type: "spring", stiffness: 520, damping: 38 }}
                            className="absolute inset-0 rounded-full border-2 border-zinc-950"
                          />
                        ) : (
                          <span className="absolute inset-0 rounded-full border border-black/15 hover:border-zinc-500 transition-colors" />
                        )}
                        <span
                          className="relative z-10 w-full h-full block rounded-full border border-black/10"
                          style={{ backgroundColor: c.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Section 3: Size */}
            <div className="p-5 sm:p-6">
              {!singleVariant && (
                <>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-zinc-950">Size</span>
                    <Link
                      to="/size-guide"
                      className="text-zinc-600 hover:text-zinc-950 underline underline-offset-4 text-[11px] font-medium transition-colors"
                    >
                      Size Chart
                    </Link>
                  </div>
                  <p className="text-[11px] text-zinc-400 mb-3">Dispatched within 48 hours</p>
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                    {sizeOptions.map((opt: SizeOption) => {
                      const isSelected = opt.variantId ? opt.variantId === variantId : size === opt.size;
                      return (
                        <button
                          key={opt.variantId ?? opt.size}
                          onClick={() => { playTap(); handleSizeSelect(opt); }}
                          disabled={!opt.inStock}
                          className={`relative h-10 rounded-xl text-xs font-medium transition-colors duration-200 flex items-center justify-center ${
                            isSelected
                              ? "text-white"
                              : opt.inStock
                                ? "border border-black/10 bg-white/70 text-zinc-800 hover:border-zinc-950 hover:bg-white"
                                : "border border-black/5 text-zinc-400/50 bg-black/[0.02] cursor-not-allowed line-through"
                          }`}
                        >
                          {isSelected && (
                            <motion.span
                              layoutId="pdp-size-pill"
                              transition={{ type: "spring", stiffness: 520, damping: 38 }}
                              className="absolute inset-0 rounded-xl bg-zinc-950"
                            />
                          )}
                          <span className="relative z-10">{opt.size}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Stock Warning */}
              {(isOOS ||
                (singleVariant && singleVariant.stock <= 5) ||
                (!singleVariant && sizeOptions.filter((o) => o.inStock).length <= 2 && sizeOptions.length > 0) ||
                (!singleVariant && product.stock <= 5 && sizeOptions.length === 0)) && (
                <div className="mt-3">
                  {isOOS ? (
                    <div className="text-zinc-500 flex items-center gap-2 text-xs">
                      Sold out — check back soon
                    </div>
                  ) : singleVariant ? (
                    singleVariant.stock <= 5 ? (
                      <div className="text-amber-700 flex items-center gap-1.5 text-xs font-medium">
                        <Zap className="size-3.5" /> Only {singleVariant.stock} left in stock
                      </div>
                    ) : null
                  ) : sizeOptions.filter((o) => o.inStock).length <= 2 && sizeOptions.length > 0 ? (
                    <div className="text-amber-700 flex items-center gap-1.5 text-xs font-medium">
                      <Zap className="size-3.5" /> Almost gone — limited sizes left
                    </div>
                  ) : product.stock <= 5 && sizeOptions.length === 0 ? (
                    <div className="text-amber-700 flex items-center gap-1.5 text-xs font-medium">
                      <Zap className="size-3.5" /> Only {product.stock} left in stock
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {/* Section 4: Clean Info Rows (Represent style) */}
            <div className="divide-y divide-black/[0.05] text-xs text-zinc-600">
              {[
                { icon: Truck, label: "Free shipping on orders ₹999+" },
                { icon: RotateCcw, label: "7-day easy returns & exchanges" },
                { icon: ShieldCheck, label: "COD & Razorpay secure checkout" },
              ].map((row) => (
                <div key={row.label} className="px-5 sm:px-6 py-3 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5">
                    <row.icon className="size-3.5 text-zinc-700 shrink-0" strokeWidth={1.6} />
                    <span>{row.label}</span>
                  </span>
                </div>
              ))}
            </div>

            {/* Section 5: Primary CTA */}
            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                {!isOOS && (
                  <div className="hidden sm:flex items-center rounded-full border border-black/10 bg-white/80 h-12 px-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      disabled={qty <= 1}
                      className="size-9 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="text-center w-7 text-xs font-medium">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                      disabled={qty >= maxQty}
                      className="size-9 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                      aria-label="Increase quantity"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                )}

                {isOOS ? (
                  <button
                    onClick={handleNotifyMe}
                    disabled={notifyRequested}
                    className="cta cta-secondary w-full h-12 rounded-full font-medium text-xs tracking-[0.14em] transition-all duration-300 flex items-center justify-center gap-2.5 border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {notifyRequested ? "✓ We'll let you know" : "Notify me when back"}
                  </button>
                ) : (
                  <button
                    onClick={handleAdd}
                    disabled={!size}
                    className={`cta w-full sm:flex-1 h-12 ${added ? "cta-success" : "cta-primary"}`}
                  >
                    {added ? "✓ Added to bag" : size ? "Add to bag" : "Select a size"}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Tabbed Details Card */}
          <div className="mt-5 rounded-2xl bg-white/95 backdrop-blur-md border border-black/8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] overflow-hidden">
            {/* Segmented Pill Tab Switcher */}
            <div className="p-2.5 sm:p-3 border-b border-black/8 bg-black/[0.015]">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-black/[0.045]">
                {[
                  { id: "desc" as const, label: "Details" },
                  { id: "care" as const, label: "Washcare" },
                  { id: "delivery" as const, label: "Shipping" },
                ].map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => { playTap(); setTab(t.id); }}
                      className={`relative py-2 px-3 rounded-full text-center text-[11px] sm:text-xs font-medium transition-colors ${
                        active
                          ? "text-zinc-950 font-semibold"
                          : "text-zinc-500 hover:text-zinc-800"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="pdp-desc-tab"
                          transition={{ type: "spring", stiffness: 500, damping: 38 }}
                          className="absolute inset-0 rounded-full bg-white shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Body */}
            <div className="p-5 sm:p-6 text-zinc-700 overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={tab}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
              {tab === "desc" && (() => {
                const rawMat: string = (product.material ?? "").trim();
                const specLines: string[] = rawMat
                  ? rawMat
                      .split(/<\/p>|<\/li>|<br\s*\/?>|\n/i)
                      .map((chunk: string) => stripHtml(chunk).trim())
                      .filter(Boolean)
                  : [];

                const keyValueSpecs: { label: string; value: string }[] = specLines
                  .map((line: string) => {
                    const idx = line.indexOf(":");
                    if (idx <= 0 || idx > 28) return null;
                    return { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
                  })
                  .filter((x: { label: string; value: string } | null): x is { label: string; value: string } => Boolean(x && x.label && x.value));

                const plainMat = stripHtml(rawMat);
                const gsmMatch = plainMat.match(/(\d+\s*GSM)/i)?.[1];
                const cleanFabric = plainMat
                  .replace(/,?\s*\d+\s*GSM\.?/i, "")
                  .replace(/\.$/, "")
                  .trim();

                return (
                  <div className="space-y-5">
                    {/* Specs Grid (parsed from material key:value lines or fallback fabric/weight) */}
                    {keyValueSpecs.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        {keyValueSpecs.map((spec, idx) => {
                          const spanFull = keyValueSpecs.length % 2 === 1 && idx === keyValueSpecs.length - 1;
                          return (
                            <div
                              key={spec.label}
                              className={`rounded-xl bg-black/[0.025] border border-black/6 p-3.5 ${spanFull ? "col-span-2" : ""}`}
                            >
                              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-400 mb-1">
                                {spec.label}
                              </div>
                              <div className="text-xs font-medium text-zinc-900 leading-snug">
                                {spec.value}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : plainMat ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className={`rounded-xl bg-black/[0.025] border border-black/6 p-3.5 ${gsmMatch ? "" : "col-span-2"}`}>
                          <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-400 mb-1">
                            Material
                          </div>
                          <div className="text-xs font-medium text-zinc-900 leading-snug">
                            {cleanFabric || plainMat}
                          </div>
                        </div>
                        {gsmMatch && (
                          <div className="rounded-xl bg-black/[0.025] border border-black/6 p-3.5">
                            <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-400 mb-1">
                              Fabric Weight
                            </div>
                            <div className="text-xs font-medium text-zinc-900 leading-snug">
                              {gsmMatch.toUpperCase()}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : null}

                    {/* About This Piece */}
                    {stripHtml(product.description) && (
                      <div className={keyValueSpecs.length > 0 || plainMat ? "pt-1" : ""}>
                        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-400 mb-2">
                          About This Piece
                        </div>
                        <RichText
                          html={product.description}
                          className="text-[13px] text-zinc-700 leading-relaxed space-y-2.5 [&_strong]:font-semibold"
                        />
                      </div>
                    )}

                    {/* Size & Fit */}
                    <div className="pt-4 border-t border-black/6 flex items-center justify-between">
                      <span className="text-[11px] text-zinc-500">Need help with sizing?</span>
                      <Link
                        to="/size-guide"
                        className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-black/[0.02] px-3.5 py-1.5 text-[11px] font-medium text-zinc-950 hover:bg-black hover:text-white transition-colors"
                      >
                        Size Guide
                      </Link>
                    </div>
                  </div>
                );
              })()}

              {tab === "care" && (
                <div className="space-y-3">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                    Garment Washcare
                  </div>
                  <div className="rounded-xl bg-black/[0.025] border border-black/6 p-4">
                    <RichText
                      html={
                        product.materialCare ||
                        "Machine wash cold inside out. Hang dry. Do not bleach. Do not tumble dry. Do not iron directly over prints."
                      }
                      className="text-[13px] text-zinc-600 leading-relaxed space-y-2"
                    />
                  </div>
                </div>
              )}

              {tab === "delivery" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-black/[0.025] border border-black/6 p-3">
                      <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-400 mb-1">
                        Dispatch
                      </div>
                      <div className="text-xs font-medium text-zinc-900">Within 48h</div>
                    </div>
                    <div className="rounded-xl bg-black/[0.025] border border-black/6 p-3">
                      <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-400 mb-1">
                        Free Ship
                      </div>
                      <div className="text-xs font-medium text-zinc-900">Orders ₹999+</div>
                    </div>
                    <div className="rounded-xl bg-black/[0.025] border border-black/6 p-3">
                      <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-400 mb-1">
                        Returns
                      </div>
                      <div className="text-xs font-medium text-zinc-900">7-Day Easy</div>
                    </div>
                  </div>
                  <p className="text-[13px] text-zinc-600 leading-relaxed">
                    Cash on Delivery and Razorpay both accepted at checkout. Easy 7-day returns &amp; exchanges on unworn items with tags intact.
                  </p>
                  <div className="pt-4 border-t border-black/6 flex items-center justify-between">
                    <span className="text-[11px] text-zinc-500">Already ordered?</span>
                    <Link
                      to="/track-order"
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-black/[0.02] px-3.5 py-1.5 text-[11px] font-medium text-zinc-950 hover:bg-black hover:text-white transition-colors"
                    >
                      Track your order
                    </Link>
                  </div>
                </div>
              )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* Matching / Pair It With Products */}
      {matchingProducts.length > 0 && (
        <section className="px-4 sm:px-8 lg:px-14 mt-16 md:mt-20 max-w-[1680px] mx-auto">
          <div className="mb-7">
            <div className="text-mono text-[10px] tracking-[0.26em] uppercase text-zinc-500 mb-1.5">
              COMPLETE THE LOOK
            </div>
            <h2
              className="font-medium tracking-[-0.02em] text-zinc-950 uppercase"
              style={{ fontSize: "clamp(1.35rem, 2.2vw, 1.9rem)" }}
            >
              PAIR IT WITH
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-2.5 gap-y-7 sm:gap-x-3.5 sm:gap-y-10">
            {matchingProducts.map((p, i) => <ProductCard key={p.slug} product={p} index={i} />)}
          </div>
        </section>
      )}

      {/* Reviews Section */}
      <div className="mt-16 md:mt-20 border-t border-black/8 pt-14 md:pt-16">
        <Reviews slug={product.slug} />
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="px-4 sm:px-8 lg:px-14 max-w-[1680px] mx-auto mt-16 md:mt-20">
          <div className="mb-7">
            <div className="text-mono text-[10px] tracking-[0.26em] uppercase text-zinc-500 mb-1.5">
              MORE FROM THE DROP
            </div>
            <h2
              className="font-medium tracking-[-0.02em] text-zinc-950 uppercase"
              style={{ fontSize: "clamp(1.35rem, 2.2vw, 1.9rem)" }}
            >
              YOU MIGHT ALSO RUN
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-2.5 gap-y-7 sm:gap-x-3.5 sm:gap-y-10">
            {related.map((p, i) => <ProductCard key={p.slug} product={p} index={i} />)}
          </div>
        </section>
      )}

    </div>
  );
}
