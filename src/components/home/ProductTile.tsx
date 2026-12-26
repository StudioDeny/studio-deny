import { useMemo, useRef, useState } from "react";
import { skeletonStyle } from "@/lib/skeleton";
import { Link } from "@tanstack/react-router";
import { CaretLeft as ChevronLeft, CaretRight as ChevronRight, ShoppingBag } from "@phosphor-icons/react";
import { getVariantStock, type Product, type VariantStock } from "@/lib/productsStore";
import { useCart } from "@/context/CartContext";
import { useQuickAdd } from "@/context/QuickAddContext";
import { responsiveImage } from "@/lib/image";
import { useTouchHover } from "@/hooks/useTouchHover";
import { playSlide } from "@/lib/sfx";
import { shortBadgeLabel } from "@/lib/cardLabels";
import { ProductCardFooter } from "@/components/product/ProductCardFooter";

// One product card used by every product carousel on the homepage
// (Best Sellers, New Arrivals, Sale). Photo on top; name and price below it.

export function ProductTile({ product, sizeClass }: { product: Product & { tag?: string }; sizeClass: string }) {
  const { add } = useCart();
  const { openQuickAdd } = useQuickAdd();
  const [mouseHover, setHover] = useState(false);
  // Phones: touching the tile and scrolling counts as hovering it.
  const { ref: tileRef, touchHover } = useTouchHover<HTMLAnchorElement>();
  const hover = mouseHover || touchHover;
  const [showSizes, setShowSizes] = useState(false);
  const [sizeOptions, setSizeOptions] = useState<VariantStock[]>([]);

  // All product photos (main image, hover image, gallery)
  const photos = useMemo(() => {
    const list = [
      product.image,
      product.hoverImage,
      ...(product.gallery ?? []).map((g) => g.url),
    ].filter(Boolean);
    return Array.from(new Set(list));
  }, [product.image, product.hoverImage, product.gallery]);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const prevPhoto = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    playSlide();
    setActivePhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const nextPhoto = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    playSlide();
    setActivePhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (photos.length <= 1) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (photos.length <= 1 || !touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        setActivePhotoIndex((prev) => (prev + 1) % photos.length);
      } else {
        setActivePhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
      }
    }
  };

  const handleQuickAdd = (opt: VariantStock) => {
    if (!opt.inStock) return;
    add(product, opt.size, 1, opt.variantId, opt.stock);
    setShowSizes(false);
  };

  return (
    <Link
      to="/product/$slug"
      params={{ slug: product.slug }}
      ref={tileRef}
      className={`group relative shrink-0 flex flex-col text-left ${sizeClass}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => { setHover(false); setShowSizes(false); }}
    >
      {/* Photo area */}
      <div
        className="relative aspect-[3/4] md:aspect-auto md:h-[486px] lg:h-[540px] shrink-0 overflow-hidden bg-[#EFEFF1] rounded-xl"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Product Photos Stack with Crossfade */}
        <div aria-hidden="true" className="absolute inset-0 media-shimmer" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 rounded-xl ring-1 ring-inset ring-black/[0.06]" />
        {photos.map((src, i) => (
          <img
            key={src + i}
            {...responsiveImage(src, { maxWidth: 828, sizes: "(min-width: 1024px) 380px, (min-width: 768px) 350px, (min-width: 640px) 310px, 260px" })}
            style={skeletonStyle}
            alt={i === 0 ? product.name : ""}
            loading="lazy"
            decoding="async"
            className={`absolute inset-0 w-full h-full object-cover object-top transition-all duration-500 ease-out ${i === activePhotoIndex ? "opacity-100 scale-100 group-hover:scale-[1.03]" : "opacity-0 scale-105 pointer-events-none"
              }`}
          />
        ))}

        {product.tag && (
          <span
            className="absolute top-2.5 left-2.5 z-10 font-medium uppercase text-zinc-900 bg-white/80 backdrop-blur-sm border border-black/[0.06] px-2 py-[3px] leading-none rounded-full text-[8px] tracking-[0.12em]"
          >
            {shortBadgeLabel(product.tag)}
          </span>
        )}

        {photos.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous product image"
              onClick={prevPhoto}
              className="group/arrow hidden md:flex absolute left-2.5 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full items-center justify-center bg-white/75 backdrop-blur-md border border-white/50 text-zinc-900 shadow-md opacity-0 -translate-x-2 scale-90 group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 hover:bg-black hover:text-white hover:border-black hover:scale-110 active:scale-95 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              <ChevronLeft className="size-4 transition-transform duration-200 group-hover/arrow:-translate-x-0.5" />
            </button>
            <button
              type="button"
              aria-label="Next product image"
              onClick={nextPhoto}
              className="group/arrow hidden md:flex absolute right-2.5 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full items-center justify-center bg-white/75 backdrop-blur-md border border-white/50 text-zinc-900 shadow-md opacity-0 translate-x-2 scale-90 group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 hover:bg-black hover:text-white hover:border-black hover:scale-110 active:scale-95 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              <ChevronRight className="size-4 transition-transform duration-200 group-hover/arrow:translate-x-0.5" />
            </button>
            <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
              {photos.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-[2px] rounded-full transition-all duration-200 ${idx === activePhotoIndex ? "w-4 bg-white" : "w-2 bg-white/45"
                    }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Quick Add — minimal icon-only circle */}
        <button
          type="button"
          aria-label="Quick add to cart"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); openQuickAdd(product); }}
          className={`absolute bottom-2.5 right-2.5 z-20 size-8 rounded-full flex items-center justify-center bg-white/80 backdrop-blur-md border border-black/[0.08] text-zinc-950 shadow-sm hover:bg-zinc-950 hover:text-white hover:border-zinc-950 hover:scale-105 active:scale-95 transition-all duration-250 ease-out ${hover ? "md:opacity-100 md:translate-y-0" : "md:opacity-0 md:translate-y-1 opacity-100"
            }`}
        >
          <ShoppingBag className="size-3.5" weight="regular" />
        </button>

        <div
          className={`absolute inset-x-0 bottom-0 z-20 transition-all duration-300 ${showSizes ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"
            }`}
        >
          <div className="flex flex-wrap justify-center gap-1 p-2 bg-background/95 backdrop-blur-sm">
            {sizeOptions.map((opt) => (
              <button
                key={opt.variantId ?? opt.size}
                disabled={!opt.inStock}
                onClick={(e) => { e.preventDefault(); handleQuickAdd(opt); }}
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition-colors ${opt.inStock
                  ? "border-foreground/30 hover:bg-foreground hover:text-background"
                  : "border-border opacity-30 line-through cursor-not-allowed"
                  }`}
              >
                {opt.size}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ProductCardFooter product={product} />
    </Link>
  );
}
