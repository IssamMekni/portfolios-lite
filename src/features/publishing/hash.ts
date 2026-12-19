import { createHash } from "node:crypto";
import type { PublishedPayload } from "./publishing.schema";

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, child]) => child !== undefined)
        .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
        .map(([key, child]) => [key, canonicalize(child)]),
    );
  }
  return value;
}

export function canonicalJson(value: PublishedPayload): string {
  return JSON.stringify(canonicalize(value));
}

export function hashPublishedPayload(payload: PublishedPayload): string {
  return createHash("sha256").update(canonicalJson(payload)).digest("hex");
}
