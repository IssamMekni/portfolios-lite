import * as previewAccessRepository from "./preview-access.repository";
import { draftIdSchema } from "./drafts.schema";

export async function userOwnsDraftPreview(
  userId: string,
  draftId: string,
  accessToken: string,
) {
  const parsedId = draftIdSchema.safeParse(draftId);
  if (!parsedId.success) {
    return false;
  }

  return previewAccessRepository.userOwnsDraftPreview(
    userId,
    parsedId.data,
    accessToken,
  );
}
