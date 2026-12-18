"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { profileLinkKindSchema } from "../profiles.schema";
import type {
  GeneralInfo,
  ProfileLink,
} from "../profiles.schema";
import type { GeneralInfoSaveState } from "../profiles.types";

type SaveGeneralInfoAction = (
  state: GeneralInfoSaveState,
  value: unknown,
) => Promise<GeneralInfoSaveState>;

type ProfileEditorProps = {
  initialGeneral: GeneralInfo;
  saveAction: SaveGeneralInfoAction;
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

export function ProfileEditor({
  initialGeneral,
  saveAction,
}: ProfileEditorProps) {
  const [values, setValues] = useState(initialGeneral);
  const [revision, setRevision] = useState(0);
  const [state, dispatch, pending] = useActionState(saveAction, null);
  const currentResult = state?.revision === revision ? state.result : null;
  const dirty = revision > 0 && currentResult?.ok !== true;
  const saveError =
    currentResult && !currentResult.ok ? currentResult.error : null;

  useEffect(() => {
    if (!dirty) {
      return;
    }

    const timeout = setTimeout(() => {
      startTransition(() => {
        dispatch({ revision, general: values });
      });
    }, 800);

    return () => clearTimeout(timeout);
  }, [dirty, dispatch, revision, values]);

  function updateField<Key extends keyof GeneralInfo>(
    key: Key,
    value: GeneralInfo[Key],
  ) {
    setRevision((current) => current + 1);
    setValues((current) => ({ ...current, [key]: value }));
  }

  function updateLink(index: number, patch: Partial<ProfileLink>) {
    updateField(
      "links",
      values.links.map((link, linkIndex) =>
        linkIndex === index ? { ...link, ...patch } : link,
      ),
    );
  }

  function saveStatus() {
    if (pending) {
      return "Saving…";
    }
    if (saveError) {
      return "Couldn't save. Retry.";
    }
    return dirty ? "Changes will save automatically." : "Saved";
  }

  return (
    <section
      aria-label="Main profile"
      className="rounded-xl border border-line bg-surface p-5 sm:p-8"
    >
      <p className="mb-6 rounded-lg bg-canvas p-4 text-sm leading-6 text-ink-muted">
        This is your starting point. New portfolios copy it. Existing portfolios
        aren’t changed.
      </p>

      <form
        className="space-y-6"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="profile-name">Name</Label>
            <Input
              aria-invalid={Boolean(saveError?.fieldErrors?.name)}
              autoComplete="name"
              id="profile-name"
              maxLength={60}
              onChange={(event) => updateField("name", event.currentTarget.value)}
              value={values.name}
            />
            {saveError?.fieldErrors?.name ? (
              <p className="text-sm text-danger">
                {saveError.fieldErrors.name}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-headline">Headline</Label>
            <Input
              aria-invalid={Boolean(saveError?.fieldErrors?.headline)}
              id="profile-headline"
              maxLength={100}
              onChange={(event) =>
                updateField("headline", event.currentTarget.value)
              }
              value={values.headline}
            />
            {saveError?.fieldErrors?.headline ? (
              <p className="text-sm text-danger">
                {saveError.fieldErrors.headline}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="profile-about">About</Label>
          <Textarea
            aria-invalid={Boolean(saveError?.fieldErrors?.about)}
            id="profile-about"
            maxLength={1200}
            onChange={(event) => updateField("about", event.currentTarget.value)}
            rows={5}
            value={values.about}
          />
          <p className="text-right text-xs text-ink-subtle">
            {values.about.length}/1200
          </p>
          {saveError?.fieldErrors?.about ? (
            <p className="text-sm text-danger">{saveError.fieldErrors.about}</p>
          ) : null}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="profile-location">Location</Label>
            <Input
              aria-invalid={Boolean(saveError?.fieldErrors?.location)}
              autoComplete="address-level2"
              id="profile-location"
              maxLength={60}
              onChange={(event) =>
                updateField("location", event.currentTarget.value)
              }
              value={values.location}
            />
            {saveError?.fieldErrors?.location ? (
              <p className="text-sm text-danger">
                {saveError.fieldErrors.location}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-contact-email">Contact email</Label>
            <Input
              aria-invalid={Boolean(saveError?.fieldErrors?.contactEmail)}
              autoComplete="email"
              id="profile-contact-email"
              onChange={(event) =>
                updateField("contactEmail", event.currentTarget.value)
              }
              type="email"
              value={values.contactEmail}
            />
            {saveError?.fieldErrors?.contactEmail ? (
              <p className="text-sm text-danger">
                {saveError.fieldErrors.contactEmail}
              </p>
            ) : null}
          </div>
        </div>

        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-ink">Links</legend>
          {values.links.map((link, index) => (
            <div
              className="grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-2"
              key={`${index}-${link.kind}`}
            >
              <div className="space-y-2">
                <Label htmlFor={`profile-link-kind-${index}`}>Type</Label>
                <select
                  className="min-h-10 w-full rounded-lg border border-input bg-canvas px-3 text-sm text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  id={`profile-link-kind-${index}`}
                  onChange={(event) => {
                    const kind = profileLinkKindSchema.parse(
                      event.currentTarget.value,
                    );
                    updateLink(index, { kind });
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
                <Label htmlFor={`profile-link-label-${index}`}>
                  Label (optional)
                </Label>
                <Input
                  id={`profile-link-label-${index}`}
                  maxLength={40}
                  onChange={(event) =>
                    updateLink(index, { label: event.currentTarget.value })
                  }
                  value={link.label ?? ""}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor={`profile-link-url-${index}`}>URL</Label>
                <Input
                  aria-invalid={Boolean(saveError?.fieldErrors?.links)}
                  id={`profile-link-url-${index}`}
                  onChange={(event) =>
                    updateLink(index, { url: event.currentTarget.value })
                  }
                  placeholder="https://"
                  type="url"
                  value={link.url}
                />
              </div>
              <Button
                className="min-h-9 justify-self-start"
                onClick={() =>
                  updateField(
                    "links",
                    values.links.filter((_, linkIndex) => linkIndex !== index),
                  )
                }
                type="button"
                variant="ghost"
              >
                Remove link
              </Button>
            </div>
          ))}
          {saveError?.fieldErrors?.links ? (
            <p className="text-sm text-danger">
              {saveError.fieldErrors.links}
            </p>
          ) : null}
          <Button
            className="min-h-10"
            disabled={values.links.length >= 6}
            onClick={() =>
              updateField("links", [
                ...values.links,
                { kind: "website", label: "", url: "" },
              ])
            }
            type="button"
            variant="outline"
          >
            Add link
          </Button>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-ink">
            Availability
          </legend>
          <label className="flex items-center gap-3 text-sm text-ink">
            <input
              checked={values.availability.open}
              className="size-4 accent-accent"
              onChange={(event) =>
                updateField("availability", {
                  ...values.availability,
                  open: event.currentTarget.checked,
                })
              }
              type="checkbox"
            />
            I’m open to opportunities
          </label>
          <div className="space-y-2">
            <Label htmlFor="profile-availability-text">
              Availability note
            </Label>
            <Input
              id="profile-availability-text"
              maxLength={60}
              onChange={(event) =>
                updateField("availability", {
                  ...values.availability,
                  text: event.currentTarget.value,
                })
              }
              value={values.availability.text}
            />
          </div>
        </fieldset>
      </form>

      <div className="mt-6 flex min-h-10 items-center justify-between gap-4 border-t border-line pt-4">
        <p
          aria-live="polite"
          className={`text-sm ${
            saveError ? "text-danger" : "text-ink-muted"
          }`}
          role={saveError ? "alert" : "status"}
        >
          {saveStatus()}
        </p>
        {saveError ? (
          <Button
            className="min-h-9"
            disabled={pending}
            onClick={() =>
              startTransition(() => dispatch({ revision, general: values }))
            }
            type="button"
            variant="outline"
          >
            Retry
          </Button>
        ) : null}
      </div>
    </section>
  );
}
