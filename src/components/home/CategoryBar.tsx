import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { listProducts } from "@/lib/productsStore";

/**
 * Minimal single-line text-only category strip placed right after the Hero section.
 */
export function CategoryBar() {
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    listProducts().then((all) => {
      const cats = Array.from(
        new Set(
          all
            .map((p) => p.category?.trim())
            .filter((c): c is string => Boolean(c))
        )
      );
      setCategories(cats);
    });
  }, []);

  const items: { label: string; to: string; search?: Record<string, string>; active?: boolean }[] = [
    { label: "ALL", to: "/shop", active: true },
    ...categories.map((cat) => ({
      label: cat.toUpperCase(),
      to: "/shop",
      search: { category: cat },
    })),
  ];

  return (
    <nav
      aria-label="Product categories"
      className="w-full bg-white px-3 sm:px-5 lg:px-6 pt-5 pb-1"
    >
      <div className="flex flex-nowrap items-center gap-5 sm:gap-6 overflow-x-auto no-scrollbar">
        {items.map((item) => (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          <Link
            key={item.label}
            to={item.to as any}
            search={item.search as any}
            style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
            className={`shrink-0 text-[11px] sm:text-xs font-bold tracking-[-0.02em] uppercase transition-colors whitespace-nowrap ${
              item.active
                ? "text-black"
                : "text-black/40 hover:text-black"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
