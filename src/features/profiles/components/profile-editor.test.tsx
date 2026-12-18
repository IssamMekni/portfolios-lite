import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { success } from "@/lib/result";
import { generalInfoDraftSchema } from "../profiles.schema";
import type { GeneralInfoSaveState } from "../profiles.types";
import { ProfileEditor } from "./profile-editor";

describe("ProfileEditor", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not mark newer edits saved when an older autosave completes", async () => {
    vi.useFakeTimers();
    const resolveSave = new Map<
      number,
      (state: GeneralInfoSaveState) => void
    >();
    const saveAction = vi.fn(
      (_state: GeneralInfoSaveState, value: unknown) => {
        if (
          typeof value !== "object" ||
          value === null ||
          !("revision" in value) ||
          typeof value.revision !== "number"
        ) {
          throw new Error("Autosave request did not include a revision");
        }
        const revision = value.revision;

        return new Promise<GeneralInfoSaveState>((resolve) => {
          resolveSave.set(revision, resolve);
        });
      },
    );

    render(
      <ProfileEditor
        initialGeneral={generalInfoDraftSchema.parse({})}
        saveAction={saveAction}
      />,
    );

    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Ada" },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(800);
    });
    expect(saveAction).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText("Headline"), {
      target: { value: "Developer" },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(800);
    });

    const resolveFirstSave = resolveSave.get(1);
    expect(resolveFirstSave).toBeDefined();
    await act(async () => {
      resolveFirstSave?.({ revision: 1, result: success(undefined) });
      await Promise.resolve();
    });

    expect(screen.getByRole("status").textContent).not.toContain("Saved");
    expect(saveAction).toHaveBeenCalledTimes(2);

    const resolveLatestSave = resolveSave.get(2);
    expect(resolveLatestSave).toBeDefined();
    await act(async () => {
      resolveLatestSave?.({ revision: 2, result: success(undefined) });
      await Promise.resolve();
    });

    expect(screen.getByRole("status").textContent).toContain("Saved");
  });
});
