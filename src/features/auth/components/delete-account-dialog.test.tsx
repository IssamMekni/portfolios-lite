import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeleteAccountDialog } from "./delete-account-dialog";

afterEach(cleanup);

describe("DeleteAccountDialog", () => {
  it("requires the exact username before calling the deletion action", () => {
    const action = vi.fn(async () => ({
      ok: false as const,
      error: { message: "Not used" },
    }));

    render(<DeleteAccountDialog action={action} username="ada-lovelace" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete account…" }));

    const deleteButton = screen.getByRole("button", { name: "Delete account" });
    expect(deleteButton.hasAttribute("disabled")).toBe(true);
    fireEvent.change(screen.getByLabelText("Username"), {
      target: { value: "Ada-Lovelace" },
    });
    expect(deleteButton.hasAttribute("disabled")).toBe(true);
    fireEvent.change(screen.getByLabelText("Username"), {
      target: { value: "ada-lovelace" },
    });
    expect(deleteButton.hasAttribute("disabled")).toBe(false);

    fireEvent.click(deleteButton);
    expect(action).toHaveBeenCalledWith({ confirmation: "ada-lovelace" });
  });
});
