import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { listProducts, type Product } from "@/lib/productsStore";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ProductTile } from "./ProductTile";
import { responsiveImage } from "@/lib/image";

type PopularNowConfig = { items: { slug: string; tag?: string }[] };
type GenderSplitConfig = {
  cards: {
    media_type: "image" | "video";
    src: string;
    label: string;
    cta_href: string;
  }[];
};

type ShowcaseTab = {
  id: string;
  label: string;
  count?: number;
  shopTo: string;
  shopSearch?: Record<string, string | undefined>;
  kind: "products" | "banner";
  products?: Product[];
  bannerSrc?: string;
  bannerType?: "image" | "video";
};

const FALLBACK_VIDEOS: Record<string, string> = {
  men: "/videos/studio-deny-1.mp4",
  women: "/videos/studio-deny-2.mp4",
  accessories: "/videos/studio-deny-3.mp4",
};

export function WorksShowcase() {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeId, setActiveId] = useState<string>("new_arrivals");
  const [gridCols, setGridCols] = useState<2 | 4 | 6>(4);
  const [mobileCols, setMobileCols] = useState<1 | 2>(2);
  const sectionRef = useRef<HTMLElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const { count: cartCount, open: openCart } = useCart();
  const { slugs: wishSlugs } = useWishlist();

  useEffect(() => {
    if (rightScrollRef.current) {
      rightScrollRef.current.scrollTop = 0;
    }
  }, [activeId]);

  // Snap WorksShowcase cleanly to top: 0 (100vw x 100svh) when settling right after Hero
  useEffect(() => {
    let timer: number | undefined;
    const onScroll = () => {
      if (window.innerWidth < 1024) return;
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const el = sectionRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        // Only align if the user is landing near the top of WorksShowcase (not scrolling down to Footer)
        if (
          (rect.top > 4 && rect.top < window.innerHeight * 0.42) ||
          (rect.top < -4 && rect.top > -window.innerHeight * 0.22)
        ) {
          window.scrollTo({ top: window.scrollY + rect.top, behavior: "smooth" });
        }
      }, 140);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  // Allow wheel events on the right product grid to scroll the main page
  // once the user reaches the top (going up) or finishes all products (going down).
  const handleRightWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (isBannerMode) return;
    const el = rightScrollRef.current;
    if (!el) return;
    const atTop = el.scrollTop <= 1;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) {
      window.scrollBy({ top: e.deltaY });
    }
  };

  const { config: popularCfg } = useWebsiteSectionConfig<PopularNowConfig>("popular_now", {
    items: [],
  });
  const { config: genderCfg } = useWebsiteSectionConfig<GenderSplitConfig>("gender_split", {
    cards: [],
  });

  useEffect(() => {
    listProducts()
      .then((all) => setAllProducts(all))
      .finally(() => setLoaded(true));
  }, []);

  const tabs = useMemo<ShowcaseTab[]>(() => {
    const newArrivals = allProducts.filter((p) => p.isNewArrival);
    const bySlug = new Map(allProducts.map((p) => [p.slug, p]));
    const bestSellers = popularCfg.items
      .map((item) => bySlug.get(item.slug))
      .filter((p): p is Product => Boolean(p));
    const onSale = allProducts.filter((p) => p.isOnSale);

    const findGenderBanner = (key: "men" | "women" | "accessories") => {
      const card = genderCfg.cards.find(
        (c) =>
          c.label.toLowerCase().includes(key) ||
          c.cta_href.toLowerCase().includes(key)
      );
      return {
        src: card?.src || FALLBACK_VIDEOS[key],
        type: card?.src ? card.media_type : ("video" as const),
      };
    };

    const menBanner = findGenderBanner("men");
    const womenBanner = findGenderBanner("women");
    const accBanner = findGenderBanner("accessories");

    return [
      {
        id: "new_arrivals",
        label: "NEW ARRIVALS",
        count: newArrivals.length,
        shopTo: "/shop",
        shopSearch: { arrivals: "1" },
        kind: "products",
        products: newArrivals,
      },
      {
        id: "best_sellers",
        label: "BEST SELLERS",
        count: bestSellers.length,
        shopTo: "/shop",
        shopSearch: { best: "1" },
        kind: "products",
        products: bestSellers,
      },
      {
        id: "sale",
        label: "SALE",
        count: onSale.length,
        shopTo: "/shop",
        shopSearch: { onsale: "1" },
        kind: "products",
        products: onSale,
      },
      {
        id: "all",
        label: "ALL",
        count: allProducts.length,
        shopTo: "/shop",
        kind: "products",
        products: allProducts,
      },
      {
        id: "men",
        label: "MEN",
        shopTo: "/collections/men",
        kind: "banner",
        bannerSrc: menBanner.src,
        bannerType: menBanner.type,
      },
      {
        id: "women",
        label: "WOMEN",
        shopTo: "/collections/women",
        kind: "banner",
        bannerSrc: womenBanner.src,
        bannerType: womenBanner.type,
      },
      {
        id: "accessories",
        label: "ACCESSORIES",
        shopTo: "/collections/accessories",
        kind: "banner",
        bannerSrc: accBanner.src,
        bannerType: accBanner.type,
      },
    ];
  }, [allProducts, popularCfg.items, genderCfg.cards]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeId) ?? tabs[0],
    [tabs, activeId]
  );

  const isBannerMode = activeTab?.kind === "banner";

  if (loaded && allProducts.length === 0) return null;

  const gridClass = `${mobileCols === 1 ? "grid-cols-1" : "grid-cols-2"} ${
    gridCols === 2 ? "md:grid-cols-2" : gridCols === 6 ? "md:grid-cols-6" : "md:grid-cols-4"
  }`;

  return (
    <section
      ref={sectionRef}
      className={`relative w-full min-h-[100svh] lg:h-[100svh] lg:overflow-hidden px-3 sm:px-5 lg:px-8 pt-6 sm:pt-8 pb-6 transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isBannerMode ? "bg-black text-white" : "bg-white text-black"
      }`}
    >
      {/* Full-bleed 100vw x 100vh Banner Backdrop (crossfades smoothly) */}
      <div
        className={`absolute inset-0 z-0 w-full h-full pointer-events-none transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isBannerMode && activeTab.bannerSrc ? "opacity-100" : "opacity-0"
        }`}
      >
        {activeTab?.bannerSrc && (
          <motion.div
            key={activeTab.id}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full"
          >
            {activeTab.bannerType === "video" ? (
              <video
                key={activeTab.bannerSrc}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              >
                <source src={activeTab.bannerSrc} type="video/mp4" />
              </video>
            ) : (
              <img
                {...responsiveImage(activeTab.bannerSrc, { maxWidth: 2560, sizes: "100vw" })}
                alt={activeTab.label}
                className="w-full h-full object-cover"
              />
            )}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/65 via-black/20 to-black/30"
            />
          </motion.div>
        )}
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row lg:h-full gap-8 lg:gap-12">
        {/* Mobile: Horizontal Index Strip */}
        <div
          className={`flex lg:hidden items-baseline gap-5 overflow-x-auto no-scrollbar pb-2 border-b ${
            isBannerMode ? "border-white/20" : "border-black/10"
          }`}
        >
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab?.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveId(tab.id)}
                style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
                className={`shrink-0 uppercase font-bold tracking-[-0.04em] transition-colors whitespace-nowrap cursor-pointer ${
                  isBannerMode
                    ? isActive
                      ? "text-xl text-white"
                      : "text-sm text-white/35 hover:text-white/75"
                    : isActive
                      ? "text-xl text-black"
                      : "text-sm text-black/25 hover:text-black/60"
                }`}
              >
                {tab.label}
                {tab.count != null && (
                  <sup className="ml-1 text-[9px] font-mono font-normal opacity-60">
                    {String(tab.count).padStart(2, "0")}
                  </sup>
                )}
              </button>
            );
          })}
        </div>

        {/* Desktop: Full-height Fixed Left Index Rail + Bottom Utility List */}
        <aside className="hidden lg:flex lg:w-[300px] xl:w-[360px] shrink-0 h-full flex-col justify-between items-start select-none py-3">
          <div className="flex-1 flex flex-col justify-center items-start w-full">
            {(() => {
              const activeIdx = Math.max(0, tabs.findIndex((t) => t.id === activeTab?.id));
              return tabs.map((tab, idx) => {
                const isActive = tab.id === activeTab?.id;
                const dist = Math.abs(idx - activeIdx);
                const targetOpacity = isActive ? 1 : dist === 1 ? 0.42 : dist === 2 ? 0.28 : 0.2;
                const targetScale = isActive ? 1.24 : dist === 1 ? 1.02 : 1;
                const targetX = isActive ? 14 : dist === 1 ? 4 : 0;

                return (
                  <motion.div
                    key={tab.id}
                    initial={false}
                    animate={{ opacity: targetOpacity, x: targetX, scale: targetScale }}
                    transition={{
                      duration: 0.32,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ transformOrigin: "left center" }}
                    className="relative flex items-center will-change-transform"
                  >
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    <Link
                      to={tab.shopTo as any}
                      search={tab.shopSearch as any}
                      onMouseEnter={() => setActiveId(tab.id)}
                      style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
                      className={`group flex items-center h-10 xl:h-11 w-fit text-left uppercase font-bold tracking-[-0.045em] leading-none cursor-pointer text-[24px] xl:text-[28px] transition-colors duration-200 ${
                        isBannerMode ? "text-white" : "text-black"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.count != null && (
                        <sup
                          className={`ml-1.5 text-[9.5px] font-mono font-normal tracking-normal tabular-nums transition-opacity ${
                            isBannerMode
                              ? isActive
                                ? "text-white/85 opacity-100"
                                : "text-white/60 opacity-80"
                              : isActive
                                ? "text-black/70 opacity-100"
                                : "text-black/50 opacity-80"
                          }`}
                        >
                          {String(tab.count).padStart(2, "0")}
                        </sup>
                      )}
                    </Link>
                  </motion.div>
                );
              });
            })()}
          </div>

          {/* Bottom-Left Vertical Stacked Text-Only Utility List */}
          <div
            className={`w-full max-w-[240px] pt-5 border-t flex flex-col items-start gap-1.5 ${
              isBannerMode ? "border-white/25 text-white" : "border-black/12 text-black"
            }`}
          >
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("studio-deny:open-search"))}
              className="text-[12.5px] font-medium tracking-[-0.01em] opacity-65 hover:opacity-100 transition-opacity cursor-pointer text-left"
            >
              Search
            </button>

            <Link
              to={user ? "/account" : "/login"}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium tracking-[-0.01em] opacity-65 hover:opacity-100 transition-opacity"
            >
              <span>Account</span>
              {user && (
                <span
                  aria-label="Signed in"
                  className="size-1.5 rounded-full bg-emerald-500"
                />
              )}
            </Link>

            <Link
              to="/wishlist"
              className="inline-flex items-baseline gap-1.5 text-[12.5px] font-medium tracking-[-0.01em] opacity-65 hover:opacity-100 transition-opacity"
            >
              <span>Wishlist</span>
              {wishSlugs.length > 0 && (
                <span className="text-[10px] font-mono tabular-nums opacity-65">
                  [{wishSlugs.length}]
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => openCart()}
              className="inline-flex items-baseline gap-1.5 text-[12.5px] font-medium tracking-[-0.01em] opacity-65 hover:opacity-100 transition-opacity cursor-pointer text-left"
            >
              <span>Bag</span>
              {cartCount > 0 && (
                <span className="text-[10px] font-mono tabular-nums opacity-65">
                  [{cartCount}]
                </span>
              )}
            </button>
          </div>
        </aside>

        {/* Right: Independently Scrollable Product Grid OR Full-Screen Category Banner CTA */}
        <div
          ref={rightScrollRef}
          data-lenis-prevent={!isBannerMode ? true : undefined}
          onWheel={handleRightWheel}
          className={`flex-1 min-w-0 ${
            isBannerMode ? "lg:h-full" : "lg:h-full lg:overflow-y-auto no-scrollbar pb-10"
          }`}
        >
          {isBannerMode && activeTab ? (
            <div className="h-[60vh] lg:h-full flex flex-col justify-end items-end text-right pb-3">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              <Link
                to={activeTab.shopTo as any}
                className="inline-flex items-center gap-1.5 font-body text-xs sm:text-[13px] font-normal tracking-[-0.01em] text-white/90 hover:text-white underline-offset-4 hover:underline transition-colors"
              >
                <span>Explore {activeTab.label.toLowerCase()}</span>
                <span>→</span>
              </Link>
            </div>
          ) : (
            <>
              {activeTab && (
                <div className="mb-4 flex items-center justify-between gap-4 border-b border-black/[0.07] pb-3">
                  <div className="flex items-baseline gap-2.5">
                    <span
                      style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
                      className="text-sm sm:text-base font-medium tracking-[-0.02em] text-black capitalize"
                    >
                      {activeTab.label.toLowerCase()}
                    </span>
                    {activeTab.count != null && (
                      <span className="text-xs font-normal tracking-[-0.01em] text-black/40 tabular-nums">
                        {activeTab.count}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-5">
                    {/* Mobile: 1 / 2 Visual Grid Icons */}
                    <div className="flex md:hidden items-center gap-2" role="group" aria-label="Grid columns">
                      {([1, 2] as const).map((cols) => {
                        const active = mobileCols === cols;
                        return (
                          <button
                            key={cols}
                            type="button"
                            onClick={() => setMobileCols(cols)}
                            aria-label={`${cols} column${cols > 1 ? "s" : ""}`}
                            aria-pressed={active}
                            className={`p-1 transition-colors cursor-pointer ${
                              active ? "text-black" : "text-black/25 hover:text-black/65"
                            }`}
                          >
                            <span className="flex items-center gap-[1.5px] h-3">
                              {Array.from({ length: cols }).map((_, idx) => (
                                <span
                                  key={idx}
                                  className={`${cols === 1 ? "w-[4px]" : "w-[2px]"} h-full bg-current block`}
                                />
                              ))}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Desktop: 2 / 4 / 6 Visual Grid Icons */}
                    <div className="hidden md:flex items-center gap-2" role="group" aria-label="Grid columns">
                      {([2, 4, 6] as const).map((cols) => {
                        const active = gridCols === cols;
                        return (
                          <button
                            key={cols}
                            type="button"
                            onClick={() => setGridCols(cols)}
                            aria-label={`${cols} columns`}
                            aria-pressed={active}
                            className={`p-1 transition-colors cursor-pointer ${
                              active ? "text-black" : "text-black/25 hover:text-black/65"
                            }`}
                          >
                            <span className="flex items-center gap-[1.5px] h-3">
                              {Array.from({ length: cols }).map((_, idx) => (
                                <span
                                  key={idx}
                                  className="w-[2px] h-full bg-current block"
                                />
                              ))}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    <Link
                      to={activeTab.shopTo as any}
                      search={activeTab.shopSearch as any}
                      style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
                      className="text-xs font-normal tracking-[-0.01em] text-black/80 hover:text-black transition-colors whitespace-nowrap"
                    >
                      View all →
                    </Link>
                  </div>
                </div>
              )}

              {!loaded ? (
                <div className={`grid ${gridClass} gap-1.5 sm:gap-2`}>
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i}>
                      <div className="aspect-[3/4] rounded-none bg-zinc-100 animate-pulse" />
                      <div className="pt-2 h-7" />
                    </div>
                  ))}
                </div>
              ) : activeTab ? (
                <motion.div
                  key={activeTab.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className={`grid ${gridClass} gap-1.5 sm:gap-2`}>
                    {(activeTab.products ?? []).map((p) => (
                      <motion.div
                        key={p.slug}
                        layout
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <ProductTile product={p} sizeClass="w-full" />
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
