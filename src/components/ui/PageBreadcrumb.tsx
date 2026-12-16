import { Link } from "@tanstack/react-router";
import { CaretRight, House } from "@phosphor-icons/react";

export type BreadcrumbCrumb = {
  label: string;
  to?: string;
};

/**
 * Compact frosted-glass pill breadcrumb used across product, shop, and collection pages.
 */
export function PageBreadcrumb({
  items,
  className = "",
}: {
  items: BreadcrumbCrumb[];
  className?: string;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-md border border-black/[0.08] px-3.5 py-1.5 shadow-2xs max-w-full overflow-hidden ${className}`}
    >
      <Link
        to="/"
        aria-label="Home"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-950 transition-colors shrink-0"
      >
        <House className="size-3.5" weight="regular" />
      </Link>

      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
            <CaretRight className="size-3 text-zinc-300 shrink-0" weight="bold" />
            {item.to && !isLast ? (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              <Link
                to={item.to as any}
                className="text-[11px] font-medium tracking-[0.02em] text-zinc-500 hover:text-zinc-950 transition-colors shrink-0 capitalize"
              >
                {item.label}
              </Link>
            ) : (
              <span className="text-[11px] font-medium tracking-[0.01em] text-zinc-950 truncate">
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
