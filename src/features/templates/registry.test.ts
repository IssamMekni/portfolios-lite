import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getDefaultTemplateOptions,
  getTemplate,
  templates,
} from "./registry";

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "font-inter" }),
  JetBrains_Mono: () => ({ variable: "font-jetbrains-mono" }),
  Newsreader: () => ({ variable: "font-newsreader" }),
}));

describe("template registry", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the Paper template with its default options", () => {
    const template = getTemplate("paper");

    expect(template.name).toBe("Paper");
    expect(getDefaultTemplateOptions(template)).toEqual({
      accent: "vermilion",
    });
  });

  it("returns the Console template with its default options", () => {
    const template = getTemplate("console");

    expect(template.name).toBe("Console");
    expect(getDefaultTemplateOptions(template)).toEqual({ accent: "mint" });
  });

  it("warns and falls back to the first template for unknown ids", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fallback = templates[0];

    expect(getTemplate("unknown")).toBe(fallback);
    expect(warn).toHaveBeenCalledOnce();
  });
});
