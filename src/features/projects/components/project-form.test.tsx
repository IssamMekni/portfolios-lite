import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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

describe("ProjectForm", () => {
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
});
