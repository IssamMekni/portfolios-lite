import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { failure, success } from "@/lib/result";
import type { TemplateConfig } from "@/features/templates/types";
import type { DraftPreviewData } from "../preview-message.schema";
import type { DraftTemplateSaveResult } from "../drafts.types";
import { DraftTemplateTab } from "./draft-template-tab";

vi.mock("@/features/templates/registry", () => {
  const PaperPreview = ({ data }: { data: DraftPreviewData }) => (
    <span>{data.general.name}</span>
  );
  const ConsolePreview = ({ data }: { data: DraftPreviewData }) => (
    <span>{data.general.name}</span>
  );
  const templates: TemplateConfig[] = [
    {
      id: "paper",
      name: "Paper",
      tagline: "Editorial",
      options: [
        {
          id: "accent",
          label: "Accent colour",
          choices: [
            { id: "vermilion", label: "Vermilion", value: "#C2410C" },
            { id: "forest", label: "Forest", value: "#15803D" },
          ],
          defaultChoice: "vermilion",
        },
      ],
      Component: PaperPreview,
    },
    {
      id: "console",
      name: "Console",
      tagline: "Technical",
      options: [
        {
          id: "accent",
          label: "Accent colour",
          choices: [
            { id: "mint", label: "Mint", value: "#3DDC97" },
            { id: "amber", label: "Amber", value: "#FFB454" },
          ],
          defaultChoice: "mint",
        },
      ],
      Component: ConsolePreview,
    },
  ];

  return {
    templates,
    getDefaultTemplateOptions: (template: TemplateConfig) =>
      Object.fromEntries(
        template.options.map((option) => [option.id, option.defaultChoice]),
      ),
    normalizeTemplateOptions: (
      template: TemplateConfig,
      options: Record<string, string>,
    ) =>
      Object.fromEntries(
        template.options.map((option) => [
          option.id,
          option.choices.some((choice) => choice.id === options[option.id])
            ? options[option.id]
            : option.defaultChoice,
        ]),
      ),
  };
});

const data: DraftPreviewData = {
  general: {
    name: "Ada Lovelace",
    headline: "Engineer",
  },
  projects: [],
};

function renderTemplateTab(
  saveAction: (
    templateId: "paper" | "console",
    options: Record<string, string>,
  ) => Promise<DraftTemplateSaveResult>,
) {
  function Harness() {
    const [selection, setSelection] = useState<{
      templateId: "paper" | "console";
      options: Record<string, string>;
    }>({
      templateId: "paper",
      options: { accent: "vermilion" },
    });

    return (
      <DraftTemplateTab
        data={data}
        onPreviewChange={setSelection}
        onSaved={vi.fn()}
        options={selection.options}
        saveAction={saveAction}
        templateId={selection.templateId}
      />
    );
  }

  return render(<Harness />);
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("DraftTemplateTab", () => {
  it("uses the current portfolio data and persists template and option changes", async () => {
    const saveAction = vi.fn(async () => success({ updatedAt: "saved-at" }));
    renderTemplateTab(saveAction);

    expect(screen.getAllByText("Ada Lovelace")).toHaveLength(2);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Use Console" }));
    });

    expect(saveAction).toHaveBeenNthCalledWith(1, "console", {
      accent: "mint",
    });
    expect(
      screen
        .getByRole("button", { name: "Amber" })
        .getAttribute("aria-pressed"),
    ).toBe("false");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Amber" }));
    });
    expect(saveAction).toHaveBeenNthCalledWith(2, "console", {
      accent: "amber",
    });
  });

  it("reverts the preview selection and reports a failed save", async () => {
    const saveAction = vi.fn(async () =>
      failure("UNKNOWN", "Save unavailable"),
    );
    renderTemplateTab(saveAction);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Use Console" }));
    });

    expect(screen.getByRole("alert").textContent).toBe("Save unavailable");
    expect(
      screen
        .getByRole("button", { name: "Use Console" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      screen
        .getByRole("button", { name: "Selected" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });
});
