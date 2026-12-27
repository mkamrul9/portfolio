import { render, screen } from "@testing-library/react";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import { projectData } from "@/data/projects";

it("shows the requested experience and omits the removed roles", () => {
  render(<Experience />);
  expect(
    screen.getByRole("heading", { name: "Hoplon InfoSec" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Dec 2026 — Present")).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "Sugarclass" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Junior Software Engineer")).toBeInTheDocument();
  expect(screen.getByText("Aug 2026 — Nov 2026")).toBeInTheDocument();
  expect(screen.queryByText("Aug 2026 — Present")).not.toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "OWASP Foundation" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByText(/AlliedOne|Nerdbro|GenZSBD/),
  ).not.toBeInTheDocument();
});

it("keeps the requested three-dark, two-light balance for web project artwork", () => {
  const web = projectData.filter((project) => project.preview === "website");
  expect(web.filter((project) => project.artTheme === "dark")).toHaveLength(3);
  expect(web.filter((project) => project.artTheme === "light")).toHaveLength(2);
  expect(projectData.every((project) => project.lesson.length > 0)).toBe(true);
});

it("keeps phone links out of the footer", () => {
  const { container } = render(<Footer />);
  expect(container.querySelector('a[href^="tel:"]')).toBeNull();
  expect(container.textContent).not.toContain("1736");
});
