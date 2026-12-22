import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { failure, success } from "@/lib/result";
import type { Project } from "../projects.schema";
import type { SaveProjectResult } from "../projects.types";
import { ProjectForm } from "./project-form";

vi.mock("next/image", () => ({
  default: () => null,
}));

vi.mock("../project-images.service", () => ({
  getProjectImageUrl: vi.fn(),
  removeProjectImage: vi.fn(),
  uploadProjectImage: vi.fn(),
  validateProjectImageFile: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe("ProjectForm", () => {
  it("keeps the field area scrollable and the action row visible", () => {
    const { container } = render(
      <ProjectForm
        initialProject={null}
        onCancel={vi.fn()}
        onSaved={vi.fn()}
        saveAction={vi.fn(async () => failure("UNKNOWN", "Not used"))}
        userId="11111111-1111-4111-8111-111111111111"
      />,
    );

    const form = container.querySelector("form");
    const fields = form?.querySelector("fieldset > div");
    const actions = form?.lastElementChild;

    expect(form?.classList.contains("min-h-0")).toBe(true);
    expect(fields?.classList.contains("min-h-0")).toBe(true);
    expect(fields?.classList.contains("overflow-y-auto")).toBe(true);
    expect(actions?.classList.contains("shrink-0")).toBe(true);
  });

  it("validates URLs before calling the save action", () => {
    const saveAction = vi.fn<(_: unknown) => Promise<SaveProjectResult>>();
    const onCancel = vi.fn();
    const onSaved = vi.fn<(project: Project, warning: boolean) => void>();

    render(
      <ProjectForm
        initialProject={null}
        onCancel={onCancel}
        onSaved={onSaved}
        saveAction={saveAction}
        userId="11111111-1111-4111-8111-111111111111"
      />,
    );

    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Portfolio" },
    });
    fireEvent.change(screen.getByLabelText("Live URL"), {
      target: { value: "javascript:alert(1)" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create project" }));

    expect(screen.getByText("Use a valid HTTP or HTTPS URL.").textContent).toBe(
      "Use a valid HTTP or HTTPS URL.",
    );
    expect(saveAction).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("autosaves changes to an attached shared project", async () => {
    vi.useFakeTimers();
    const project: Project = {
      id: "22222222-2222-4222-8222-222222222222",
      userId: "11111111-1111-4111-8111-111111111111",
      title: "Original title",
      description: "",
      liveUrl: "",
      repoUrl: "",
      imagePath: null,
      imageUrl: null,
      usageCount: 2,
      tags: [],
      position: 0,
      createdAt: "2026-12-18T00:00:00.000Z",
      updatedAt: "2026-12-18T00:00:00.000Z",
    };
    const savedProject = { ...project, title: "Updated title" };
    const saveAction = vi.fn(async () =>
      success({ project: savedProject, imageCleanupWarning: false }),
    );

    render(
      <ProjectForm
        autoSave
        initialProject={project}
        onCancel={vi.fn()}
        onSaved={vi.fn()}
        saveAction={saveAction}
        userId={project.userId}
      />,
    );

    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Updated title" },
    });
    expect(screen.getByText("Unsaved changes")).toBeTruthy();
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    await act(async () => {
      vi.advanceTimersByTime(700);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(saveAction).toHaveBeenCalledWith({
      title: "Updated title",
      description: "",
      liveUrl: "",
      repoUrl: "",
      imagePath: null,
      tags: [],
      id: project.id,
    });
    expect(screen.getByText("All changes saved")).toBeTruthy();
  });
});
