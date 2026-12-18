import { describe, expect, it } from "vitest";
import {
  getContrastRatio,
  getInitials,
  getProjectPattern,
  mixHexColors,
} from "./helpers";
import { paperAccentChoices } from "./paper/paper-options";

describe("template helpers", () => {
  it("creates initials from the first two name parts", () => {
    expect(getInitials("  ada  lovelace byron ")).toBe("AL");
    expect(getInitials("ليلى")).toBe("ل");
    expect(getInitials("   ")).toBe("?");
  });

  it("creates stable patterns from a project title and accent", () => {
    expect(getProjectPattern("Field Notes", "#C2410C")).toBe(
      getProjectPattern("Field Notes", "#C2410C"),
    );
    expect(getProjectPattern("Field Notes", "#C2410C")).not.toBe(
      getProjectPattern("Civic Map", "#C2410C"),
    );
  });

  it("meets AA contrast for Paper accents on the page and availability pill", () => {
    const paperBackground = "#FBF9F4";

    for (const accent of paperAccentChoices) {
      const accentBackground = mixHexColors(
        accent.value,
        "#FFFFFF",
        0.03,
      );

      expect(
        getContrastRatio(accent.value, paperBackground),
        `${accent.label} on the Paper background`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        getContrastRatio(accent.value, accentBackground),
        `${accent.label} on the availability pill`,
      ).toBeGreaterThanOrEqual(4.5);
    }

    expect(getContrastRatio("#6B655C", paperBackground)).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it("rejects malformed colors and invalid mix weights", () => {
    expect(() => getContrastRatio("red", "#FFFFFF")).toThrow(
      "Expected a six-digit hex color",
    );
    expect(() => mixHexColors("#FFFFFF", "#000000", 1.1)).toThrow(
      "Foreground weight must be between 0 and 1.",
    );
  });
});
