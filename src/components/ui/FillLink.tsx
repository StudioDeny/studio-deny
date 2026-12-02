import { Link } from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";
import { isOutsideLink, routerTarget } from "@/lib/siteLinks";

type LinkOwnProps = ComponentProps<typeof Link>;

type FillLinkProps = LinkOwnProps & {
  children: ReactNode;
  /** light = for use over photos / dark backgrounds; dark = for light backgrounds. Look comes from `.cta` in styles.css. */
  tone?: "light" | "dark";
  className?: string;
  /** A link set in the admin (LinkPicker): page, ?filters, #section or outside link. Used instead of `to`. */
  link?: string;
};

export function FillLink({ children, tone = "dark", className = "", link, ...linkProps }: FillLinkProps) {
  const cls = `cta ${tone === "light" ? "cta-light" : "cta-secondary"} h-12 px-8 ${className}`;
  const inner = <>{children}</>;
  if (link !== undefined && isOutsideLink(link)) {
    return <a href={link.trim()} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>;
  }
  const target = link !== undefined ? routerTarget(link) : null;
  return (
    <Link
      {...linkProps}
      {...(target ? { to: target.to as never, search: target.search as never, hash: target.hash } : {})}
      className={cls}
    >
      {inner}
    </Link>
  );
}
