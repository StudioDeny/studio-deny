import { supabase } from "./supabase";

const KEY = "community_product_links";

export async function getCommunityProductLinks(): Promise<Record<string, string>> {
  const { data, error } = await supabase
    .from("section_headings")
    .select("subtitle_text")
    .eq("key", KEY)
    .maybeSingle();
  if (error || !data?.subtitle_text) return {};
  try {
    const parsed = JSON.parse(data.subtitle_text as string);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export async function saveCommunityProductLinks(map: Record<string, string>): Promise<void> {
  const cleaned: Record<string, string> = {};
  for (const [k, v] of Object.entries(map)) {
    if (k && v && !k.startsWith("draft-")) cleaned[k] = v;
  }
  const { error } = await supabase
    .from("section_headings")
    .upsert(
      {
        key: KEY,
        label: "Community Product Links",
        heading_text: "COMMUNITY PRODUCT LINKS",
        text_color: null,
        eyebrow_text: null,
        subtitle_text: JSON.stringify(cleaned),
      },
      { onConflict: "key" }
    );
  if (error) throw new Error(error.message);
}

