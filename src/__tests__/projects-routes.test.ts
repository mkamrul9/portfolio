import { existsSync } from "node:fs";
import path from "node:path";
import {
  generateStaticParams,
  generateMetadata,
} from "@/app/projects/[id]/page";
import { projectData } from "@/data/projects";

describe("project routes and real assets", () => {
  it("builds a detail route for every project", () => {
    const ids = generateStaticParams().map(({ id }) => id);
    expect(ids).toHaveLength(7);
    expect(new Set(ids).size).toBe(7);
  });
  it("has its own local picture for every project that shows one", () => {
    const shown = projectData.filter((project) => project.image);
    expect(new Set(shown.map((project) => project.image)).size).toBe(shown.length);
    for (const project of shown) {
      expect(existsSync(path.join(process.cwd(), "public", project.image))).toBe(true);
      expect(project.imageSource).toBeTruthy();
    }
  });
  it("generates project-specific metadata", async () => {
    expect(
      await generateMetadata({ params: Promise.resolve({ id: "4" }) }),
    ).toMatchObject({ title: "KanbanSync" });
  });
});
