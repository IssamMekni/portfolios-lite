import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { failure, success } from "@/lib/result";
import { generalInfoDraftSchema } from "@/features/profiles/profiles.schema";
import type { Project } from "@/features/projects/projects.schema";
import type { Draft } from "../drafts.schema";
import { DraftEditor } from "./draft-editor";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "font-inter" }),
  JetBrains_Mono: () => ({ variable: "font-jetbrains-mono" }),
  Newsreader: () => ({ variable: "font-newsreader" }),
}));

vi.mock("./draft-preview-frame", () => ({
  DraftPreviewFrame: () => <div aria-label="Portfolio preview" />,
}));

const draft: Draft = {
  id: "22222222-2222-4222-8222-222222222222",
  userId: "11111111-1111-4111-8111-111111111111",
  name: "Work portfolio",
  templateId: "paper",
  templateOptions: { accent: "vermilion" },
  general: generalInfoDraftSchema.parse({ name: "Ada", headline: "Engineer" }),
  createdAt: "2026-12-18T00:00:00.000Z",
  updatedAt: "2026-12-18T00:00:00.000Z",
};

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe("DraftEditor", () => {
  it("autosaves the latest general info after the 800 ms debounce", async () => {
    vi.useFakeTimers();
    const saveAction = vi
      .fn()
      .mockResolvedValueOnce(success({ updatedAt: "2026-12-18T00:00:01.000Z" }))
      .mockResolvedValueOnce(
        failure("VALIDATION", "Check the highlighted fields and try again.", {
          name: "Name must be 60 characters or fewer.",
        }),
      )
      .mockResolvedValueOnce(
        success({ updatedAt: "2026-12-18T00:00:02.000Z" }),
      );

    render(
      <DraftEditor
        attachProjectAction={vi.fn(async () => success([] as Project[]))}
        avatarUrl={null}
        copyAction={vi.fn(async () =>
          success({
            updatedAt: "2026-12-18T00:00:01.000Z",
            general: draft.general,
          }),
        )}
        createProjectAction={vi.fn(async () =>
          failure("UNKNOWN", "Not used in this test"),
        )}
        detachProjectAction={vi.fn(async () => success([] as Project[]))}
        draft={draft}
        attachedProjects={[]}
        projectLibrary={[]}
        reorderProjectsAction={vi.fn(async () => success([] as Project[]))}
        renameAction={vi.fn(async () => success(draft))}
        saveProjectAction={vi.fn(async () =>
          failure("UNKNOWN", "Not used in this test"),
        )}
        saveTemplateAction={vi.fn(async () =>
          failure("UNKNOWN", "Not used in this test"),
        )}
        saveAction={saveAction}
        publishReadiness={{ canPublish: true, blockers: [], warnings: [] }}
        publishingStatus={{ status: "not-published" }}
        getPublishReadinessAction={vi.fn(async () => success({ canPublish: true, blockers: [], warnings: [] }))}
        getPublishingStatusAction={vi.fn(async () => success({ status: "not-published" as const }))}
        publishDraftAction={vi.fn(async () => failure("UNKNOWN", "Not used in this test"))}
        unpublishAction={vi.fn(async () => success({ username: null, removed: false }))}
        siteUrl="https://portfolios.example"
      />,
    );

    fireEvent.change(screen.getByLabelText("Name", { exact: true }), {
      target: { value: "Ada Lovelace" },
    });
    expect(screen.getByText("Unsaved changes")).toBeTruthy();

    await act(async () => {
      vi.advanceTimersByTime(799);
    });
    expect(saveAction).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1);
      await Promise.resolve();
    });

    expect(saveAction).toHaveBeenCalledWith({
      id: draft.id,
      expectedUpdatedAt: draft.updatedAt,
      general: { ...draft.general, name: "Ada Lovelace" },
    });
    expect(screen.getByText("Saved", { exact: true })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Name", { exact: true }), {
      target: { value: "Ada Byron" },
    });
    await act(async () => {
      vi.advanceTimersByTime(800);
      await Promise.resolve();
    });

    expect(saveAction).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Check the highlighted fields and try again.")).toBeTruthy();
    expect(screen.getByText("Name must be 60 characters or fewer.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Name", { exact: true }), {
      target: { value: "Ada" },
    });
    await act(async () => {
      vi.advanceTimersByTime(800);
      await Promise.resolve();
    });

    expect(saveAction).toHaveBeenCalledTimes(3);
    expect(saveAction).toHaveBeenLastCalledWith({
      id: draft.id,
      expectedUpdatedAt: "2026-12-18T00:00:01.000Z",
      general: { ...draft.general, name: "Ada" },
    });
    expect(screen.getByText("Saved", { exact: true })).toBeTruthy();
  });
});
