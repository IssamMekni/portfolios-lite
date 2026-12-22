import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { consoleOptions } from "@/features/templates/console/console-options";
import { paperOptions } from "@/features/templates/paper/paper-options";
import { getPublicPortfolio } from "@/features/publishing/public-publishing.service";

export const alt = "Developer portfolio preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const portfolio = await getPublicPortfolio(username);
  if (!portfolio) notFound();

  const isConsole = portfolio.templateId === "console";
  const templateOptions = isConsole ? consoleOptions : paperOptions;
  const templateName = isConsole ? "Console" : "Paper";
  const accentOption = templateOptions.find((option) => option.id === "accent");
  const accent =
    accentOption?.choices.find(
      (choice) => choice.id === portfolio.payload.options.accent,
    ) ?? accentOption?.choices[0];

  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "flex-start",
          background: isConsole ? "#0B0D10" : "#FBF9F4",
          color: isConsole ? "#E6EDF3" : "#1C1917",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "space-between",
          padding: 76,
          width: "100%",
        }}
      >
        <div
          style={{
            color: accent?.value ?? (isConsole ? "#3DDC97" : "#C2410C"),
            display: "flex",
            fontSize: 24,
            letterSpacing: 5,
            textTransform: "uppercase",
          }}
        >
          Portfolios · {templateName}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              fontSize: 68,
              fontWeight: 700,
              letterSpacing: -2,
              lineHeight: 1.1,
            }}
          >
            {portfolio.payload.general.name}
          </div>
          <div
            style={{
              color: isConsole ? "#8B98A5" : "#6B655C",
              display: "flex",
              fontSize: 32,
            }}
          >
            {portfolio.payload.general.headline}
          </div>
        </div>
        <div style={{ color: accent?.value, display: "flex", fontSize: 24 }}>
          /{portfolio.username}
        </div>
      </div>
    ),
    size,
  );
}
