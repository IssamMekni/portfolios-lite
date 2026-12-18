import type { TemplateOption, TemplateOptionChoice } from "../types";

export const paperAccentChoices = [
  { id: "vermilion", label: "Vermilion", value: "#C2410C" },
  { id: "forest", label: "Forest", value: "#15803D" },
  { id: "ink-blue", label: "Ink blue", value: "#1D4ED8" },
  { id: "plum", label: "Plum", value: "#7E22CE" },
] satisfies TemplateOptionChoice[];

export const paperOptions = [
  {
    id: "accent",
    label: "Accent colour",
    choices: paperAccentChoices,
    defaultChoice: "vermilion",
  },
] satisfies TemplateOption[];
