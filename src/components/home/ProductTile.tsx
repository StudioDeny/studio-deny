import { useMemo, useRef, useState } from "react";
import { skeletonStyle } from "@/lib/skeleton";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { getVariantStock, type Product, type VariantStock } from "@/lib/productsStore";
import { useCart, formatINR } from "@/context/CartContext";
import { useQuickAdd } from "@/context/QuickAddContext";
import { responsiveImage } from "@/lib/image";
import { useTouchHover } from "@/hooks/useTouchHover";
import { playSlide } from "@/lib/sfx";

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
      {/* Photo area: fills the card above the name and price */}
      <div
        className="relative h-[380px] sm:h-[440px] md:h-[480px] lg:h-[540px] shrink-0 overflow-hidden bg-surface rounded-2xl"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Product Photos Stack with Crossfade */}
        {photos.map((src, i) => (
          <img
            key={src + i}
            {...responsiveImage(src, { maxWidth: 828, sizes: "(min-width: 1024px) 380px, (min-width: 768px) 350px, (min-width: 640px) 310px, 260px" })}
            style={skeletonStyle}
            alt={i === 0 ? product.name : ""}
            loading="lazy"
            decoding="async"
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-400 ease-out ${i === activePhotoIndex ? "opacity-100 scale-100" : "opacity-0 scale-105 pointer-events-none"
              }`}
          />
        ))}

        {product.tag && (
          <span
            className="absolute top-2.5 left-2.5 z-10 font-medium uppercase text-zinc-900 bg-white/80 backdrop-blur-md border border-white/50 px-2.5 py-1 leading-none shadow-xs rounded-full"
            style={{ fontSize: "9px", letterSpacing: "0.14em" }}
          >
            {product.tag.toUpperCase()}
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
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
              {photos.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1 rounded-full transition-all duration-200 ${
                    idx === activePhotoIndex ? "w-3 bg-white" : "w-1 bg-white/55"
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Quick add — open centered modal */}
        <button
          aria-label="Quick add to cart"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); openQuickAdd(product); }}
          className={`absolute bottom-2 right-2 md:bottom-3 md:right-3 size-7 md:size-8 rounded-full flex items-center justify-center shadow-xs transition-all duration-300 z-20 ${hover ? "md:opacity-100 md:scale-100" : "md:opacity-0 md:scale-90 opacity-100"
            } bg-white/80 backdrop-blur-md border border-black/10 text-zinc-900 hover:bg-zinc-950 hover:text-white hover:border-zinc-950`}
        >
          <ShoppingBag className="size-3.5 md:size-4" strokeWidth={1.75} />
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
                className={`rounded-full px-2.5 py-1 text-mono font-semibold border transition-colors ${opt.inStock
                    ? "border-foreground/30 hover:bg-foreground hover:text-background"
                    : "border-border opacity-30 line-through cursor-not-allowed"
                  }`}
                style={{ fontSize: "10px" }}
              >
                {opt.size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Name and price, below the photo. Fixed photo height above keeps every card aligned while showing the full name. */}
      <div className="pt-3 px-0.5 flex flex-col items-start justify-start gap-0.5 text-left min-w-0">
        <p className="text-[13px] sm:text-sm font-medium tracking-[-0.01em] leading-snug text-zinc-900 group-hover:text-zinc-600 transition-colors">{product.name}</p>
        <p className="text-xs font-normal text-zinc-500">{formatINR(product.price)}</p>
      </div>
    </Link>
  );
}
