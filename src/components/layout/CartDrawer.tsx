import { useCart, formatINR } from "@/context/CartContext";
import { getLoyaltySettings, DEFAULT_LOYALTY_SETTINGS } from "@/lib/settings";
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { thumbImage } from "@/lib/image";
import { listProducts, type Product } from "@/lib/productsStore";
import { getMegaMenu, type MegaMenuCategory } from "@/lib/megaMenu";

export function CartDrawer() {
  const { isOpen, close, items, remove, setQty, subtotal } = useCart();
  const navigate = useNavigate();
  // Same threshold checkout.tsx actually charges against (admin-configurable
  // at /admin/settings) — this used to hardcode ₹999 here, out of sync with
  // whatever checkout was really enforcing.
  const [freeShip, setFreeShip] = useState(DEFAULT_LOYALTY_SETTINGS.freeShipping);
  const [suggestedProducts, setSuggestedProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<MegaMenuCategory[]>([]);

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
        className={`fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-label="Shopping cart"
        data-overlay={isOpen ? "" : undefined}
        className={`fixed top-0 right-0 z-[110] h-full w-full sm:w-[420px] bg-white flex flex-col transition-transform duration-300 ease-out border-l border-black/10 shadow-2xl ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 border-b border-black/8" style={{ height: "60px" }}>
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="size-4 text-zinc-950" strokeWidth={1.75} />
            <h2 className="font-sans font-semibold tracking-[0.14em] uppercase text-zinc-950 text-xs">YOUR BAG</h2>
            {items.length > 0 && (
              <span className="rounded-full bg-black/5 px-2 py-0.5 text-mono text-zinc-600 text-[10px]">
                {items.reduce((a, i) => a + i.qty, 0)}
              </span>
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
          <div className="px-5 py-4 border-b border-black/8 bg-white">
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
        <div className="flex-1 overflow-y-auto bg-white no-scrollbar">
          {items.length === 0 ? (
            <div className="p-6 space-y-8">
              {/* Top Empty Message + Shop now */}
              <div className="pt-2">
                <h3 className="font-sans font-semibold text-lg tracking-[-0.02em] text-zinc-950">
                  Your bag is empty!
                </h3>
                <p className="text-xs text-zinc-500 mt-1">Let&apos;s get started</p>
                <Link
                  to="/shop"
                  onClick={close}
                  className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-950 hover:opacity-70 transition-opacity group"
                >
                  <span>Shop now</span>
                  <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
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
                          <ArrowRight className="size-3.5 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity mr-1" />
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
                          onClick={() => setQty(it.product.slug, it.size, it.qty - 1)}
                          disabled={it.qty <= 1}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="text-mono w-6 text-center text-xs font-medium text-zinc-950">{it.qty}</span>
                        <button
                          className="size-6 rounded-full flex items-center justify-center text-zinc-700 hover:bg-black/5 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                          onClick={() => setQty(it.product.slug, it.size, it.qty + 1)}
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
                          <Trash2 className="size-3.5" />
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
          <div className="border-t border-border p-5 space-y-4 bg-white">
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

            {/* CTA */}
            <button
              id="cart-checkout-btn"
              disabled={items.length === 0}
              onClick={() => { close(); navigate({ to: "/cart" }); }}
              className="w-full h-12 rounded-full bg-zinc-950 text-white hover:bg-zinc-800 font-medium text-mono flex items-center justify-center gap-2 group disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              style={{ fontSize: "11px", letterSpacing: "0.2em" }}
            >
              CHECKOUT <ArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
            <p className="text-mono text-muted-foreground text-center" style={{ fontSize: "10px", letterSpacing: "0.2em" }}>
              TAX & SHIPPING CALCULATED AT CHECKOUT
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
