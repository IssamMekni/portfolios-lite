import type { ReactNode } from "react";
import { AppNavigation } from "./app-navigation";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <AppNavigation />
        <div className="min-w-0 flex-1 pb-20 lg:pb-0">{children}</div>
      </div>
    </div>
  );
}
