import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
import { useScrollAnchor } from "@/hooks/useScrollAnchor";
import { productsInCategory, listCategories } from "@/lib/catalog";
import type { Category } from "@/lib/catalog";
import type { Product } from "@/lib/productsStore";
import { getLoyaltySettings, DEFAULT_LOYALTY_SETTINGS } from "@/lib/settings";
import {
  applyFilters,
  buildFilterOptions,
  filtersFromSearch,
  searchFromFilters,
  validateFilterSearch,
  activeFilterCount,
  type Filters,
} from "@/lib/productFilters";
import { ProductTile } from "@/components/home/ProductTile";
import { ProductFilterBar, ProductFilterSidebar, useFilterFacts, useSidebarOpen } from "@/components/product/ProductFilterBar";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { preloadResponsive } from "@/lib/preload";
import { responsiveImage } from "@/lib/image";
import { buildMeta, buildLinks, SITE_URL, collectionJsonLd } from "@/lib/seo";

const COL_DESC: Record<string, string> = {
  men: "Heavyweight tees, oversized hoodies, cargos, and outerwear — built for those who move different.",
  women: "Premium fabrics, raw silhouettes, and limited drops made for the streets.",
  accessories: "Caps, chains, and essentials that complete the fit without trying too hard.",
  tops: "Graphic tees, shirts, and hoodies in heavyweight cotton with a structured, oversized cut.",
  bottoms: "Cargos, joggers, and trousers built for movement and styled for the streets.",
  outerwear: "Bombers, windbreakers, and jackets that outlast every season.",
};

const FALLBACK_BANNERS: Record<string, string> = {
  men: "/videos/studio-deny-1.mp4",
  women: "/videos/studio-deny-2.mp4",
  accessories: "/videos/studio-deny-3.mp4",
};

type GenderSplitConfig = {
  cards: {
    media_type: "image" | "video";
    src: string;
    label: string;
    cta_href: string;
  }[];
};

export const Route = createFileRoute("/collections/$slug")({
  validateSearch: validateFilterSearch,
  component: CollectionPage,
  head: ({ params }) => {
    const slug = params.slug;
    const name = slug.replace(/-/g, " ").toUpperCase();
    const desc = COL_DESC[slug] ?? `Shop the ${name} collection from Studio Deny. Limited drops, premium streetwear.`;
    const url = `${SITE_URL}/collections/${slug}`;
    return {
      meta: buildMeta({ title: `${name} Collection — STUDIO DENY`, description: desc, url }),
      links: buildLinks(url),
      scripts: [{ type: "application/ld+json", children: collectionJsonLd(name, url) }],
    };
  },
});

function CollectionPage() {
  const { slug } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [items, setItems] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [gridCols, setGridCols] = useState<2 | 4 | 6>(4);
  const [mobileCols, setMobileCols] = useState<1 | 2>(2);
  const [all, setAll] = useState<Category[]>([]);
  const [loyaltySettings, setLoyaltySettings] = useState(DEFAULT_LOYALTY_SETTINGS);
  const facts = useFilterFacts();
  const [sidebarOpen, toggleSidebar] = useSidebarOpen();
  const pageRef = useRef<HTMLElement>(null);
  useScrollAnchor(pageRef);

  const { config: genderCfg } = useWebsiteSectionConfig<GenderSplitConfig>("gender_split", {
    cards: [],
  });

  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    productsInCategory(slug).then(async (r) => {
      if (cancelled) return;
      setItems(r);
      await preloadResponsive(
        r.slice(0, 12).map((item) =>
          responsiveImage(item.image, { maxWidth: 1280, sizes: "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" }),
        ),
      );
      if (!cancelled) setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [slug]);
  useEffect(() => { listCategories().then(setAll); }, []);
  useEffect(() => { getLoyaltySettings().then(setLoyaltySettings); }, []);

  const cat = useMemo(() => all.find((c) => c.slug.toLowerCase() === slug.toLowerCase()), [all, slug]);
  const title = (cat?.name ?? slug.replace(/-/g, " ")).toUpperCase();
  const collectionHeading = useSectionHeading(`collection:${slug.toLowerCase()}`, title, {
    subtitle: COL_DESC[slug.toLowerCase()],
  });

  // Resolve full-bleed banner media from gender_split config or fallback video
  const banner = useMemo(() => {
    const key = slug.toLowerCase();
    const card = genderCfg.cards.find(
      (c) => c.label.toLowerCase().includes(key) || c.cta_href.toLowerCase().includes(key)
    );
    if (card?.src) return { src: card.src, type: card.media_type };
    return {
      src: FALLBACK_BANNERS[key] ?? "/videos/studio-deny-1.mp4",
      type: "video" as const,
    };
  }, [genderCfg.cards, slug]);

  const filters = useMemo(() => filtersFromSearch(search), [search]);
  const options = useMemo(
    () => buildFilterOptions(items, facts, cat ? all : [], { scope: cat, curatedColors: loyaltySettings.filterColors }),
    [items, facts, all, cat, loyaltySettings],
  );
  const filtered = useMemo(() => applyFilters(items, filters, facts, all), [items, filters, facts, all]);

  const setFilters = (patch: Partial<Filters>) =>
    navigate({ search: searchFromFilters({ ...filters, ...patch }), replace: true, resetScroll: false });
  const clearAll = () =>
    navigate({ search: searchFromFilters({ ...filtersFromSearch({}), sort: filters.sort }), replace: true, resetScroll: false });

  const gridSwitcher = (
    <>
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
                  <span key={idx} className={`${cols === 1 ? "w-[4px]" : "w-[2px]"} h-full bg-current block`} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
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
                  <span key={idx} className="w-[2px] h-full bg-current block" />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );

  const gridClass = `grid ${mobileCols === 1 ? "grid-cols-1" : "grid-cols-2"} ${
    gridCols === 2 ? "md:grid-cols-2" : gridCols === 6 ? "md:grid-cols-6" : "md:grid-cols-4"
  } gap-1.5 sm:gap-2`;

  return (
    <section ref={pageRef} className="bg-white min-h-screen">
      {/* Full-Bleed Category Banner Hero */}
      <div className="dark-section relative w-full h-[46svh] sm:h-[58svh] min-h-[320px] overflow-hidden bg-black">
        {banner.type === "video" ? (
          <video
            key={banner.src}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          >
            <source src={banner.src} type="video/mp4" />
          </video>
        ) : (
          <img
            {...responsiveImage(banner.src, { maxWidth: 2560, sizes: "100vw" })}
            alt={title}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/15"
        />

        <div className="relative z-10 h-full flex flex-col justify-end px-4 sm:px-8 lg:px-14 pb-8 sm:pb-12 text-white">
          <div className="mb-3">
            <PageBreadcrumb variant="dark" items={[{ label: "Shop", to: "/shop" }, { label: title }]} />
          </div>
          <h1
            style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
            className="font-bold uppercase tracking-[-0.045em] leading-[0.95] text-white"
          >
            <span className="text-4xl sm:text-5xl lg:text-6xl block">{title}</span>
          </h1>
          {collectionHeading.subtitle && (
            <p className="mt-2.5 text-xs sm:text-sm text-white/80 leading-relaxed max-w-lg font-normal">
              {collectionHeading.subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Sharp Product Grid + Sidebar Filters */}
      <div className="px-3 sm:px-5 lg:px-8 pt-6 sm:pt-8 pb-20">
        <div className="md:flex md:items-start md:gap-6">
          <ProductFilterSidebar
            open={sidebarOpen}
            filters={filters}
            options={options}
            onChange={setFilters}
            onClear={clearAll}
            allCategoriesLabel={`ALL ${title}`}
          />
          <div className="min-w-0 flex-1">
            <ProductFilterBar
              sidebar
              sidebarOpen={sidebarOpen}
              onToggleSidebar={toggleSidebar}
              filters={filters}
              options={options}
              onChange={setFilters}
              onClear={clearAll}
              resultCount={filtered.length}
              allCategoriesLabel={`ALL ${title}`}
              trailing={gridSwitcher}
            />

            <div className="mt-5">
              {!loaded ? (
                <div className={gridClass}>
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i}>
                      <div className="aspect-[3/4] rounded-none bg-zinc-100 animate-pulse" />
                      <div className="mt-2 h-7" />
                    </div>
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-20 px-8 text-center rounded-none border border-black/10 bg-white">
                  <p className="text-xs font-mono text-black/50 uppercase tracking-[0.2em] mb-4">
                    {items.length === 0 ? "Nothing in this collection yet." : "No products match these filters."}
                  </p>
                  {activeFilterCount(filters) > 0 && (
                    <button
                      onClick={clearAll}
                      className="rounded-none border border-black px-5 py-2 text-[11px] font-mono font-medium tracking-[0.18em] uppercase text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              ) : (
                <div className={gridClass}>
                  {filtered.map((p) => (
                    <motion.div
                      key={p.slug}
                      layout
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <ProductTile product={p} sizeClass="w-full" />
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
