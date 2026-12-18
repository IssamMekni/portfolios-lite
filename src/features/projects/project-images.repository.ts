"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { PROJECT_IMAGE_BUCKET } from "./projects.constants";

const imageExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function getProjectImageUrl(path: string) {
  const supabase = createSupabaseBrowserClient();
  return supabase.storage
    .from(PROJECT_IMAGE_BUCKET)
    .getPublicUrl(path).data.publicUrl;
}

export async function uploadProjectImage(
  userId: string,
  file: File,
) {
  const extension = imageExtensions[file.type];
  if (!extension) {
    throw new Error("Project image upload received an unsupported file type");
  }

  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.storage
    .from(PROJECT_IMAGE_BUCKET)
    .upload(path, file, {
      cacheControl: "31536000",
      contentType: file.type,
      upsert: false,
    });

  return {
    data: data
      ? {
          path: data.path,
          publicUrl: supabase.storage
            .from(PROJECT_IMAGE_BUCKET)
            .getPublicUrl(data.path).data.publicUrl,
        }
      : null,
    error,
  };
}

export async function removeProjectImage(
  path: string,
) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.storage
    .from(PROJECT_IMAGE_BUCKET)
    .remove([path]);

  return { error };
}
