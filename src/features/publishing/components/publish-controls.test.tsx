import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { success } from "@/lib/result";
import type { ActionResult } from "@/lib/result";
import type {
  PublishedPortfolio,
  PublishReadiness,
  PublishingStatus,
} from "../publishing.schema";
import { PublishControls } from "./publish-controls";

const ready: PublishReadiness = { canPublish: true, blockers: [], warnings: [] };
const status: PublishingStatus = { status: "not-published" };

afterEach(cleanup);

type PublishAction = (value: unknown) => Promise<ActionResult<PublishedPortfolio>>;

function renderControls(overrides: Partial<{
  readiness: PublishReadiness;
  status: PublishingStatus;
  publish: PublishAction;
}> = {}) {
  const publish: PublishAction = overrides.publish ?? (async () => success({
      userId: "11111111-1111-4111-8111-111111111111",
      username: "ada-lovelace",
      draftId: "22222222-2222-4222-8222-222222222222",
      templateId: "paper",
      payload: {
        general: {
          name: "Ada Lovelace",
          headline: "Engineer",
          about: "",
          location: "",
          contactEmail: "",
          links: [],
          avatarUrl: null,
          availability: { open: false, text: "" },
        },
        options: {},
        projects: [],
      },
      contentHash: "a".repeat(64),
      publishedAt: "2026-12-22T00:00:00.000Z",
    } satisfies PublishedPortfolio));

  return render(
    <PublishControls
      draftId="22222222-2222-4222-8222-222222222222"
      draftName="Work portfolio"
      getReadiness={vi.fn(async () => success(overrides.readiness ?? ready))}
      getStatus={vi.fn(async () => success(overrides.status ?? status))}
      initialReadiness={overrides.readiness ?? ready}
      initialStatus={overrides.status ?? status}
      publish={publish}
      siteUrl="https://portfolios.example"
      unpublish={vi.fn(async () => success({ username: null, removed: false }))}
    />,
  );
}

describe("PublishControls", () => {
  it("keeps publishing blocked and links a blocker to its editor field", async () => {
    renderControls({
      readiness: {
        canPublish: false,
        blockers: [{ field: "general.name", message: "Enter your name." }],
        warnings: [],
      },
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Publish…" })[0]!);
    const fixButton = await screen.findByRole("button", {
      name: /enter your name.*fix/i,
    });
    await waitFor(() => {
      const publishButton = screen
        .getAllByRole("button")
        .find((button) => button.textContent === "Publish");
      expect(publishButton?.hasAttribute("disabled")).toBe(true);
    });

    fireEvent.click(fixButton);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("shows the success view after publishing", async () => {
    renderControls();
    fireEvent.click(screen.getByRole("button", { name: "Publish…" }));
    await waitFor(() => {
      expect(
        screen.getAllByRole("button").some((button) => button.textContent === "Publish"),
      ).toBe(true);
    });
    fireEvent.click(
      screen.getAllByRole("button").find((button) => button.textContent === "Publish")!,
    );

    expect(await screen.findByRole("heading", { name: "Your portfolio is live" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open page ↗" }).getAttribute("href")).toBe(
      "https://portfolios.example/ada-lovelace",
    );
  });

  it("shows the unpublished changes state for the current live portfolio", () => {
    renderControls({
      status: {
        status: "live-with-changes",
        username: "ada-lovelace",
        publishedAt: "2026-12-22T00:00:00.000Z",
      },
    });

    expect(screen.getByText("Live · Changes")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Update live site" })).toBeTruthy();
  });
});
