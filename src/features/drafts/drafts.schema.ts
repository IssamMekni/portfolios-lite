import { z } from "zod";
import {
  generalInfoDraftSchema,
  type GeneralInfo,
} from "@/features/profiles/profiles.schema";
import {
  projectIdSchema,
  saveProjectSchema,
} from "@/features/projects/projects.schema";

export const draftNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a portfolio name.")
  .max(40, "Portfolio names must be 40 characters or fewer.");

export const templateIdSchema = z.enum(["paper", "console"]);

export const draftIdSchema = z.string().uuid();
const expectedUpdatedAtSchema = z.iso.datetime({ offset: true });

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

export const saveDraftGeneralSchema = z.object({
  id: draftIdSchema,
  expectedUpdatedAt: expectedUpdatedAtSchema,
  general: generalInfoDraftSchema,
});

export const saveDraftTemplateSchema = z.object({
  id: draftIdSchema,
  expectedUpdatedAt: expectedUpdatedAtSchema,
  templateId: templateIdSchema,
  templateOptions: z.record(z.string(), z.string()),
});

export const copyDraftGeneralSchema = z.object({
  id: draftIdSchema,
  expectedUpdatedAt: expectedUpdatedAtSchema,
});

export const draftProjectSchema = z.object({
  draftId: draftIdSchema,
  projectId: projectIdSchema,
});

export const reorderDraftProjectsSchema = z.object({
  draftId: draftIdSchema,
  projectIds: z.array(projectIdSchema).max(30),
});

export const createAndAttachDraftProjectSchema = z.object({
  draftId: draftIdSchema,
  project: saveProjectSchema,
});

export const saveDraftProjectSchema = z.object({
  draftId: draftIdSchema,
  project: saveProjectSchema.extend({ id: projectIdSchema }),
});

export type DraftInput = z.infer<typeof createDraftSchema>;
export type SaveDraftGeneralInput = z.infer<typeof saveDraftGeneralSchema>;
export type SaveDraftTemplateInput = z.infer<typeof saveDraftTemplateSchema>;
export type CopyDraftGeneralInput = z.infer<typeof copyDraftGeneralSchema>;
export type DraftProjectInput = z.infer<typeof draftProjectSchema>;
export type ReorderDraftProjectsInput = z.infer<
  typeof reorderDraftProjectsSchema
>;
export type CreateAndAttachDraftProjectInput = z.infer<
  typeof createAndAttachDraftProjectSchema
>;
export type SaveDraftProjectInput = z.infer<typeof saveDraftProjectSchema>;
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
