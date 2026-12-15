// Filter bar for the shop and collection pages. Desktop: one row of
// dropdowns (category, size, colour, price, discount, more) plus sort.
// Phones: FILTERS opens a drawer with the same sections. Every change applies
// immediately — there is no "apply" step.
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CaretDown, MagnifyingGlass as SearchIcon, SlidersHorizontal, X } from "@phosphor-icons/react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatINR } from "@/context/CartContext";
import { playTap } from "@/lib/sfx";
import {
  DISCOUNT_STEPS,
  EMPTY_FACTS,
  NEW_IN_DAYS,
  SORTS,
  activeFilterCount,
  loadFilterFacts,
  type FilterFacts,
  type FilterOptions,
  type Filters,
  type Sort,
} from "@/lib/productFilters";

const SIDEBAR_KEY = "sd_filters_sidebar_open";
// Whether the desktop filter sidebar is shown. Remembered between visits.
export function useSidebarOpen(): [boolean, () => void] {
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem(SIDEBAR_KEY) !== "0"; } catch { return true; }
  });
  const toggle = () => setOpen((o) => {
    const next = !o;
    try { localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0"); } catch { /* private mode */ }
    return next;
  });
  return [open, toggle];
}

// Live stock for the filters: loaded on mount and re-read whenever the tab
// comes back into view, so sold-out sizes drop out without a reload.
export function useFilterFacts(): FilterFacts {
  const [facts, setFacts] = useState<FilterFacts>(EMPTY_FACTS);
  useEffect(() => {
    let alive = true;
    const load = () => loadFilterFacts().then((f) => { if (alive) setFacts(f); });
    load();
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return facts;
}

type ListKey = "sizes" | "colors" | "brands";
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const pieces = (n: number) => `${n} ${n === 1 ? "PIECE" : "PIECES"}`;

const PRICE_BANDS: { min: number | null; max: number | null }[] = [
  { min: null, max: 999 },
  { min: 1000, max: 1999 },
  { min: 2000, max: 2999 },
  { min: 3000, max: null },
];

function priceLabel(min: number | null, max: number | null) {
  if (min == null && max != null) return `UNDER ${formatINR(max + 1)}`;
  if (min != null && max == null) return `${formatINR(min)} & ABOVE`;
  return `${formatINR(min ?? 0)} – ${formatINR(max ?? 0)}`;
}

type Props = {
  filters: Filters;
  options: FilterOptions;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
  resultCount: number;
  // First entry of the category dropdown, e.g. "ALL CATEGORIES" / "ALL MEN".
  allCategoriesLabel: string;
  showSearch?: boolean;
  trailing?: ReactNode;
  // Desktop: the facets live in <ProductFilterSidebar /> beside the grid instead.
  sidebar?: boolean;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
};

export function ProductFilterBar({ filters, options, onChange, onClear, resultCount, allCategoriesLabel, showSearch, trailing, sidebar, sidebarOpen = true, onToggleSidebar }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const active = activeFilterCount(filters);

  useEffect(() => {
    if (!sheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSheetOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheetOpen]);

  const toggle = (key: ListKey, v: string) => {
    const cur = filters[key];
    onChange({ [key]: cur.some((x) => same(x, v)) ? cur.filter((x) => !same(x, v)) : [...cur, v] });
  };
  const ctx = { filters, options, onChange, toggle };

  const catName = filters.cat
    ? options.categories.find((c) => same(c.slug, filters.cat!) || same(c.name, filters.cat!))?.name ?? filters.cat
    : null;
  const tags: { key: string; label: string; clear: () => void }[] = [];
  if (filters.q) tags.push({ key: "q", label: `“${filters.q}”`, clear: () => onChange({ q: "" }) });
  if (catName) tags.push({ key: "cat", label: catName, clear: () => onChange({ cat: null }) });
  filters.sizes.forEach((s) => tags.push({ key: `size-${s}`, label: `SIZE ${s}`, clear: () => toggle("sizes", s) }));
  filters.colors.forEach((c) => tags.push({ key: `color-${c}`, label: c, clear: () => toggle("colors", c) }));
  filters.brands.forEach((b) => tags.push({ key: `brand-${b}`, label: b, clear: () => toggle("brands", b) }));
  if (filters.min != null || filters.max != null) tags.push({ key: "price", label: priceLabel(filters.min, filters.max), clear: () => onChange({ min: null, max: null }) });
  if (filters.off) tags.push({ key: "off", label: `${filters.off}%+ OFF`, clear: () => onChange({ off: null }) });
  if (filters.stock) tags.push({ key: "stock", label: "IN STOCK", clear: () => onChange({ stock: false }) });
  if (filters.sale) tags.push({ key: "sale", label: "ON SALE", clear: () => onChange({ sale: false }) });
  if (filters.best) tags.push({ key: "best", label: "BEST SELLERS", clear: () => onChange({ best: false }) });
  if (filters.arrivals) tags.push({ key: "arrivals", label: "NEW ARRIVALS", clear: () => onChange({ arrivals: false }) });
  if (filters.onSale) tags.push({ key: "onsale", label: "SALE", clear: () => onChange({ onSale: false }) });
  if (filters.fresh) tags.push({ key: "fresh", label: "NEW IN", clear: () => onChange({ fresh: false }) });

  const moreCount = filters.brands.length + [filters.stock, filters.sale, filters.best, filters.fresh].filter(Boolean).length;

  return (
    <>
      <div className="rounded-2xl bg-white/45 backdrop-blur-xl border border-white/75 ring-1 ring-black/[0.06] px-4 md:px-5 py-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.05),inset_0_1px_0_rgba(255,255,255,0.85)]">
        <div className="flex w-full min-h-11 items-center gap-3 md:gap-5">
          {/* Phones: one Filters button + sort */}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="md:hidden h-9 px-3.5 rounded-full border border-black/10 bg-white inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.14em] uppercase transition-all hover:border-zinc-950"
          >
            <SlidersHorizontal className="size-3.5" />
            Filters
            <AnimatePresence>
              {active > 0 && (
                <motion.span
                  key="badge"
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="min-w-[18px] h-[18px] px-1 rounded-full bg-zinc-950 text-white text-[10px] leading-[18px] text-center"
                >
                  {active}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
          <SortSelect value={filters.sort} onChange={(sort) => onChange({ sort })} className="md:hidden min-w-0 flex-1 max-w-[200px]" />

          {/* Desktop, sidebar layout: show / hide the sidebar */}
          {sidebar && onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-expanded={sidebarOpen}
              className={`hidden md:inline-flex h-9 px-4 rounded-full border items-center gap-2 text-[11px] font-medium tracking-[0.14em] uppercase transition-all duration-200 ${
                sidebarOpen
                  ? "border-black/10 bg-white text-zinc-800 hover:border-zinc-950 hover:bg-zinc-950 hover:text-white"
                  : "border-zinc-950 bg-zinc-950 text-white hover:bg-zinc-800"
              }`}
            >
              <SlidersHorizontal className="size-3.5" />
              {sidebarOpen ? "Hide filters" : "Show filters"}
            </button>
          )}

          {/* Desktop: facets */}
          <nav aria-label="Filters" className={`${sidebar ? "hidden" : "hidden md:flex"} items-center gap-2.5 min-w-0 flex-wrap`}>
            {showSearch && <SearchBox value={filters.q} onChange={(q) => onChange({ q })} className="w-44" />}
            <CategorySelect {...ctx} allLabel={allCategoriesLabel} className="w-44" />
            <FacetPopover label="Size" count={filters.sizes.length} width="w-64"><SizeOptions {...ctx} /></FacetPopover>
            <FacetPopover label="Colour" count={filters.colors.length}><ColorOptions {...ctx} /></FacetPopover>
            <FacetPopover label="Price" count={filters.min != null || filters.max != null ? 1 : 0}><PriceOptions {...ctx} /></FacetPopover>
            <DiscountSelect {...ctx} className="w-40" />
            <FacetPopover label="More" count={moreCount}><MoreOptions {...ctx} /></FacetPopover>
          </nav>

          {/* Results + sort */}
          <div className="ml-auto flex items-center gap-3.5 shrink-0">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={resultCount}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.18 }}
                className="text-[11px] font-medium tracking-[0.14em] uppercase text-zinc-500 whitespace-nowrap tabular-nums"
              >
                {pieces(resultCount)}
              </motion.span>
            </AnimatePresence>
            {trailing}
            <div className="hidden md:flex items-center gap-2">
              <span className="text-[11px] font-medium tracking-[0.14em] uppercase text-zinc-500">Sort</span>
              <SortSelect value={filters.sort} onChange={(sort) => onChange({ sort })} className="w-44" />
            </div>
          </div>
        </div>

        {/* Active filters: chips animate in and out and reflow */}
        <AnimatePresence initial={false}>
          {tags.length > 0 && (
            <motion.div
              key="tags"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <motion.div layout className="flex flex-wrap items-center gap-2 pt-3 mt-2.5 border-t border-black/8">
                <AnimatePresence initial={false} mode="popLayout">
                  {tags.map((t) => (
                    <motion.button
                      key={t.key}
                      layout
                      type="button"
                      onClick={t.clear}
                      aria-label={`Remove filter ${t.label}`}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.18 }}
                      className="group h-7 px-3 rounded-full bg-black/[0.04] border border-black/10 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 text-[11px] font-medium tracking-[0.1em] uppercase inline-flex items-center gap-1.5 transition-all duration-200"
                    >
                      {t.label}
                      <X className="size-3 opacity-55 group-hover:opacity-100" />
                    </motion.button>
                  ))}
                </AnimatePresence>
                <motion.button
                  layout
                  type="button"
                  onClick={onClear}
                  className="h-7 px-1 text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground hover:text-foreground underline underline-offset-4 decoration-border transition-colors"
                >
                  Clear all
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {sheetOpen && (
          <div className="fixed inset-0 z-[120] md:hidden" role="dialog" aria-modal="true" aria-label="Filters">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-black/40"
              onClick={() => setSheetOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="absolute right-0 top-0 bottom-0 w-[88vw] max-w-sm bg-background border-l border-border flex flex-col"
            >
              <div className="flex items-center justify-between px-5 h-14 border-b border-border shrink-0">
                <div className="text-display text-2xl">FILTERS</div>
                <button type="button" onClick={() => setSheetOpen(false)} aria-label="Close filters" className="size-10 -mr-2 flex items-center justify-center">
                  <X className="size-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 space-y-7" data-lenis-prevent>
                {showSearch && (
                  <Section title="SEARCH">
                    <SearchBox value={filters.q} onChange={(q) => onChange({ q })} className="w-full" />
                  </Section>
                )}
                {options.categories.length > 0 && (
                  <Section title="CATEGORY">
                    <CategorySelect {...ctx} allLabel={allCategoriesLabel} className="w-full" />
                  </Section>
                )}
                <Section title="SIZE"><SizeOptions {...ctx} /></Section>
                <Section title="COLOUR"><ColorOptions {...ctx} /></Section>
                <Section title="PRICE"><PriceOptions {...ctx} /></Section>
                <Section title="DISCOUNT"><DiscountSelect {...ctx} className="w-full" /></Section>
                <Section title="MORE"><MoreOptions {...ctx} /></Section>
              </div>
              <div className="shrink-0 border-t border-border p-4 flex gap-2">
                <button
                  type="button"
                  onClick={onClear}
                  disabled={active === 0}
                  className="h-12 px-5 rounded-full border border-border text-xs font-medium tracking-[0.14em] uppercase disabled:opacity-40"
                >
                  CLEAR ALL
                </button>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="cta cta-primary rounded-full flex-1 h-12 bg-primary text-primary-foreground text-xs font-medium tracking-[0.14em] uppercase"
                >
                  SHOW {pieces(resultCount)}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

// Desktop sidebar: every filter stacked in a sticky column, each section collapsible.
// Same controls and logic as the top bar; phones use the Filters sheet instead.
export function ProductFilterSidebar({ filters, options, onChange, onClear, allCategoriesLabel, showSearch, open = true }: Omit<Props, "resultCount" | "trailing" | "sidebar" | "sidebarOpen" | "onToggleSidebar"> & { open?: boolean }) {
  const toggle = (key: ListKey, v: string) => {
    const cur = filters[key];
    onChange({ [key]: cur.some((x) => same(x, v)) ? cur.filter((x) => !same(x, v)) : [...cur, v] });
  };
  const ctx = { filters, options, onChange, toggle };
  const active = activeFilterCount(filters);
  const moreCount = filters.brands.length + [filters.stock, filters.sale, filters.best, filters.fresh].filter(Boolean).length;

  return (
    <motion.aside
      aria-label="Filters"
      aria-hidden={!open}
      initial={false}
      animate={{ width: open ? 248 : 0, opacity: open ? 1 : 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="hidden md:block shrink-0 self-start md:sticky md:top-24 overflow-hidden"
      data-lenis-prevent
    >
    <div className="w-[248px] max-h-[calc(100vh-7.5rem)] overflow-y-auto no-scrollbar rounded-2xl bg-white/45 backdrop-blur-xl border border-white/75 ring-1 ring-black/[0.06] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.05),inset_0_1px_0_rgba(255,255,255,0.85)]">
      <div className="flex items-center justify-between pb-3.5 border-b border-black/10">
        <span className="text-xs font-medium tracking-[0.16em] uppercase text-zinc-900 flex items-center gap-2">
          Filters
          {active > 0 && (
            <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-zinc-950 text-white text-[10px] leading-[18px] text-center tabular-nums">
              {active}
            </span>
          )}
        </span>
        <AnimatePresence>
          {active > 0 && (
            <motion.button
              key="clear"
              type="button"
              onClick={onClear}
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 6 }}
              transition={{ duration: 0.2 }}
              className="rounded-full px-2.5 py-0.5 text-[10px] font-medium tracking-[0.14em] uppercase text-zinc-500 hover:bg-zinc-950 hover:text-white transition-colors"
            >
              Clear
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {showSearch && (
        <SideSection title="Search">
          <SearchBox value={filters.q} onChange={(q) => onChange({ q })} className="w-full" />
        </SideSection>
      )}
      {options.categories.length > 0 && (
        <SideSection title="Category">
          <CategorySelect {...ctx} allLabel={allCategoriesLabel} className="w-full" />
        </SideSection>
      )}
      <SideSection title="Size" count={filters.sizes.length}><SizeOptions {...ctx} /></SideSection>
      <SideSection title="Colour" count={filters.colors.length}><ColorOptions {...ctx} /></SideSection>
      <SideSection title="Price" count={filters.min != null || filters.max != null ? 1 : 0} defaultOpen={filters.min != null || filters.max != null}><PriceOptions {...ctx} /></SideSection>
      <SideSection title="Discount" count={filters.off ? 1 : 0} defaultOpen={!!filters.off}><DiscountSelect {...ctx} className="w-full" /></SideSection>
      <SideSection title="More" count={moreCount} defaultOpen={moreCount > 0}><MoreOptions {...ctx} /></SideSection>
    </div>
    </motion.aside>
  );
}

function SideSection({ title, count = 0, defaultOpen = true, children }: { title: string; count?: number; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-black/8 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="group w-full flex items-center justify-between py-3.5 text-[11px] font-medium tracking-[0.16em] uppercase text-zinc-700 hover:text-zinc-950 transition-colors"
      >
        <span className="flex items-center gap-2">
          {title}
          <AnimatePresence>
            {count > 0 && (
              <motion.span
                key="n"
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="min-w-[18px] h-[18px] px-1 rounded-full bg-zinc-950 text-white text-[10px] leading-[18px] text-center tabular-nums"
              >
                {count}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        <CaretDown className={`size-3.5 text-zinc-400 group-hover:text-zinc-950 transition-all duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="pb-4 pt-0.5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

type Ctx = {
  filters: Filters;
  options: FilterOptions;
  onChange: (patch: Partial<Filters>) => void;
  toggle: (key: ListKey, v: string) => void;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <div className="text-xs font-medium tracking-[0.18em] uppercase text-muted-foreground mb-3">{title}</div>
      {children}
    </section>
  );
}

function FacetPopover({ label, count, width = "w-72", children }: { label: string; count: number; width?: string; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`group relative h-9 px-4 rounded-full border inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.14em] uppercase transition-all duration-200 ${
            count > 0
              ? "border-zinc-950 bg-zinc-950 text-white shadow-xs"
              : "border-black/10 bg-white text-zinc-700 hover:border-zinc-950 hover:text-zinc-950 data-[state=open]:border-zinc-950 data-[state=open]:text-zinc-950"
          }`}
        >
          {label}
          <AnimatePresence>
            {count > 0 && (
              <motion.span
                key="count"
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="min-w-[18px] h-[18px] px-1 rounded-full bg-white text-zinc-950 text-[10px] leading-[18px] text-center tabular-nums"
              >
                {count}
              </motion.span>
            )}
          </AnimatePresence>
          <CaretDown className="size-3 transition-transform duration-300 group-data-[state=open]:rotate-180" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={10}
        className={`${width} rounded-2xl border border-black/10 bg-white/85 backdrop-blur-2xl p-5 shadow-xl max-h-[60vh] overflow-y-auto data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:slide-in-from-top-2 data-[state=closed]:slide-out-to-top-1 duration-200`}
        data-lenis-prevent
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

function SelectBox({ value, onChange, ariaLabel, active, className = "", children }: {
  value: string;
  onChange: (v: string) => void;
  ariaLabel: string;
  active?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`relative ${className}`}>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`appearance-none h-9 w-full pl-3.5 pr-8 rounded-full border bg-white/60 backdrop-blur-sm text-[11px] font-medium tracking-[0.12em] uppercase cursor-pointer outline-none truncate transition-all duration-200 focus-visible:border-zinc-950 ${
          active ? "border-zinc-950 text-zinc-950" : "border-black/10 text-zinc-700 hover:border-zinc-950 hover:text-zinc-950"
        }`}
      >
        {children}
      </select>
      <CaretDown className="size-3.5 text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-300" />
    </div>
  );
}

function SortSelect({ value, onChange, className }: { value: Sort; onChange: (v: Sort) => void; className?: string }) {
  return (
    <SelectBox ariaLabel="Sort by" value={value} onChange={(v) => onChange(v as Sort)} className={className}>
      {SORTS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
    </SelectBox>
  );
}

function SearchBox({ value, onChange, className = "" }: { value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <SearchIcon className="size-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none transition-colors" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search…"
        aria-label="Search products"
        className="h-9 w-full pl-9 pr-3 rounded-full bg-white/60 backdrop-blur-sm border border-black/10 text-xs outline-none placeholder:text-zinc-400 focus:border-zinc-950 focus:bg-white/85 transition-colors duration-200"
      />
    </div>
  );
}

function CategorySelect({ filters, options, onChange, allLabel, className }: Ctx & { allLabel: string; className?: string }) {
  if (options.categories.length === 0) return null;
  const match = filters.cat ? options.categories.find((c) => same(c.slug, filters.cat!) || same(c.name, filters.cat!)) : undefined;
  const value = match?.slug ?? filters.cat ?? "";
  return (
    <SelectBox ariaLabel="Category" value={value} onChange={(v) => onChange({ cat: v || null })} active={!!filters.cat} className={className}>
      <option value="">{allLabel}</option>
      {options.categories.map((c) => (
        <option key={c.slug} value={c.slug}>
          {c.depth ? "   ↳ " : ""}{c.name} ({c.count})
        </option>
      ))}
      {filters.cat && !match && <option value={filters.cat}>{filters.cat}</option>}
    </SelectBox>
  );
}

function DiscountSelect({ filters, onChange, className }: Ctx & { className?: string }) {
  const steps = filters.off && !DISCOUNT_STEPS.includes(filters.off) ? [...DISCOUNT_STEPS, filters.off].sort((a, b) => a - b) : DISCOUNT_STEPS;
  return (
    <SelectBox ariaLabel="Discount" value={String(filters.off ?? "")} onChange={(v) => onChange({ off: v ? Number(v) : null })} active={!!filters.off} className={className}>
      <option value="">ANY DISCOUNT</option>
      {steps.map((d) => <option key={d} value={d}>{d}% OFF OR MORE</option>)}
    </SelectBox>
  );
}

function CheckRow({ checked, onClick, children }: { checked: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => { playTap(); onClick(); }}
      className="group w-full flex items-center gap-2.5 px-2.5 py-2 -mx-2.5 rounded-xl text-left hover:bg-black/[0.04] transition-colors"
    >
      <span
        className={`size-4 shrink-0 rounded-[5px] border flex items-center justify-center transition-all duration-200 ${
          checked
            ? "bg-zinc-950 border-zinc-950 text-white"
            : "border-black/20 bg-white group-hover:border-zinc-950"
        }`}
      >
        {checked && <Check className="size-3" weight="bold" />}
      </span>
      {children}
    </button>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <p className="text-xs text-muted-foreground">{children}</p>;

function SizeOptions({ filters, options, toggle }: Ctx) {
  const shown = [...options.sizes, ...filters.sizes.filter((s) => !options.sizes.some((o) => same(o, s)))];
  if (shown.length === 0) return <Empty>No sizes in stock right now.</Empty>;
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {shown.map((s) => {
        const on = filters.sizes.some((x) => same(x, s));
        return (
          <button
            key={s}
            type="button"
            aria-pressed={on}
            onClick={() => { playTap(); toggle("sizes", s); }}
            className={`h-9 px-1 rounded-xl border text-[11px] font-medium tracking-[0.04em] uppercase whitespace-nowrap transition-all duration-200 ${
              on
                ? "bg-zinc-950 text-white border-zinc-950 shadow-2xs"
                : "border-black/10 bg-white/50 text-zinc-700 hover:border-zinc-950 hover:bg-white/85 hover:text-zinc-950"
            }`}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}

function ColorOptions({ filters, options, toggle }: Ctx) {
  const shown = [
    ...options.colors,
    ...filters.colors.filter((c) => !options.colors.some((o) => same(o.name, c))).map((name) => ({ name, hex: "transparent" })),
  ];
  if (shown.length === 0) return <Empty>No colours in stock right now.</Empty>;
  return (
    <div className="space-y-0.5 max-h-48 overflow-y-auto pr-1">
      {shown.map((c) => (
        <CheckRow key={c.name} checked={filters.colors.some((x) => same(x, c.name))} onClick={() => toggle("colors", c.name)}>
          <span className="size-4 shrink-0 rounded-full border border-black/15 shadow-2xs" style={{ backgroundColor: c.hex }} />
          <span className="text-xs font-medium text-zinc-700 group-hover:text-zinc-950">{c.name}</span>
        </CheckRow>
      ))}
    </div>
  );
}

function PriceOptions({ filters, options, onChange }: Ctx) {
  const bands = PRICE_BANDS.filter((b) => (b.min ?? 0) <= options.priceMax && (b.max ?? Infinity) >= options.priceMin);
  return (
    <div className="space-y-0.5 max-h-48 overflow-y-auto pr-1">
      {bands.map((b) => {
        const on = filters.min === b.min && filters.max === b.max;
        return (
          <CheckRow key={`${b.min}-${b.max}`} checked={on} onClick={() => onChange(on ? { min: null, max: null } : { min: b.min, max: b.max })}>
            <span className="text-xs font-medium text-zinc-700 group-hover:text-zinc-950">{priceLabel(b.min, b.max)}</span>
          </CheckRow>
        );
      })}
      <div className="text-[10px] font-medium tracking-[0.16em] uppercase text-zinc-500 mt-3.5 mb-2">CUSTOM RANGE (₹)</div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          aria-label="Minimum price"
          placeholder={`Min ${options.priceMin}`}
          value={filters.min ?? ""}
          onChange={(e) => onChange({ min: e.target.value ? Math.max(0, Number(e.target.value)) || null : null })}
          className="h-9 w-full rounded-xl border border-black/10 bg-white px-2.5 text-xs outline-none focus:border-zinc-950 transition-colors"
        />
        <span className="text-zinc-400">–</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          aria-label="Maximum price"
          placeholder={`Max ${options.priceMax}`}
          value={filters.max ?? ""}
          onChange={(e) => onChange({ max: e.target.value ? Math.max(0, Number(e.target.value)) || null : null })}
          className="h-9 w-full rounded-xl border border-black/10 bg-white px-2.5 text-xs outline-none focus:border-zinc-950 transition-colors"
        />
      </div>
    </div>
  );
}

function MoreOptions({ filters, options, onChange, toggle }: Ctx) {
  return (
    <div className="space-y-0.5 max-h-48 overflow-y-auto pr-1">
      <CheckRow checked={filters.stock} onClick={() => onChange({ stock: !filters.stock })}><span className="text-xs font-medium text-zinc-700 group-hover:text-zinc-950">In stock only</span></CheckRow>
      <CheckRow checked={filters.sale} onClick={() => onChange({ sale: !filters.sale })}><span className="text-xs font-medium text-zinc-700 group-hover:text-zinc-950">On sale</span></CheckRow>
      <CheckRow checked={filters.best} onClick={() => onChange({ best: !filters.best })}><span className="text-xs font-medium text-zinc-700 group-hover:text-zinc-950">Best sellers</span></CheckRow>
      <CheckRow checked={filters.fresh} onClick={() => onChange({ fresh: !filters.fresh })}><span className="text-xs font-medium text-zinc-700 group-hover:text-zinc-950">New in (last {NEW_IN_DAYS} days)</span></CheckRow>
      {options.brands.length > 1 && (
        <>
          <div className="text-[10px] font-medium tracking-[0.16em] uppercase text-zinc-500 mt-3.5 mb-1.5">BRAND</div>
          {options.brands.map((b) => (
            <CheckRow key={b} checked={filters.brands.some((x) => same(x, b))} onClick={() => toggle("brands", b)}>
              <span className="text-xs font-medium text-zinc-700 group-hover:text-zinc-950">{b}</span>
            </CheckRow>
          ))}
        </>
      )}
    </div>
  );
}
