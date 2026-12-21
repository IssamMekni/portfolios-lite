import { z } from "zod";
import { templateIdSchema } from "@/features/drafts/drafts.schema";

const httpUrlSchema = z.string().trim().refine(
  (value) => {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  },
  { message: "Use a valid HTTP or HTTPS URL." },
);

const nullableHttpUrlSchema = httpUrlSchema.nullable();

const publishedLinkSchema = z
  .object({
    kind: z.enum(["github", "linkedin", "x", "website", "other"]),
    label: z.string().trim().max(40).optional(),
    url: httpUrlSchema,
  })
  .strict();

export const publishedGeneralSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name.").max(60),
    headline: z.string().trim().min(1, "Enter a headline.").max(100),
    about: z.string().trim().max(1200),
    location: z.string().trim().max(60),
    contactEmail: z
      .string()
      .trim()
      .max(254)
      .refine(
        (email) => !email || z.email().safeParse(email).success,
        "Enter a valid contact email address.",
      ),
    links: z.array(publishedLinkSchema).max(6),
    avatarUrl: nullableHttpUrlSchema,
    availability: z
      .object({
        open: z.boolean(),
        text: z.string().trim().max(60),
      })
      .strict(),
  })
  .strict();

export const publishedProjectSchema = z
  .object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(80),
    description: z.string().trim().max(500),
    liveUrl: nullableHttpUrlSchema,
    repoUrl: nullableHttpUrlSchema,
    imageUrl: nullableHttpUrlSchema,
    tags: z.array(z.string().trim().min(1).max(24)).max(6),
  })
  .strict();

export const publishedPayloadSchema = z
  .object({
    general: publishedGeneralSchema,
    options: z.record(z.string(), z.string()),
    projects: z.array(publishedProjectSchema),
  })
  .strict();

export const publishingDraftIdSchema = z.object({
  draftId: z.string().uuid(),
});

export const publishedPortfolioRowSchema = z.object({
  user_id: z.string().uuid(),
  username: z.string(),
  draft_id: z.string().uuid().nullable(),
  template_id: templateIdSchema,
  payload: publishedPayloadSchema,
  content_hash: z.string().regex(/^[0-9a-f]{64}$/),
  published_at: z.iso.datetime({ offset: true }),
});

export type PublishedPayload = z.infer<typeof publishedPayloadSchema>;
export type PublishedPortfolio = {
  userId: string;
  username: string;
  draftId: string | null;
  templateId: z.infer<typeof templateIdSchema>;
  payload: PublishedPayload;
  contentHash: string;
  publishedAt: string;
};
export type PublishBlocker = { field: string; message: string };
export type PublishReadiness = {
  canPublish: boolean;
  blockers: PublishBlocker[];
  warnings: string[];
};
export type PublishingStatus =
  | { status: "not-published" }
  | {
      status: "another-live";
      publishedAt: string;
      liveDraftId: string | null;
      username: string;
    }
  | {
      status: "live" | "live-with-changes";
      publishedAt: string;
      username: string;
    };
