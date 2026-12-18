import { renderToStaticMarkup } from "react-dom/server";
import type { ImgHTMLAttributes } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { arabicData, fullData, minimalData } from "../fixtures";
import { getContrastRatio, mixHexColors } from "../helpers";
import { consoleAccentChoices } from "./console-options";
import { ConsoleTemplate } from "./console-template";

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "font-inter" }),
  JetBrains_Mono: () => ({ variable: "font-jetbrains-mono" }),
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

describe("Console template", () => {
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

    try {
      for (const data of [fullData, minimalData, arabicData]) {
        for (const accent of consoleAccentChoices) {
          const markup = renderToStaticMarkup(
            <ConsoleTemplate data={data} options={{ accent: accent.id }} />,
          );

          expect(markup).toContain('data-template="console"');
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

  it("hides empty sections and keeps Arabic content direction-aware", () => {
    const minimalMarkup = renderToStaticMarkup(
      <ConsoleTemplate data={minimalData} options={{ accent: "mint" }} />,
    );
    const arabicMarkup = renderToStaticMarkup(
      <ConsoleTemplate data={arabicData} options={{ accent: "mint" }} />,
    );

    expect(minimalMarkup).not.toContain("// about");
    expect(minimalMarkup).not.toContain("// projects");
    expect(minimalMarkup).not.toContain("Email me");
    expect(arabicMarkup).toContain("ليلى منصور");
    expect(arabicMarkup).toContain('dir="auto"');
  });

  it("uses optimized project images and safe external links", () => {
    const markup = renderToStaticMarkup(
      <ConsoleTemplate data={fullData} options={{ accent: "sky" }} />,
    );

    expect(markup).toContain('sizes="96px"');
    expect(markup).toContain(
      'sizes="(max-width: 699px) calc(100vw - 40px), (max-width: 1023px) calc(50vw - 32px), 360px"',
    );
    expect(markup).toContain('rel="noopener noreferrer" target="_blank"');
  });

  it("keeps all text and accent treatments at WCAG AA contrast", () => {
    for (const accent of consoleAccentChoices) {
      const softAccent = mixHexColors(accent.value, "#11151A", 0.12);

      expect(getContrastRatio("#E6EDF3", "#11151A")).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(getContrastRatio("#8B98A5", "#11151A")).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(getContrastRatio(accent.value, "#0B0D10")).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(getContrastRatio(accent.value, "#11151A")).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(getContrastRatio(accent.value, softAccent)).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });
});
