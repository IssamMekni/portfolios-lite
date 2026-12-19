import * as publishingRepository from "./publishing.repository";

export async function syncUsername(userId: string, username: string) {
  const { oldUsername, error } =
    await publishingRepository.syncPublishedUsername(userId, username);
  if (error) {
    throw error;
  }

  return { oldUsername };
}
