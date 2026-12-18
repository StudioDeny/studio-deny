import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { skeletonStyle } from "@/lib/skeleton";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { X, Heart } from "@phosphor-icons/react";
import type { Product } from "@/lib/productsStore";
import { useCart, formatINR } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { RichText } from "@/components/ui/RichText";
import { responsiveImage } from "@/lib/image";

interface Props {
  product: Product;
  open: boolean;
  onClose: () => void;
}

export function QuickViewModal({ product, open, onClose }: Props) {
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const wished = has(product.slug);

  useEffect(() => {
    if (open) { setSize(null); setColor(null); setAdded(false); }
  }, [open, product.slug]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleAdd = () => {
    if (!size) return;
    add(product, size);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return createPortal(
    <div
      data-overlay
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22 }}
        className="absolute inset-0 bg-black/50 backdrop-blur-md"
      />
      <motion.div
        initial={{ y: 32, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full sm:max-w-[680px] bg-white/85 backdrop-blur-2xl border border-white/60 shadow-2xl overflow-hidden rounded-t-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 size-8 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground transition-colors"
          aria-label="Close"
        >
          <X className="size-4" />
        </button>

        <div className="grid sm:grid-cols-2">
          {/* Image */}
          <div className="relative hidden sm:block overflow-hidden rounded-xl m-2" style={{ aspectRatio: "4/5", background: "var(--color-surface)" }}>
            <img {...responsiveImage(product.image, { maxWidth: 1080, sizes: "340px" })} style={skeletonStyle} alt={product.name} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" />
            {(product.badge || product.isBestSeller || (product as any).tag) && (
              <div className="absolute top-3 left-3 flex flex-col items-start gap-1">
                {(product as any).tag && (
                  <span
                    className="font-semibold px-2 py-0.5 bg-white/85 backdrop-blur-md border border-white/40 text-zinc-950 uppercase leading-none shadow-xs rounded-full text-[9px] tracking-[0.12em]"
                  >
                    {String((product as any).tag).toUpperCase()}
                  </span>
                )}
                {product.isBestSeller && (
                  <span
                    className="font-medium px-2 py-0.5 bg-accent text-accent-foreground leading-none rounded-full text-[9px] tracking-[0.14em]"
                  >
                    BEST SELLER
                  </span>
                )}
                {product.badge && (
                  <span
                    className="font-medium px-2 py-0.5 bg-primary text-primary-foreground leading-none rounded-full text-[9px] tracking-[0.14em]"
                  >
                    {product.badge}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-6 flex flex-col">
            <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-400">
              {product.category.toUpperCase()}
            </div>
            <h2 className="mt-1.5 font-medium tracking-[-0.02em] text-zinc-950 leading-tight text-2xl sm:text-[26px]">
              {product.name}
            </h2>
            <div className="mt-2.5 flex items-baseline gap-2.5 tabular-nums">
              <span className="text-lg font-semibold text-zinc-950">{formatINR(product.price)}</span>
              {product.compareAt && (
                <>
                  <span className="text-zinc-400 line-through text-sm">{formatINR(product.compareAt)}</span>
                  <span className="rounded-full bg-zinc-950 text-white font-semibold px-2 py-0.5 text-[10px] tracking-[0.08em]">
                    -{Math.round(((product.compareAt - product.price) / product.compareAt) * 100)}%
                  </span>
                </>
              )}
            </div>
            <RichText
              html={product.description}
              className="mt-3.5 text-zinc-600 leading-relaxed line-clamp-3 text-[13px]"
            />

            {/* Colors */}
            {product.colors && product.colors.length > 0 && (
              <div className="mt-5">
                <div className="text-[10px] font-medium tracking-[0.18em] uppercase text-zinc-500 mb-2">
                  Color · {color ? (product.colors.find((c) => c.name === color)?.name ?? product.colors[0].name) : product.colors[0].name}
                </div>
                <div className="flex gap-2">
                  {product.colors.map((c) => {
                    const isSel = color ? color === c.name : c.name === product.colors[0].name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setColor(c.name)}
                        title={c.name}
                        className={`size-7 rounded-full transition-all flex items-center justify-center p-0.5 border ${
                          isSel ? "border-zinc-950 ring-1 ring-zinc-950/20" : "border-black/15 hover:border-zinc-950/60"
                        }`}
                      >
                        <span className="w-full h-full block rounded-full" style={{ backgroundColor: c.hex }} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sizes */}
            <div className="mt-5">
              <div className="text-[10px] font-medium tracking-[0.18em] uppercase text-zinc-500 mb-2.5">
                Select Size
              </div>
              <div className="grid grid-cols-4 gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`h-9 rounded-full border text-xs font-medium transition-all duration-150 ${
                      size === s
                        ? "bg-zinc-950 text-white border-zinc-950"
                        : "border-black/12 text-zinc-700 hover:border-zinc-950 bg-white/70"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-5 flex gap-2">
              <button
                onClick={handleAdd}
                disabled={!size}
                className={`flex-1 h-11 rounded-full text-xs font-medium tracking-[0.14em] uppercase transition-all duration-300 ${
                  added
                    ? "bg-emerald-600 text-white"
                    : size
                    ? "bg-zinc-950 text-white hover:bg-zinc-800"
                    : "bg-black/[0.04] border border-black/10 text-zinc-400 cursor-not-allowed"
                }`}
              >
                {added ? "✓ Added to Bag" : "Add to Bag"}
              </button>
              <button
                onClick={() => toggle(product.slug)}
                aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
                className={`w-11 h-11 rounded-full border flex items-center justify-center transition-all ${
                  wished ? "border-zinc-950 bg-zinc-950/5 text-zinc-950" : "border-black/12 text-zinc-500 hover:border-zinc-950 hover:text-zinc-950"
                }`}
              >
                <Heart className={`size-4 ${wished ? "text-zinc-950" : ""}`} weight={wished ? "fill" : "regular"} />
              </button>
            </div>

            <Link
              to="/product/$slug"
              params={{ slug: product.slug }}
              onClick={onClose}
              className="mt-4 text-[11px] font-medium tracking-[0.14em] uppercase text-zinc-500 hover:text-zinc-950 flex items-center gap-1.5 transition-colors self-start"
            >
              View Full Details
            </Link>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body
  );
}
