"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  getDefaultTemplateOptions,
  normalizeTemplateOptions,
  templates,
} from "@/features/templates/registry";
import type { TemplateConfig } from "@/features/templates/types";
import type { TemplateId } from "../drafts.schema";
import type { DraftPreviewData } from "../preview-message.schema";
import type { DraftTemplateSaveResult } from "../drafts.types";

type TemplateSelection = {
  templateId: TemplateId;
  options: Record<string, string>;
};

type DraftTemplateTabProps = {
  data: DraftPreviewData;
  onPreviewChange: (selection: TemplateSelection) => void;
  onSaved: (updatedAt: string) => void;
  options: Record<string, string>;
  saveAction: (
    templateId: TemplateId,
    options: Record<string, string>,
  ) => Promise<DraftTemplateSaveResult>;
  templateId: TemplateId;
};

function TemplatePreviewCard({
  data,
  options,
  selected,
  template,
  disabled,
  onSelect,
}: {
  data: DraftPreviewData;
  options: Record<string, string>;
  selected: boolean;
  template: TemplateConfig;
  disabled: boolean;
  onSelect: () => void;
}) {
  const Template = template.Component;

  return (
    <article
      className={`overflow-hidden rounded-xl border bg-surface ${
        selected ? "border-accent ring-2 ring-accent/20" : "border-line"
      }`}
    >
      <div
        aria-hidden="true"
        className="relative h-52 overflow-hidden bg-canvas"
        inert
      >
        <div
          className="pointer-events-none absolute left-0 top-0 origin-top-left"
          style={{ transform: "scale(0.28)", width: 1280 }}
        >
          <Template data={data} options={options} />
        </div>
      </div>
      <div className="space-y-2 p-4">
        <div>
          <h3 className="font-semibold text-ink">{template.name}</h3>
          <p className="mt-1 text-sm leading-5 text-ink-muted">
            {template.tagline}
          </p>
        </div>
        <Button
          aria-pressed={selected}
          className="w-full"
          disabled={disabled || selected}
          onClick={onSelect}
          type="button"
          variant={selected ? "secondary" : "outline"}
        >
          {selected ? "Selected" : `Use ${template.name}`}
        </Button>
      </div>
    </article>
  );
}

export function DraftTemplateTab({
  data,
  onPreviewChange,
  onSaved,
  options,
  saveAction,
  templateId,
}: DraftTemplateTabProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const activeTemplate = templates.find(
    (template) => template.id === templateId,
  );

  if (!activeTemplate) {
    throw new Error(`The active template "${templateId}" is not registered.`);
  }

  async function persistSelection(next: TemplateSelection) {
    const previous = { templateId, options };
    if (isSaving) {
      return;
    }

    onPreviewChange(next);
    setIsSaving(true);
    setErrorMessage(null);
    setStatusMessage("Saving template…");
    try {
      const result = await saveAction(next.templateId, next.options);
      if (!result.ok) {
        onPreviewChange(previous);
        setErrorMessage(result.error.message);
        setStatusMessage(null);
        return;
      }

      onSaved(result.data.updatedAt);
      setStatusMessage("Template saved.");
    } catch {
      onPreviewChange(previous);
      setErrorMessage("Couldn't save this template. Try again.");
      setStatusMessage(null);
    } finally {
      setIsSaving(false);
    }
  }

  function chooseTemplate(template: TemplateConfig) {
    void persistSelection({
      templateId: template.id,
      options: getDefaultTemplateOptions(template),
    });
  }

  function chooseOption(optionId: string, choiceId: string) {
    void persistSelection({
      templateId,
      options: { ...options, [optionId]: choiceId },
    });
  }

  return (
    <section aria-label="Portfolio template" className="space-y-5 p-4">
      {errorMessage ? (
        <p
          className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}
      {statusMessage ? (
        <p aria-live="polite" className="text-sm text-ink-muted" role="status">
          {statusMessage}
        </p>
      ) : null}

      <div>
        <h2 className="text-base font-semibold text-ink">Choose a template</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Your portfolio content stays the same when you switch templates.
        </p>
      </div>

      <div className="space-y-4">
        {templates.map((template) => (
          <TemplatePreviewCard
            data={data}
            disabled={isSaving}
            key={template.id}
            onSelect={() => chooseTemplate(template)}
            options={
              template.id === templateId
                ? normalizeTemplateOptions(template, options)
                : getDefaultTemplateOptions(template)
            }
            selected={template.id === templateId}
            template={template}
          />
        ))}
      </div>

      <section aria-labelledby="template-options-heading" className="space-y-3">
        <div>
          <h3
            className="text-sm font-semibold text-ink"
            id="template-options-heading"
          >
            {activeTemplate.name} options
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            Changes update the live preview immediately.
          </p>
        </div>
        {activeTemplate.options.map((option) => (
          <fieldset className="space-y-2" disabled={isSaving} key={option.id}>
            <legend className="text-sm font-medium text-ink">
              {option.label}
            </legend>
            <div className="flex flex-wrap gap-2">
              {option.choices.map((choice) => (
                <Button
                  aria-pressed={options[option.id] === choice.id}
                  key={choice.id}
                  onClick={() => chooseOption(option.id, choice.id)}
                  size="sm"
                  type="button"
                  variant={
                    options[option.id] === choice.id ? "secondary" : "outline"
                  }
                >
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-full border border-line"
                    style={{ backgroundColor: choice.value }}
                  />
                  {choice.label}
                </Button>
              ))}
            </div>
          </fieldset>
        ))}
      </section>
    </section>
  );
}
