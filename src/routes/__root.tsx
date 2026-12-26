import { Outlet, Link, createRootRoute, useLocation, HeadContent } from "@tanstack/react-router";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { QuickAddProvider } from "@/context/QuickAddContext";
import { Toaster } from "@/components/ui/sonner";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { motion, AnimatePresence } from "framer-motion";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-display text-[10rem] leading-none text-primary text-glow-primary">404</h1>
        <p className="text-mono tracking-widest text-muted-foreground mt-2">PAGE NOT IN THE DROP</p>
        <Link to="/" className="cta cta-primary rounded-full inline-block mt-8 bg-foreground text-background px-6 py-3 text-mono text-xs tracking-widest hover:bg-primary hover:text-primary-foreground transition-colors">
          BACK TO STORE
        </Link>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    // Defaults; a page's own head() overrides them.
    meta: [
      { title: "STUDIO DENY — Streetwear For The Restless" },
      { name: "description", content: "Studio Deny — heavyweight streetwear, raw graphics, made in India. Hoodies, tees, cargos, outerwear." },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "icon", type: "image/x-icon", href: "/favicon.ico?v=3" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png?v=3" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png?v=3" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png?v=3" },
    ],
  }),
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

import { useEffect, useRef } from "react";
import { seedIfEmpty } from "@/lib/seed";

import { SmoothScroll } from "@/components/common/SmoothScroll";
import { SignupPopup } from "@/components/signup/SignupPopup";
import { VenomThemeProvider } from "@/context/VenomThemeContext";
import { VenomGrabOverlay } from "@/components/layout/VenomGrabOverlay";
import { VenomSpotifyPlayer } from "@/components/layout/VenomSpotifyPlayer";

function RootContent() {
  const topBarRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  const isHome = location.pathname === "/";

  useEffect(() => {
    seedIfEmpty();
  }, []);

  useEffect(() => {
    if (isAdmin) {
      document.documentElement.style.setProperty("--topbar-h", "0px");
      return;
    }
    const el = topBarRef.current;
    if (!el) return;
    const apply = () => {
      document.documentElement.style.setProperty("--topbar-h", `${el.offsetHeight}px`);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isAdmin]);

  return (
    <AuthProvider>
      {/* Each page's title, description, canonical and JSON-LD (route head()). */}
      <HeadContent />
      <WishlistProvider>
        <CartProvider>
          <QuickAddProvider>
            {!isAdmin && (
              <div ref={topBarRef} className="fixed top-0 left-0 right-0 z-[100] flex flex-col">
                <Navbar />
              </div>
            )}
            <main className={isAdmin ? "min-h-screen" : isHome ? "min-h-[60vh]" : "min-h-[60vh] pt-[var(--topbar-h)]"}>
              <Outlet />
            </main>
            {!isAdmin && (
              <>
                <Footer />
                <CartDrawer />
                <SignupPopup />
                <VenomGrabOverlay />
                <VenomSpotifyPlayer />
              </>
            )}
          </QuickAddProvider>
          <Toaster
            theme="system"
            position="bottom-right"
            offset={20}
            toastOptions={{
              classNames: {
                toast: "!rounded-2xl !border !border-black/[0.08] !bg-white/90 !backdrop-blur-xl !text-zinc-950 !shadow-[0_12px_36px_-8px_rgba(0,0,0,0.16)] !px-4 !py-3 !font-body",
                title: "!text-zinc-950 !text-xs !font-medium !tracking-[-0.01em]",
                description: "!text-zinc-500 !text-[11px] !tracking-normal",
                actionButton: "!rounded-full !bg-zinc-950 !text-white !text-[10.5px] !font-medium !tracking-[0.08em] !uppercase !px-3.5",
                cancelButton: "!rounded-full !bg-black/5 !text-zinc-600 !text-[10.5px] !font-medium !tracking-[0.08em] !uppercase",
                closeButton: "!rounded-full !border-black/10 !text-zinc-500 hover:!text-zinc-950",
              },
            }}
          />
        </CartProvider>
      </WishlistProvider>
    </AuthProvider>
  );
}

function RootComponent() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  const isHome = location.pathname === "/";

  // One tree for the store and the admin, with smooth scrolling just switched
  // off on admin pages. Two different trees remounted everything on BACK TO
  // STORE — the preloader started over and glitched against the home logo,
  // which already knew it had finished.
  return (
    <VenomThemeProvider>
      <SmoothScroll>
        <RootContent />
      </SmoothScroll>
    </VenomThemeProvider>
  );
}
