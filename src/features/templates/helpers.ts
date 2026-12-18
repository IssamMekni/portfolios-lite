function parseHexColor(value: string): [number, number, number] {
  if (!/^#[\da-f]{6}$/i.test(value)) {
    throw new Error(`Expected a six-digit hex color, received "${value}".`);
  }

  return [
    Number.parseInt(value.slice(1, 3), 16),
    Number.parseInt(value.slice(3, 5), 16),
    Number.parseInt(value.slice(5, 7), 16),
  ];
}

function relativeLuminance(color: [number, number, number]) {
  const linearize = (channel: number) => {
    const value = channel / 255;
    return value <= 0.04045
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  };

  return (
    0.2126 * linearize(color[0]) +
    0.7152 * linearize(color[1]) +
    0.0722 * linearize(color[2])
  );
}

export function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);

  return (
    words
      .slice(0, 2)
      .map((word) => Array.from(word)[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

export function getProjectPattern(title: string, accent: string) {
  parseHexColor(accent);

  let hash = 0;
  for (const character of title) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }

  const angle = hash % 180;
  const spacing = 12 + (hash % 9);

  return `linear-gradient(${angle}deg, color-mix(in srgb, ${accent} 12%, transparent), transparent 68%), repeating-linear-gradient(${angle}deg, transparent 0 ${spacing}px, color-mix(in srgb, ${accent} 18%, transparent) ${spacing}px ${spacing + 1}px)`;
}

export function mixHexColors(
  foreground: string,
  background: string,
  foregroundWeight: number,
) {
  if (
    !Number.isFinite(foregroundWeight) ||
    foregroundWeight < 0 ||
    foregroundWeight > 1
  ) {
    throw new RangeError("Foreground weight must be between 0 and 1.");
  }

  const foregroundRgb = parseHexColor(foreground);
  const backgroundRgb = parseHexColor(background);
  const channels = foregroundRgb.map((channel, index) =>
    Math.round(
      channel * foregroundWeight +
        (backgroundRgb[index] ?? 0) * (1 - foregroundWeight),
    ),
  );

  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

export function getContrastRatio(foreground: string, background: string) {
  const foregroundLuminance = relativeLuminance(parseHexColor(foreground));
  const backgroundLuminance = relativeLuminance(parseHexColor(background));
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}
