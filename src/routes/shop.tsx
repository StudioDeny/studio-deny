import { createFileRoute } from "@tanstack/react-router";
import { buildMeta, buildLinks, SITE_URL } from "@/lib/seo";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
import { useScrollAnchor } from "@/hooks/useScrollAnchor";
import { listProducts, type Product } from "@/lib/productsStore";
import { listCategories, type Category } from "@/lib/catalog";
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
import { preloadResponsive } from "@/lib/preload";
import { responsiveImage } from "@/lib/image";

export const Route = createFileRoute("/shop")({
  validateSearch: validateFilterSearch,
  component: Shop,
  head: () => ({
    meta: buildMeta({
      title: "Shop All Drops — STUDIO DENY",
      description: "Shop the latest streetwear drops from Studio Deny. Hoodies, tees, cargos, outerwear — limited runs, built different.",
      url: `${SITE_URL}/shop`,
    }),
    links: buildLinks(`${SITE_URL}/shop`),
  }),
});

const ITEMS_PER_PAGE = 12;

function Shop() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [gridCols, setGridCols] = useState<2 | 4 | 6>(4);
  const [mobileCols, setMobileCols] = useState<1 | 2>(2);
  const [loyaltySettings, setLoyaltySettings] = useState(DEFAULT_LOYALTY_SETTINGS);
  const facts = useFilterFacts();
  const [sidebarOpen, toggleSidebar] = useSidebarOpen();
  const pageRef = useRef<HTMLElement>(null);
  useScrollAnchor(pageRef);

  useEffect(() => {
    listProducts().then(async (p) => {
      setProducts(p);
      // Hold the loading screen until the first screenful of photos is warm,
      // so the grid arrives complete instead of filling in tile by tile.
      await preloadResponsive(
        p.slice(0, ITEMS_PER_PAGE).map((item) =>
          responsiveImage(item.image, { maxWidth: 1280, sizes: "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" }),
        ),
      );
      setLoaded(true);
    });
  }, []);
  useEffect(() => { listCategories().then(setCategories); }, []);
  useEffect(() => { getLoyaltySettings().then(setLoyaltySettings); }, []);

  const filters = useMemo(() => filtersFromSearch(search), [search]);
  const page = search.page ?? 1;

  const options = useMemo(
    () => buildFilterOptions(products, facts, categories, { curatedColors: loyaltySettings.filterColors }),
    [products, facts, categories, loyaltySettings],
  );
  const filteredItems = useMemo(() => applyFilters(products, filters, facts, categories), [products, filters, facts, categories]);

  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);
  const items = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredItems, page]);

  // Filters apply as they change; replace (not push) so Back leaves the page
  // instead of stepping through every tap.
  const setFilters = (patch: Partial<Filters>) =>
    navigate({ search: searchFromFilters({ ...filters, ...patch }), replace: true, resetScroll: false });
  const clearAll = () =>
    navigate({ search: searchFromFilters({ ...filtersFromSearch({}), sort: filters.sort }), replace: true, resetScroll: false });
  const goToPage = (n: number) => {
    navigate({ search: { ...search, page: n > 1 ? n : undefined }, resetScroll: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pageLabel = filters.best ? "Best Sellers" : filters.arrivals ? "New Arrivals" : filters.onSale ? "Sale" : "Shop";
  const pageTitle = filters.best ? "BEST SELLERS" : filters.arrivals ? "NEW ARRIVALS" : filters.onSale ? "SALE" : "SHOP";
  const bannerVideo = filters.arrivals
    ? "/videos/studio-deny-2.mp4"
    : filters.best
      ? "/videos/studio-deny-3.mp4"
      : filters.onSale
        ? "/videos/studio-deny-4.mp4"
        : "/videos/studio-deny-1.mp4";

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
      {/* Full-Bleed Shop Banner Hero */}
      <div className="dark-section relative w-full h-[46svh] sm:h-[58svh] min-h-[320px] overflow-hidden bg-black">
        <video
          key={bannerVideo}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        >
          <source src={bannerVideo} type="video/mp4" />
        </video>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/15"
        />

        <div className="relative z-10 h-full flex flex-col justify-end px-4 sm:px-8 lg:px-14 pb-8 sm:pb-12 text-white">
          <div className="mb-3">
            <PageBreadcrumb variant="dark" items={[{ label: pageLabel }]} />
          </div>
          <h1
            style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
            className="font-bold uppercase tracking-[-0.045em] leading-[0.95] text-white"
          >
            <span className="text-4xl sm:text-5xl lg:text-6xl block">{pageTitle}</span>
          </h1>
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
            allCategoriesLabel="ALL CATEGORIES"
            showSearch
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
              resultCount={filteredItems.length}
              allCategoriesLabel="ALL CATEGORIES"
              showSearch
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
              ) : items.length === 0 ? (
                <div className="py-20 px-8 text-center rounded-none border border-black/10 bg-white">
                  <p className="text-xs font-mono text-black/50 uppercase tracking-[0.2em] mb-4">
                    Try another filter combo.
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
                <>
                  <div className={gridClass}>
                    {items.map((p) => (
                      <motion.div
                        key={p.slug}
                        layout
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <ProductTile product={p} sizeClass="w-full" />
                      </motion.div>
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-16 border-t border-black/10 pt-8 flex items-center justify-between">
                      <button
                        disabled={page === 1}
                        onClick={() => goToPage(page - 1)}
                        className="text-mono text-xs tracking-[0.2em] uppercase disabled:opacity-20 hover:opacity-60 transition-opacity cursor-pointer"
                      >
                        PREV
                      </button>
                      <div className="flex gap-4">
                        {Array.from({ length: totalPages }).map((_, i) => (
                          <button
                            key={i}
                            onClick={() => goToPage(i + 1)}
                            aria-current={page === i + 1 ? "page" : undefined}
                            className={`text-mono text-xs tracking-widest cursor-pointer ${page === i + 1 ? "text-black font-bold underline underline-offset-4" : "text-black/40 hover:text-black"}`}
                          >
                            {i + 1}
                          </button>
                        ))}
                      </div>
                      <button
                        disabled={page === totalPages}
                        onClick={() => goToPage(page + 1)}
                        className="text-mono text-xs tracking-[0.2em] uppercase disabled:opacity-20 hover:opacity-60 transition-opacity cursor-pointer"
                      >
                        NEXT
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
