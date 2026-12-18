"use client";

import { failure, success } from "@/lib/result";
import { MAX_PROJECT_IMAGE_BYTES } from "./projects.constants";
import * as projectImagesRepository from "./project-images.repository";

const supportedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function getProjectImageUrl(path: string) {
  return projectImagesRepository.getProjectImageUrl(path);
}

export function validateProjectImageFile(file: File) {
  if (!supportedImageTypes.has(file.type)) {
    return failure(
      "VALIDATION",
      "Choose a JPEG, PNG, or WebP image.",
      { image: "Choose a JPEG, PNG, or WebP image." },
    );
  }
  if (file.size === 0 || file.size > MAX_PROJECT_IMAGE_BYTES) {
    return failure(
      "VALIDATION",
      "Images must be 2 MB or smaller.",
      { image: "Images must be 2 MB or smaller." },
    );
  }

  return success(undefined);
}

export async function uploadProjectImage(file: File, userId: string) {
  const validation = validateProjectImageFile(file);
  if (!validation.ok) {
    return validation;
  }

  const { data, error } = await projectImagesRepository.uploadProjectImage(
    userId,
    file,
  );
  if (error) {
    return failure(
      "UNKNOWN",
      "The image couldn't be uploaded. Try again.",
    );
  }
  if (!data) {
    throw new Error("Supabase image upload completed without returning a path");
  }

  return success({ imagePath: data.path, imageUrl: data.publicUrl });
}

export async function removeProjectImage(path: string) {
  const { error } = await projectImagesRepository.removeProjectImage(path);
  if (error) {
    return failure(
      "UNKNOWN",
      "The uploaded image couldn't be removed. Try again.",
    );
  }

  return success(undefined);
}
