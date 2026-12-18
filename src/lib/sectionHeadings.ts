import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export type SectionHeadingValue = { text: string; color?: string; eyebrow?: string; subtitle?: string };

type HeadingRow = { heading_text: string; text_color: string | null; eyebrow_text: string | null; subtitle_text: string | null };

// Bulk-fetched once per page load and shared by every consumer, so N
// headings on one page cost 1 query instead of N.
let cache: Record<string, HeadingRow> | null = null;
let inflight: Promise<Record<string, HeadingRow> | null> | null = null;

export function invalidateSectionHeadingsCache() {
  cache = null;
  inflight = null;
}

export async function loadSectionHeadings(): Promise<Record<string, HeadingRow> | null> {
  if (cache) return cache;
  if (!inflight) {
    inflight = (async () => {
      const { data } = await supabase.from("section_headings").select("key, heading_text, text_color, eyebrow_text, subtitle_text");
      cache = Object.fromEntries((data ?? []).map((r) => [r.key, { heading_text: r.heading_text, text_color: r.text_color, eyebrow_text: r.eyebrow_text, subtitle_text: r.subtitle_text }]));
      return cache;
    })();
  }
  return inflight;
}

function formatMinimalHeading(raw: string): string {
  // Convert legacy ALL-CAPS CMS/fallback strings to clean sentence case while
  // preserving intentional mixed-case headings.
  if (raw === raw.toUpperCase() && raw !== raw.toLowerCase()) {
    return raw.toLowerCase().replace(/(^\s*[a-z])/, (m) => m.toUpperCase());
  }
  return raw;
}

/** Looks up an admin-editable heading (+ optional eyebrow/subtitle/color) by
 * its stable key, falling back to `fallbackText` (and any fallback
 * eyebrow/subtitle passed in) if no row exists yet. */
export function useSectionHeading(
  key: string,
  fallbackText: string,
  fallbacks?: { eyebrow?: string; subtitle?: string }
): SectionHeadingValue {
  const resolve = (row: HeadingRow | undefined): SectionHeadingValue => {
    if (!row) return { text: formatMinimalHeading(fallbackText), eyebrow: fallbacks?.eyebrow, subtitle: fallbacks?.subtitle };
    const rawText = row.heading_text && row.heading_text.trim() !== "" ? row.heading_text : fallbackText;
    return {
      text: formatMinimalHeading(rawText),
      color: row.text_color ?? undefined,
      eyebrow: row.eyebrow_text && row.eyebrow_text.trim() !== "" ? row.eyebrow_text : fallbacks?.eyebrow,
      subtitle: row.subtitle_text && row.subtitle_text.trim() !== "" ? row.subtitle_text : fallbacks?.subtitle,
    };
  };
  // Already loaded (home sections wait for headings) → right text on first paint.
  const [value, setValue] = useState<SectionHeadingValue>(() => resolve(cache?.[key]));

  useEffect(() => {
    let cancelled = false;
    setValue(resolve(cache?.[key]));
    loadSectionHeadings().then((headings) => {
      if (cancelled) return;
      const row = headings?.[key];
      setValue(resolve(row));
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fallbackText, fallbacks?.eyebrow, fallbacks?.subtitle]);

  return value;
}
