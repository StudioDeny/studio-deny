import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import type { Product, VariantStock } from "@/lib/productsStore";
import { getVariantStock } from "@/lib/productsStore";
import { useCart, formatINR } from "@/context/CartContext";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, ShoppingBag, Ruler } from "lucide-react";
import { responsiveImage, thumbImage } from "@/lib/image";

/* ─────────────────────────── Types ──────────────────────────── */
type QuickAddContextType = {
  openQuickAdd: (product: Product) => void;
  closeQuickAdd: () => void;
};

const QuickAddContext = createContext<QuickAddContextType | undefined>(undefined);

/* ────────────────── useMediaQuery hook ──────────────────────── */
function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(query).matches : false
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, [query]);
  return matches;
}

/* ─────────────────── Size Guide Table ───────────────────────── */
function SizeGuideContent({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-40 bg-white text-black p-6 flex flex-col overflow-y-auto">
      <div className="flex items-center justify-between mb-5 border-b border-black/10 pb-4 shrink-0">
        <h3 className="text-xs font-mono tracking-[0.2em] uppercase font-semibold flex items-center gap-2">
          <Ruler className="size-4" />
          SIZE GUIDE
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close size guide"
          className="p-2 text-black/60 hover:text-black -mr-2"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-xs font-mono border-collapse mb-5">
          <thead>
            <tr className="border-b border-black/10 text-left text-black/60">
              <th className="py-2">SIZE</th>
              <th className="py-2">CHEST</th>
              <th className="py-2">WAIST</th>
              <th className="py-2">LENGTH</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["XS", '34–36"', '28–30"', '27"'],
              ["S",  '36–38"', '30–32"', '28"'],
              ["M",  '38–40"', '32–34"', '29"'],
              ["L",  '40–42"', '34–36"', '30"'],
              ["XL", '42–44"', '36–38"', '31"'],
            ].map(([size, chest, waist, length]) => (
              <tr key={size} className="border-b border-black/5">
                <td className="py-2.5 font-semibold">{size}</td>
                <td className="py-2.5">{chest}</td>
                <td className="py-2.5">{waist}</td>
                <td className="py-2.5">{length}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-black/50 font-mono italic">
          * Standard luxury relaxed fit. Select your normal size.
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="cta cta-primary rounded-none w-full py-3.5 bg-black text-white font-mono text-xs tracking-widest uppercase font-semibold mt-5 shrink-0"
      >
        CLOSE
      </button>
    </div>
  );
}

/* ─────────────── Size Selector Grid ─────────────────────────── */
function SizeGrid({
  options,
  selected,
  loading,
  onSelect,
}: {
  options: VariantStock[];
  selected: string | null;
  loading: boolean;
  onSelect: (s: string) => void;
}) {
  if (loading) {
    return (
      <div className="flex gap-1.5 flex-wrap animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-9 w-10 bg-black/8 rounded-none" />
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const isSel = selected === opt.size;
        return (
          <button
            key={opt.variantId ?? opt.size}
            disabled={!opt.inStock}
            type="button"
            onClick={() => onSelect(opt.size)}
            className={`relative h-9 min-w-10 px-3 rounded-none font-mono text-[11px] tracking-wider transition-colors duration-150 flex items-center justify-center cursor-pointer ${
              !opt.inStock
                ? "text-black/30 line-through cursor-not-allowed border border-black/10 bg-neutral-50"
                : isSel
                ? "text-white font-semibold"
                : "border border-black/15 bg-white text-black hover:border-black font-medium"
            }`}
          >
            {isSel && opt.inStock && (
              <motion.span
                layoutId="quickadd-size-pill"
                transition={{ type: "spring", stiffness: 520, damping: 38 }}
                className="absolute inset-0 rounded-none bg-black"
              />
            )}
            <span className="relative z-10">{opt.size}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ═══════════════════ MOBILE FLOATING CARD ═══════════════════ */
const CARD_EASE = [0.22, 1, 0.36, 1] as const;

function MobileFloatingCard({
  product,
  sizeOptions,
  selectedSize,
  selectedColor,
  loadingSizes,
  addedSuccess,
  onClose,
  onSelectSize,
  onSelectColor,
  onAddToCart,
}: {
  product: Product;
  sizeOptions: VariantStock[];
  selectedSize: string | null;
  selectedColor?: string | null;
  loadingSizes: boolean;
  addedSuccess: boolean;
  onClose: () => void;
  onSelectSize: (s: string) => void;
  onSelectColor?: (c: string) => void;
  onAddToCart: () => void;
}) {
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const activeOpt = sizeOptions.find((o) => o.size === selectedSize);

  return (
    <div
      className="fixed inset-0 z-[130] flex items-end justify-center p-0"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick add ${product.name}`}
    >
      {/* Dimmed backdrop with blur */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        className="absolute inset-0 bg-black/48 backdrop-blur-[3px]"
        onClick={onClose}
      />

      {/* Editorial split bottom sheet: full-height portrait left + details right */}
      <motion.div
        initial={{ y: "100%", opacity: 0.7 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0.7 }}
        transition={{ duration: 0.34, ease: CARD_EASE }}
        className="relative z-10 w-full max-w-[460px] rounded-none bg-white text-black border-t border-black/15 flex flex-row items-stretch overflow-hidden"
        style={{
          maxHeight: "82dvh",
          minHeight: 330,
          boxShadow: "0 -18px 50px rgba(0,0,0,0.22)",
          willChange: "transform, opacity",
        }}
      >
        {/* ── Left: Full-Height Product Image ── */}
        <div className="relative w-[42%] shrink-0 bg-[#EFEFF2] overflow-hidden">
          <img
            src={thumbImage(product.image, 800)}
            alt={product.name}
            decoding="async"
            className="absolute inset-0 h-full w-full block object-cover object-top"
          />
        </div>

        {/* ── Right: Details, Selectors & CTA ── */}
        <div
          className="flex-1 min-w-0 flex flex-col justify-between p-3.5 overflow-y-auto overscroll-contain no-scrollbar"
          data-lenis-prevent
        >
          <div className="space-y-3">
            {/* Category + Close */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[9.5px] font-medium uppercase tracking-[0.14em] text-zinc-400 truncate">
                {product.category}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="size-7 shrink-0 rounded-none flex items-center justify-center border border-black/15 bg-white text-black hover:bg-black hover:text-white transition-colors"
              >
                <X className="size-3.5" strokeWidth={2} />
              </button>
            </div>

            {/* Name + Price */}
            <div>
              <h2 className="font-sans text-[13.5px] font-medium tracking-[-0.01em] text-zinc-950 leading-snug line-clamp-2 mb-1">
                {product.name}
              </h2>
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-[13px] font-medium text-zinc-950">
                  {formatINR(product.price)}
                </span>
                {product.compareAt && product.compareAt > product.price && (
                  <span className="text-[11px] text-zinc-400 line-through">
                    {formatINR(product.compareAt)}
                  </span>
                )}
              </div>
            </div>

            <div className="border-t border-black/8" />

            {/* Color swatches */}
            {product.colors && product.colors.length > 0 && (
              <div>
                <span
                  className="font-mono text-black/50 uppercase tracking-widest block mb-1.5"
                  style={{ fontSize: 9 }}
                >
                  COLOR · {selectedColor ? (product.colors.find((c) => c.name === selectedColor)?.name ?? product.colors[0].name) : product.colors[0].name}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {product.colors.map((c) => {
                    const isSel = selectedColor ? selectedColor === c.name : c.name === product.colors[0].name;
                    return (
                      <button
                        type="button"
                        key={c.name}
                        title={c.name}
                        onClick={() => onSelectColor?.(c.name)}
                        className="relative size-7 shrink-0 rounded-none flex items-center justify-center p-1 cursor-pointer"
                      >
                        {isSel ? (
                          <motion.span
                            layoutId="quickadd-color-ring"
                            transition={{ type: "spring", stiffness: 520, damping: 38 }}
                            className="absolute inset-0 rounded-none border-2 border-black"
                          />
                        ) : (
                          <span className="absolute inset-0 rounded-none border border-black/15 hover:border-black/60 transition-colors" />
                        )}
                        <span
                          className="relative z-10 w-full h-full block rounded-none border border-black/10"
                          style={{ backgroundColor: c.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size selector */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className="font-mono text-black/55 uppercase tracking-widest"
                  style={{ fontSize: 9 }}
                >
                  SELECT SIZE
                </span>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide(true)}
                  className="font-mono text-black/45 hover:text-black underline underline-offset-4 transition-colors"
                  style={{ fontSize: 9.5 }}
                >
                  Size Guide
                </button>
              </div>

              <SizeGrid
                options={sizeOptions}
                selected={selectedSize}
                loading={loadingSizes}
                onSelect={onSelectSize}
              />

              {activeOpt?.inStock && activeOpt.stock > 0 && activeOpt.stock <= 3 && (
                <p
                  className="mt-2 font-mono tracking-widest text-amber-700 uppercase"
                  style={{ fontSize: 9 }}
                >
                  ONLY {activeOpt.stock} LEFT IN STOCK
                </p>
              )}
            </div>
          </div>

          {/* ── Bottom CTA ── */}
          <div className="pt-3.5 mt-3 border-t border-black/8 shrink-0">
            <button
              type="button"
              disabled={!selectedSize || (activeOpt && !activeOpt.inStock) || addedSuccess}
              onClick={onAddToCart}
              className={`w-full h-10 rounded-none font-mono text-[11px] font-medium tracking-[0.18em] uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-40 ${
                addedSuccess ? "bg-red-600 text-white" : "bg-black text-white hover:bg-black/85"
              }`}
            >
              {addedSuccess ? (
                <>
                  <Check className="size-4" />
                  <span>ADDED TO BAG</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="size-4" />
                  <span>{selectedSize ? "ADD TO BAG" : "SELECT A SIZE"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ── Size guide overlay ── */}
        <AnimatePresence>
          {showSizeGuide && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2, ease: CARD_EASE }}
              className="absolute inset-0 z-40"
            >
              <SizeGuideContent onClose={() => setShowSizeGuide(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

/* ═════════════════ DESKTOP / TABLET MODAL ═══════════════════ */
function DesktopModal({
  product,
  sizeOptions,
  selectedSize,
  selectedColor,
  loadingSizes,
  addedSuccess,
  isTablet,
  onClose,
  onSelectSize,
  onSelectColor,
  onAddToCart,
}: {
  product: Product;
  sizeOptions: VariantStock[];
  selectedSize: string | null;
  selectedColor?: string | null;
  loadingSizes: boolean;
  addedSuccess: boolean;
  isTablet: boolean;
  onClose: () => void;
  onSelectSize: (s: string) => void;
  onSelectColor?: (c: string) => void;
  onAddToCart: () => void;
}) {
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const activeOpt = sizeOptions.find((o) => o.size === selectedSize);

  const maxW = isTablet ? "560px" : "680px";

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`Quick add ${product.name}`}
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] as const }}
        className="relative w-full rounded-none bg-white text-black border border-black/15 overflow-hidden z-10 flex flex-row my-auto"
        style={{ maxWidth: maxW, maxHeight: isTablet ? "82vh" : "88vh" }}
      >
        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-3.5 right-3.5 z-30 size-8 rounded-none border border-black/15 bg-white hover:bg-black hover:text-white flex items-center justify-center text-black transition-colors cursor-pointer"
        >
          <X className="size-4" strokeWidth={1.75} />
        </button>

        {/* Image column — 48% width */}
        <div
          className="bg-neutral-100 shrink-0 overflow-hidden"
          style={{ width: "48%", aspectRatio: "3/4", maxHeight: isTablet ? "82vh" : "88vh" }}
        >
          <img
            {...responsiveImage(product.image, { maxWidth: 1600, sizes: "50vw" })}
            alt={product.name}
            decoding="async"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Details column */}
        <div
          className="flex flex-col justify-between bg-white overflow-y-auto"
          style={{ width: "52%", padding: isTablet ? "20px 24px" : "24px 28px" }}
          data-lenis-prevent
        >
          <div>
            <span className="text-[10px] font-mono tracking-[0.22em] text-black/45 uppercase block mb-2">
              {product.category}
            </span>
            <h2
              className="font-medium tracking-[-0.02em] text-black mb-2 leading-snug pr-8"
              style={{
                fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif",
                fontSize: isTablet ? "16px" : "18px",
              }}
            >
              {product.name}
            </h2>
            <div
              className="flex items-baseline gap-2.5 mb-5 text-sm tabular-nums"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              <span className="font-medium text-black">{formatINR(product.price)}</span>
              {product.compareAt && product.compareAt > product.price && (
                <span className="text-black/40 line-through text-xs">{formatINR(product.compareAt)}</span>
              )}
            </div>

            <div className="border-t border-black/10 mb-5" />

            {/* Color swatches */}
            {product.colors && product.colors.length > 0 && (
              <div className="mb-5">
                <span className="text-xs font-mono tracking-widest text-black/50 uppercase block mb-2">
                  COLOR · {selectedColor ? (product.colors.find((c) => c.name === selectedColor)?.name ?? product.colors[0].name) : product.colors[0].name}
                </span>
                <div className="flex gap-2">
                  {product.colors.map((c) => {
                    const isSel = selectedColor ? selectedColor === c.name : c.name === product.colors[0].name;
                    return (
                      <button
                        type="button"
                        key={c.name}
                        title={c.name}
                        onClick={() => onSelectColor?.(c.name)}
                        className="relative size-7 shrink-0 rounded-none flex items-center justify-center p-1 cursor-pointer"
                      >
                        {isSel ? (
                          <motion.span
                            layoutId="quickadd-color-ring"
                            transition={{ type: "spring", stiffness: 520, damping: 38 }}
                            className="absolute inset-0 rounded-none border-2 border-black"
                          />
                        ) : (
                          <span className="absolute inset-0 rounded-none border border-black/15 hover:border-black/60 transition-colors" />
                        )}
                        <span
                          className="relative z-10 w-full h-full block rounded-none border border-black/10"
                          style={{ backgroundColor: c.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sizes */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono tracking-widest text-black/60 uppercase">
                  SELECT SIZE
                </span>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide(true)}
                  className="text-xs font-mono text-black/55 hover:text-black underline underline-offset-4"
                >
                  Size Guide
                </button>
              </div>

              <SizeGrid
                options={sizeOptions}
                selected={selectedSize}
                loading={loadingSizes}
                onSelect={onSelectSize}
              />

              {activeOpt?.inStock && activeOpt.stock > 0 && activeOpt.stock <= 3 && (
                <p className="mt-3 text-xs font-mono tracking-widest text-amber-700 uppercase">
                  ONLY {activeOpt.stock} LEFT IN STOCK
                </p>
              )}
            </div>
          </div>

          {/* CTA */}
          <button
            type="button"
            disabled={!selectedSize || (activeOpt && !activeOpt.inStock) || addedSuccess}
            onClick={onAddToCart}
            className={`w-full h-11 rounded-none font-mono text-[11px] font-medium tracking-[0.18em] uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-40 ${
              addedSuccess ? "bg-red-600 text-white" : "bg-black text-white hover:bg-black/85"
            }`}
          >
            {addedSuccess ? (
              <>
                <Check className="size-4" />
                <span>ADDED TO BAG</span>
              </>
            ) : (
              <>
                <ShoppingBag className="size-4" />
                <span>{selectedSize ? "ADD TO BAG" : "SELECT SIZE"}</span>
              </>
            )}
          </button>
        </div>

        {/* Size guide overlay */}
        <AnimatePresence>
          {showSizeGuide && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40"
            >
              <SizeGuideContent onClose={() => setShowSizeGuide(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

/* ═══════════════════ PROVIDER ═══════════════════════════════ */
// Each colour has its own variant rows, so an unscoped list repeats every
// size once per colour and could put the wrong colour in the bag. Falls back
// to one entry per size (in-stock preferred) when no row matches the colour —
// single items, or older products whose rows carry a different colour name.
function scopeToColor(opts: VariantStock[], color: string | null): VariantStock[] {
  const norm = (s?: string | null) => (s ?? "").trim().toLowerCase();
  if (color) {
    const own = opts.filter((o) => norm(o.color) === norm(color));
    if (own.length > 0) return own;
  }
  const bySize = new Map<string, VariantStock>();
  for (const o of opts) {
    const cur = bySize.get(o.size);
    if (!cur || (!cur.inStock && o.inStock)) bySize.set(o.size, o);
  }
  return [...bySize.values()];
}

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [allOptions, setAllOptions] = useState<VariantStock[]>([]);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [loadingSizes, setLoadingSizes] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);

  const { add } = useCart();

  /* Breakpoint detection — no SSR flicker */
  const isMobile = useMediaQuery("(max-width: 767px)");
  const isTablet = useMediaQuery("(min-width: 768px) and (max-width: 1023px)");

  const openQuickAdd = useCallback((p: Product) => {
    setProduct(p);
    setSelectedSize(null);
    setSelectedColor(p.colors?.[0]?.name ?? null);
    setAddedSuccess(false);
    setLoadingSizes(true);
    getVariantStock(p.slug, p.sizes, p.categoryId).then((opts) => {
      setAllOptions(opts);
      setLoadingSizes(false);
    });
  }, []);

  const sizeOptions = useMemo(() => scopeToColor(allOptions, selectedColor), [allOptions, selectedColor]);

  // Keep the picked size if the colour still has it in stock, otherwise
  // pre-pick that colour's first in-stock size.
  useEffect(() => {
    setSelectedSize((cur) =>
      sizeOptions.some((o) => o.size === cur && o.inStock) ? cur : sizeOptions.find((o) => o.inStock)?.size ?? null,
    );
  }, [sizeOptions]);

  const closeQuickAdd = useCallback(() => {
    setProduct(null);
    setSelectedSize(null);
    setSelectedColor(null);
    setAddedSuccess(false);
    setAllOptions([]);
  }, []);

  /* ESC key + body scroll lock */
  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeQuickAdd(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [product, closeQuickAdd]);

  const handleAddToCart = useCallback(() => {
    if (!product || !selectedSize) return;
    const opt = sizeOptions.find((o) => o.size === selectedSize);
    if (!opt || !opt.inStock) return;
    add(product, selectedSize, 1, opt.variantId, opt.stock);
    setAddedSuccess(true);
    setTimeout(() => closeQuickAdd(), 1000);
  }, [product, selectedSize, sizeOptions, add, closeQuickAdd]);

  const sharedProps = {
    product: product!,
    sizeOptions,
    selectedSize,
    selectedColor,
    loadingSizes,
    addedSuccess,
    onClose: closeQuickAdd,
    onSelectSize: setSelectedSize,
    onSelectColor: setSelectedColor,
    onAddToCart: handleAddToCart,
  };

  return (
    <QuickAddContext.Provider value={{ openQuickAdd, closeQuickAdd }}>
      {children}

      <AnimatePresence>
        {product && (
          isMobile ? (
            <MobileFloatingCard key="mobile-card" {...sharedProps} />
          ) : (
            <DesktopModal key="desktop-modal" {...sharedProps} isTablet={isTablet} />
          )
        )}
      </AnimatePresence>
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd() {
  const context = useContext(QuickAddContext);
  if (!context) throw new Error("useQuickAdd must be used within a QuickAddProvider");
  return context;
}
