import "server-only";

import type { PublishedPortfolio } from "./publishing.schema";
import { publishedPortfolioRowSchema } from "./publishing.schema";
import { mapPublishedPortfolio } from "./publishing.mapper";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export async function getPublicPublishedPortfolioByUsername(
  username: string,
): Promise<PublishedPortfolio | null> {
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("published_portfolios")
    .select("*")
    .eq("username", username)
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    return null;
  }

  const parsed = publishedPortfolioRowSchema.safeParse(data);
  if (!parsed.success) {
    console.error("Rejected malformed public portfolio snapshot.", {
      username,
      issues: parsed.error.issues.map(({ path, message }) => ({ path, message })),
    });
    return null;
  }

  return mapPublishedPortfolio(parsed.data);
}
