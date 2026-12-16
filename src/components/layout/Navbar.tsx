import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useState, useEffect, useRef, type CSSProperties } from "react";
import { motion, AnimatePresence, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { X, MagnifyingGlass, ArrowRight, User, Heart, ShoppingBag, CaretDown } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { listProducts, type Product } from "@/lib/productsStore";
import { useCart, formatINR } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { getMegaMenu, type MegaMenuCategory } from "@/lib/megaMenu";
import { MegaMenuPanel } from "@/components/layout/MegaMenuPanel";
import { thumbImage } from "@/lib/image";
import { playTap } from "@/lib/sfx";

export function Navbar() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [megaMenu, setMegaMenu] = useState<MegaMenuCategory[]>([]);
  const [mobileActiveTab, setMobileActiveTab] = useState<string | null>(null);
  // +1 when the newly picked tab is to the right of the last one, -1 to the
  // left: the panel content slides in from the side the visitor tapped.
  const [tabDirection, setTabDirection] = useState(1);
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });
  const { user } = useAuth();
  const { count: cartCount, open: openCart } = useCart();
  const { slugs: wishSlugs } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const transparent = isHome && !scrolled && !openDropdown && !searchOpen && !mobileNavOpen;
  const inputRef = useRef<HTMLInputElement>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    getMegaMenu().then((cats) => {
      setMegaMenu(cats);
      setMobileActiveTab((t) => t ?? cats[0]?.id ?? null);
    });
  }, []);

  // Clean up close timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  // Track scroll position
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ⌘K / Ctrl+K or "/" opens search; Escape closes search/dropdown
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
        setMobileNavOpen(false);
        setOpenDropdown(null);
      } else if (
        e.key === "/" &&
        !searchOpen &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        setSearchOpen(true);
        setMobileNavOpen(false);
        setOpenDropdown(null);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setOpenDropdown(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  // Load products once when search first opens
  useEffect(() => {
    if (searchOpen) {
      if (allProducts.length === 0) listProducts().then(setAllProducts);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [searchOpen]);

  // Debounced real-time filtering
  useEffect(() => {
    if (!searchQ.trim()) { setSearchResults([]); return; }
    const t = setTimeout(() => {
      const q = searchQ.toLowerCase();
      setSearchResults(
        allProducts
          .filter((p) =>
            p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
          )
          .slice(0, 7)
      );
    }, 180);
    return () => clearTimeout(t);
  }, [searchQ, allProducts]);

  const closeSearch = () => { setSearchOpen(false); setSearchQ(""); setSearchResults([]); };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQ.trim()) return;
    navigate({ to: "/shop", search: { q: searchQ.trim() } });
    closeSearch();
  };

  const handleMouseEnterTab = (id: string) => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setOpenDropdown(id);
  };

  const handleMouseLeaveNav = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => {
      setOpenDropdown(null);
    }, 160);
  };

  const handleMouseEnterPanel = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  return (
    <>
      {/* Backdrop — closes search when clicking outside, page still visible */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            data-overlay
            className="fixed inset-0 z-[99] bg-black/30 backdrop-blur-[2px]"
            onClick={closeSearch}
          />
        )}
      </AnimatePresence>

      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className={`relative z-[100] flex flex-col transition-colors duration-300 ${
          transparent ? "text-white" : "text-zinc-950"
        }`}
      >
        {/* Main bar — left: category dropdowns, center: logo, right: icons — ALWAYS z-[100] ON TOP */}
        <div
          className={`relative z-[100] transition-all duration-300 flex justify-center sm:grid sm:grid-cols-[1fr_auto_1fr] items-center sm:justify-between px-4 sm:px-8 lg:px-14 py-2.5 sm:py-3 border-b ${
            transparent
              ? "bg-transparent border-transparent"
              : "bg-white/92 backdrop-blur-md border-black/[0.08] shadow-xs"
          }`}
          onMouseLeave={handleMouseLeaveNav}
        >
          {/* Hairline scroll progress bar */}
          {!transparent && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-zinc-950/75"
              style={{ scaleX: smoothProgress }}
            />
          )}
          {/* Left — category nav (desktop only) */}
          <div className="hidden sm:flex items-center gap-2 lg:gap-3 font-body">
            <div className="relative z-[102] flex items-center gap-1 lg:gap-2 py-0.5">
              {megaMenu.map((cat) => {
                const isOpen = openDropdown === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseEnter={() => handleMouseEnterTab(cat.id)}
                    onClick={() => { playTap(); setOpenDropdown((d) => (d === cat.id ? null : cat.id)); }}
                    className={`nav-tab-btn group relative px-3.5 py-1.5 rounded-full flex items-center gap-1.5 text-[13px] tracking-[-0.01em] transition-all duration-200 ${
                      transparent
                        ? "text-white/95 hover:bg-white/15 hover:text-white font-normal"
                        : isOpen
                          ? "bg-black/[0.06] text-zinc-950 font-medium"
                          : "text-zinc-600 hover:bg-black/[0.04] hover:text-zinc-950 font-normal"
                    }`}
                  >
                    <span className="capitalize">{cat.label}</span>
                    <CaretDown
                      className={`size-3 transition-transform duration-300 ease-out ${
                        isOpen ? "rotate-180 opacity-100" : "opacity-60"
                      }`}
                      weight="bold"
                    />
                  </button>
                );
              })}
              <Link
                to="/shop"
                className={`px-3.5 py-1.5 rounded-full text-[13px] tracking-[-0.01em] font-normal transition-all duration-200 hidden lg:inline-flex ${
                  transparent
                    ? "text-white/95 hover:bg-white/15 hover:text-white"
                    : "text-zinc-600 hover:bg-black/[0.04] hover:text-zinc-950"
                }`}
              >
                Shop All
              </Link>
            </div>
          </div>

          {/* Center — logo */}
          <Link
            to="/"
            onClick={() => {
              setMobileNavOpen(false);
              closeSearch();
              // Already on the homepage: the link goes nowhere, so take the
              // user back to the top instead. Other pages navigate home and
              // land at the top anyway.
              if (window.location.pathname === "/") {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            className="hover:opacity-80 transition-opacity justify-self-center"
            // HeroLogo flies into this slot on the home page and measures it.
            data-nav-logo
          >
            <BrandLogo className="text-lg sm:text-xl lg:text-2xl" />
          </Link>

          {/* Right — icons (desktop) */}
          <div className="hidden sm:flex items-center justify-end gap-4 lg:gap-5">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => { setSearchOpen((v) => !v); setMobileNavOpen(false); }}
              aria-label="Search"
              className={`flex items-center justify-center size-8 transition-opacity ${searchOpen ? "opacity-100" : "hover:opacity-60"}`}
            >
              {searchOpen ? <X className="size-4" weight="regular" /> : <MagnifyingGlass className="size-4" weight="regular" />}
            </motion.button>
            <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}>
              <Link to={user ? "/account" : "/login"} aria-label="Account" className="relative flex items-center justify-center size-8 hover:opacity-70 transition-opacity">
                <User className="size-4" weight="regular" />
                {user && (
                  <span
                    aria-label="Signed in"
                    className="absolute top-1 right-1 size-1.5 rounded-full bg-emerald-500 ring-2 ring-white"
                  />
                )}
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}>
              <Link to="/wishlist" aria-label="Wishlist" className="relative flex items-center justify-center size-8 hover:opacity-70 transition-opacity">
                <Heart className="size-4" weight="regular" />
                {wishSlugs.length > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className={`absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-[3px] rounded-full text-xs leading-[15px] text-center font-bold ${
                      transparent ? "bg-white text-black" : "bg-black text-white"
                    }`}
                  >
                    {wishSlugs.length}
                  </motion.span>
                )}
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}>
              <button
                type="button"
                onClick={() => { playTap(); setOpenDropdown(null); closeSearch(); openCart(); }}
                aria-label="Open bag"
                className="relative flex items-center justify-center size-8 hover:opacity-70 transition-opacity"
              >
                <ShoppingBag className="size-4" weight="regular" />
                {cartCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className={`absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-[3px] rounded-full text-xs leading-[15px] text-center font-bold ${
                      transparent ? "bg-white text-black" : "bg-black text-white"
                    }`}
                  >
                    {cartCount}
                  </motion.span>
                )}
              </button>
            </motion.div>
          </div>

          {/* Mobile controls moved to the fixed bottom footer dock (sm:hidden) */}
        </div>

        {/* Mega Menu Dropdown Panel — anchored immediately below navbar at top-full (z-[90]) */}
        {(() => {
          const activeCat = megaMenu.find((c) => c.id === openDropdown);
          const showMega = Boolean(
            activeCat &&
              (activeCat.links.length > 0 ||
                activeCat.products.length > 0 ||
                (activeCat.promoMedia?.length ?? 0) > 0)
          );
          return (
            <AnimatePresence>
              {showMega && activeCat && (
                <motion.div
                  key="mega-menu-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  data-overlay
                  className="fixed inset-x-0 bottom-0 top-[var(--topbar-h)] z-[80] bg-black/35 backdrop-blur-xl pointer-events-auto"
                  onClick={() => setOpenDropdown(null)}
                />
              )}
              {showMega && activeCat && (
                <motion.div
                  key="mega-menu-panel-container"
                  initial={{ opacity: 0, x: shouldReduceMotion ? 0 : -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: shouldReduceMotion ? 0 : -16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] as const }}
                  onMouseEnter={handleMouseEnterPanel}
                  onMouseLeave={handleMouseLeaveNav}
                  className="fixed top-[var(--topbar-h)] left-0 bottom-0 w-full md:w-[580px] lg:w-[680px] xl:w-[740px] z-[90] bg-white border-r border-black/10 shadow-2xl overflow-y-auto overscroll-contain"
                  data-lenis-prevent
                >
                  {/* Invisible hover bridge connecting nav tab row to left-docked panel */}
                  <div className="absolute -top-4 inset-x-0 h-4 bg-transparent pointer-events-auto" />

                  <motion.div
                    key={activeCat.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.14, ease: "easeOut" }}
                    className="w-full h-full"
                  >
                    <MegaMenuPanel category={activeCat} onNavigate={() => setOpenDropdown(null)} variant="desktop" />
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          );
        })()}

        {/* Inline search panel — attached to navbar, not full screen */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="overflow-hidden border-t border-black/10 bg-white z-[99]"
            >
              {/* Search input row */}
              <form onSubmit={handleSearch} className="flex items-center gap-3 px-4 sm:px-8 lg:px-16 py-3 border-b border-black/10">
                <MagnifyingGlass className="size-4 shrink-0 text-black/60" weight="regular" />
                <input
                  ref={inputRef}
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search products…"
                  className="flex-1 bg-transparent text-sm sm:text-base tracking-wide focus:outline-none placeholder:text-black/40 text-black font-medium"
                />
                <kbd className="hidden sm:inline-flex items-center rounded-full border border-black/10 bg-black/[0.03] px-2 py-0.5 text-[10px] font-mono text-black/45">
                  ESC
                </kbd>
                {searchQ && (
                  <button type="button" onClick={() => { setSearchQ(""); setSearchResults([]); inputRef.current?.focus(); }} className="text-black/60 hover:text-black transition-colors shrink-0">
                    <X className="size-4" />
                  </button>
                )}
              </form>

              {/* Results list */}
              <div data-lenis-prevent className="max-h-[min(55vh,420px)] overflow-y-auto overscroll-contain">
                {!searchQ.trim() ? (
                  <p className="px-4 sm:px-8 lg:px-16 py-4 text-mono text-xs tracking-widest text-black/60 font-bold">
                    START TYPING TO SEARCH
                  </p>
                ) : searchResults.length === 0 ? (
                  <p className="px-4 sm:px-8 lg:px-16 py-4 text-mono text-xs tracking-widest text-black/60 font-bold search-fade-in">
                    NO RESULTS FOR "{searchQ.toUpperCase()}"
                  </p>
                ) : (
                  <ul className="px-4 sm:px-8 lg:px-16 py-2">
                    {searchResults.map((p, i) => (
                      <li
                        key={p.slug}
                        className="search-result-in"
                        style={{ "--search-i": i } as CSSProperties}
                      >
                        <Link
                          to="/product/$slug"
                          params={{ slug: p.slug }}
                          onClick={closeSearch}
                          className="flex items-center gap-4 py-2.5 hover:bg-black/[0.04] -mx-3 px-3 rounded-xl transition-colors group"
                        >
                          <div className="w-10 h-12 shrink-0 overflow-hidden rounded-lg bg-black/5">
                            <img src={thumbImage(p.image, 120)} alt={p.name} width={40} height={48} loading="lazy" decoding="async" className="search-thumb-in w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold uppercase tracking-[0.1em] truncate text-black">{p.name}</p>
                            <p className="text-mono text-xs tracking-widest text-black/60 font-bold">{p.category.toUpperCase()}</p>
                          </div>
                          <div className="text-mono text-sm shrink-0 text-black font-bold">{formatINR(p.price)}</div>
                          <ArrowRight className="size-3.5 text-black/60 group-hover:text-black transition-colors shrink-0" />
                        </Link>
                      </li>
                    ))}
                    <li
                      className="border-t border-black/10 mt-1 pt-1 search-fade-in"
                      style={{ animationDelay: `${searchResults.length * 45 + 80}ms` }}
                    >
                      <button
                        onClick={handleSearch}
                        className="w-full text-left py-2.5 text-mono text-xs tracking-widest text-black font-bold hover:underline"
                      >
                        VIEW ALL RESULTS FOR "{searchQ.toUpperCase()}"
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile: full-screen tabbed mega menu */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              // Wipes down from the top like a curtain, and back up on close.
              // clip-path rather than a slide: the panel stays put while its
              // visible edge travels, so nothing inside it moves on entry.
              initial={shouldReduceMotion ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
              animate={shouldReduceMotion ? { opacity: 1 } : { clipPath: "inset(0 0 0% 0)" }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0, transition: { duration: 0.15 } }
                  : { clipPath: "inset(0 0 100% 0)", transition: { duration: 0.4, ease: [0.76, 0, 0.24, 1] } }
              }
              transition={{ duration: shouldReduceMotion ? 0.15 : 0.55, ease: [0.76, 0, 0.24, 1] }}
              data-overlay
              className="fixed inset-0 z-[110] sm:hidden bg-white/90 backdrop-blur-2xl text-black flex flex-col"
            >
              <div className="flex items-center justify-between px-4 h-14 border-b border-black/10 shrink-0">
                <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
                  {megaMenu.map((cat, i) => {
                    const active = mobileActiveTab === cat.id;
                    return (
                      <motion.button
                        key={cat.id}
                        type="button"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: shouldReduceMotion ? 0 : 0.2 + i * 0.05 }}
                        onClick={() => {
                          const from = megaMenu.findIndex((c) => c.id === mobileActiveTab);
                          setTabDirection(i >= from ? 1 : -1);
                          setMobileActiveTab(cat.id);
                        }}
                        aria-pressed={active}
                        className={`relative shrink-0 text-sm tracking-wide uppercase pb-1 font-bold transition-colors duration-300 ${
                          active ? "text-black font-bold" : "text-black/50"
                        }`}
                      >
                        {cat.label}
                        {/* One underline that slides between tabs. */}
                        {active && (
                          <motion.span
                            layoutId="mobile-tab-underline"
                            transition={{ type: "spring", stiffness: 500, damping: 40 }}
                            className="absolute inset-x-0 -bottom-px h-0.5 bg-black"
                          />
                        )}
                      </motion.button>
                    );
                  })}
                </div>
                <motion.button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setMobileNavOpen(false)}
                  initial={shouldReduceMotion ? false : { opacity: 0, rotate: -90 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: shouldReduceMotion ? 0 : 0.25 }}
                  className="shrink-0 ml-3 flex items-center justify-center size-9 hover:opacity-60 transition-opacity"
                >
                  <X className="size-5" weight="regular" />
                </motion.button>
              </div>

              <div className="flex-1 overflow-y-auto">
                <AnimatePresence mode="wait" initial={false} custom={tabDirection}>
                  {megaMenu
                    .filter((cat) => cat.id === mobileActiveTab)
                    .map((cat) => (
                      <motion.div
                        key={cat.id}
                        custom={tabDirection}
                        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 28 * tabDirection }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -20 * tabDirection }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <MegaMenuPanel category={cat} onNavigate={() => setMobileNavOpen(false)} variant="mobile" />
                      </motion.div>
                    ))}
                </AnimatePresence>

                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: shouldReduceMotion ? 0 : 0.5 }}
                  className="px-4 pb-6 pt-2 border-t border-black/10 mt-2"
                >
                  {user ? (
                    <Link to="/account" onClick={() => setMobileNavOpen(false)} className="block py-3 text-sm font-bold tracking-wide uppercase text-black">ACCOUNT</Link>
                  ) : (
                    <Link to="/login" onClick={() => setMobileNavOpen(false)} className="block py-3 text-sm font-bold tracking-wide uppercase text-black">LOGIN</Link>
                  )}
                  <Link to="/wishlist" onClick={() => setMobileNavOpen(false)} className="flex items-center justify-between py-3 text-sm font-bold tracking-wide uppercase text-black">
                    WISHLIST {wishSlugs.length > 0 && <span className="text-mono text-xs text-black/60 font-bold">({wishSlugs.length})</span>}
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* Mobile Bottom Footer Bar — Menu, Search, Wishlist, Account, Bag */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-3 inset-x-3 z-[98] pointer-events-auto"
      >
        <div className="mx-auto max-w-md rounded-full bg-white/88 backdrop-blur-2xl border border-black/[0.08] shadow-[0_12px_32px_rgba(0,0,0,0.14)] px-2 py-1.5 flex items-center justify-around text-zinc-950">
          <button
            type="button"
            onClick={() => {
              playTap();
              setMobileNavOpen((o) => !o);
              closeSearch();
            }}
            aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileNavOpen}
            className="flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-full hover:bg-black/[0.04] transition-colors"
          >
            <span className="h-5 flex items-center justify-center scale-90">
              <MenuMorphIcon open={mobileNavOpen} />
            </span>
            <span className="text-[9.5px] font-medium tracking-[0.06em] uppercase text-zinc-700">
              Menu
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTap();
              setSearchOpen((v) => !v);
              setMobileNavOpen(false);
            }}
            aria-label={searchOpen ? "Close search" : "Search"}
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-full transition-colors ${
              searchOpen ? "bg-black/[0.06] text-zinc-950" : "hover:bg-black/[0.04] text-zinc-700"
            }`}
          >
            <span className="h-5 flex items-center justify-center">
              {searchOpen ? <X className="size-4" weight="regular" /> : <MagnifyingGlass className="size-4" weight="regular" />}
            </span>
            <span className="text-[9.5px] font-medium tracking-[0.06em] uppercase">
              Search
            </span>
          </button>

          <Link
            to="/wishlist"
            onClick={() => {
              setMobileNavOpen(false);
              closeSearch();
            }}
            aria-label="Wishlist"
            className="relative flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-full hover:bg-black/[0.04] text-zinc-700 transition-colors"
          >
            <span className="relative h-5 flex items-center justify-center">
              <Heart className="size-4" weight="regular" />
              {wishSlugs.length > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-[3px] rounded-full bg-zinc-950 text-white text-[9px] leading-[14px] text-center font-semibold tabular-nums">
                  {wishSlugs.length}
                </span>
              )}
            </span>
            <span className="text-[9.5px] font-medium tracking-[0.06em] uppercase">
              Saved
            </span>
          </Link>

          <Link
            to={user ? "/account" : "/login"}
            onClick={() => {
              setMobileNavOpen(false);
              closeSearch();
            }}
            aria-label="Account"
            className="relative flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-full hover:bg-black/[0.04] text-zinc-700 transition-colors"
          >
            <span className="relative h-5 flex items-center justify-center">
              <User className="size-4" weight="regular" />
              {user && (
                <span
                  aria-label="Signed in"
                  className="absolute -top-0.5 -right-1 size-1.5 rounded-full bg-emerald-500 ring-2 ring-white"
                />
              )}
            </span>
            <span className="text-[9.5px] font-medium tracking-[0.06em] uppercase">
              {user ? "Account" : "Login"}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => {
              playTap();
              setMobileNavOpen(false);
              closeSearch();
              openCart();
            }}
            aria-label="Open bag"
            className="relative flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-full hover:bg-black/[0.04] text-zinc-700 transition-colors"
          >
            <span className="relative h-5 flex items-center justify-center">
              <ShoppingBag className="size-4" weight="regular" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-[3px] rounded-full bg-zinc-950 text-white text-[9px] leading-[14px] text-center font-semibold tabular-nums">
                  {cartCount}
                </span>
              )}
            </span>
            <span className="text-[9.5px] font-medium tracking-[0.06em] uppercase">
              Bag
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}

/**
 * Hamburger that morphs into a close cross: the top and bottom bars rotate
 * into an X while the middle one shrinks away, and back again. Drawn from
 * three bars rather than swapping two icons, so it moves instead of popping.
 */
function MenuMorphIcon({ open }: { open: boolean }) {
  const reduce = useReducedMotion();
  const t = { duration: reduce ? 0 : 0.35, ease: [0.76, 0, 0.24, 1] as const };
  return (
    <span aria-hidden className="relative block h-6 w-6">
      <motion.span
        className="absolute left-[3px] right-[3px] top-[6px] h-[1.5px] bg-current origin-center"
        animate={open ? { y: 5.25, rotate: 45 } : { y: 0, rotate: 0 }}
        transition={t}
      />
      <motion.span
        className="absolute left-[3px] right-[3px] top-[11.25px] h-[1.5px] bg-current"
        animate={open ? { opacity: 0, scaleX: 0.2 } : { opacity: 1, scaleX: 1 }}
        transition={t}
      />
      <motion.span
        className="absolute left-[3px] right-[3px] top-[16.5px] h-[1.5px] bg-current origin-center"
        animate={open ? { y: -5.25, rotate: -45 } : { y: 0, rotate: 0 }}
        transition={t}
      />
    </span>
  );
}
