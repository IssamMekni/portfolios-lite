import { ConsoleTemplate } from "./console/console-template";
import { consoleOptions } from "./console/console-options";
import { PaperTemplate } from "./paper/paper-template";
import { paperOptions } from "./paper/paper-options";
import type { TemplateConfig } from "./types";

export const templates: TemplateConfig[] = [
  {
    id: "paper",
    name: "Paper",
    tagline: "An editorial page for people who want to be read.",
    options: paperOptions,
    Component: PaperTemplate,
  },
  {
    id: "console",
    name: "Console",
    tagline: "A focused workspace for technical portfolios.",
    options: consoleOptions,
    Component: ConsoleTemplate,
  },
];

export function getTemplate(id: string) {
  const template = templates.find((candidate) => candidate.id === id);
  if (template) {
    return template;
  }

  const fallback = templates[0];
  if (!fallback) {
    throw new Error("No portfolio templates are registered.");
  }

  console.warn(`Unknown template "${id}"; falling back to "${fallback.id}".`);
  return fallback;
}

export function getDefaultTemplateOptions(template: TemplateConfig) {
  return Object.fromEntries(
    template.options.map((option) => [option.id, option.defaultChoice]),
  );
}
