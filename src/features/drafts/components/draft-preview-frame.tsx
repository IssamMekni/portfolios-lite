"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  isDraftPreviewReady,
  type DraftPreviewData,
} from "../preview-message.schema";
import type { TemplateId } from "../drafts.schema";

type PreviewDevice = "desktop" | "mobile";

type DraftPreviewFrameProps = {
  data: DraftPreviewData;
  draftId: string;
  options: Record<string, string>;
  templateId: TemplateId;
};

export function DraftPreviewFrame({
  data,
  draftId,
  options,
  templateId,
}: DraftPreviewFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [availableWidth, setAvailableWidth] = useState(0);
  const [previewHeight, setPreviewHeight] = useState(720);
  const frameWidth = device === "desktop" ? 1280 : 390;
  const scale = Math.min(1, availableWidth / frameWidth || 1);

  const sendUpdate = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: "draft-preview-update", data, options, templateId },
      window.location.origin,
    );
  }, [data, options, templateId]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) {
      return;
    }

    const resizeObserver = new ResizeObserver(() => {
      setAvailableWidth(panel.clientWidth);
    });
    resizeObserver.observe(panel);

    function updateHeight() {
      setPreviewHeight(Math.max(560, window.innerHeight - 184));
    }
    updateHeight();
    window.addEventListener("resize", updateHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(sendUpdate);
    return () => window.cancelAnimationFrame(frame);
  }, [sendUpdate]);

  useEffect(() => {
    function handleMessage(event: MessageEvent<unknown>) {
      if (
        event.origin !== window.location.origin ||
        event.source !== iframeRef.current?.contentWindow ||
        !isDraftPreviewReady(event.data)
      ) {
        return;
      }

      sendUpdate();
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [sendUpdate]);

  return (
    <section
      aria-label="Portfolio preview"
      className="flex min-h-[560px] flex-1 flex-col"
    >
      <header className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-3">
        <p className="text-sm font-medium text-ink">Preview</p>
        <div aria-label="Preview device" className="flex gap-1">
          <Button
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
            size="sm"
            type="button"
            variant={device === "desktop" ? "secondary" : "ghost"}
          >
            Desktop
          </Button>
          <Button
            aria-pressed={device === "mobile"}
            onClick={() => setDevice("mobile")}
            size="sm"
            type="button"
            variant={device === "mobile" ? "secondary" : "ghost"}
          >
            Mobile
          </Button>
        </div>
      </header>
      <div
        className="flex flex-1 items-start justify-center overflow-hidden bg-canvas p-3 sm:p-5"
        ref={panelRef}
      >
        <div
          className="shrink-0"
          style={{
            height: previewHeight * scale,
            width: frameWidth * scale,
          }}
        >
          <iframe
            className={`origin-top-left bg-white shadow-lg ${
              device === "mobile"
                ? "rounded-[2rem] border-8 border-ink"
                : "border-0"
            }`}
            height={previewHeight}
            onLoad={sendUpdate}
            ref={iframeRef}
            src={`/preview/${draftId}`}
            title="Live portfolio preview"
            style={{
              height: previewHeight,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              width: frameWidth,
            }}
            width={frameWidth}
          />
        </div>
      </div>
    </section>
  );
}
