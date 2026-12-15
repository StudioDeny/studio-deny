const BADGE_SHORT_MAP: Record<string, string> = {
  "NEW ARRIVALS": "NEW",
  "NEW ARRIVAL": "NEW",
  "NEW DROP": "NEW",
  "BEST SELLER": "TOP",
  "BESTSELLERS": "TOP",
  "TRENDING": "HOT",
  "LAST PIECE": "FEW LEFT",
  "SOLD OUT": "SOLD OUT",
};

/** Shortens verbose badge/tag text into a compact 1–2 word micro-capsule label. */
export function shortBadgeLabel(label: string): string {
  const clean = label.trim();
  const mapped = BADGE_SHORT_MAP[clean.toUpperCase()];
  if (mapped) return mapped;
  const words = clean.split(/\s+/);
  return words.length > 2 ? words.slice(0, 2).join(" ") : clean;
}

/** Shortens long product titles for compact card footers without altering PDP titles. */
export function shortProductName(name: string, maxLen = 28): string {
  const compact = name
    .replace(/\b(Oversized|Heavyweight|Relaxed\s+Fit|Boxy\s+Fit|Drop[- ]Shoulder|Graphic)\s+/gi, "")
    .replace(/\bT-Shirts?\b/gi, "Tee")
    .replace(/\s+/g, " ")
    .trim();

  if (compact.length <= maxLen) return compact;
  const cut = compact.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 12 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}
