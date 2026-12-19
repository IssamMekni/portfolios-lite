import { z } from "zod";

const httpUrlSchema = z
  .string()
  .trim()
  .max(2048, "URLs must be 2048 characters or fewer.")
  .refine(
    (value) => {
      if (!value) {
        return true;
      }

      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Use a valid HTTP or HTTPS URL." },
  )
  .default("");

export const projectInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a project title.")
    .max(80, "Project titles must be 80 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(500, "Descriptions must be 500 characters or fewer.")
    .default(""),
  liveUrl: httpUrlSchema,
  repoUrl: httpUrlSchema,
  imagePath: z.string().nullable().default(null),
  tags: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Tags cannot be empty.")
        .max(24, "Tags must be 24 characters or fewer."),
    )
    .max(6, "Add no more than 6 tags.")
    .default([]),
});

export const saveProjectSchema = projectInputSchema.extend({
  id: z.string().uuid().nullable().default(null),
});

export const projectIdSchema = z.string().uuid();

export const reorderProjectIdsSchema = z
  .array(projectIdSchema)
  .max(30, "A user can have no more than 30 projects.");

export type ProjectInput = z.infer<typeof projectInputSchema>;
export type SaveProjectInput = z.infer<typeof saveProjectSchema>;
export type Project = ProjectInput & {
  id: string;
  userId: string;
  imageUrl: string | null;
  usageCount: number;
  position: number;
  createdAt: string;
  updatedAt: string;
};
