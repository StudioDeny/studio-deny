import { Link } from "@tanstack/react-router";
import { House } from "@phosphor-icons/react";

export type BreadcrumbCrumb = {
  label: string;
  to?: string;
};

/**
 * Minimal unboxed Swiss breadcrumb trail used across product, shop, and collection pages.
 */
export function PageBreadcrumb({
  items,
  variant = "light",
  className = "",
}: {
  items: BreadcrumbCrumb[];
  variant?: "light" | "dark";
  className?: string;
}) {
  const isDark = variant === "dark";

  return (
    <nav
      aria-label="Breadcrumb"
      style={{ fontFamily: "'Helvetica Neue', 'Inter', system-ui, sans-serif" }}
      className={`inline-flex items-center gap-2 max-w-full overflow-hidden ${
        isDark ? "drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]" : ""
      } ${className}`}
    >
      <Link
        to="/"
        aria-label="Home"
        className={`inline-flex items-center text-[11px] transition-colors shrink-0 ${
          isDark
            ? "text-white/70 hover:text-white"
            : "text-black/45 hover:text-black"
        }`}
      >
        <House className="size-3.5" weight="regular" />
      </Link>

      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-2 min-w-0">
            <span
              aria-hidden
              className={`text-[10px] font-mono shrink-0 ${
                isDark ? "text-white/40" : "text-black/25"
              }`}
            >
              /
            </span>
            {item.to && !isLast ? (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              <Link
                to={item.to as any}
                className={`text-[11px] font-medium tracking-[0.04em] uppercase transition-colors shrink-0 ${
                  isDark
                    ? "text-white/75 hover:text-white"
                    : "text-black/50 hover:text-black"
                }`}
              >
                {item.label}
              </Link>
            ) : (
              <span
                className={`text-[11px] font-medium tracking-[0.04em] uppercase truncate ${
                  isDark ? "text-white" : "text-black"
                }`}
              >
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
