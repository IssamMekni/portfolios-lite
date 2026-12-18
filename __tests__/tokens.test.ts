import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  path.resolve(process.cwd(), "src/app/globals.css"),
  "utf8",
);

const tokens = new Map(
  Array.from(css.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6});/gi), (match) => [
    match[1],
    match[2],
  ]),
);

function getToken(name: string) {
  const token = tokens.get(name);

  if (!token) {
    throw new Error(`Missing token --${name}`);
  }

  return token;
}

function luminance(hex: string) {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)
    ?.map((channel) => Number.parseInt(channel, 16) / 255);

  if (!channels || channels.length !== 3) {
    throw new Error(`Invalid hex color: ${hex}`);
  }

  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  const [red, green, blue] = linear;

  if (red === undefined || green === undefined || blue === undefined) {
    throw new Error(`Invalid hex color: ${hex}`);
  }

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground: string, background: string) {
  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

describe("platform color tokens", () => {
  it.each([
    ["ink", "canvas"],
    ["ink-muted", "surface"],
    ["ink-subtle", "surface"],
    ["accent", "surface"],
    ["live", "live-soft"],
    ["warn", "warn-soft"],
    ["danger", "surface"],
  ])("%s on %s meets WCAG AA contrast", (foregroundName, backgroundName) => {
    expect(
      contrast(getToken(foregroundName), getToken(backgroundName)),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
