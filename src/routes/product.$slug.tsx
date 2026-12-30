import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { skeletonStyle } from "@/lib/skeleton";
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
import { buildMeta, buildLinks, SITE_URL, productJsonLd, breadcrumbJsonLd } from "@/lib/seo";
import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { preloadResponsive } from "@/lib/preload";
import { listProducts, getStoredProduct as getProduct, getMatchingProductSlugs, type Product, type GalleryItem, type Color } from "@/lib/productsStore";
import { useCart, formatINR } from "@/context/CartContext";
import { ProductTile } from "@/components/home/ProductTile";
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
  const [openAccordion, setOpenAccordion] = useState<"desc" | "care" | "delivery" | null>("desc");
  const productActions = (
    <div className="flex items-center gap-3 shrink-0">
      <button
        type="button"
        aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={wished}
        onClick={() => toggle(product.slug)}
        className="p-1 text-black/55 hover:text-black transition-colors cursor-pointer"
      >
        <Heart className={`size-4 ${wished ? "fill-black text-black" : ""}`} />
      </button>
      <button
        type="button"
        aria-label="Share product"
        onClick={handleShare}
        className={`p-1 transition-colors cursor-pointer ${shared ? "text-black" : "text-black/55 hover:text-black"}`}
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
        className="relative group w-full bg-zinc-100 overflow-hidden rounded-none"
        style={{ aspectRatio: "3/4" }}
      >
        {media.type === "video" ? (
          <video
            src={media.url}
            autoPlay loop muted playsInline
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <img
            {...responsiveImage(media.url, {
              maxWidth: 1600,
              sizes: half ? "(min-width: 768px) 30vw, 100vw" : "(min-width: 768px) 60vw, 100vw",
            })}
            style={skeletonStyle}
            alt={`${product.name} view ${index + 1}`}
            className="absolute inset-0 w-full h-full object-cover object-top"
            loading={isFirst ? "eager" : "lazy"}
            fetchPriority={isFirst ? "high" : "auto"}
            decoding={isFirst ? "auto" : "async"}
          />
        )}
      </div>
    );
  };

  return (
    <div
      style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
      className="bg-white text-black pb-24"
    >
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-6 md:pt-10 grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-8 lg:gap-16 items-start">
        {/* Left: Vertical Scrollable Editorial Gallery (Uncropped & Viewport-Fitted) */}
        <div className="min-w-0 w-full">
          <div className="hidden md:flex md:flex-col gap-2">
            {(() => {
              let imgIndex = -1;
              return galleryRows.map((row, rowIdx) => {
                if (row.type === "standalone") {
                  imgIndex += 1;
                  return renderGalleryTile(row.item, imgIndex);
                }
                return (
                  <div key={`half-${rowIdx}`} className="grid grid-cols-2 gap-2">
                    {row.items.map((media) => {
                      imgIndex += 1;
                      return renderGalleryTile(media, imgIndex, true);
                    })}
                  </div>
                );
              });
            })()}
          </div>

          {/* Mobile Swipe Stage */}
          <div className="md:hidden -mx-4">
            <div className="relative">
              <div
                ref={mobileGalleryRef}
                onScroll={handleMobileGalleryScroll}
                className="flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory overscroll-y-auto no-scrollbar"
              >
                {galleryFlat.map((media, i) => (
                  <div key={media.url} className="w-full shrink-0 snap-center">
                    {renderGalleryTile(media, i)}
                  </div>
                ))}
              </div>
              {galleryFlat.length > 1 && (
                <span className="pointer-events-none absolute bottom-3 right-3 font-mono text-[10px] tabular-nums tracking-[0.12em] text-black/60">
                  {String(mobileGalleryIndex + 1).padStart(2, "0")} / {String(galleryFlat.length).padStart(2, "0")}
                </span>
              )}
            </div>
            {galleryFlat.length > 1 && (
              <div className="flex items-center justify-center gap-1.5 px-4 pt-3 pb-1">
                {galleryFlat.map((media, i) => (
                  <button
                    key={media.url}
                    type="button"
                    onClick={() => scrollMobileGalleryTo(i)}
                    aria-label={`View image ${i + 1}`}
                    className={`h-[1.5px] transition-all duration-300 ${mobileGalleryIndex === i ? "w-6 bg-black" : "w-2 bg-black/20"
                      }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Calm, Spacious Purchase Column */}
        <div className="md:sticky md:top-10 flex flex-col py-2 min-w-0">
          <div className="w-full max-w-[460px] mx-auto md:mx-0 flex flex-col gap-6">
            {/* Breadcrumb + Unboxed Wishlist/Share */}
            <div className="flex items-center justify-between gap-4">
              <PageBreadcrumb
                items={[
                  { label: "Shop", to: "/shop" },
                  ...(product.category
                    ? [{ label: product.category, to: `/collections/${product.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` }]
                    : []),
                ]}
              />
              {productActions}
            </div>

            {/* Title + Price Row */}
            <div className="flex items-baseline justify-between gap-4">
              <h1 className="text-xl sm:text-2xl font-normal tracking-[-0.025em] leading-[1.15] text-black">
                {product.name}
              </h1>
              <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                <span
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  className="text-black font-medium text-base sm:text-lg"
                >
                  {formatINR(displayPrice)}
                </span>
                {product.compareAt && (
                  <span
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                    className="text-black/35 line-through text-xs"
                  >
                    {formatINR(product.compareAt)}
                  </span>
                )}
              </div>
            </div>

            {/* Colour */}
            {colorOptions.length > 0 && (
              <div className="flex items-center justify-between gap-4 pt-5 border-t border-black/10">
                <span className="text-[11px] font-normal tracking-[-0.01em] text-black/50">
                  {(colorOptions.find((c) => c.key === effectiveColorKey) ?? colorOptions[0]).name}
                </span>
                <div className="flex flex-wrap justify-end gap-2">
                  {colorOptions.map((c) => {
                    const isSelected = effectiveColorKey === c.key;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => { playTap(); setSelectedColor(c.key); }}
                        aria-pressed={isSelected}
                        className={`relative size-5 shrink-0 p-[2px] cursor-pointer border transition-colors ${
                          isSelected ? "border-black" : "border-transparent hover:border-black/35"
                        }`}
                        aria-label={`Select color ${c.name}`}
                      >
                        <span
                          className="w-full h-full block border border-black/10"
                          style={{ backgroundColor: c.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size */}
            {!singleVariant && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-black/45 flex items-center">
                    <span>Size</span>
                    <AnimatePresence mode="wait" initial={false}>
                      {size && (
                        <motion.span
                          key={size}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.16, ease: "easeOut" }}
                          className="text-black ml-1.5 inline-block"
                        >
                          {size}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                  <Link
                    to="/size-guide"
                    className="text-black/50 hover:text-black transition-colors"
                  >
                    Size guide
                  </Link>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                  {sizeOptions.map((opt: SizeOption) => {
                    const isSelected = opt.variantId ? opt.variantId === variantId : size === opt.size;
                    return (
                      <motion.button
                        key={opt.variantId ?? opt.size}
                        type="button"
                        whileTap={opt.inStock ? { scale: 0.96 } : undefined}
                        onClick={() => { playTap(); handleSizeSelect(opt); }}
                        disabled={!opt.inStock}
                        className={`relative h-9 font-mono text-[11px] transition-colors duration-200 flex items-center justify-center cursor-pointer ${isSelected
                          ? "text-white border border-black"
                          : opt.inStock
                            ? "bg-white text-black border border-black/15 hover:border-black"
                            : "bg-white text-black/25 border border-black/10 cursor-not-allowed line-through"
                          }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="pdp-size-active"
                            transition={{ type: "spring", stiffness: 520, damping: 38 }}
                            className="absolute inset-0 bg-black"
                          />
                        )}
                        <span className="relative z-10">{opt.size}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stock Note (only when low or OOS) */}
            {(isOOS ||
              (singleVariant && singleVariant.stock <= 5) ||
              (!singleVariant && sizeOptions.filter((o) => o.inStock).length <= 2 && sizeOptions.length > 0) ||
              (!singleVariant && product.stock <= 5 && sizeOptions.length === 0)) && (
                <div className="-mt-3 text-[11px] text-black/55">
                  {isOOS
                    ? "Out of stock"
                    : singleVariant && singleVariant.stock <= 5
                      ? `Only ${singleVariant.stock} left`
                      : sizeOptions.filter((o) => o.inStock).length <= 2 && sizeOptions.length > 0
                        ? "Limited stock"
                        : product.stock <= 5 && sizeOptions.length === 0
                          ? `Only ${product.stock} left`
                          : null}
                </div>
              )}

            {/* Single Primary CTA */}
            <div>
              {isOOS ? (
                <button
                  onClick={handleNotifyMe}
                  disabled={notifyRequested}
                  className="w-full h-11 rounded-none font-mono font-medium text-[10.5px] tracking-[0.2em] uppercase transition-colors border border-black text-black hover:bg-black hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  {notifyRequested ? "We'll notify you" : "Notify when available"}
                </button>
              ) : (
                <button
                  onClick={handleAdd}
                  disabled={!size}
                  className={`w-full h-11 rounded-none font-mono font-medium text-[10.5px] tracking-[0.2em] uppercase transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    added ? "bg-red-600 text-white" : "bg-black text-white hover:bg-black/85"
                  }`}
                >
                  {added ? "Added to bag" : size ? "Add to bag" : "Select size"}
                </button>
              )}
            </div>

            {/* Minimal Hairline Accordions */}
            <div className="border-t border-black/10 divide-y divide-black/10">
              {([
                { id: "desc" as const, label: "Details" },
                { id: "care" as const, label: "Care" },
                { id: "delivery" as const, label: "Shipping & Returns" },
              ]).map((item) => {
                const isOpen = openAccordion === item.id;
                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        setOpenAccordion(isOpen ? null : item.id);
                      }}
                      className="w-full py-3.5 flex items-center justify-between text-left text-[12px] font-normal tracking-[-0.01em] text-black hover:opacity-70 transition-opacity cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-xs text-black/45">{isOpen ? "−" : "+"}</span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="pb-4 text-[12.5px] leading-relaxed text-black/60">
                            {item.id === "desc" && (() => {
                              const rawMat: string = (product.material ?? "").trim();
                              const plainMat = stripHtml(rawMat);
                              return (
                                <div className="space-y-2.5">
                                  {plainMat && <p className="text-black/75">{plainMat}</p>}
                                  {stripHtml(product.description) && (
                                    <RichText
                                      html={product.description}
                                      className="text-[12.5px] text-black/60 leading-relaxed space-y-2 [&_strong]:font-medium [&_strong]:text-black"
                                    />
                                  )}
                                </div>
                              );
                            })()}
                            {item.id === "care" && (
                              <RichText
                                html={
                                  product.materialCare ||
                                  "Machine wash cold inside out. Hang dry. Do not bleach, tumble dry, or iron directly over prints."
                                }
                                className="text-[12.5px] text-black/60 leading-relaxed"
                              />
                            )}
                            {item.id === "delivery" && (
                              <p>
                                Dispatched within 48 hours. Free shipping on orders ₹999+. 7-day easy returns &amp; exchanges.
                              </p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Matching / Pair It With Products */}
      {matchingProducts.length > 0 && (
        <section className="px-4 sm:px-8 lg:px-12 mt-16 md:mt-24 max-w-[1680px] mx-auto border-t border-black/10 pt-10">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 className="text-lg sm:text-xl font-bold tracking-[-0.03em] text-black uppercase">
              Pair It With
            </h2>
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-black/45">
              COMPLETE THE LOOK
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5 sm:gap-2">
            {matchingProducts.map((p) => <ProductTile key={p.slug} product={p} sizeClass="w-full" />)}
          </div>
        </section>
      )}

      {/* Reviews Section */}
      <div className="mt-16 md:mt-24 border-t border-black/10 pt-14 md:pt-16">
        <Reviews slug={product.slug} />
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="px-4 sm:px-8 lg:px-12 max-w-[1680px] mx-auto mt-16 md:mt-24 border-t border-black/10 pt-10">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 className="text-lg sm:text-xl font-bold tracking-[-0.03em] text-black uppercase">
              You Might Also Like
            </h2>
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-black/45">
              MORE FROM THE DROP
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5 sm:gap-2">
            {related.map((p) => <ProductTile key={p.slug} product={p} sizeClass="w-full" />)}
          </div>
        </section>
      )}

    </div>
  );
}
