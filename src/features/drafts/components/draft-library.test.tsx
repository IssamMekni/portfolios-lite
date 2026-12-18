import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { success } from "@/lib/result";
import type { Draft } from "../drafts.schema";
import { DraftLibrary } from "./draft-library";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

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

vi.mock("@/features/templates/registry", () => ({
  templates: [
    { id: "paper", name: "Paper", tagline: "An editorial portfolio." },
    { id: "console", name: "Console", tagline: "A focused portfolio." },
  ],
}));

const draft: Draft = {
  id: "22222222-2222-4222-8222-222222222222",
  userId: "11111111-1111-4111-8111-111111111111",
  name: "Work portfolio",
  templateId: "paper",
  templateOptions: { accent: "terracotta" },
  general: {
    name: "Ada Lovelace",
    headline: "Engineer",
    about: "",
    location: "",
    contactEmail: "",
    links: [],
    avatarPath: null,
    availability: { open: false, text: "" },
  },
  createdAt: "2026-12-18T00:00:00.000Z",
  updatedAt: "2026-12-18T00:00:00.000Z",
};

describe("DraftLibrary", () => {
  it("collects a template and name before opening the editor", async () => {
    const createAction = vi.fn(async () => success(draft));

    render(
      <DraftLibrary
        createAction={createAction}
        deleteAction={vi.fn(async () => success(undefined))}
        duplicateAction={vi.fn(async () => success(draft))}
        initialDrafts={[]}
        renameAction={vi.fn(async () => success(draft))}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Create your first portfolio" }),
    );
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Continue" })
        .disabled,
    ).toBe(true);

    fireEvent.click(screen.getByRole("radio", { name: /Paper/ }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.change(screen.getByLabelText("Portfolio name"), {
      target: { value: "  Work portfolio  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create portfolio" }));

    await waitFor(() => {
      expect(createAction).toHaveBeenCalledWith({
        name: "Work portfolio",
        templateId: "paper",
      });
    });
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith(
        `/dashboard/portfolios/${draft.id}/edit`,
      );
    });
  });
});
