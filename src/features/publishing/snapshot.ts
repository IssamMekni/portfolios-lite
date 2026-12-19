import type { DraftEditorData } from "@/features/drafts/drafts.types";
import {
  publishedPayloadSchema,
  type PublishedPayload,
} from "./publishing.schema";

export function buildPublishedPayload(editor: DraftEditorData) {
  return publishedPayloadSchema.safeParse({
    general: {
      name: editor.draft.general.name,
      headline: editor.draft.general.headline,
      about: editor.draft.general.about,
      location: editor.draft.general.location,
      contactEmail: editor.draft.general.contactEmail,
      links: editor.draft.general.links,
      avatarUrl: editor.avatarUrl,
      availability: editor.draft.general.availability,
    },
    options: editor.draft.templateOptions,
    projects: editor.attachedProjects.map((project) => ({
      id: project.id,
      title: project.title,
      description: project.description,
      liveUrl: project.liveUrl || null,
      repoUrl: project.repoUrl || null,
      imageUrl: project.imageUrl,
      tags: project.tags,
    })),
  });
}

export function getPublishWarnings(payload: PublishedPayload): string[] {
  const warnings: string[] = [];

  if (payload.projects.length === 0) {
    warnings.push("Add at least one project to strengthen your portfolio.");
  }
  if (!payload.general.contactEmail && payload.general.links.length === 0) {
    warnings.push("Add a contact email or at least one profile link.");
  }
  if (!payload.general.about) {
    warnings.push("Add an about section to help visitors learn about you.");
  }
  if (payload.projects.some((project) => !project.description)) {
    warnings.push("One or more projects do not have a description.");
  }

  return warnings;
}

export function getPublishBlockers(
  result: ReturnType<typeof buildPublishedPayload>,
) {
  if (result.success) {
    return [];
  }

  return result.error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
}
