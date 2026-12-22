import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppNavigation } from "./app-navigation";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
}));

describe("AppNavigation", () => {
  it("collapses to named icon links and can expand again", () => {
    render(<AppNavigation />);

    const sidebar = screen.getByRole("complementary", {
      name: "Dashboard sidebar",
    });
    const collapseButton = within(sidebar).getByRole("button", {
      name: "Collapse sidebar",
    });

    fireEvent.click(collapseButton);

    expect(
      within(sidebar).getByRole("button", { name: "Expand sidebar" }),
    ).toBeTruthy();
    expect(within(sidebar).queryByText("Publishing status")).toBeNull();

    const projectsLink = within(sidebar).getByRole("link", {
      name: "Projects",
    });
    expect(projectsLink.getAttribute("title")).toBe("Projects");
    expect(projectsLink.querySelector("svg")).toBeTruthy();
    expect(
      projectsLink.querySelector("span")?.classList.contains("sr-only"),
    ).toBe(true);

    fireEvent.click(
      within(sidebar).getByRole("button", { name: "Expand sidebar" }),
    );

    expect(
      within(sidebar).getByRole("button", { name: "Collapse sidebar" }),
    ).toBeTruthy();
    expect(within(sidebar).getByText("Publishing status")).toBeTruthy();
  });
});
