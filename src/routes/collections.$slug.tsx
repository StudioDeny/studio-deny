import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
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
import { ProductCard } from "@/components/product/ProductCard";
import { ProductFilterBar, ProductFilterSidebar, useFilterFacts, useSidebarOpen } from "@/components/product/ProductFilterBar";
import { QuoteLoader } from "@/components/ui/QuoteLoader";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { preloadResponsive } from "@/lib/preload";
import { responsiveImage } from "@/lib/image";
import { buildMeta, buildLinks, SITE_URL, collectionJsonLd } from "@/lib/seo";

const COL_DESC: Record<string, string> = {
  men: "Shop men's streetwear from Studio Deny. Heavyweight tees, oversized hoodies, cargos, and outerwear — built for those who move different.",
  women: "Shop women's streetwear from Studio Deny. Premium fabrics, raw silhouettes, and limited drops made for the streets.",
  accessories: "Studio Deny accessories — caps, bags, and essentials that complete the fit without trying too hard.",
  tops: "Shop all tops from Studio Deny. Graphic tees, shirts, and hoodies in heavyweight cotton with a structured, oversized cut.",
  bottoms: "Cargos, joggers, and trousers from Studio Deny. Built for movement, styled for the streets.",
  outerwear: "Studio Deny outerwear. Bombers, windbreakers, and jackets that outlast every season.",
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
  const [gridCols, setGridCols] = useState<2 | 4>(4);
  const [all, setAll] = useState<Category[]>([]);
  const [loyaltySettings, setLoyaltySettings] = useState(DEFAULT_LOYALTY_SETTINGS);
  const facts = useFilterFacts();
  const [sidebarOpen, toggleSidebar] = useSidebarOpen();
  const pageRef = useRef<HTMLElement>(null);
  useScrollAnchor(pageRef);

  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    productsInCategory(slug).then(async (r) => {
      if (cancelled) return;
      setItems(r);
      // Hold the loading screen until the first screenful of photos is warm,
      // so the grid arrives complete instead of filling in tile by tile.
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

  // On a collection, the category filter picks one of its subcategories.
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
    <div className="hidden sm:flex items-center rounded-full overflow-hidden border border-black/10 bg-white/80 backdrop-blur-sm h-9">
      <button
        type="button"
        aria-label="2 columns view"
        aria-pressed={gridCols === 2}
        onClick={() => setGridCols(2)}
        className={`px-3 h-full transition-colors ${gridCols === 2 ? "bg-zinc-950 text-white" : "text-zinc-500 hover:text-zinc-950"}`}
      >
        <div className="w-3.5 h-3.5 border border-current flex justify-between p-[1px]">
          <div className="w-[5px] h-full bg-current" />
          <div className="w-[5px] h-full bg-current" />
        </div>
      </button>
      <button
        type="button"
        aria-label="4 columns view"
        aria-pressed={gridCols === 4}
        onClick={() => setGridCols(4)}
        className={`px-3 h-full transition-colors border-l border-black/10 ${gridCols === 4 ? "bg-zinc-950 text-white" : "text-zinc-500 hover:text-zinc-950"}`}
      >
        <div className="w-3.5 h-3.5 grid grid-cols-2 gap-[1px] p-[1px]">
          <div className="bg-current" />
          <div className="bg-current" />
          <div className="bg-current" />
          <div className="bg-current" />
        </div>
      </button>
    </div>
  );

  const gridClass = `grid gap-x-2.5 gap-y-7 sm:gap-x-3.5 sm:gap-y-10 ${gridCols === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"}`;

  return (
    <section ref={pageRef} className="px-4 sm:px-8 lg:px-14 pt-6 md:pt-10 pb-20 max-w-[1680px] mx-auto">
      <div className="mb-5 flex justify-center md:justify-start">
        <PageBreadcrumb items={[{ label: "Shop", to: "/shop" }, { label: title }]} />
      </div>
      {/* Minimal Editorial Collection Header */}
      <header className="mb-8 md:mb-10 max-w-2xl mx-auto text-center">
        <div className="text-mono text-[10px] tracking-[0.28em] text-zinc-500 uppercase mb-2">
          {collectionHeading.eyebrow || "COLLECTION"}
        </div>
        <h1
          className="font-medium tracking-[-0.025em] text-zinc-950 uppercase"
          style={{ fontSize: "clamp(1.75rem, 3vw, 2.5rem)", lineHeight: 1.08 }}
        >
          {title}
        </h1>
        {collectionHeading.subtitle && (
          <p className="mt-3 text-xs sm:text-sm text-zinc-600 leading-relaxed max-w-lg mx-auto font-normal">
            {collectionHeading.subtitle}
          </p>
        )}
      </header>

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

          <div className="mt-7">
            {/* Stays mounted and is told when to leave, so it can hold for its
                minimum time and fade out over the finished grid. */}
            <QuoteLoader active={!loaded} />
            {!loaded ? (
              // The loader is fixed and portalled, so it adds no height. With the
              // grid empty the document collapses to header + filters + footer,
              // and the scroll position carried over from the last page lands the
              // visitor at the bottom of it. This holds the page at normal height.
              <div className="min-h-screen" aria-hidden />
            ) : filtered.length === 0 ? (
              <div className="py-20 px-8 text-center rounded-2xl bg-white/60 border border-black/8">
                <p className="text-xs font-mono text-zinc-500 uppercase tracking-[0.2em] mb-4">
                  {items.length === 0 ? "Nothing in this collection yet." : "No products match these filters."}
                </p>
                {activeFilterCount(filters) > 0 && (
                  <button
                    onClick={clearAll}
                    className="cta cta-secondary rounded-full border border-zinc-950 px-5 py-2 text-mono text-[11px] font-medium tracking-[0.18em] uppercase text-zinc-950 hover:bg-zinc-950 hover:text-white transition-colors"
                  >
                    CLEAR FILTERS
                  </button>
                )}
              </div>
            ) : (
              <div className={gridClass}>
                {filtered.map((p, i) => (
                  <ProductCard
                    key={p.slug}
                    product={p}
                    priority={i < 4}
                    imageSizes={gridCols === 2 ? "(min-width: 640px) 50vw, 100vw" : undefined}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
