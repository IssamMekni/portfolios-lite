import { notFound } from "next/navigation";
import { fullData } from "@/features/templates/fixtures";
import {
  getDefaultTemplateOptions,
  templates,
} from "@/features/templates/registry";

export function generateStaticParams() {
  return templates.map((template) => ({ templateId: template.id }));
}

export const instant = false;

export default async function SamplePreviewPage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = await params;
  const template = templates.find((candidate) => candidate.id === templateId);

  if (!template) {
    notFound();
  }

  const Template = template.Component;

  return (
    <Template
      data={fullData}
      options={getDefaultTemplateOptions(template)}
    />
  );
}
