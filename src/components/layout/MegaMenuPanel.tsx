import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import type { MegaMenuCategory, MegaMenuProduct, MegaMenuPromoMedia } from "@/lib/megaMenu";
import { formatINR } from "@/context/CartContext";
import { responsiveImage } from "@/lib/image";

export function MegaMenuPanel({
  category,
  onNavigate,
  variant = "desktop",
  showEmptyPromoPlaceholders = false,
}: {
  category: MegaMenuCategory;
  onNavigate: () => void;
  variant?: "desktop" | "mobile";
  showEmptyPromoPlaceholders?: boolean;
}) {
  const isDesktop = variant === "desktop";
  const shouldReduceMotion = useReducedMotion();

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.025,
        delayChildren: shouldReduceMotion ? 0 : 0.01,
      },
    },
  };

  const linkVariants = {
    hidden: { opacity: 0, x: shouldReduceMotion ? 0 : -6 },
    show: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  const productVariants = {
    hidden: { opacity: 0, scale: shouldReduceMotion ? 1 : 0.98 },
    show: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  // Phone menu: links rise in one after another once the menu has opened,
  // then the product cards follow. Slower and longer than the desktop
  // stagger — on a phone this is the whole screen, so the cascade is the
  // entrance rather than a detail.
  const mobileList = {
    hidden: {},
    show: { transition: { staggerChildren: shouldReduceMotion ? 0 : 0.045, delayChildren: shouldReduceMotion ? 0 : 0.18 } },
  };
  const mobileLink = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } },
  };
  const mobileCards = {
    hidden: {},
    show: { transition: { staggerChildren: shouldReduceMotion ? 0 : 0.08, delayChildren: shouldReduceMotion ? 0 : 0.3 } },
  };
  const mobileCard = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 20, scale: shouldReduceMotion ? 1 : 0.97 },
    show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const } },
  };

  const nameOverlay = (product: MegaMenuProduct) => (
    <>
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />
      <div className="absolute bottom-3.5 left-3.5 right-3.5 z-10 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-white font-medium text-xs sm:text-[13px] tracking-wide truncate">
            {product.label}
          </p>
          <span className="text-white/80 text-xs font-mono mt-0.5 block">{formatINR(product.price)}</span>
        </div>
        <span className="rounded-full bg-white/15 backdrop-blur-sm border border-white/25 px-2.5 py-1 text-[10px] text-white tracking-[0.14em] font-mono shrink-0 group-hover:bg-white group-hover:text-black transition-colors duration-200">
          SHOP
        </span>
      </div>
    </>
  );

  const desktopCols =
    category.products.length === 1 ? "grid-cols-1" : "grid-cols-2";
  const promoMedia = category.promoMedia ?? [];
  const hasDesktopMedia = category.products.length > 0 || promoMedia.length > 0 || showEmptyPromoPlaceholders;

  return (
    <div className={isDesktop ? "w-full h-full bg-white text-zinc-950" : "flex flex-col gap-6 bg-transparent text-zinc-950"}>
      <div className={isDesktop ? "flex h-full min-h-[calc(100dvh-var(--topbar-h))]" : "contents"}>
        {/* Navigation Links Column */}
        {isDesktop ? (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="w-[260px] lg:w-[295px] shrink-0 overflow-y-auto overscroll-contain custom-scrollbar p-6 lg:p-8 flex flex-col justify-between gap-8 border-r border-black/8"
            data-lenis-prevent
          >
            <div className="space-y-6">
              {/* Editorial Category Display Heading */}
              <div>
                <span className="text-[10px] font-medium tracking-[0.2em] uppercase text-zinc-400 block mb-1">
                  Collection
                </span>
                <h2 className="font-display text-3xl tracking-[0.03em] uppercase text-zinc-950 leading-none">
                  {category.label}
                </h2>
              </div>

              {/* Category Sub-links */}
              <div className="pt-4 border-t border-black/8">
                <div className="flex flex-col gap-1">
                  {category.links.length > 0 ? (
                    category.links.map((l) => (
                      <motion.div key={l.id} variants={linkVariants}>
                        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                        <Link
                          to={l.href as any}
                          onClick={onNavigate}
                          activeProps={{ className: "text-zinc-950 font-semibold" }}
                          inactiveProps={{ className: "text-zinc-600 font-normal" }}
                          className="group py-2 text-[13.5px] tracking-[-0.01em] hover:text-zinc-950 transition-colors flex items-center justify-between w-full"
                        >
                          <span>{l.label}</span>
                          <span className="text-zinc-300 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-zinc-950 transition-all text-xs">
                            →
                          </span>
                        </Link>
                      </motion.div>
                    ))
                  ) : (
                    <p className="text-xs text-zinc-400 py-1">No category links.</p>
                  )}
                </div>
              </div>

              {/* Quick Edits */}
              <div className="pt-4 border-t border-black/8 flex flex-wrap gap-1.5">
                {[
                  { label: "New Arrivals", to: "/shop?arrivals=1" },
                  { label: "Best Sellers", to: "/shop?best=1" },
                  { label: "Sale", to: "/shop?onsale=1" },
                  { label: "Lookbook", to: "/lookbook" },
                ].map((item) => (
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  <Link
                    key={item.label}
                    to={item.to as any}
                    onClick={onNavigate}
                    className="rounded-full border border-black/10 px-3 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Primary Collection CTA */}
            <div className="pt-4 border-t border-black/8">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              <Link
                to={`/collections/${category.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` as any}
                onClick={onNavigate}
                className="flex items-center justify-between w-full rounded-full bg-zinc-950 text-white px-5 py-2.5 text-[11px] font-semibold tracking-[0.14em] uppercase hover:opacity-85 transition-opacity"
              >
                <span>Shop All {category.label}</span>
                <span>→</span>
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.div variants={mobileList} initial="hidden" animate="show" className="px-4 pt-4 space-y-5">
            {/* Quick Highlights Strip */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {[
                { label: "New Arrivals", to: "/shop?arrivals=1" },
                { label: "Best Sellers", to: "/shop?best=1" },
                { label: "Archive Sale", to: "/shop?onsale=1" },
                { label: `All ${category.label}`, to: `/collections/${category.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` },
              ].map((item) => (
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                <Link
                  key={item.label}
                  to={item.to as any}
                  onClick={onNavigate}
                  className="shrink-0 rounded-none border border-black/15 bg-white hover:bg-black hover:text-white px-3 py-1.5 font-mono text-[10px] font-medium tracking-[0.1em] uppercase text-black/80 transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            {/* Editorial Category Rows */}
            {category.links.length > 0 && (
              <div>
                <p className="font-mono text-[10px] font-medium tracking-[0.18em] uppercase text-black/40 mb-1.5">
                  Shop {category.label}
                </p>
                <div className="divide-y divide-black/10 border-y border-black/10">
                  {category.links.map((l) => (
                    <motion.div key={l.id} variants={mobileLink}>
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      <Link
                        to={l.href as any}
                        onClick={onNavigate}
                        className="flex items-center justify-between py-3 text-[14px] font-normal tracking-[-0.01em] text-black active:opacity-60 transition-opacity capitalize"
                      >
                        <span>{l.label}</span>
                        <span className="font-mono text-[10px] text-black/35">→</span>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Editorial Image & Video Cards */}
        {isDesktop ? (
          hasDesktopMedia ? (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="flex-1 min-w-0 p-5 lg:p-6 bg-[#FAFAFA]/60 flex flex-col gap-4"
            >
              {category.products.length > 0 && (
                <div className={`grid ${desktopCols} items-start content-start gap-4`}>
                  {category.products.slice(0, 4).map((p) => (
                    <motion.div key={p.id} variants={productVariants} className="w-full">
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      <Link to={p.href as any} onClick={onNavigate} className="group block w-full">
                        <div className="relative w-full aspect-[3/4] overflow-hidden rounded-xl bg-[#EFEFF1]">
                          <img
                            {...responsiveImage(p.imageUrl, { maxWidth: 828, sizes: "25vw" })}
                            alt={p.label}
                            loading="lazy"
                            decoding="async"
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="pt-2.5 px-1 flex items-baseline justify-between gap-3">
                          <p className="text-[13.5px] font-medium tracking-[-0.01em] text-zinc-950 group-hover:text-[#EAB308] transition-colors truncate">
                            {p.label}
                          </p>
                          <span
                            className="text-[13px] font-bold text-zinc-600 tabular-nums shrink-0"
                            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                          >
                            {formatINR(p.price)}
                          </span>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}

              {(promoMedia.length > 0 || showEmptyPromoPlaceholders) && (
                <div className="grid grid-cols-2 items-start content-start gap-4">
                  {promoMedia.map((item) => (
                    <motion.div key={item.id} variants={productVariants} className="w-full">
                      <PromoMediaCard item={item} fallbackAlt={category.label} onNavigate={onNavigate} />
                    </motion.div>
                  ))}
                  {showEmptyPromoPlaceholders &&
                    Array.from({ length: Math.max(0, 2 - promoMedia.length) }).map((_, idx) => (
                      <div
                        key={`empty-promo-${idx}`}
                        className="w-full aspect-[3/4] rounded-xl border border-dashed border-black/15 bg-black/[0.02] flex items-center justify-center text-center px-3 text-[10px] font-mono tracking-widest text-black/40"
                      >
                        MEDIA SLOT {promoMedia.length + idx + 1}
                      </div>
                    ))}
                </div>
              )}
            </motion.div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 rounded-2xl border border-dashed border-black/10 bg-black/[0.02] text-center text-xs tracking-widest text-black/35 font-mono">
              <span>NO FEATURED ITEMS</span>
            </div>
          )
        ) : (
          (category.products.length > 0 || promoMedia.length > 0) && (
            <div className="px-4 pb-2 space-y-2.5">
              <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-zinc-400">
                Featured in {category.label}
              </p>
              <motion.div
                variants={mobileCards}
                initial="hidden"
                animate="show"
                className={
                  category.products.length + promoMedia.length === 1
                    ? "grid grid-cols-1"
                    : "grid grid-cols-2 gap-3"
                }
              >
                {category.products.map((p) => (
                  <motion.div key={p.id} variants={mobileCard}>
                    <MobileProductCard
                      product={p}
                      onNavigate={onNavigate}
                      single={category.products.length + promoMedia.length === 1}
                    />
                  </motion.div>
                ))}
                {promoMedia.map((item) => (
                  <motion.div key={item.id} variants={mobileCard}>
                    <PromoMediaCard item={item} fallbackAlt={category.label} onNavigate={onNavigate} />
                  </motion.div>
                ))}
              </motion.div>
            </div>
          )
        )}

        {category.links.length === 0 && category.products.length === 0 && promoMedia.length === 0 && !isDesktop && (
          <p className="text-sm text-muted-foreground p-6">Nothing in this menu yet.</p>
        )}
      </div>
    </div>
  );
}

function MobileProductCard({
  product,
  onNavigate,
  single = false,
}: {
  product: MegaMenuProduct;
  onNavigate: () => void;
  single?: boolean;
}) {
  const discountPct = product.compareAt && product.compareAt > product.price
    ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
    : null;

  if (single) {
    return (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      <Link
        to={product.href as any}
        onClick={onNavigate}
        className="group flex items-center gap-3.5 rounded-none bg-white border border-black/12 p-2.5"
      >
        <div className="relative w-20 aspect-[3/4] shrink-0 overflow-hidden rounded-none bg-zinc-100">
          <img
            {...responsiveImage(product.imageUrl, { maxWidth: 640, sizes: "120px" })}
            alt={product.label}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-active:scale-[1.03]"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          {discountPct !== null && (
            <span className="inline-block rounded-none bg-black text-white px-2 py-0.5 font-mono text-[9.5px] font-medium tracking-[0.06em]">
              -{discountPct}%
            </span>
          )}
          <p className="text-[13px] font-medium tracking-[-0.01em] text-black line-clamp-2">
            {product.label}
          </p>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="font-mono text-xs font-medium text-black tabular-nums">{formatINR(product.price)}</span>
            {discountPct !== null && (
              <span className="font-mono text-xs text-black/40 line-through tabular-nums">{formatINR(product.compareAt!)}</span>
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Link to={product.href as any} onClick={onNavigate} className="group block">
      <div className="relative w-full overflow-hidden bg-zinc-100 rounded-none aspect-[3/4]">
        <img
          {...responsiveImage(product.imageUrl, { maxWidth: 828, sizes: "50vw" })}
          alt={product.label}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-active:scale-[1.03]"
        />
        {discountPct !== null && (
          <span className="absolute top-2 left-2 rounded-none bg-black text-white font-mono font-medium px-2 py-0.5 text-[9.5px] tracking-[0.06em]">
            -{discountPct}%
          </span>
        )}
      </div>
      <p className="mt-2 text-xs font-medium tracking-[-0.01em] text-zinc-950 truncate">{product.label}</p>
      <div className="flex items-center gap-1.5 mt-0.5">
        <span className="text-xs font-normal text-zinc-800 tabular-nums">{formatINR(product.price)}</span>
        {discountPct !== null && (
          <span className="text-[11px] text-zinc-400 line-through tabular-nums">{formatINR(product.compareAt!)}</span>
        )}
      </div>
    </Link>
  );
}

function PromoMediaCard({
  item,
  fallbackAlt,
  onNavigate,
}: {
  item: MegaMenuPromoMedia;
  fallbackAlt: string;
  onNavigate: () => void;
}) {
  const media = (
    <>
      <div className="relative w-full aspect-[3/4] overflow-hidden rounded-xl bg-[#EFEFF1]">
        {item.mediaType === "video" ? (
          <video
            src={item.url}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <img
            {...responsiveImage(item.url, { maxWidth: 828, sizes: "25vw" })}
            alt={item.label || fallbackAlt}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        )}
      </div>
      {item.label && (
        <div className="pt-2 px-0.5">
          <p className="text-xs font-medium tracking-[-0.01em] text-zinc-900 group-hover:text-zinc-600 transition-colors truncate">
            {item.label}
          </p>
        </div>
      )}
    </>
  );

  if (!item.href) {
    return <div className="group block w-full">{media}</div>;
  }

  if (/^https?:\/\//i.test(item.href)) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onNavigate}
        className="group block w-full"
      >
        {media}
      </a>
    );
  }

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Link to={item.href as any} onClick={onNavigate} className="group block w-full">
      {media}
    </Link>
  );
}
