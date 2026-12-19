"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  GeneralInfo,
  ProfileLink,
} from "@/features/profiles/profiles.schema";
import * as avatarsService from "../avatars.service";

type DraftContentFormProps = {
  avatarUrl: string | null;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  general: GeneralInfo;
  onAvatarChange: (path: string | null, url: string | null) => void;
  onChange: (general: GeneralInfo) => void;
  onFlush: () => void;
  userId: string;
};

const linkKinds: ProfileLink["kind"][] = [
  "github",
  "linkedin",
  "x",
  "website",
  "other",
];

const linkKindLabels: Record<ProfileLink["kind"], string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  x: "X",
  website: "Website",
  other: "Other",
};

export function DraftContentForm({
  avatarUrl,
  disabled,
  fieldErrors,
  general,
  onAvatarChange,
  onChange,
  onFlush,
  userId,
}: DraftContentFormProps) {
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [draggedLink, setDraggedLink] = useState<number | null>(null);
  const [linkAnnouncement, setLinkAnnouncement] = useState("");

  function updateField<Key extends keyof GeneralInfo>(
    key: Key,
    value: GeneralInfo[Key],
  ) {
    onChange({ ...general, [key]: value });
  }

  function updateLink(index: number, patch: Partial<ProfileLink>) {
    updateField(
      "links",
      general.links.map((link, linkIndex) =>
        linkIndex === index ? { ...link, ...patch } : link,
      ),
    );
  }

  function moveLink(from: number, to: number) {
    if (to < 0 || to >= general.links.length || from === to) {
      return;
    }

    const links = [...general.links];
    const [link] = links.splice(from, 1);
    if (!link) {
      return;
    }
    links.splice(to, 0, link);
    updateField("links", links);
    setLinkAnnouncement(`Link ${to + 1} of ${links.length}.`);
  }

  async function handleAvatarChange(file: File | undefined) {
    setAvatarError(null);
    if (!file) {
      return;
    }

    setIsUploading(true);
    try {
      const cropped = await avatarsService.cropAvatarFile(file);
      if (!cropped.ok) {
        setAvatarError(cropped.error.message);
        return;
      }

      const upload = await avatarsService.uploadAvatar(cropped.data, userId);
      if (!upload.ok) {
        setAvatarError(upload.error.message);
        return;
      }

      onAvatarChange(upload.data.path, upload.data.publicUrl);
      onFlush();
    } catch {
      setAvatarError("The image couldn't be uploaded. Try again.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <section
      aria-label="Portfolio content"
      className="h-full space-y-7 overflow-y-auto p-4 sm:p-6"
    >
      <p className="rounded-lg bg-canvas p-4 text-sm leading-6 text-ink-muted">
        This content belongs to this portfolio only.
      </p>

      <section aria-labelledby="editor-identity-heading" className="space-y-4">
        <h2
          className="text-sm font-semibold text-ink"
          id="editor-identity-heading"
        >
          Identity
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="draft-general-name">Name</Label>
            <Input
              aria-invalid={Boolean(fieldErrors.name)}
              autoComplete="name"
              disabled={disabled}
              id="draft-general-name"
              maxLength={60}
              onChange={(event) => updateField("name", event.currentTarget.value)}
              value={general.name}
            />
            {fieldErrors.name ? (
              <p className="text-sm text-danger">{fieldErrors.name}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="draft-general-headline">Headline</Label>
            <Input
              aria-invalid={Boolean(fieldErrors.headline)}
              disabled={disabled}
              id="draft-general-headline"
              maxLength={100}
              onChange={(event) =>
                updateField("headline", event.currentTarget.value)
              }
              value={general.headline}
            />
            {fieldErrors.headline ? (
              <p className="text-sm text-danger">{fieldErrors.headline}</p>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-lg border border-line p-4">
          {avatarUrl ? (
            <Image
              alt={`${general.name || "Portfolio"} avatar`}
              className="size-16 rounded-full object-cover"
              height={64}
              sizes="64px"
              src={avatarUrl}
              width={64}
            />
          ) : (
            <span
              aria-hidden="true"
              className="grid size-16 place-items-center rounded-full bg-canvas text-lg font-semibold text-ink-muted"
            >
              {general.name.trim().slice(0, 1).toUpperCase() || "?"}
            </span>
          )}
          <div className="min-w-0 space-y-2">
            <Label htmlFor="draft-avatar">Photo</Label>
            <Input
              accept="image/jpeg,image/png,image/webp"
              disabled={disabled || isUploading}
              id="draft-avatar"
              onChange={(event) => {
                void handleAvatarChange(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
              type="file"
            />
            <p aria-live="polite" className="text-xs text-ink-muted">
              {isUploading
                ? "Cropping and uploading…"
                : avatarError ?? "Square crop; JPEG, PNG, or WebP up to 2 MB."}
            </p>
            {avatarUrl ? (
              <Button
                disabled={disabled || isUploading}
                onClick={() => {
                  setAvatarError(null);
                  onAvatarChange(null, null);
                  onFlush();
                }}
                size="sm"
                type="button"
                variant="ghost"
              >
                Remove photo
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <section aria-labelledby="editor-about-heading" className="space-y-3">
        <h2
          className="text-sm font-semibold text-ink"
          id="editor-about-heading"
        >
          About
        </h2>
        <div className="space-y-2">
          <Label htmlFor="draft-general-about">About you</Label>
          <Textarea
            aria-invalid={Boolean(fieldErrors.about)}
            disabled={disabled}
            id="draft-general-about"
            maxLength={1200}
            onChange={(event) => updateField("about", event.currentTarget.value)}
            rows={5}
            value={general.about}
          />
          <p className="text-right text-xs text-ink-subtle">
            {general.about.length}/1200
          </p>
          {fieldErrors.about ? (
            <p className="text-sm text-danger">{fieldErrors.about}</p>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="editor-contact-heading" className="space-y-4">
        <h2
          className="text-sm font-semibold text-ink"
          id="editor-contact-heading"
        >
          Contact
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="draft-general-email">Contact email</Label>
            <Input
              aria-invalid={Boolean(fieldErrors.contactEmail)}
              autoComplete="email"
              disabled={disabled}
              id="draft-general-email"
              maxLength={254}
              onChange={(event) =>
                updateField("contactEmail", event.currentTarget.value)
              }
              type="email"
              value={general.contactEmail}
            />
            {fieldErrors.contactEmail ? (
              <p className="text-sm text-danger">
                {fieldErrors.contactEmail}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="draft-general-location">Location</Label>
            <Input
              aria-invalid={Boolean(fieldErrors.location)}
              autoComplete="address-level2"
              disabled={disabled}
              id="draft-general-location"
              maxLength={60}
              onChange={(event) =>
                updateField("location", event.currentTarget.value)
              }
              value={general.location}
            />
            {fieldErrors.location ? (
              <p className="text-sm text-danger">{fieldErrors.location}</p>
            ) : null}
          </div>
        </div>
      </section>

      <section aria-labelledby="editor-links-heading" className="space-y-4">
        <h2
          className="text-sm font-semibold text-ink"
          id="editor-links-heading"
        >
          Links
        </h2>
        {general.links.map((link, index) => (
          <div
            className="grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-2"
            key={`${index}-${link.kind}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const from = Number(event.dataTransfer.getData("text/plain"));
              if (Number.isInteger(from)) {
                moveLink(from, index);
              }
              setDraggedLink(null);
            }}
          >
            <div className="flex items-center gap-2 sm:col-span-2">
              <button
                aria-label={`Drag link ${index + 1}`}
                className="min-h-9 min-w-9 cursor-grab rounded-lg border border-line text-ink-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                disabled={disabled}
                draggable
                onDragEnd={() => setDraggedLink(null)}
                onDragStart={(event) => {
                  setDraggedLink(index);
                  event.dataTransfer.setData("text/plain", String(index));
                  event.dataTransfer.effectAllowed = "move";
                }}
                type="button"
              >
                ↕
              </button>
              <span className="text-xs text-ink-muted">
                Link {index + 1} of {general.links.length}
                {draggedLink === index ? " (moving)" : ""}
              </span>
              <div className="ml-auto flex gap-1">
                <Button
                  aria-label={`Move link ${index + 1} up`}
                  disabled={disabled || index === 0}
                  onClick={() => moveLink(index, index - 1)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  Move up
                </Button>
                <Button
                  aria-label={`Move link ${index + 1} down`}
                  disabled={disabled || index === general.links.length - 1}
                  onClick={() => moveLink(index, index + 1)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  Move down
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`draft-link-kind-${index}`}>Type</Label>
              <select
                className="min-h-10 w-full rounded-lg border border-input bg-canvas px-3 text-sm text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                disabled={disabled}
                id={`draft-link-kind-${index}`}
                onChange={(event) => {
                  const kind = linkKinds.find(
                    (candidate) => candidate === event.currentTarget.value,
                  );
                  if (kind) {
                    updateLink(index, { kind });
                  }
                }}
                value={link.kind}
              >
                {linkKinds.map((kind) => (
                  <option key={kind} value={kind}>
                    {linkKindLabels[kind]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`draft-link-label-${index}`}>
                Label (optional)
              </Label>
              <Input
                disabled={disabled}
                id={`draft-link-label-${index}`}
                maxLength={40}
                onChange={(event) =>
                  updateLink(index, { label: event.currentTarget.value })
                }
                value={link.label ?? ""}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor={`draft-link-url-${index}`}>URL</Label>
              <Input
                aria-invalid={Boolean(fieldErrors.links)}
                disabled={disabled}
                id={`draft-link-url-${index}`}
                onChange={(event) =>
                  updateLink(index, { url: event.currentTarget.value })
                }
                placeholder="https://"
                type="url"
                value={link.url}
              />
            </div>
            <Button
              disabled={disabled}
              onClick={() =>
                updateField(
                  "links",
                  general.links.filter((_, linkIndex) => linkIndex !== index),
                )
              }
              type="button"
              variant="ghost"
            >
              Remove link
            </Button>
          </div>
        ))}
        {fieldErrors.links ? (
          <p className="text-sm text-danger">{fieldErrors.links}</p>
        ) : null}
        <p aria-live="polite" className="sr-only">
          {linkAnnouncement}
        </p>
        <Button
          disabled={disabled || general.links.length >= 6}
          onClick={() =>
            updateField("links", [
              ...general.links,
              { kind: "website", label: "", url: "" },
            ])
          }
          type="button"
          variant="outline"
        >
          Add link
        </Button>
      </section>

      <section
        aria-labelledby="editor-availability-heading"
        className="space-y-3"
      >
        <h2
          className="text-sm font-semibold text-ink"
          id="editor-availability-heading"
        >
          Availability
        </h2>
        <label className="flex items-center gap-3 text-sm text-ink">
          <input
            checked={general.availability.open}
            className="size-4 accent-accent"
            disabled={disabled}
            onChange={(event) =>
              updateField("availability", {
                ...general.availability,
                open: event.currentTarget.checked,
              })
            }
            type="checkbox"
          />
          I’m open to opportunities
        </label>
        <div className="space-y-2">
          <Label htmlFor="draft-availability-text">Availability note</Label>
          <Input
            aria-invalid={Boolean(fieldErrors.availability)}
            disabled={disabled}
            id="draft-availability-text"
            maxLength={60}
            onChange={(event) =>
              updateField("availability", {
                ...general.availability,
                text: event.currentTarget.value,
              })
            }
            value={general.availability.text}
          />
          {fieldErrors.availability ? (
            <p className="text-sm text-danger">{fieldErrors.availability}</p>
          ) : null}
        </div>
      </section>
    </section>
  );
}
