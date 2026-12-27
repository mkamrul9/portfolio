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
  expect(screen.getAllByText("Software Engineer Intern")).toHaveLength(2);
  expect(screen.getByText("Aug 2026 — Nov 2026")).toBeInTheDocument();
  expect(screen.queryByText("Aug 2026 — Present")).not.toBeInTheDocument();
  // Open source is a line of text, not a club.
  expect(screen.queryByRole("heading", { name: /OWASP/ })).toBeNull();
  expect(screen.getByText(/Three small pull requests/)).toBeInTheDocument();
  expect(
    screen.queryByText(/AlliedOne|Nerdbro|GenZSBD/),
  ).not.toBeInTheDocument();
});

it("puts TypeScript in the first eleven, and everyone else on the bench", () => {
  render(<Experience />);
  const names = (selector: string) =>
    [...document.querySelectorAll(selector)].map((el) => el.textContent);
  const eleven = names(".tactics-view b");
  expect(eleven).toHaveLength(11);
  expect(eleven).toContain("TypeScriptC");
  for (const name of ["Python", "FastAPI", "NestJS", "RabbitMQ", "Agentic AI", "LLMs and RAG"])
    expect(eleven).toContain(name);
  expect(names(".dugout b").some((name) => eleven.includes(name))).toBe(false);
});

it("gives every project three things of its own and a link to its code", () => {
  const titles = projectData.flatMap((project) =>
    project.features.map((feature) => feature.title),
  );
  expect(titles).toHaveLength(projectData.length * 3);
  expect(new Set(titles).size).toBe(titles.length);
  const tech = projectData.flatMap((project) => project.tech.map(({ name }) => name));
  expect(new Set(tech).size).toBe(projectData.length * 3);
  expect(projectData.every((project) => project.githubLink)).toBe(true);
  expect(JSON.stringify(projectData)).not.toMatch(/SkillBridge/i);
});

it("keeps phone links out of the footer", () => {
  const { container } = render(<Footer />);
  expect(container.querySelector('a[href^="tel:"]')).toBeNull();
  expect(container.textContent).not.toContain("1736");
});
