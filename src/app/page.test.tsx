import type { ImgHTMLAttributes } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Home from "./page";

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "font-inter" }),
  JetBrains_Mono: () => ({ variable: "font-jetbrains-mono" }),
  Newsreader: () => ({ variable: "font-newsreader" }),
}));

vi.mock("next/image", () => ({
  default: (props: ImgHTMLAttributes<HTMLImageElement>) => (
    <span data-image-alt={props.alt} data-image-src={props.src} />
  ),
}));

describe("Home", () => {
  it("shows the landing page actions and both real template previews", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", {
        name: "Your portfolio, live in five minutes.",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Log in" }).getAttribute("href"),
    ).toBe("/login");
    expect(
      screen
        .getAllByRole("link", { name: "Create your portfolio" })
        .every((link) => link.getAttribute("href") === "/signup"),
    ).toBe(true);
    expect(
      screen.getByRole("link", { name: "See an example" }).getAttribute("href"),
    ).toBe("#templates");
    expect(
      screen.getByTitle("Paper portfolio preview").getAttribute("src"),
    ).toBe("/preview/sample/paper");
    expect(
      screen.getByTitle("Console portfolio preview").getAttribute("src"),
    ).toBe("/preview/sample/console");
    expect(
      screen.getByRole("heading", { name: "Add your details" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Choose a template" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Publish your link" }),
    ).toBeTruthy();
  });
});
