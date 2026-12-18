import type { TemplateOption, TemplateOptionChoice } from "../types";

export const consoleAccentChoices = [
  { id: "mint", label: "Mint", value: "#3DDC97" },
  { id: "sky", label: "Sky", value: "#4CC2FF" },
  { id: "amber", label: "Amber", value: "#FFB454" },
  { id: "violet", label: "Violet", value: "#B79CFF" },
] satisfies TemplateOptionChoice[];

export const consoleOptions = [
  {
    id: "accent",
    label: "Accent colour",
    choices: consoleAccentChoices,
    defaultChoice: "mint",
  },
] satisfies TemplateOption[];
