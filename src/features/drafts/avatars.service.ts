"use client";

import { failure, success } from "@/lib/result";
import { MAX_AVATAR_BYTES } from "./avatars.constants";
import * as avatarRepository from "./avatar.repository";

const supportedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function validateAvatarFile(file: File) {
  if (!supportedImageTypes.has(file.type)) {
    return failure(
      "VALIDATION",
      "Choose a JPEG, PNG, or WebP image.",
      { avatar: "Choose a JPEG, PNG, or WebP image." },
    );
  }
  if (file.size === 0 || file.size > MAX_AVATAR_BYTES) {
    return failure(
      "VALIDATION",
      "Images must be 2 MB or smaller.",
      { avatar: "Images must be 2 MB or smaller." },
    );
  }

  return success(undefined);
}

export function getAvatarPublicUrl(path: string) {
  return avatarRepository.getAvatarPublicUrl(path);
}

export async function cropAvatarFile(file: File) {
  const validation = validateAvatarFile(file);
  if (!validation.ok) {
    return validation;
  }

  try {
    const bitmap = await createImageBitmap(file);
    try {
      const cropSize = Math.min(bitmap.width, bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext("2d");
      if (!context) {
        return failure(
          "UNKNOWN",
          "The image couldn't be prepared. Try again.",
        );
      }

      context.drawImage(
        bitmap,
        (bitmap.width - cropSize) / 2,
        (bitmap.height - cropSize) / 2,
        cropSize,
        cropSize,
        0,
        0,
        canvas.width,
        canvas.height,
      );

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, file.type),
      );
      if (!blob) {
        return failure(
          "UNKNOWN",
          "The image couldn't be prepared. Try again.",
        );
      }
      if (blob.size > MAX_AVATAR_BYTES) {
        return failure(
          "VALIDATION",
          "The cropped image must be 2 MB or smaller.",
          { avatar: "The cropped image must be 2 MB or smaller." },
        );
      }

      return success(
        new File([blob], file.name, {
          lastModified: file.lastModified,
          type: file.type,
        }),
      );
    } finally {
      bitmap.close();
    }
  } catch {
    return failure(
      "VALIDATION",
      "The image couldn't be read. Choose another image.",
      { avatar: "The image couldn't be read. Choose another image." },
    );
  }
}

export async function uploadAvatar(file: File, userId: string) {
  const validation = validateAvatarFile(file);
  if (!validation.ok) {
    return validation;
  }

  const { path, publicUrl, error } = await avatarRepository.uploadAvatar(
    userId,
    file,
  );
  if (error) {
    return failure("UNKNOWN", "The image couldn't be uploaded. Try again.");
  }
  if (!path || !publicUrl) {
    throw new Error("Supabase image upload completed without returning a path");
  }

  return success({ path, publicUrl });
}
