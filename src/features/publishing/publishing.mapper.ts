import {
  publishedPortfolioRowSchema,
  type PublishedPortfolio,
} from "./publishing.schema";

export function mapPublishedPortfolio(row: unknown): PublishedPortfolio {
  const parsed = publishedPortfolioRowSchema.parse(row);

  return {
    userId: parsed.user_id,
    username: parsed.username,
    draftId: parsed.draft_id,
    templateId: parsed.template_id,
    payload: parsed.payload,
    contentHash: parsed.content_hash,
    publishedAt: parsed.published_at,
  };
}
