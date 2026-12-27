import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { minutesToRead, splitPost, type PostFacts } from "./markdown";

export type Post = PostFacts & {
  slug: string;
  body: string;
  minutes: number;
  /** 1 for the first ever written. It decides the cover, so covers never change. */
  issue: number;
};

const folder = path.join(process.cwd(), "src", "content", "posts");

/** Every note in src/content/posts, newest first. Read once, at build time. */
export function allPosts(): Post[] {
  return readdirSync(folder)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const { facts, body } = splitPost(readFileSync(path.join(folder, file), "utf8"));
      return {
        ...facts,
        title: facts.title || file.slice(0, -3),
        slug: file.slice(0, -3),
        body,
        minutes: minutesToRead(body),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
    .map((post, i, all) => ({ ...post, issue: all.length - i }));
}
