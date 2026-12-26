import { useCart, formatINR } from "@/context/CartContext";
import { getLoyaltySettings, DEFAULT_LOYALTY_SETTINGS } from "@/lib/settings";
import { X, Minus, Plus, Trash, ShoppingBag } from "@phosphor-icons/react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { thumbImage } from "@/lib/image";
import { listProducts, type Product } from "@/lib/productsStore";
import { getMegaMenu, type MegaMenuCategory } from "@/lib/megaMenu";
import {
  playCartCloseRetract,
  playCartOpenBreath,
  playCartQtyGrowl,
} from "@/lib/venomAudio";

/** Subtle edge symbiote strands & glossy reflections inside the CartDrawer (never obscures images/text). */
function VenomDrawerEdges({ isOpen, pulseKey }: { isOpen: boolean; pulseKey: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {/* Subtle glossy corner texture */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          background:
            "radial-gradient(circle at 100% 0%, rgba(5,5,8,0.22), transparent 42%), radial-gradient(circle at 0% 100%, rgba(5,5,8,0.25), transparent 45%)",
        }}
      />
      <svg viewBox="0 0 420 900" preserveAspectRatio="none" className="w-full h-full">
        {/* Top-right crawling edge strands */}
        <motion.path
          d="M420,0 C385,38 355,62 325,112 C308,140 315,175 292,208"
          fill="none"
          stroke="rgba(5,5,8,0.34)"
          strokeWidth="4"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: isOpen ? 1 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d="M420,32 C398,74 390,115 372,164"
          fill="none"
          stroke="rgba(240,244,252,0.16)"
          strokeWidth="1.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: isOpen ? 1 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.85, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* Bottom-left creeping edge tendrils */}
        <motion.path
          key={pulseKey}
          d="M0,900 C32,852 62,825 88,772 C104,742 98,712 122,684"
          fill="none"
          stroke="rgba(5,5,8,0.36)"
          strokeWidth="4.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: isOpen ? 1 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </div>
  );
}

/** Watching Venom eyes & crawling tendrils inside the empty cart void. */
function VenomWatchingEyes({ count }: { count: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#050507] border border-white/10 p-6 text-white shadow-lg">
      {/* Subtle breathing corner tendrils */}
      <svg
        aria-hidden="true"
        viewBox="0 0 360 150"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-75"
      >
        <motion.path
          d="M0,18 C48,38 72,16 118,46"
          fill="none"
          stroke="#0F0F14"
          strokeWidth="6"
          strokeLinecap="round"
          animate={reduceMotion ? undefined : { d: ["M0,18 C48,38 72,16 118,46", "M0,18 C54,46 78,24 128,54", "M0,18 C48,38 72,16 118,46"] }}
          transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.path
          d="M360,132 C312,110 288,136 242,102"
          fill="none"
          stroke="#0F0F14"
          strokeWidth="6"
          strokeLinecap="round"
          animate={reduceMotion ? undefined : { d: ["M360,132 C312,110 288,136 242,102", "M360,132 C304,102 280,126 230,94", "M360,132 C312,110 288,136 242,102"] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
        />
      </svg>

      {/* Two glowing white symbiote eyes */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <motion.svg
          key={count}
          viewBox="0 0 140 52"
          className="w-28 h-11 mb-3 drop-shadow-[0_0_12px_rgba(255,255,255,0.45)]"
          animate={
            reduceMotion
              ? undefined
              : {
                  scaleY: [1, 1, 0.14, 1, 1],
                  x: [0, 1.5, 0, -1.5, 0],
                }
          }
          transition={{
            scaleY: { duration: 5.5, repeat: Infinity, times: [0, 0.88, 0.92, 0.96, 1] },
            x: { duration: 6, repeat: Infinity, ease: "easeInOut" },
          }}
        >
          {/* Left jagged Venom eye */}
          <path
            d="M12,10 C28,18 46,24 62,40 C44,44 20,38 10,22 C8,18 9,13 12,10 Z"
            fill="#FFFFFF"
          />
          {/* Right jagged Venom eye */}
          <path
            d="M128,10 C112,18 94,24 78,40 C96,44 120,38 130,22 C132,18 131,13 128,10 Z"
            fill="#FFFFFF"
          />
        </motion.svg>

        <h3 className="font-sans font-semibold text-base tracking-[-0.02em] text-white">
          Your bag is empty
        </h3>
        <p className="text-[11px] text-zinc-400 mt-1">
          The symbiote is waiting for your next piece.
        </p>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { isOpen, close, items, remove, setQty, subtotal } = useCart();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [freeShip, setFreeShip] = useState(DEFAULT_LOYALTY_SETTINGS.freeShipping);
  const [suggestedProducts, setSuggestedProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<MegaMenuCategory[]>([]);
  const [checkoutGrab, setCheckoutGrab] = useState(false);
  const totalCount = items.reduce((a, i) => a + i.qty, 0);
  const prevCountRef = useRef(totalCount);
  const wasOpenRef = useRef(isOpen);

  // Subtle creature breath on open, soft contraction on close
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      playCartOpenBreath();
    } else if (!isOpen && wasOpenRef.current) {
      playCartCloseRetract();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    prevCountRef.current = totalCount;
  }, [totalCount]);

  useEffect(() => { getLoyaltySettings().then((s) => setFreeShip(s.freeShipping)); }, []);

  useEffect(() => {
    if (!isOpen || items.length > 0) return;
    if (suggestedProducts.length === 0) {
      listProducts().then((all) => setSuggestedProducts(all.slice(0, 6)));
    }
    if (collections.length === 0) {
      getMegaMenu().then(setCollections);
    }
  }, [isOpen, items.length, suggestedProducts.length, collections.length]);
  const FREE_SHIP = freeShip;
  const remaining = Math.max(0, FREE_SHIP - subtotal);
  const pct = Math.min(100, (subtotal / FREE_SHIP) * 100);
  const shipping = subtotal >= FREE_SHIP ? 0 : 99;

  // Leaving the page (logo, a nav link, back button) closes the bag, so it
  // never stays open over the page the visitor just went to.
  const { pathname } = useLocation();
  useEffect(() => { close(); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {/* Backdrop. z-[110], like the mobile menu: above the fixed top bar
          (z-[100]), which otherwise covers the drawer's header and close
          button — on a phone, where the drawer is full width, that left no
          way out. */}
      <div
        onClick={close}
        className={`fixed inset-0 z-[110] bg-black/45 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-label="Shopping cart"
        data-overlay={isOpen ? "" : undefined}
        className={`fixed top-0 right-0 z-[110] h-full w-full sm:w-[420px] bg-white/85 backdrop-blur-2xl flex flex-col transition-transform duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] border-l border-white/60 shadow-2xl overflow-hidden ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <VenomDrawerEdges isOpen={isOpen} pulseKey={totalCount} />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between px-5 border-b border-black/8" style={{ height: "60px" }}>
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="size-4 text-zinc-950" weight="regular" />
            <h2 className="font-sans font-semibold tracking-[0.14em] uppercase text-zinc-950 text-xs">YOUR BAG</h2>
            {items.length > 0 && (
              <motion.span
                key={totalCount}
                initial={reduceMotion ? false : { scale: 1.35 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-full bg-black/5 px-2 py-0.5 text-mono text-zinc-600 text-[10px] tabular-nums"
              >
                {totalCount}
              </motion.span>
            )}
          </div>
          <button
            id="cart-close-btn"
            onClick={close}
            aria-label="Close cart"
            className="size-8 rounded-full border border-black/10 bg-white flex items-center justify-center text-zinc-600 hover:border-zinc-950 hover:text-zinc-950 transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Shipping progress (shown when bag has items) */}
        {items.length > 0 && (
          <div className="px-5 py-4 border-b border-black/8 bg-transparent">
            {subtotal >= FREE_SHIP ? (
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 text-emerald-700 px-3 py-1 text-mono text-[10px] font-medium tracking-[0.16em] uppercase">
                <span className="size-1.5 bg-emerald-600 rounded-full inline-block" />
                Free shipping unlocked
              </div>
            ) : (
              <p className="text-mono text-zinc-500 text-[11px] tracking-[0.14em] uppercase">
                Add{" "}
                <span className="text-zinc-950 font-semibold">{formatINR(remaining)}</span>
                {" "}for free shipping
              </p>
            )}
            <div className="mt-2.5 h-1 rounded-full overflow-hidden bg-black/[0.06]">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${pct}%`,
                  backgroundColor: pct >= 100 ? "#059669" : "#09090b",
                }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="relative z-10 flex-1 overflow-y-auto bg-transparent no-scrollbar">
          {items.length === 0 ? (
            <div className="p-6 space-y-8">
              {/* Venom Watching Empty Void */}
              <div className="space-y-4">
                <VenomWatchingEyes count={totalCount} />
                <Link
                  to="/shop"
                  onClick={close}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-950 hover:opacity-70 transition-opacity group"
                >
                  <span>Shop now</span>
                </Link>
              </div>

              {/* Products you may like */}
              {suggestedProducts.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-zinc-950 mb-3">
                    Products you may like
                  </div>
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {suggestedProducts.map((p) => (
                      <Link
                        key={p.slug}
                        to="/product/$slug"
                        params={{ slug: p.slug }}
                        onClick={close}
                        className="group shrink-0 w-20 block"
                      >
                        <div className="relative w-20 h-24 rounded-xl overflow-hidden bg-surface border border-black/8">
                          <img
                            src={thumbImage(p.image, 240)}
                            alt={p.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Collections */}
              {collections.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-zinc-950 mb-3">
                    Collections
                  </div>
                  <div className="space-y-2.5">
                    {collections.map((cat) => {
                      const cover = cat.products[0]?.imageUrl || suggestedProducts[0]?.image;
                      const slug = cat.label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                      return (
                        <Link
                          key={cat.id}
                          to="/collections/$slug"
                          params={{ slug }}
                          onClick={close}
                          className="group flex items-center gap-3.5 rounded-xl p-1.5 -mx-1.5 hover:bg-black/[0.04] transition-colors"
                        >
                          <div className="size-12 rounded-xl overflow-hidden bg-surface border border-black/8 shrink-0">
                            {cover && (
                              <img
                                src={thumbImage(cover, 160)}
                                alt={cat.label}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            )}
                          </div>
                          <span className="text-xs font-medium text-zinc-900 capitalize flex-1">
                            {cat.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-black/8">
              {items.map((it) => (
                <li key={it.product.slug + it.size} className="p-5 flex gap-4">
                  {/* Thumbnail */}
                  <div className="w-20 h-24 overflow-hidden rounded-xl border border-black/8 shrink-0 bg-surface">
                    <img
                      src={thumbImage(it.product.image, 240)}
                      alt={it.product.name}
                      width={80}
                      height={96}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="text-mono text-zinc-400 text-[10px] tracking-[0.2em] uppercase">
                      {it.product.category}
                    </div>
                    <div className="font-medium text-zinc-950 leading-tight mt-0.5 truncate text-xs sm:text-[13px]">
                      {it.product.name}
                    </div>
                    <span className="inline-block mt-1 rounded-full bg-black/[0.04] px-2 py-0.5 text-mono text-zinc-600 text-[10px]">
                      SIZE {it.size}
                    </span>

                    {/* Qty + Price */}
                    <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center rounded-full border border-black/10 bg-white h-8 px-1">
                        <button
                          className="size-6 rounded-full flex items-center justify-center text-zinc-700 hover:bg-black/5 transition-colors disabled:opacity-30"
                          onClick={() => { playCartQtyGrowl(); setQty(it.product.slug, it.size, it.qty - 1); }}
                          disabled={it.qty <= 1}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="text-mono w-6 text-center text-xs font-medium text-zinc-950">{it.qty}</span>
                        <button
                          className="size-6 rounded-full flex items-center justify-center text-zinc-700 hover:bg-black/5 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                          onClick={() => { playCartQtyGrowl(); setQty(it.product.slug, it.size, it.qty + 1); }}
                          disabled={it.stock != null && it.qty >= it.stock}
                          aria-label="Increase quantity"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-mono font-semibold" style={{ fontSize: "13px" }}>
                          {formatINR(it.product.price * it.qty)}
                        </span>
                        <button
                          onClick={() => remove(it.product.slug, it.size)}
                          className="text-muted-foreground hover:text-primary transition-colors"
                          aria-label="Remove item"
                        >
                          <Trash className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="relative z-10 border-t border-black/8 p-5 space-y-4 bg-white/50 backdrop-blur-md">
            {/* Breakdown */}
            <div className="space-y-2 text-mono" style={{ fontSize: "11px", letterSpacing: "0.15em" }}>
              <div className="flex justify-between text-muted-foreground">
                <span>SUBTOTAL</span>
                <span className="text-foreground">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>SHIPPING</span>
                <span className={shipping === 0 ? "text-primary font-bold" : "text-foreground"}>
                  {shipping === 0 ? "FREE" : formatINR(shipping)}
                </span>
              </div>
              <div
                className="flex justify-between border-t border-border pt-2 mt-2"
                style={{ fontSize: "13px" }}
              >
                <span>TOTAL</span>
                <span className="text-display" style={{ fontSize: "24px" }}>{formatINR(subtotal + shipping)}</span>
              </div>
            </div>

            {/* CTA with instant symbiote wrap pulse (zero checkout delay) */}
            <motion.button
              id="cart-checkout-btn"
              disabled={items.length === 0}
              animate={checkoutGrab && !reduceMotion ? { scale: [1, 0.96, 1.02, 1] } : undefined}
              transition={{ duration: 0.2 }}
              onClick={() => {
                setCheckoutGrab(true);
                close();
                navigate({ to: "/cart" });
              }}
              className="relative cta cta-primary w-full h-12 rounded-full bg-zinc-950 text-white hover:bg-zinc-800 font-medium text-mono flex items-center justify-center gap-2 group disabled:opacity-40 disabled:cursor-not-allowed transition-colors overflow-hidden"
              style={{ fontSize: "11px", letterSpacing: "0.2em" }}
            >
              CHECKOUT
            </motion.button>
            <p className="text-mono text-muted-foreground text-center" style={{ fontSize: "10px", letterSpacing: "0.2em" }}>
              TAX & SHIPPING CALCULATED AT CHECKOUT
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
