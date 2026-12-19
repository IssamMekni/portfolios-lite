"use client";

import { useEffect, useState } from "react";
import { getTemplate } from "@/features/templates/registry";
import {
  parseDraftPreviewUpdate,
  type DraftPreviewData,
} from "../preview-message.schema";
import type { TemplateId } from "../drafts.schema";

type DraftPreviewProps = {
  data: DraftPreviewData;
  options: Record<string, string>;
  templateId: TemplateId;
};

export function DraftPreview({
  data: initialData,
  options,
  templateId,
}: DraftPreviewProps) {
  const [data, setData] = useState(initialData);
  const [activeTemplateId, setActiveTemplateId] = useState(templateId);
  const [activeOptions, setActiveOptions] = useState(options);
  const Template = getTemplate(activeTemplateId).Component;

  useEffect(() => {
    function handleMessage(event: MessageEvent<unknown>) {
      if (
        window.parent === window ||
        event.origin !== window.location.origin ||
        event.source !== window.parent
      ) {
        return;
      }

      const parsed = parseDraftPreviewUpdate(event.data);
      if (parsed.success) {
        setData(parsed.data.data);
        setActiveTemplateId(parsed.data.templateId);
        setActiveOptions(parsed.data.options);
      }
    }

    window.addEventListener("message", handleMessage);
    if (window.parent !== window) {
      window.parent.postMessage(
        { type: "draft-preview-ready" },
        window.location.origin,
      );
    }

    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return (
    <main className="min-h-screen bg-canvas">
      <Template data={data} options={activeOptions} />
    </main>
  );
}
