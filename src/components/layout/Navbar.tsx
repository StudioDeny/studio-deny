import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useState, useEffect, useRef, type CSSProperties } from "react";
import { motion, AnimatePresence, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { X, MagnifyingGlass, User, Heart, ShoppingBag, House } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { listProducts, type Product } from "@/lib/productsStore";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { getMegaMenu, type MegaMenuCategory } from "@/lib/megaMenu";
import { MegaMenuPanel } from "@/components/layout/MegaMenuPanel";
import { SearchOverlay } from "@/components/layout/SearchOverlay";
import { VenomToggle } from "@/components/layout/VenomToggle";
import { playTap } from "@/lib/sfx";

export function Navbar() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [megaMenu, setMegaMenu] = useState<MegaMenuCategory[]>([]);
  const [mobileActiveTab, setMobileActiveTab] = useState<string | null>(null);
  // +1 when the newly picked tab is to the right of the last one, -1 to the
  // left: the panel content slides in from the side the visitor tapped.
  const [tabDirection, setTabDirection] = useState(1);
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [mobileHidden, setMobileHidden] = useState(false);
  const lastScrollY = useRef(0);
  const navBarRef = useRef<HTMLDivElement>(null);
  const [navBarH, setNavBarH] = useState<number | null>(null);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });
  const { user } = useAuth();
  const { count: cartCount, open: openCart } = useCart();
  const { slugs: wishSlugs } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const transparent = isHome && !scrolled && !openDropdown && !searchOpen && !mobileNavOpen;
  const showNavbar = !isHome || searchOpen || mobileNavOpen;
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

  // Measure main navbar bar height so MegaMenu starts cleanly below it
  useEffect(() => {
    const el = navBarRef.current;
    if (!el) return;
    const update = () => setNavBarH(el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track scroll position & direction (for mobile smart-hide)
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setPastHero(y > window.innerHeight * 1.15);
      if (y <= 90) {
        setMobileHidden(false);
      } else if (y > lastScrollY.current + 6) {
        setMobileHidden(true);
      } else if (y < lastScrollY.current - 6) {
        setMobileHidden(false);
      }
      lastScrollY.current = y;
    };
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

  // Allow WorksShowcase bottom-left utility dock to open the global SearchOverlay
  useEffect(() => {
    const onOpenSearch = () => {
      setSearchOpen(true);
      setMobileNavOpen(false);
      setOpenDropdown(null);
    };
    window.addEventListener("studio-deny:open-search", onOpenSearch);
    return () => window.removeEventListener("studio-deny:open-search", onOpenSearch);
  }, []);

  // Load products once when search first opens
  useEffect(() => {
    if (searchOpen) {
      if (allProducts.length === 0) listProducts().then(setAllProducts);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [searchOpen]);

  // Debounced real-time filtering
  useEffect(() => {
    if (!searchQ.trim()) {
      setSearchResults([]);
      setSearchTotal(0);
      return;
    }
    const t = setTimeout(() => {
      const q = searchQ.toLowerCase();
      const matched = allProducts.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
      setSearchTotal(matched.length);
      setSearchResults(matched.slice(0, 12));
    }, 150);
    return () => clearTimeout(t);
  }, [searchQ, allProducts]);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQ("");
    setSearchResults([]);
    setSearchTotal(0);
  };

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
        initial={false}
        animate={{ opacity: showNavbar ? 1 : 0, y: showNavbar ? 0 : -24 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={`relative z-[100] flex flex-col transition-colors duration-300 ${!searchOpen && !mobileNavOpen ? "hidden" : ""} ${transparent ? "text-white" : "text-zinc-950"} ${showNavbar ? "pointer-events-auto" : "pointer-events-none"}`}
      >
        {/* Main bar — left: category dropdowns (desktop) / spacer (mobile), center: logo, right: icons — ALWAYS z-[100] ON TOP */}
        <div
          ref={navBarRef}
          className={`relative z-[100] transition-all duration-300 grid grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-8 lg:px-14 py-2.5 sm:py-3 border-b hidden ${mobileHidden && !searchOpen && !mobileNavOpen
            ? "-translate-y-full opacity-0 pointer-events-none sm:translate-y-0 sm:opacity-100 sm:pointer-events-auto"
            : "translate-y-0 opacity-100"
            } ${transparent && !searchOpen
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
          {/* Mobile left — Venom dark-mode toggle */}
          <div className="flex sm:hidden items-center justify-start">
            <VenomToggle />
          </div>

          {/* Left — Men, Women, Accessories (desktop only) */}
          <div className="hidden sm:flex items-center gap-2 lg:gap-3 font-body">
            <div className="relative z-[102] flex items-center gap-1 lg:gap-2 py-0.5">
              {(megaMenu.length > 0
                ? megaMenu
                : [
                  { id: "men", label: "Men", links: [], products: [] },
                  { id: "women", label: "Women", links: [], products: [] },
                  { id: "accessories", label: "Accessories", links: [], products: [] },
                ]
              ).map((cat) => {
                const isOpen = openDropdown === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseEnter={() => handleMouseEnterTab(cat.id)}
                    onClick={() => {
                      playTap();
                      setOpenDropdown((d) => (d === cat.id ? null : cat.id));
                    }}
                    className={`nav-tab-btn group relative px-3.5 py-1.5 rounded-full flex items-center gap-1.5 text-[13px] tracking-[-0.01em] transition-all duration-200 ${transparent
                      ? "text-white/95 hover:bg-white/15 hover:text-white font-normal"
                      : isOpen
                        ? "bg-black/[0.06] text-zinc-950 font-medium"
                        : "text-zinc-600 hover:bg-black/[0.04] hover:text-zinc-950 font-normal"
                      }`}
                  >
                    <span className="capitalize">{cat.label}</span>
                  </button>
                );
              })}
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
            className="hover:opacity-80 transition-opacity justify-self-center sm:absolute sm:left-1/2 sm:-translate-x-1/2"
            // HeroLogo flies into this slot on the home page and measures it.
            data-nav-logo
          >
            <BrandLogo className="text-lg sm:text-xl lg:text-2xl" />
          </Link>

          {/* Mobile right — Account + Wishlist (keeps bottom dock spacious) */}
          <div className="flex sm:hidden items-center justify-end gap-2.5">
            <Link
              to={user ? "/account" : "/login"}
              onClick={() => {
                setMobileNavOpen(false);
                closeSearch();
              }}
              aria-label="Account"
              className="relative p-1.5 hover:opacity-75 transition-opacity"
            >
              <User className="size-[19px]" weight="regular" />
              {user && (
                <span
                  aria-label="Signed in"
                  className="absolute top-1 right-1 size-1.5 rounded-full bg-emerald-500 ring-1 ring-white"
                />
              )}
            </Link>
            <Link
              to="/wishlist"
              onClick={() => {
                setMobileNavOpen(false);
                closeSearch();
              }}
              aria-label="Wishlist"
              className="relative p-1.5 hover:opacity-75 transition-opacity"
            >
              <Heart className="size-[19px]" weight="regular" />
              {wishSlugs.length > 0 && (
                <span
                  className={`absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-[3px] rounded-full text-[9.5px] leading-[16px] text-center font-semibold tabular-nums ${transparent && !searchOpen
                    ? "bg-white text-zinc-950"
                    : "bg-zinc-950 text-white"
                    }`}
                >
                  {wishSlugs.length}
                </span>
              )}
            </Link>
          </div>

          {/* Right — icons (desktop) */}
          <div className="hidden sm:flex sm:col-start-3 items-center justify-end gap-4 lg:gap-5">
            <VenomToggle />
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
                    className={`absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-[3px] rounded-full text-xs leading-[15px] text-center font-bold ${transparent ? "bg-white text-black" : "bg-black text-white"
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
                    className={`absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-[3px] rounded-full text-xs leading-[15px] text-center font-bold ${transparent ? "bg-white text-black" : "bg-black text-white"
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
                  style={{ top: navBarH ? `${navBarH}px` : "var(--topbar-h)" }}
                  className="fixed inset-x-0 bottom-0 z-[80] bg-black/35 backdrop-blur-xl pointer-events-auto"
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
                  style={{ top: navBarH ? `${navBarH}px` : "var(--topbar-h)" }}
                  className="fixed left-0 bottom-0 w-full md:w-[580px] lg:w-[680px] xl:w-[740px] z-[90] bg-white border-r border-black/10 shadow-2xl overflow-hidden"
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

        {/* Redesigned minimal search overlay */}
        <SearchOverlay
          open={searchOpen}
          query={searchQ}
          onQueryChange={setSearchQ}
          onSubmit={handleSearch}
          onClose={closeSearch}
          inputRef={inputRef}
          results={searchResults}
          totalMatches={searchTotal}
          allProducts={allProducts}
          categories={megaMenu}
        />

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
              style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
              className="fixed inset-0 z-[102] sm:hidden bg-white text-black flex flex-col"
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
                        className={`relative shrink-0 text-[13px] tracking-[-0.01em] capitalize pb-1 transition-colors duration-300 ${active ? "text-zinc-950 font-medium" : "text-zinc-400 font-normal"
                          }`}
                      >
                        {cat.label}
                        {/* One underline that slides between tabs. */}
                        {active && (
                          <motion.span
                            layoutId="mobile-tab-underline"
                            transition={{ type: "spring", stiffness: 500, damping: 40 }}
                            className="absolute inset-x-0 -bottom-px h-[1.5px] bg-zinc-950"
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
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: shouldReduceMotion ? 0 : 0.4 }}
                  className="px-4 pb-24 pt-5 space-y-5"
                >
                  <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-black/10 pt-4">
                    {[
                      { label: "Lookbook", to: "/lookbook" },
                      { label: "Rewards", to: "/rewards" },
                      { label: "Size Guide", to: "/size-guide" },
                      { label: "Track Order", to: "/track-order" },
                    ].map((item) => (
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      <Link
                        key={item.label}
                        to={item.to as any}
                        onClick={() => setMobileNavOpen(false)}
                        className="text-xs font-normal tracking-[-0.01em] text-black/55 hover:text-black transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {user ? (
                      <Link
                        to="/account"
                        onClick={() => setMobileNavOpen(false)}
                        className="flex items-center justify-center gap-2 rounded-none bg-white border border-black/20 py-2.5 font-mono text-[10.5px] font-medium tracking-[0.14em] uppercase text-black hover:bg-black hover:text-white transition-colors"
                      >
                        <User className="size-3.5" weight="regular" />
                        <span>Account</span>
                      </Link>
                    ) : (
                      <Link
                        to="/login"
                        onClick={() => setMobileNavOpen(false)}
                        className="flex items-center justify-center gap-2 rounded-none bg-white border border-black/20 py-2.5 font-mono text-[10.5px] font-medium tracking-[0.14em] uppercase text-black hover:bg-black hover:text-white transition-colors"
                      >
                        <User className="size-3.5" weight="regular" />
                        <span>Login</span>
                      </Link>
                    )}
                    <Link
                      to="/wishlist"
                      onClick={() => setMobileNavOpen(false)}
                      className="flex items-center justify-center gap-2 rounded-none bg-white border border-black/20 py-2.5 font-mono text-[10.5px] font-medium tracking-[0.14em] uppercase text-black hover:bg-black hover:text-white transition-colors"
                    >
                      <Heart className="size-3.5" weight="regular" />
                      <span>Saved {wishSlugs.length > 0 ? `[${wishSlugs.length}]` : ""}</span>
                    </Link>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* Desktop Inner-Page Minimal Swiss Floating Dock (replaces top navbar) */}
      {!isHome && !searchOpen && !mobileNavOpen && (
        <nav
          aria-label="Quick navigation"
          style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
          className="hidden sm:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-[96] pointer-events-auto items-center gap-4 bg-white/95 backdrop-blur-md border border-black/15 px-5 py-2.5 rounded-none text-black shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
        >
          <Link
            to="/"
            className="text-[13px] font-bold tracking-[-0.04em] text-black hover:opacity-75 transition-opacity whitespace-nowrap"
          >
            Studio Deny.
          </Link>

          <span className="h-3.5 w-px bg-black/15 shrink-0" aria-hidden />

          <Link
            to="/shop"
            className="text-[12px] font-medium tracking-[-0.01em] text-black/65 hover:text-black transition-colors whitespace-nowrap"
          >
            Shop
          </Link>

          <button
            type="button"
            onClick={() => {
              playTap();
              setOpenDropdown(null);
              setSearchOpen(true);
            }}
            className="text-[12px] font-medium tracking-[-0.01em] text-black/65 hover:text-black transition-colors cursor-pointer whitespace-nowrap"
          >
            Search
          </button>

          <Link
            to={user ? "/account" : "/login"}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium tracking-[-0.01em] text-black/65 hover:text-black transition-colors whitespace-nowrap"
          >
            <span>Account</span>
            {user && <span aria-label="Signed in" className="size-1.5 rounded-full bg-emerald-500" />}
          </Link>

          <Link
            to="/wishlist"
            className="inline-flex items-baseline gap-1 text-[12px] font-medium tracking-[-0.01em] text-black/65 hover:text-black transition-colors whitespace-nowrap"
          >
            <span>Wishlist</span>
            {wishSlugs.length > 0 && (
              <span className="text-[10px] font-mono tabular-nums opacity-65">[{wishSlugs.length}]</span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => {
              playTap();
              openCart();
            }}
            className="inline-flex items-baseline gap-1 text-[12px] font-medium tracking-[-0.01em] text-black/65 hover:text-black transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Bag</span>
            {cartCount > 0 && (
              <span className="text-[10px] font-mono tabular-nums opacity-65">[{cartCount}]</span>
            )}
          </button>
        </nav>
      )}

      {/* Mobile Bottom Navigation Bar — edge-to-edge minimal Swiss dock */}
      <nav
        aria-label="Mobile navigation"
        style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
        className="sm:hidden fixed bottom-0 inset-x-0 z-[105] pointer-events-auto bg-white/95 backdrop-blur-md border-t border-black/10 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-12 text-black">
          <button
            type="button"
            onClick={() => {
              playTap();
              setMobileNavOpen((o) => !o);
              closeSearch();
            }}
            aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileNavOpen}
            className={`relative flex items-center justify-center text-[11.5px] tracking-[-0.01em] transition-colors cursor-pointer ${
              mobileNavOpen ? "text-black font-semibold" : "text-black/50 hover:text-black"
            }`}
          >
            {mobileNavOpen && <span className="absolute top-0 inset-x-6 h-[1.5px] bg-black" />}
            <span>{mobileNavOpen ? "Close" : "Menu"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTap();
              setSearchOpen((v) => !v);
              setMobileNavOpen(false);
            }}
            aria-label={searchOpen ? "Close search" : "Search"}
            className={`relative flex items-center justify-center text-[11.5px] tracking-[-0.01em] transition-colors cursor-pointer ${
              searchOpen ? "text-black font-semibold" : "text-black/50 hover:text-black"
            }`}
          >
            {searchOpen && <span className="absolute top-0 inset-x-6 h-[1.5px] bg-black" />}
            <span>{searchOpen ? "Close" : "Search"}</span>
          </button>

          <Link
            to="/"
            onClick={() => {
              setMobileNavOpen(false);
              closeSearch();
            }}
            aria-label="Home"
            className={`relative flex items-center justify-center text-[11.5px] tracking-[-0.01em] transition-colors ${
              location.pathname === "/" && !mobileNavOpen && !searchOpen
                ? "text-black font-semibold"
                : "text-black/50 hover:text-black"
            }`}
          >
            {location.pathname === "/" && !mobileNavOpen && !searchOpen && (
              <span className="absolute top-0 inset-x-6 h-[1.5px] bg-black" />
            )}
            <span>Home</span>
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
            className="relative flex items-center justify-center gap-1 text-[11.5px] tracking-[-0.01em] text-black/50 hover:text-black transition-colors cursor-pointer"
          >
            <span>Bag</span>
            {cartCount > 0 && (
              <span className="text-[10px] font-mono tabular-nums text-black/65">[{cartCount}]</span>
            )}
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
