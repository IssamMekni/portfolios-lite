"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PublishReadiness, PublishingStatus } from "../publishing.schema";
import type { ActionResult } from "@/lib/result";
import type { PublishedPortfolio } from "../publishing.schema";

type Props = {
  draftId: string;
  draftName: string;
  siteUrl: string;
  initialReadiness: PublishReadiness;
  initialStatus: PublishingStatus;
  getReadiness: (value: unknown) => Promise<ActionResult<PublishReadiness>>;
  getStatus: (value: unknown) => Promise<ActionResult<PublishingStatus>>;
  publish: (value: unknown) => Promise<ActionResult<PublishedPortfolio>>;
  unpublish: () => Promise<ActionResult<{ username: string | null; removed: boolean }>>;
};

export function PublishControls({
  draftId,
  draftName,
  siteUrl,
  initialReadiness,
  initialStatus,
  getReadiness,
  getStatus,
  publish,
  unpublish,
}: Props) {
  const [status, setStatus] = useState(initialStatus);
  const [readiness, setReadiness] = useState(initialReadiness);
  const [open, setOpen] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const [pending, startTransition] = useTransition();
  const isLive = status.status === "live" || status.status === "live-with-changes";
  const liveUrl = `${siteUrl.replace(/\/$/, "")}/${status.status === "another-live" ? status.username : isLive ? status.username : ""}`;

  useEffect(() => {
    if (published && open) successHeadingRef.current?.focus();
  }, [open, published]);

  function openPublish() {
    setError(null);
    startTransition(async () => {
      const result = await getReadiness({ draftId });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setReadiness(result.data);
      const statusResult = await getStatus({ draftId });
      if (statusResult.ok) setStatus(statusResult.data);
      setPublished(false);
      setOpen(true);
    });
  }

  function publishNow() {
    setError(null);
    startTransition(async () => {
      const result = await publish({ draftId });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setStatus({ status: "live", publishedAt: new Date().toISOString(), username: result.data.username });
      setNotice(`Your portfolio is live at ${siteUrl}/${result.data.username}.`);
      setPublished(true);
    });
  }

  function unpublishNow() {
    setError(null);
    startTransition(async () => {
      const result = await unpublish();
      if (!result.ok) {
        setError(result.error?.message ?? "Could not unpublish this portfolio.");
        return;
      }
      setStatus({ status: "not-published" });
      setConfirmUnpublish(false);
      setNotice("Portfolio unpublished.");
    });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(liveUrl);
      setNotice("Portfolio link copied.");
    } catch {
      setError("Could not copy the link. Select and copy it from the public page URL.");
    }
  }

  return (
    <div className="relative flex items-center gap-2">
      {status.status === "live" || status.status === "live-with-changes" ? (
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.status === "live" ? "bg-live-soft text-live" : "bg-warn-soft text-warn"}`}>
          {status.status === "live" ? "Live · Up to date" : "Live · Changes"}
        </span>
      ) : status.status === "another-live" ? (
        <span className="rounded-full bg-live-soft px-2.5 py-1 text-xs font-medium text-live">Another portfolio is live</span>
      ) : null}
      {isLive ? (
        <Button onClick={copyLink} size="sm" type="button" variant="outline">Copy link</Button>
      ) : null}
      {isLive ? (
        <a className="inline-flex min-h-9 items-center rounded-lg border border-line px-3 text-sm hover:bg-canvas" href={liveUrl} rel="noopener noreferrer" target="_blank">Open ↗</a>
      ) : null}
      <Button disabled={pending || (status.status === "live" && !readiness.canPublish)} onClick={openPublish} size="sm" type="button">
        {pending ? "Working…" : isLive ? "Update live site" : "Publish…"}
      </Button>
      {isLive ? <Button disabled={pending} onClick={() => setConfirmUnpublish(true)} size="sm" type="button" variant="outline">Unpublish</Button> : null}
      {notice ? <span aria-live="polite" className="sr-only" role="status">{notice}</span> : null}
      {error ? <span className="sr-only" role="alert">{error}</span> : null}

      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle ref={published ? successHeadingRef : undefined} tabIndex={published ? -1 : undefined}>
              {published ? "Your portfolio is live" : `Publish ${draftName}`}
            </DialogTitle>
            <DialogDescription>{published ? "Your public page is ready to share." : "Review what will be visible at your public portfolio link."}</DialogDescription>
          </DialogHeader>
          {published ? (
            <>
              <p className="break-all rounded-lg bg-canvas p-3 font-mono text-sm">{liveUrl}</p>
              <DialogFooter>
                <Button onClick={copyLink} type="button" variant="outline">Copy link</Button>
                <a className="inline-flex min-h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white" href={liveUrl} rel="noopener noreferrer" target="_blank">Open page ↗</a>
                <Button onClick={() => setOpen(false)} type="button">Close</Button>
              </DialogFooter>
            </>
          ) : <>
          <p className="break-all rounded-lg bg-canvas p-3 font-mono text-sm">{siteUrl}/{status.status === "another-live" ? status.username : isLive ? status.username : "your-username"}</p>
          {status.status === "another-live" ? <p className="rounded-lg bg-warn-soft p-3 text-sm text-warn">This replaces the other portfolio that is live now.</p> : null}
          <ul aria-label="Publishing checklist" className="space-y-2 text-sm">
            {readiness.blockers.map((item) => (
              <li className="text-danger" key={`${item.field}-${item.message}`}>
                <button
                  className="text-left underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  onClick={() => {
                    setOpen(false);
                    const fieldId = item.field === "general.name" ? "draft-general-name"
                      : item.field === "general.headline" ? "draft-general-headline"
                      : item.field.startsWith("general.links") ? "draft-link-url-0"
                      : null;
                    if (fieldId) window.setTimeout(() => document.getElementById(fieldId)?.focus(), 100);
                    else if (item.field.startsWith("projects")) window.setTimeout(() => document.querySelector<HTMLButtonElement>('button[aria-pressed][type="button"]')?.click(), 100);
                  }}
                  type="button"
                >
                  ✕ {item.message} · Fix
                </button>
              </li>
            ))}
            {readiness.warnings.map((item) => <li className="text-warn" key={item}>! {item}</li>)}
            {readiness.blockers.length === 0 ? <li className="text-live">✓ Required details are ready</li> : null}
          </ul>
          {error ? <p className="text-sm text-danger" role="alert">{error}</p> : null}
          <DialogFooter>
            <Button disabled={pending} onClick={() => setOpen(false)} type="button" variant="outline">Cancel</Button>
            <Button disabled={pending || !readiness.canPublish} onClick={publishNow} type="button">{pending ? "Publishing…" : isLive ? "Update live site" : "Publish"}</Button>
          </DialogFooter>
          </>}
        </DialogContent>
      </Dialog>
      <Dialog onOpenChange={setConfirmUnpublish} open={confirmUnpublish}>
        <DialogContent>
          <DialogHeader><DialogTitle>Unpublish {draftName}?</DialogTitle><DialogDescription>Your public link will stop working until you publish a portfolio again.</DialogDescription></DialogHeader>
          {error ? <p className="text-sm text-danger" role="alert">{error}</p> : null}
          <DialogFooter><Button disabled={pending} onClick={() => setConfirmUnpublish(false)} type="button" variant="outline">Keep it live</Button><Button disabled={pending} onClick={unpublishNow} type="button" variant="destructive">{pending ? "Unpublishing…" : "Unpublish"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
