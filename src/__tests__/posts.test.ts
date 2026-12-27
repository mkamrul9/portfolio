import { existsSync } from "node:fs";
import path from "node:path";
import { campaigns, pieceFile, plateFile } from "@/data/campaigns";
import { projectData } from "@/data/projects";
import { joinPost, parseMarkdown, slugify, splitPost } from "@/lib/markdown";
import { allPosts } from "@/lib/posts";

describe("notes", () => {
  it("reads every post with its facts, newest first", () => {
    const posts = allPosts();
    expect(posts.length).toBeGreaterThanOrEqual(2);
    for (const post of posts) {
      expect(post.title && post.summary && post.body).toBeTruthy();
      expect(post.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    const dates = posts.map((post) => post.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(posts.at(-1)?.issue).toBe(1);
  });
  it("writes a file the site can read back", () => {
    const facts = {
      title: "Offside: a story",
      summary: "One line",
      date: "2026-12-27",
      tags: ["Tests", "Football"],
    };
    const back = splitPost(joinPost(facts, "Hello\n\n---\n\nBye"));
    expect(back.facts).toEqual(facts);
    expect(back.body.trim()).toBe("Hello\n\n---\n\nBye");
    expect(slugify(facts.title)).toBe("offside-a-story");
  });
  it("never turns a script address into a link", () => {
    const text = JSON.stringify(parseMarkdown("[press](javascript:alert(1)) ![x](data:text/html,hi)"));
    expect(text).not.toContain('"type":"link"');
    expect(text).not.toContain('"type":"image"');
  });
});

it("has every picture for every project's advert", () => {
  expect(campaigns).toHaveLength(projectData.length);
  for (const campaign of campaigns)
    for (const file of [plateFile(campaign), ...campaign.pieces.map((_, i) => pieceFile(campaign, i))])
      expect(existsSync(path.join(process.cwd(), "public", file))).toBe(true);
});
