import { afterEach, describe, expect, it, vi } from "vitest";
import {
  areTemplateOptionsValid,
  getDefaultTemplateOptions,
  getTemplate,
  normalizeTemplateOptions,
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

  it("normalizes unknown stored templates and invalid option choices", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const template = getTemplate("unknown");

    expect(template.id).toBe("paper");
    expect(normalizeTemplateOptions(template, { accent: "violet" })).toEqual({
      accent: "vermilion",
    });
  });

  it("accepts only registered choices with the exact option keys", () => {
    const paper = getTemplate("paper");

    expect(areTemplateOptionsValid(paper, { accent: "forest" })).toBe(true);
    expect(areTemplateOptionsValid(paper, { accent: "violet" })).toBe(false);
    expect(
      areTemplateOptionsValid(paper, {
        accent: "forest",
        unknown: "choice",
      }),
    ).toBe(false);
  });
});
