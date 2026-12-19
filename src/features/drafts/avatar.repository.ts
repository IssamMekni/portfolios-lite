"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { AVATAR_BUCKET } from "./avatars.constants";

const imageExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function uploadAvatar(userId: string, file: File) {
  const extension = imageExtensions[file.type];
  if (!extension) {
    throw new Error("Avatar upload received an unsupported file type");
  }

  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, file, {
      cacheControl: "31536000",
      contentType: file.type,
      upsert: false,
    });

  return {
    path: data?.path ?? null,
    publicUrl: data
      ? supabase.storage.from(AVATAR_BUCKET).getPublicUrl(data.path).data
          .publicUrl
      : null,
    error,
  };
}

export function getAvatarPublicUrl(path: string) {
  const supabase = createSupabaseBrowserClient();
  return supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;
}
