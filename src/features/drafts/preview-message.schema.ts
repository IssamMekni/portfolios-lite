import { z } from "zod";
import type { GeneralInfo } from "@/features/profiles/profiles.schema";
import type { Project } from "@/features/projects/projects.schema";
import { templateIdSchema } from "./drafts.schema";

const templateGeneralSchema = z.object({
  name: z.string(),
  headline: z.string(),
  about: z.string().optional(),
  location: z.string().optional(),
  contactEmail: z.string().optional(),
  links: z
    .array(
      z.object({
        kind: z.enum(["github", "linkedin", "x", "website", "other"]),
        label: z.string().optional(),
        url: z.string(),
      }),
    )
    .optional(),
  avatarUrl: z.string().nullable().optional(),
  availability: z.object({ open: z.boolean(), text: z.string() }).optional(),
});

const templateProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  liveUrl: z.string().nullable(),
  repoUrl: z.string().nullable(),
  imageUrl: z.string().nullable(),
  tags: z.array(z.string()),
});

export const draftPreviewDataSchema = z.object({
  general: templateGeneralSchema,
  projects: z.array(templateProjectSchema),
});

export const draftPreviewOptionsSchema = z.record(z.string(), z.string());

export const draftPreviewUpdateSchema = z.object({
  type: z.literal("draft-preview-update"),
  data: draftPreviewDataSchema,
  templateId: templateIdSchema,
  options: draftPreviewOptionsSchema,
});

export const draftPreviewReadySchema = z.object({
  type: z.literal("draft-preview-ready"),
});

export type DraftPreviewData = z.infer<typeof draftPreviewDataSchema>;
export type DraftPreviewUpdate = z.infer<typeof draftPreviewUpdateSchema>;

export function toDraftPreviewData(
  general: GeneralInfo,
  avatarUrl: string | null,
  projects: Project[] = [],
): DraftPreviewData {
  return {
    general: {
      name: general.name,
      headline: general.headline,
      about: general.about,
      location: general.location,
      contactEmail: general.contactEmail,
      links: general.links,
      avatarUrl,
      availability: general.availability,
    },
    projects: projects.map((project) => ({
      id: project.id,
      title: project.title,
      description: project.description,
      liveUrl: project.liveUrl || null,
      repoUrl: project.repoUrl || null,
      imageUrl: project.imageUrl,
      tags: project.tags,
    })),
  };
}

export function parseDraftPreviewUpdate(value: unknown) {
  return draftPreviewUpdateSchema.safeParse(value);
}

export function isDraftPreviewReady(value: unknown) {
  return draftPreviewReadySchema.safeParse(value).success;
}
