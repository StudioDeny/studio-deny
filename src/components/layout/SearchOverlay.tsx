import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import type { RefObject } from "react";
import type { Product } from "@/lib/productsStore";
import type { MegaMenuCategory } from "@/lib/megaMenu";
import { formatINR } from "@/context/CartContext";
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden border-t border-black/8 bg-white/92 backdrop-blur-2xl z-[99] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.14)]"
        >
          {/* Minimal Search Input Row */}
          <form
            onSubmit={onSubmit}
            className="flex items-center gap-3 px-4 sm:px-8 lg:px-14 py-3.5 sm:py-4 border-b border-black/8"
          >
            <MagnifyingGlass className="size-4 shrink-0 text-zinc-500" weight="regular" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search hoodies, oversized tees, denim, caps..."
              className="flex-1 bg-transparent text-sm sm:text-base tracking-[-0.01em] focus:outline-none placeholder:text-zinc-400 text-zinc-950 font-normal"
            />
            {trimmed && (
              <button
                type="button"
                onClick={() => {
                  onQueryChange("");
                  inputRef.current?.focus();
                }}
                className="text-[11px] font-medium tracking-[0.08em] uppercase text-zinc-500 hover:text-zinc-950 transition-colors shrink-0"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="p-1 text-zinc-500 hover:text-zinc-950 transition-colors shrink-0 sm:hidden"
            >
              <X className="size-4" />
            </button>
            <kbd className="hidden sm:inline-flex items-center rounded-full border border-black/10 bg-black/[0.03] px-2.5 py-0.5 text-[10px] font-medium tracking-[0.06em] text-zinc-400">
              ESC
            </kbd>
          </form>

          {/* Search Body */}
          <div data-lenis-prevent className="max-h-[calc(100vh-120px)] overflow-y-auto overscroll-contain">
            <div className="px-4 sm:px-8 lg:px-14 py-4 sm:py-5">
              {!trimmed ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
                  {/* Left: Quick Searches & Collections */}
                  <div className="lg:col-span-4 space-y-5">
                    <div>
                      <p className="text-[10.5px] font-medium tracking-[0.16em] uppercase text-zinc-400 mb-3">
                        Popular Searches
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_TERMS.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              onQueryChange(term);
                              inputRef.current?.focus();
                            }}
                            className="rounded-full bg-black/[0.04] hover:bg-zinc-950 hover:text-white text-zinc-700 px-3 py-1.5 text-xs font-medium tracking-[0.02em] transition-colors"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>

                    {categories.length > 0 && (
                      <div>
                        <p className="text-[10.5px] font-medium tracking-[0.16em] uppercase text-zinc-400 mb-2.5">
                          Collections
                        </p>
                        <div className="flex flex-wrap gap-x-5 gap-y-2">
                          {categories.map((cat) => (
                            <Link
                              key={cat.id}
                              to="/shop"
                              search={{ category: cat.label }}
                              onClick={onClose}
                              className="text-xs font-medium text-zinc-700 hover:text-zinc-950 pb-0.5 border-b border-transparent hover:border-zinc-950 transition-colors capitalize"
                            >
                              {cat.label}
                            </Link>
                          ))}
                          <Link
                            to="/shop"
                            onClick={onClose}
                            className="text-xs font-medium text-zinc-700 hover:text-zinc-950 pb-0.5 border-b border-black/20 hover:border-zinc-950 transition-colors"
                          >
                            Shop All
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Featured Pieces Preview Grid */}
                  {featured.length > 0 && (
                    <div className="lg:col-span-8">
                      <div className="flex items-baseline justify-between mb-3">
                        <p className="text-[10.5px] font-medium tracking-[0.16em] uppercase text-zinc-400">
                          Featured Pieces
                        </p>
                        <Link
                          to="/shop"
                          onClick={onClose}
                          className="text-[11px] font-medium tracking-[0.06em] text-zinc-600 hover:text-zinc-950 pb-0.5 border-b border-black/20 hover:border-zinc-950 transition-colors"
                        >
                          View all
                        </Link>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                        {featured.map((p) => (
                          <SearchProductCard key={p.slug} product={p} onSelect={onClose} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : results.length === 0 ? (
                <div className="py-6 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-black/8">
                    <p className="text-sm text-zinc-600">
                      No pieces found for <span className="font-medium text-zinc-950">"{trimmed}"</span>
                    </p>
                    <Link
                      to="/shop"
                      onClick={onClose}
                      className="text-xs font-medium tracking-[0.06em] text-zinc-700 hover:text-zinc-950 pb-0.5 border-b border-black/20 hover:border-zinc-950 transition-colors self-start"
                    >
                      Browse all pieces
                    </Link>
                  </div>

                  {featured.length > 0 && (
                    <div>
                      <p className="text-[10.5px] font-medium tracking-[0.16em] uppercase text-zinc-400 mb-3">
                        You might like
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                        {featured.map((p) => (
                          <SearchProductCard key={p.slug} product={p} onSelect={onClose} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-zinc-500 tabular-nums">
                      {totalMatches} {totalMatches === 1 ? "Result" : "Results"}
                    </p>
                    <button
                      type="button"
                      onClick={onSubmit}
                      className="text-xs font-medium tracking-[0.06em] text-zinc-800 hover:text-zinc-950 pb-0.5 border-b border-black/25 hover:border-zinc-950 transition-colors"
                    >
                      View all results
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3 sm:gap-4">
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
      <div className="aspect-[4/5] w-full overflow-hidden rounded-xl bg-black/[0.04]">
        <img
          src={thumbImage(product.image, 360)}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      </div>
      <div className="mt-2 px-0.5 flex items-baseline justify-between gap-2">
        <p className="text-xs font-medium text-zinc-950 truncate group-hover:text-zinc-600 transition-colors">
          {product.name}
        </p>
        <span className="text-xs font-normal text-zinc-700 tabular-nums shrink-0">
          {formatINR(product.price)}
        </span>
      </div>
      <p className="px-0.5 text-[10.5px] text-zinc-400 uppercase tracking-[0.08em] truncate">
        {product.category}
      </p>
    </Link>
  );
}
