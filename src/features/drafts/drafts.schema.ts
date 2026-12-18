import { z } from "zod";
import type { GeneralInfo } from "@/features/profiles/profiles.schema";

export const draftNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a portfolio name.")
  .max(40, "Portfolio names must be 40 characters or fewer.");

export const templateIdSchema = z.enum(["paper", "console"]);

export const draftIdSchema = z.string().uuid();

export const createDraftSchema = z.object({
  name: draftNameSchema,
  templateId: templateIdSchema,
});

export const renameDraftSchema = z.object({
  id: draftIdSchema,
  name: draftNameSchema,
});

export const duplicateDraftSchema = z.object({
  id: draftIdSchema,
  name: draftNameSchema,
});

export const deleteDraftSchema = z.object({ id: draftIdSchema });

export type DraftInput = z.infer<typeof createDraftSchema>;
export type TemplateId = z.infer<typeof templateIdSchema>;
export type Draft = {
  id: string;
  userId: string;
  name: string;
  templateId: TemplateId;
  templateOptions: Record<string, string>;
  general: GeneralInfo;
  createdAt: string;
  updatedAt: string;
};
