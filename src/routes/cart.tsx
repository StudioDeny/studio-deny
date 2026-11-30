import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { skeletonStyle } from "@/lib/skeleton";
import { useCart, formatINR } from "@/context/CartContext";
import { getLoyaltySettings, DEFAULT_LOYALTY_SETTINGS } from "@/lib/settings";
import { Minus, Plus, Trash2, ArrowRight, ShieldCheck, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { thumbImage } from "@/lib/image";
import { playTap } from "@/lib/sfx";

export const Route = createFileRoute("/cart")({
  component: CartPage,
  head: () => ({ meta: [{ title: "Bag — STUDIO DENY" }, { name: "robots", content: "noindex, nofollow" }] }),
});

function CartPage() {
  const { items, remove, setQty, subtotal } = useCart();
  const navigate = useNavigate();
  // Same threshold checkout.tsx actually charges against (admin-configurable
  // at /admin/settings) — this used to hardcode ₹999 here, out of sync with
  // whatever checkout was really enforcing.
  const [freeShip, setFreeShip] = useState(DEFAULT_LOYALTY_SETTINGS.freeShipping);
  useEffect(() => { getLoyaltySettings().then((s) => setFreeShip(s.freeShipping)); }, []);
  const FREE_SHIP = freeShip;
  const remaining = Math.max(0, FREE_SHIP - subtotal);
  const pct = Math.min(100, (subtotal / FREE_SHIP) * 100);
  const shipping = subtotal >= FREE_SHIP ? 0 : 99;

  if (items.length === 0) {
    return (
      <section className="px-4 sm:px-8 lg:px-14 py-20 md:py-28 min-h-[60vh] flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl bg-white/80 backdrop-blur-md border border-black/8 p-10 sm:p-12 text-center shadow-2xs">
          <div className="size-12 rounded-full bg-black/[0.04] flex items-center justify-center mx-auto mb-5">
            <ShoppingBag className="size-5 text-zinc-500" />
          </div>
          <h1 className="font-medium text-xl sm:text-2xl tracking-[-0.02em] text-zinc-950 uppercase">
            Your Bag Is Empty
          </h1>
          <p className="mt-2.5 text-xs sm:text-sm text-zinc-500 leading-relaxed">
            Nothing to check out yet. Explore the latest drops and find your fit.
          </p>
          <Link
            to="/shop"
            className="mt-7 h-11 px-7 rounded-full bg-zinc-950 text-white hover:bg-zinc-800 transition-colors inline-flex items-center gap-2 text-mono text-[11px] font-medium tracking-[0.18em] uppercase"
          >
            BROWSE DROPS <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </section>
    );
  }

  const totalQty = items.reduce((sum, it) => sum + it.qty, 0);

  return (
    <section className="px-4 sm:px-8 lg:px-14 pt-6 md:pt-10 pb-20 max-w-[1680px] mx-auto">
      {/* Minimal Centered Header */}
      <header className="mb-8 md:mb-12 max-w-2xl mx-auto text-center">
        <div className="text-mono text-[10px] tracking-[0.28em] text-zinc-500 uppercase mb-2">
          YOUR BAG · {totalQty} {totalQty === 1 ? "ITEM" : "ITEMS"}
        </div>
        <h1
          className="font-medium tracking-[-0.025em] text-zinc-950 uppercase"
          style={{ fontSize: "clamp(1.75rem, 3vw, 2.5rem)", lineHeight: 1.08 }}
        >
          SHOPPING BAG
        </h1>
      </header>

      <div className="grid lg:grid-cols-[1fr_400px] gap-6 lg:gap-10 items-start">
        {/* Cart Items Column */}
        <div className="space-y-5">
          {/* Shipping Progress Bar */}
          <div className="rounded-2xl bg-white/80 backdrop-blur-md border border-black/8 p-5 shadow-2xs">
            {subtotal >= FREE_SHIP ? (
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 text-emerald-700 px-3 py-1 text-mono text-[10px] font-medium tracking-[0.18em] uppercase">
                <span className="size-1.5 bg-emerald-600 rounded-full" />
                Free shipping unlocked
              </div>
            ) : (
              <p className="text-mono text-[11px] tracking-[0.14em] uppercase text-zinc-600">
                Add <span className="text-zinc-950 font-semibold">{formatINR(remaining)}</span> more for free shipping
              </p>
            )}
            <div className="mt-3.5 h-1.5 rounded-full overflow-hidden bg-black/[0.06]">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${pct}%`,
                  backgroundColor: pct >= 100 ? "#059669" : "#09090b",
                }}
              />
            </div>
          </div>

          {/* Items List */}
          <ul className="rounded-2xl bg-white/80 backdrop-blur-md border border-black/8 divide-y divide-black/8 px-5 sm:px-6 shadow-2xs">
            {items.map((it) => (
              <li key={it.product.slug + it.size} className="py-5 sm:py-6 flex gap-4 sm:gap-6 group">
                <Link
                  to="/product/$slug"
                  params={{ slug: it.product.slug }}
                  className="w-24 sm:w-28 overflow-hidden rounded-xl shrink-0 border border-black/8 bg-surface block relative"
                  style={{ aspectRatio: "4/5" }}
                >
                  <img
                    src={thumbImage(it.product.image, 320)}
                    style={skeletonStyle}
                    alt={it.product.name}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                  <div className="flex justify-between items-start gap-4">
                    <div className="min-w-0">
                      <div className="text-mono text-[10px] tracking-[0.2em] uppercase text-zinc-400 mb-1">
                        {it.product.category}
                      </div>
                      <Link
                        to="/product/$slug"
                        params={{ slug: it.product.slug }}
                        className="font-medium text-zinc-950 hover:text-zinc-600 transition-colors text-sm sm:text-base leading-snug block"
                      >
                        {it.product.name}
                      </Link>
                      <span className="inline-block mt-2 rounded-full bg-black/[0.04] border border-black/8 px-2.5 py-0.5 text-mono text-[10px] tracking-[0.12em] uppercase text-zinc-600">
                        SIZE {it.size}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-mono font-medium text-sm sm:text-base text-zinc-950 block">
                        {formatINR(it.product.price * it.qty)}
                      </span>
                      {it.product.compareAt && (
                        <span className="text-mono text-zinc-400 line-through block mt-0.5 text-xs">
                          {formatINR(it.product.compareAt * it.qty)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between flex-wrap gap-3 mt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center rounded-full border border-black/10 bg-white h-9 px-1">
                        <button
                          type="button"
                          className="size-7 rounded-full flex items-center justify-center text-zinc-700 hover:bg-black/5 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                          onClick={() => { playTap(); setQty(it.product.slug, it.size, it.qty - 1); }}
                          disabled={it.qty <= 1}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="text-mono text-center w-7 text-xs font-medium text-zinc-950">{it.qty}</span>
                        <button
                          type="button"
                          className="size-7 rounded-full flex items-center justify-center text-zinc-700 hover:bg-black/5 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                          onClick={() => { playTap(); setQty(it.product.slug, it.size, it.qty + 1); }}
                          disabled={it.stock != null && it.qty >= it.stock}
                          aria-label="Increase quantity"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                      {it.stock != null && it.qty >= it.stock && (
                        <span className="text-mono text-[10px] tracking-[0.12em] uppercase text-amber-700">
                          Only {it.stock} in stock
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => { playTap(); remove(it.product.slug, it.size); }}
                      className="rounded-full px-3 py-1 text-mono text-[10px] tracking-[0.14em] uppercase text-zinc-400 hover:bg-red-500/10 hover:text-red-600 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="size-3" /> Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="lg:sticky lg:top-24 h-fit">
          <div className="rounded-2xl bg-white border border-black/10 p-6 sm:p-7 shadow-xs">
            <h2 className="font-sans text-xs font-semibold tracking-[0.18em] uppercase text-zinc-950 pb-4 border-b border-black/8">
              Order Summary
            </h2>

            <div className="space-y-3.5 pt-5 text-xs">
              <div className="flex justify-between text-zinc-500">
                <span className="text-mono tracking-[0.14em] uppercase">Subtotal</span>
                <span className="text-mono font-medium text-zinc-950">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span className="text-mono tracking-[0.14em] uppercase">Shipping</span>
                <span className={`text-mono font-medium ${shipping === 0 ? "text-emerald-600" : "text-zinc-950"}`}>
                  {shipping === 0 ? "FREE" : formatINR(shipping)}
                </span>
              </div>

              <div className="border-t border-black/8 pt-4 mt-4 flex justify-between items-baseline">
                <span className="text-mono text-[11px] tracking-[0.16em] uppercase text-zinc-500">Total (INR)</span>
                <span className="text-mono font-semibold text-2xl tracking-tight text-zinc-950">
                  {formatINR(subtotal + shipping)}
                </span>
              </div>
            </div>

            <button
              onClick={() => navigate({ to: "/checkout" })}
              className="w-full mt-6 h-[52px] rounded-full bg-zinc-950 text-white hover:bg-zinc-800 active:scale-[0.99] font-medium text-mono text-xs tracking-[0.2em] uppercase flex items-center justify-center gap-2.5 transition-all duration-200 group shadow-xs"
            >
              PROCEED TO CHECKOUT
              <ArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <div className="mt-4 flex items-center justify-center gap-1.5 text-mono text-[10px] tracking-[0.14em] uppercase text-zinc-400">
              <ShieldCheck className="size-3.5 text-zinc-500" /> Secure encrypted checkout
            </div>
          </div>

          <Link
            to="/shop"
            className="block mt-5 text-center text-mono text-[11px] tracking-[0.18em] uppercase text-zinc-500 hover:text-zinc-950 transition-colors"
          >
            ← Continue Shopping
          </Link>
        </aside>
      </div>
    </section>
  );
}
