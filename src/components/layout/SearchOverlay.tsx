import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import type { RefObject } from "react";
import type { Product } from "@/lib/productsStore";
import type { MegaMenuCategory } from "@/lib/megaMenu";
import { formatINR, useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useWishlist } from "@/context/WishlistContext";
import { thumbImage } from "@/lib/image";

const QUICK_TERMS = ["Oversized", "Hoodie", "Motorsport", "Denim", "Caps", "Black", "Silver"];

type SearchOverlayProps = {
  open: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
  results: Product[];
  totalMatches: number;
  allProducts: Product[];
  categories: MegaMenuCategory[];
};

export function SearchOverlay({
  open,
  query,
  onQueryChange,
  onSubmit,
  onClose,
  inputRef,
  results,
  totalMatches,
  allProducts,
  categories,
}: SearchOverlayProps) {
  const trimmed = query.trim();
  const featured = allProducts.slice(0, 4);
  const { user } = useAuth();
  const { count: cartCount, open: openCart } = useCart();
  const { slugs: wishSlugs } = useWishlist();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-y-auto max-h-[calc(100svh-48px)] sm:max-h-[85svh] pb-6 sm:pb-0 border-t border-black/10 bg-white z-[99] border-b"
        >
          {/* Minimal Search Input Row with integrated Account / Wishlist / Bag / Close */}
          <form
            onSubmit={onSubmit}
            className="flex items-center gap-3 sm:gap-5 px-4 sm:px-8 lg:px-14 py-4 border-b border-black/10"
          >
            <MagnifyingGlass className="size-4 shrink-0 text-black/45" weight="regular" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search hoodies, oversized tees, denim, caps..."
              style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
              className="flex-1 bg-transparent text-base sm:text-lg tracking-[-0.02em] focus:outline-none placeholder:text-black/30 text-black font-normal"
            />
            {trimmed && (
              <button
                type="button"
                onClick={() => {
                  onQueryChange("");
                  inputRef.current?.focus();
                }}
                className="text-xs font-normal tracking-[-0.01em] text-black/55 hover:text-black transition-colors shrink-0 cursor-pointer"
              >
                Clear
              </button>
            )}

            <div
              style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
              className="hidden sm:flex items-center gap-5 shrink-0 pl-4 border-l border-black/10 text-xs font-normal tracking-[-0.01em]"
            >
              <Link
                to={user ? "/account" : "/login"}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 text-black/65 hover:text-black transition-colors"
              >
                <span>Account</span>
                {user && <span className="size-1.5 rounded-full bg-emerald-500" />}
              </Link>
              <Link
                to="/wishlist"
                onClick={onClose}
                className="inline-flex items-baseline gap-1 text-black/65 hover:text-black transition-colors"
              >
                <span>Wishlist</span>
                {wishSlugs.length > 0 && (
                  <span className="text-[10px] font-mono tabular-nums opacity-65">[{wishSlugs.length}]</span>
                )}
              </Link>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openCart();
                }}
                className="inline-flex items-baseline gap-1 text-black/65 hover:text-black transition-colors cursor-pointer"
              >
                <span>Bag</span>
                {cartCount > 0 && (
                  <span className="text-[10px] font-mono tabular-nums opacity-65">[{cartCount}]</span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="p-1 text-black/55 hover:text-black transition-colors shrink-0 cursor-pointer"
            >
              <X className="size-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="hidden sm:inline-flex items-center rounded-none border border-black/15 px-2 py-0.5 text-[10px] font-mono tracking-[0.1em] text-black/45 hover:text-black hover:border-black/40 transition-colors cursor-pointer"
            >
              ESC
            </button>
          </form>

          {/* Search Body */}
          <div data-lenis-prevent className="max-h-[calc(100vh-120px)] overflow-y-auto overscroll-contain bg-white">
            <div className="px-4 sm:px-8 lg:px-14 py-6 sm:py-8">
              {!trimmed ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                  {/* Left: Sharp Text-Only Quick Searches & Collections */}
                  <div className="lg:col-span-3 space-y-7">
                    <div>
                      <p className="text-[10.5px] font-mono tracking-[0.16em] uppercase text-black/40 mb-3">
                        Popular Searches
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {QUICK_TERMS.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              onQueryChange(term);
                              inputRef.current?.focus();
                            }}
                            style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
                            className="text-xs font-normal tracking-[-0.01em] text-black/65 hover:text-black hover:underline underline-offset-4 transition-colors cursor-pointer"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>

                    {categories.length > 0 && (
                      <div>
                        <p className="text-[10.5px] font-mono tracking-[0.16em] uppercase text-black/40 mb-3">
                          Collections
                        </p>
                        <div className="flex flex-col items-start gap-1.5">
                          {categories.map((cat) => (
                            <Link
                              key={cat.id}
                              to="/shop"
                              search={{ category: cat.label }}
                              onClick={onClose}
                              style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
                              className="text-xs font-normal tracking-[-0.01em] text-black/65 hover:text-black hover:underline underline-offset-4 transition-colors capitalize"
                            >
                              {cat.label}
                            </Link>
                          ))}
                          <Link
                            to="/shop"
                            onClick={onClose}
                            style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
                            className="text-xs font-medium tracking-[-0.01em] text-black underline underline-offset-4 hover:opacity-65 transition-opacity mt-1"
                          >
                            Shop all →
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Sharp Featured Pieces Grid */}
                  {featured.length > 0 && (
                    <div className="lg:col-span-9">
                      <div className="flex items-baseline justify-between mb-3 border-b border-black/[0.07] pb-2">
                        <p className="text-[10.5px] font-mono tracking-[0.16em] uppercase text-black/40">
                          Featured Pieces
                        </p>
                        <Link
                          to="/shop"
                          onClick={onClose}
                          style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
                          className="text-xs font-normal tracking-[-0.01em] text-black/80 hover:text-black transition-colors"
                        >
                          View all →
                        </Link>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {featured.map((p) => (
                          <SearchProductCard key={p.slug} product={p} onSelect={onClose} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : results.length === 0 ? (
                <div className="py-4 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-black/10">
                    <p className="text-sm text-black/60">
                      No pieces found for <span className="font-medium text-black">"{trimmed}"</span>
                    </p>
                    <Link
                      to="/shop"
                      onClick={onClose}
                      style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
                      className="text-xs font-normal tracking-[-0.01em] text-black underline underline-offset-4 hover:opacity-60 transition-opacity self-start"
                    >
                      Browse all pieces →
                    </Link>
                  </div>

                  {featured.length > 0 && (
                    <div>
                      <p className="text-[10.5px] font-mono tracking-[0.16em] uppercase text-black/40 mb-3">
                        You might like
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {featured.map((p) => (
                          <SearchProductCard key={p.slug} product={p} onSelect={onClose} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-black/[0.07] pb-2">
                    <p className="text-[10.5px] font-mono tracking-[0.16em] uppercase text-black/45 tabular-nums">
                      {totalMatches} {totalMatches === 1 ? "Result" : "Results"}
                    </p>
                    <button
                      type="button"
                      onClick={onSubmit}
                      style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
                      className="text-xs font-normal tracking-[-0.01em] text-black/80 hover:text-black transition-colors cursor-pointer"
                    >
                      View all results →
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    {results.map((p) => (
                      <SearchProductCard key={p.slug} product={p} onSelect={onClose} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SearchProductCard({ product, onSelect }: { product: Product; onSelect: () => void }) {
  return (
    <Link
      to="/product/$slug"
      params={{ slug: product.slug }}
      onClick={onSelect}
      className="group block"
    >
      <div className="aspect-[3/4] w-full overflow-hidden rounded-none bg-zinc-100/60">
        <img
          src={thumbImage(product.image, 420)}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
      <div className="pt-2.5 pb-0.5 flex items-baseline justify-between gap-2.5 min-w-0">
        <p
          style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
          className="text-[11.5px] sm:text-xs font-normal tracking-[-0.01em] text-black/85 group-hover:text-black transition-colors truncate"
        >
          {product.name}
        </p>
        <span
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          className="text-[11.5px] sm:text-xs font-medium tracking-[-0.01em] text-black tabular-nums shrink-0"
        >
          {formatINR(product.price)}
        </span>
      </div>
    </Link>
  );
}
