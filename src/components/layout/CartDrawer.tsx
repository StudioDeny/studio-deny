import { useCart, formatINR } from "@/context/CartContext";
import { getLoyaltySettings, DEFAULT_LOYALTY_SETTINGS } from "@/lib/settings";
import { X, Minus, Plus, Trash, ShoppingBag } from "@phosphor-icons/react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { thumbImage } from "@/lib/image";
import { listProducts, type Product } from "@/lib/productsStore";
import { getMegaMenu, type MegaMenuCategory } from "@/lib/megaMenu";
import { SymbioteButton } from "@/components/ui/SymbioteButton";
import { useVenomTheme } from "@/context/VenomThemeContext";
import {
  playCartCloseRetract,
  playCartOpenBreath,
  playCartQtyGrowl,
} from "@/lib/venomAudio";

/** Watching Venom eyes & crawling tendrils inside the empty cart void. */
function VenomWatchingEyes({ count }: { count: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <div className="relative overflow-hidden rounded-none bg-[#050507] border border-white/15 p-6 text-white">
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
  const { isVenom } = useVenomTheme();
  const { venomHidden } = useVenomTheme();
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
    if (venomHidden) {
      wasOpenRef.current = isOpen;
      return;
    }
    if (isOpen && !wasOpenRef.current) {
      playCartOpenBreath();
    } else if (!isOpen && wasOpenRef.current) {
      playCartCloseRetract();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, venomHidden]);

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
        style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
        className={`fixed top-0 right-0 z-[110] h-full w-full sm:w-[420px] bg-white flex flex-col transition-transform duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] border-l border-black/15 overflow-hidden ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="relative z-10 flex items-center justify-between px-6 border-b border-black/10" style={{ height: "60px" }}>
          <div className="flex items-baseline gap-2">
            <h2 className="font-bold tracking-[-0.02em] text-black text-[15px]">Bag</h2>
            {items.length > 0 && (
              <motion.span
                key={totalCount}
                initial={reduceMotion ? false : { scale: 1.25 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="font-mono text-black/45 text-[11px] tabular-nums"
              >
                [{totalCount}]
              </motion.span>
            )}
          </div>
          <button
            id="cart-close-btn"
            onClick={close}
            aria-label="Close cart"
            className="p-1.5 -mr-1.5 text-black/55 hover:text-black transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Shipping progress (shown when bag has items) */}
        {items.length > 0 && (
          <div className="px-5 py-4 border-b border-black/10 bg-white">
            {subtotal >= FREE_SHIP ? (
              <div className="inline-flex items-center gap-2 rounded-none border border-emerald-600/30 bg-emerald-50 text-emerald-800 px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.16em] uppercase">
                <span className="size-1.5 bg-emerald-600 inline-block" />
                Free shipping unlocked
              </div>
            ) : (
              <p className="font-mono text-black/55 text-[10.5px] tracking-[0.14em] uppercase">
                Add{" "}
                <span className="text-black font-semibold">{formatINR(remaining)}</span>
                {" "}for free shipping
              </p>
            )}
            <div className="mt-2.5 h-[2px] rounded-none overflow-hidden bg-black/10">
              <div
                className="h-full rounded-none transition-all duration-700 ease-out"
                style={{
                  width: `${pct}%`,
                  backgroundColor: pct >= 100 ? "#059669" : "#000000",
                }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="relative z-10 flex-1 overflow-y-auto bg-white no-scrollbar">
          {items.length === 0 ? (
            <div className="px-6 py-8 space-y-10">
              {/* Editorial Empty State */}
              <div className="space-y-5">
                {!venomHidden ? (
                  <VenomWatchingEyes count={totalCount} />
                ) : (
                  <div>
                    <p className="text-[22px] font-bold tracking-[-0.035em] leading-[1.1] text-black">
                      Your bag is empty
                    </p>
                    <p className="mt-1.5 text-[12.5px] text-black/50 tracking-[-0.01em]">
                      Explore our latest drops and archive pieces.
                    </p>
                  </div>
                )}
                <Link
                  to="/shop"
                  onClick={close}
                  className="w-full h-11 rounded-none bg-black text-white hover:bg-black/85 font-mono text-[10.5px] font-medium tracking-[0.18em] uppercase flex items-center justify-center transition-colors"
                >
                  Shop All
                </Link>
              </div>

              {/* Curated 2-Column Borderless Product Grid */}
              {suggestedProducts.length > 0 && (
                <div>
                  <div className="flex items-baseline justify-between mb-3.5">
                    <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-black/45">
                      Recommended
                    </span>
                    <Link
                      to="/shop"
                      onClick={close}
                      className="text-[11px] font-normal tracking-[-0.01em] text-black/60 hover:text-black transition-colors"
                    >
                      View all →
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {suggestedProducts.slice(0, 4).map((p) => (
                      <Link
                        key={p.slug}
                        to="/product/$slug"
                        params={{ slug: p.slug }}
                        onClick={close}
                        className="group block"
                      >
                        <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-100">
                          <img
                            src={thumbImage(p.image, 360)}
                            alt={p.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-between gap-2">
                          <span className="text-[11.5px] font-normal tracking-[-0.01em] text-black truncate">
                            {p.name}
                          </span>
                          <span className="font-mono text-[10.5px] tabular-nums text-black shrink-0">
                            {formatINR(p.price)}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Clean Typographic Collections Index */}
              {collections.length > 0 && (
                <div>
                  <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-black/45 mb-2">
                    Collections
                  </div>
                  <div className="divide-y divide-black/10 border-t border-b border-black/10">
                    {collections.map((cat) => {
                      const slug = cat.label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                      return (
                        <Link
                          key={cat.id}
                          to="/collections/$slug"
                          params={{ slug }}
                          onClick={close}
                          className="group flex items-center justify-between py-3 hover:pl-1 transition-all"
                        >
                          <span className="text-[13px] font-medium tracking-[-0.01em] text-black capitalize">
                            {cat.label}
                          </span>
                          <span className="font-mono text-[11px] text-black/35 group-hover:text-black transition-colors">
                            →
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-black/10">
              {items.map((it) => (
                <li key={it.product.slug + it.size} className="px-6 py-5 flex gap-4">
                  {/* Borderless 3:4 Thumbnail */}
                  <div className="w-20 aspect-[3/4] overflow-hidden shrink-0 bg-zinc-100">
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
                    <span className="inline-block mt-1.5 rounded-none border border-black/15 px-2 py-0.5 font-mono text-black/70 text-[10px]">
                      SIZE {it.size}
                    </span>

                    {/* Qty + Price */}
                    <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center rounded-none border border-black/20 bg-white h-8">
                        <button
                          className="size-7 rounded-none flex items-center justify-center text-black/70 hover:bg-black/5 transition-colors disabled:opacity-30 cursor-pointer"
                          onClick={() => { playCartQtyGrowl(); setQty(it.product.slug, it.size, it.qty - 1); }}
                          disabled={it.qty <= 1}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="font-mono w-7 text-center text-xs font-medium text-black tabular-nums">{it.qty}</span>
                        <button
                          className="size-7 rounded-none flex items-center justify-center text-black/70 hover:bg-black/5 transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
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
          <div className="relative z-10 border-t border-black/10 p-5 space-y-4 bg-white">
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
            {isVenom && items.length > 0 ? (
              <SymbioteButton
                id="cart-checkout-btn"
                onClick={() => {
                  setCheckoutGrab(true);
                  close();
                  navigate({ to: "/cart" });
                }}
                className="w-full h-12 font-medium text-mono text-[11px] tracking-[0.2em]"
              >
                CHECKOUT
              </SymbioteButton>
            ) : (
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
                className="relative w-full h-12 rounded-none bg-black text-white hover:bg-black/85 font-mono font-medium flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                style={{ fontSize: "11px", letterSpacing: "0.2em" }}
              >
                CHECKOUT
              </motion.button>
            )}
            <p className="text-mono text-muted-foreground text-center" style={{ fontSize: "10px", letterSpacing: "0.2em" }}>
              TAX & SHIPPING CALCULATED AT CHECKOUT
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
