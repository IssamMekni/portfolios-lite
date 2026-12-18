import type { ComponentType } from "react";

export type TemplateLinkKind =
  | "github"
  | "linkedin"
  | "x"
  | "website"
  | "other";

export type TemplateLink = {
  kind: TemplateLinkKind;
  label?: string;
  url: string;
};

export type TemplateGeneral = {
  name: string;
  headline: string;
  about?: string;
  location?: string;
  contactEmail?: string;
  links?: TemplateLink[];
  avatarUrl?: string | null;
  availability?: {
    open: boolean;
    text: string;
  };
};

export type TemplateProject = {
  id: string;
  title: string;
  description: string;
  liveUrl: string | null;
  repoUrl: string | null;
  imageUrl: string | null;
  tags: string[];
};

export type TemplateData = {
  general: TemplateGeneral;
  projects: TemplateProject[];
};

export type TemplateOptionChoice = {
  id: string;
  label: string;
  value: string;
};

export type TemplateOption = {
  id: string;
  label: string;
  choices: TemplateOptionChoice[];
  defaultChoice: string;
};

export type TemplateProps = {
  data: TemplateData;
  options: Record<string, string>;
};

export type TemplateId = "paper" | "console";

export type TemplateConfig = {
  id: TemplateId;
  name: string;
  tagline: string;
  options: TemplateOption[];
  Component: ComponentType<TemplateProps>;
};
