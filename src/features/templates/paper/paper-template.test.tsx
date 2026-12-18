import { renderToStaticMarkup } from "react-dom/server";
import type { ImgHTMLAttributes } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { arabicData, fullData, minimalData } from "../fixtures";
import { paperAccentChoices } from "./paper-options";
import { PaperTemplate } from "./paper-template";
import { TemplateCard } from "../components/template-card";
import { templates } from "../registry";

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "font-inter" }),
  JetBrains_Mono: () => ({ variable: "font-jetbrains-mono" }),
  Newsreader: () => ({ variable: "font-newsreader" }),
}));

vi.mock("next/image", () => ({
  default: (props: ImgHTMLAttributes<HTMLImageElement>) => (
    <span
      data-image-alt={props.alt}
      data-image-sizes={props.sizes}
      data-image-src={props.src}
    />
  ),
}));

describe("Paper template", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders every fixture and accent without React warnings or console errors", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const consoleWarn = vi
      .spyOn(console, "warn")
      .mockImplementation(() => {});
    const fixtures = [fullData, minimalData, arabicData];

    try {
      for (const data of fixtures) {
        for (const accent of paperAccentChoices) {
          const markup = renderToStaticMarkup(
            <PaperTemplate data={data} options={{ accent: accent.id }} />,
          );

          expect(markup).toContain('data-template="paper"');
          expect(markup).toContain('dir="auto"');
        }
      }

      expect(consoleError).not.toHaveBeenCalled();
      expect(consoleWarn).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
      consoleWarn.mockRestore();
    }
  });

  it("hides empty optional sections and renders Arabic with automatic direction", () => {
    const minimalMarkup = renderToStaticMarkup(
      <PaperTemplate data={minimalData} options={{ accent: "vermilion" }} />,
    );
    const arabicMarkup = renderToStaticMarkup(
      <PaperTemplate data={arabicData} options={{ accent: "vermilion" }} />,
    );

    expect(minimalMarkup).not.toContain("About");
    expect(minimalMarkup).not.toContain("Projects");
    expect(minimalMarkup).not.toContain("Get in touch");
    expect(arabicMarkup).toContain("ليلى منصور");
    expect(arabicMarkup).toContain('dir="auto"');
  });

  it("uses responsive optimized images and safe external links", () => {
    const markup = renderToStaticMarkup(
      <PaperTemplate data={fullData} options={{ accent: "forest" }} />,
    );

    expect(markup).toContain('sizes="72px"');
    expect(markup).toContain(
      'sizes="(max-width: 640px) calc(100vw - 48px), 584px"',
    );
    expect(markup).toContain('rel="noopener noreferrer" target="_blank"');
    expect(fullData.projects[1]?.description).toHaveLength(500);
  });

  it("renders a non-interactive, lazy-loaded sample preview in the gallery card", () => {
    const template = templates[0];
    if (!template) {
      throw new Error("Paper template is not registered.");
    }

    const markup = renderToStaticMarkup(
      <TemplateCard template={template} />,
    );

    expect(markup).toContain('src="/preview/sample/paper"');
    expect(markup).toContain('loading="lazy"');
    expect(markup).toContain("inert");
    expect(markup).toContain('title="Paper portfolio preview"');
  });
});
