import Link from "next/link";
import type { TemplateConfig } from "../types";

export function TemplateCard({ template }: { template: TemplateConfig }) {
  const previewHref = `/preview/sample/${template.id}`;

  return (
    <article
      aria-labelledby={`template-${template.id}-heading`}
      className="overflow-hidden rounded-xl border border-line bg-surface"
    >
      <div className="aspect-[16/11] overflow-hidden bg-canvas">
        <iframe
          className="size-full border-0"
          height={900}
          inert
          loading="lazy"
          src={previewHref}
          title={`${template.name} portfolio preview`}
          width={1280}
        />
      </div>
      <div className="space-y-2 p-5">
        <h2
          className="text-lg font-semibold tracking-tight text-ink"
          id={`template-${template.id}-heading`}
        >
          {template.name}
        </h2>
        <p className="text-sm leading-6 text-ink-muted">{template.tagline}</p>
        <Link
          className="inline-flex min-h-10 items-center text-sm font-medium text-accent underline-offset-4 hover:underline"
          href={previewHref}
        >
          Preview {template.name}
        </Link>
      </div>
    </article>
  );
}
