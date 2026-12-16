import { Link } from "@tanstack/react-router";
import { skeletonStyle } from "@/lib/skeleton";
import { useRef, useState, useEffect } from "react";
import { Heart, ShoppingBag, CaretLeft, CaretRight } from "@phosphor-icons/react";
import { getVariantStock, type Product, type VariantStock } from "@/lib/productsStore";
import { useCart, formatINR } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

import { useQuickAdd } from "@/context/QuickAddContext";
import { responsiveImage } from "@/lib/image";
import { useTouchHover } from "@/hooks/useTouchHover";
import { playSlide } from "@/lib/sfx";
import { shortBadgeLabel, shortProductName } from "@/lib/cardLabels";

export function ProductCard({
  product,
  index = 0,
  priority = false,
  imageSizes = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
}: {
  product: Product;
  index?: number;
  /** First row of a grid: load the main photo eagerly instead of lazily. */
  priority?: boolean;
  /** How wide the card renders, for picking the image resolution. */
  imageSizes?: string;
}) {
  const { add } = useCart();
  const { openQuickAdd } = useQuickAdd();
  const { has, toggle } = useWishlist();
  const [mouseHover, setHover] = useState(false);
  // Phones: touching the card and scrolling counts as hovering it.
  const { ref: cardRef, touchHover, clear: clearTouchHover } = useTouchHover<HTMLDivElement>({ verticalOnly: true });
  const hover = mouseHover || touchHover;
  const wished = has(product.slug);
  const [showSizes, setShowSizes] = useState(false);
  const [sizeOptions, setSizeOptions] = useState<VariantStock[]>([]);
  const [added, setAdded] = useState(false);

  // Desktop: arrow-navigable photo stack (image, hover image, gallery) with dots on hover.
  // Mobile: swipeable photo strip (image, hover image, gallery) with dots.
  const allPhotos = Array.from(new Set([product.image, product.hoverImage, ...(product.gallery ?? []).map((g) => g.url)].filter(Boolean)));
  const mobilePhotos = allPhotos;
  const [desktopPhotoIndex, setDesktopPhotoIndex] = useState(0);
  const prevDesktopPhoto = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    playSlide();
    setDesktopPhotoIndex((prev) => (prev - 1 + allPhotos.length) % allPhotos.length);
  };
  const nextDesktopPhoto = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    playSlide();
    setDesktopPhotoIndex((prev) => (prev + 1) % allPhotos.length);
  };
  const [mobilePhotoIndex, setMobilePhotoIndex] = useState(0);
  const mobileScrollerRef = useRef<HTMLDivElement>(null);
  const handleMobileScroll = () => {
    const el = mobileScrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    setMobilePhotoIndex(i);
    if (i > 0) clearTouchHover(); // swiping the photos takes over from the hover photo
  };
  // Touch-hover on a phone shows the second photo over the first, like the
  // desktop hover. Mounted on first use so it doesn't load for every card.
  const [touchPhotoUsed, setTouchPhotoUsed] = useState(false);
  useEffect(() => { if (touchHover) setTouchPhotoUsed(true); }, [touchHover]);
  const touchPhotoOn = touchHover && mobilePhotoIndex === 0 && mobilePhotos.length > 1;
  const shownMobileIndex = touchPhotoOn ? 1 : mobilePhotoIndex;

  const hasDiscount = product.compareAt && product.compareAt > product.price;
  const discountPct = hasDiscount ? Math.round(((product.compareAt! - product.price) / product.compareAt!) * 100) : 0;
  // A "SALE" badge becomes the dynamic %-off instead; other badges (NEW
  // DROP/LAST PIECE/SOLD OUT) are unaffected and still render top-left.
  const showPctBadge = product.badge === "SALE" && hasDiscount;
  const topLeftBadge = product.badge && product.badge !== "SALE" ? product.badge : null;
  const tag = (product as Product & { tag?: string }).tag;

  const handleOpenSizes = () => {
    setShowSizes(true);
    getVariantStock(product.slug, product.sizes, product.categoryId).then(setSizeOptions);
  };

  const handleQuickAdd = (opt: VariantStock) => {
    if (!opt.inStock) return;
    add(product, opt.size, 1, opt.variantId, opt.stock);
    setShowSizes(false);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  const activeDesktopIndex = desktopPhotoIndex;

  return (
    <div
      ref={cardRef}
      className="group relative animate-in fade-in slide-in-from-bottom-3 duration-600"
      style={{ animationDelay: `${index * 80}ms`, animationFillMode: "both" }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => { setHover(false); setShowSizes(false); }}
    >
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        id={`product-card-${product.slug}`}
        className="block"
      >
        {/* Image container */}
        <div
          className="relative overflow-hidden rounded-2xl media-shimmer ring-1 ring-inset ring-black/[0.06]"
          style={{ aspectRatio: "3/4" }}
        >
          {/* Desktop: crossfade between product photos with hover arrows */}
          <div className="hidden md:block absolute inset-0">
            {allPhotos.map((url, i) => (
              <img
                key={url + i}
                {...responsiveImage(url, { maxWidth: 1280, sizes: imageSizes })}
                style={skeletonStyle}
                alt={i === 0 ? product.name : ""}
                loading={i === 0 && priority ? "eager" : "lazy"}
                decoding="async"
                className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ease-out ${i === activeDesktopIndex ? "opacity-100 scale-100 group-hover:scale-[1.03]" : "opacity-0 scale-[1.03] pointer-events-none"
                  }`}
              />
            ))}
            {allPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous product image"
                  onClick={prevDesktopPhoto}
                  className="group/arrow flex absolute left-2.5 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full items-center justify-center bg-white/75 backdrop-blur-md border border-white/50 text-zinc-900 shadow-md opacity-0 -translate-x-2 scale-90 group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 hover:bg-black hover:text-white hover:border-black hover:scale-110 active:scale-95 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <CaretLeft className="size-4 transition-transform duration-200 group-hover/arrow:-translate-x-0.5" weight="bold" />
                </button>
                <button
                  type="button"
                  aria-label="Next product image"
                  onClick={nextDesktopPhoto}
                  className="group/arrow flex absolute right-2.5 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full items-center justify-center bg-white/75 backdrop-blur-md border border-white/50 text-zinc-900 shadow-md opacity-0 translate-x-2 scale-90 group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 hover:bg-black hover:text-white hover:border-black hover:scale-110 active:scale-95 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <CaretRight className="size-4 transition-transform duration-200 group-hover/arrow:translate-x-0.5" weight="bold" />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  {allPhotos.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1 rounded-full transition-all duration-200 ${
                        idx === activeDesktopIndex ? "w-3 bg-white" : "w-1 bg-white/55"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Mobile: swipeable photo strip + dot pagination (no hover on touch) */}
          <div
            ref={mobileScrollerRef}
            onScroll={handleMobileScroll}
            className="md:hidden absolute inset-0 flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
          >
            {mobilePhotos.map((url, i) => (
              <img
                key={url + i}
                {...responsiveImage(url, { maxWidth: 1280, sizes: imageSizes })}
                style={skeletonStyle}
                alt={i === 0 ? product.name : ""}
                loading={i === 0 && priority ? "eager" : "lazy"}
                decoding="async"
                className="w-full h-full object-cover shrink-0 snap-center"
              />
            ))}
          </div>
          {touchPhotoUsed && mobilePhotos.length > 1 && (
            <img
              {...responsiveImage(mobilePhotos[1], { maxWidth: 1280, sizes: imageSizes })}
              alt=""
              aria-hidden
              decoding="async"
              className={`md:hidden absolute inset-0 w-full h-full object-cover pointer-events-none transition-all duration-500 ease-out ${touchPhotoOn ? "opacity-100 scale-100" : "opacity-0 scale-[1.03]"}`}
            />
          )}
          {mobilePhotos.length > 1 && (
            <div className="md:hidden absolute bottom-2 inset-x-0 flex items-center justify-center gap-1 z-[1]">
              {mobilePhotos.map((_, i) => (
                <span
                  key={i}
                  className={`size-1.5 rounded-full transition-colors ${i === shownMobileIndex ? "bg-white" : "bg-white/40"}`}
                />
              ))}
            </div>
          )}

          {/* Badges / Tags */}
          {(topLeftBadge || product.isBestSeller || tag) && (
            <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
              {tag && (
                <span className="font-medium px-2 py-[3px] bg-white/80 backdrop-blur-sm border border-black/[0.06] text-zinc-900 uppercase leading-none rounded-full text-[8px] tracking-[0.12em]">
                  {shortBadgeLabel(tag)}
                </span>
              )}
              {product.isBestSeller && (
                <span className="font-medium px-2 py-[3px] bg-white/80 backdrop-blur-sm border border-black/[0.06] text-zinc-900 uppercase leading-none rounded-full text-[8px] tracking-[0.12em]">
                  TOP
                </span>
              )}
              {topLeftBadge && (
                <span
                  className={`font-medium px-2 py-[3px] leading-none rounded-full backdrop-blur-sm uppercase text-[8px] tracking-[0.12em] ${
                    topLeftBadge === "SOLD OUT"
                      ? "bg-zinc-950/75 text-white/90 border border-white/10"
                      : "bg-white/80 border border-black/[0.06] text-zinc-900"
                  }`}
                >
                  {shortBadgeLabel(topLeftBadge)}
                </span>
              )}
            </div>
          )}

          {/* Dynamic discount badge — replaces the SALE badge, bottom-left */}
          {showPctBadge && (
            <span className="absolute bottom-2.5 left-2.5 bg-zinc-950/75 backdrop-blur-sm border border-white/15 text-white font-medium px-2 py-[3px] leading-none rounded-full text-[8px] tracking-[0.08em]">
              -{discountPct}%
            </span>
          )}

          {/* Wishlist — plain heart, no box */}
          <button
            aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
            onClick={(e) => { e.preventDefault(); toggle(product.slug); }}
            className={`absolute top-2.5 right-2.5 p-1.5 transition-all duration-300 ease-out ${wished ? "text-accent opacity-100" : "text-white/70 hover:text-primary opacity-90 hover:opacity-100"
              }`}
          >
            <Heart className="size-4 drop-shadow" weight={wished ? "fill" : "regular"} />
          </button>

          {/* Quick add button */}
          <button
            aria-label="Quick add to cart"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); openQuickAdd(product); }}
            className={`absolute bottom-2.5 right-2.5 h-8 px-2.5 md:px-3 rounded-full flex items-center justify-center gap-1.5 transition-all duration-300 ease-out ${hover ? "md:opacity-100 md:translate-y-0" : "md:opacity-0 md:translate-y-1 opacity-100"
              } bg-white/85 backdrop-blur-md border border-black/10 text-zinc-950 hover:bg-zinc-950 hover:text-white`}
          >
            <ShoppingBag className="size-3.5" weight="regular" />
            <span className="hidden md:inline text-[10px] font-medium tracking-[0.14em] uppercase">Quick Add</span>
          </button>

          <div
            className={`absolute inset-x-0 bottom-0 transition-all duration-300 ease-out ${showSizes ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"
              }`}
          >
            <div className="flex flex-wrap justify-center gap-1.5 p-2.5 bg-background/95 backdrop-blur-sm">
              {sizeOptions.map((opt) => (
                <button
                  key={opt.variantId ?? opt.size}
                  disabled={!opt.inStock}
                  onClick={(e) => { e.preventDefault(); handleQuickAdd(opt); }}
                  className={`rounded-full px-3.5 py-1.5 text-mono font-semibold border transition-colors ${opt.inStock
                    ? "border-foreground/30 hover:bg-foreground hover:text-background"
                    : "border-border opacity-30 line-through cursor-not-allowed"
                    }`}
                  style={{ fontSize: "11px" }}
                >
                  {opt.size}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Studio Deny 2-column architectural footer: Name + Price on row 1, Category + Swatches on row 2 */}
        <div className="mt-2.5 px-0.5 flex flex-col gap-1 min-w-0">
          <div className="flex items-baseline justify-between gap-3">
            <h3
              title={product.name}
              className="font-medium text-xs sm:text-[13px] leading-snug text-zinc-950 group-hover:text-zinc-600 transition-colors tracking-[-0.01em] truncate"
            >
              {shortProductName(product.name)}
            </h3>

            <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums">
              <span className="font-normal text-xs sm:text-[13px] text-zinc-700">{formatINR(product.price)}</span>
              {hasDiscount && (
                <span className="hidden sm:inline text-zinc-400 line-through text-[11px]">
                  {formatINR(product.compareAt!)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 min-h-[14px]">
            <span className="hidden sm:inline text-[10px] tracking-[0.14em] uppercase text-zinc-400 truncate">
              {product.category}
            </span>
            {product.colors && product.colors.length > 0 && (
              <div className="flex items-center gap-1.5 shrink-0">
                {product.colors.slice(0, 4).map((c) => (
                  <span
                    key={c.name}
                    className="group/swatch relative inline-flex items-center justify-center"
                  >
                    <span
                      className="size-2.5 rounded-full ring-1 ring-black/15 transition-transform duration-200 group-hover/swatch:scale-125"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-zinc-950/90 backdrop-blur-sm px-2 py-0.5 text-[9px] font-medium tracking-[0.08em] text-white opacity-0 translate-y-1 group-hover/swatch:opacity-100 group-hover/swatch:translate-y-0 transition-all duration-150 z-30">
                      {c.name}
                    </span>
                  </span>
                ))}
                {product.colors.length > 4 && (
                  <span className="text-[10px] text-zinc-400">+{product.colors.length - 4}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}
