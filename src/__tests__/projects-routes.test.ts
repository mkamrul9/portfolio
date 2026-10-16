import { existsSync } from "node:fs";
import path from "node:path";
import {
  generateStaticParams,
  generateMetadata,
} from "@/app/projects/[id]/page";
import { projectData } from "@/data/projects";

describe("project routes and real assets", () => {
  it("builds a detail route for all six projects", () => {
    expect(generateStaticParams()).toEqual([
      { id: "1" },
      { id: "2" },
      { id: "3" },
      { id: "4" },
      { id: "5" },
      { id: "6" },
    ]);
  });
  it("has unique local captures for every website and identifies the native preview", () => {
    const websites = projectData.filter(
      (project) => project.preview === "website",
    );
    expect(new Set(websites.map((project) => project.image)).size).toBe(
      websites.length,
    );
    for (const project of websites) {
      expect(
        existsSync(path.join(process.cwd(), "public", project.image)),
      ).toBe(true);
      expect(project.imageSource).toBeTruthy();
    }
    expect(
      projectData.find((project) => project.name === "ScoopCast")?.preview,
    ).toBe("native-preview");
  });
  it("generates project-specific metadata", async () => {
    expect(
      await generateMetadata({ params: Promise.resolve({ id: "4" }) }),
    ).toMatchObject({ title: "KanbanSync" });
  });
});
