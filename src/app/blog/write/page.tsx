import type { Metadata } from "next";
import WritingDesk from "@/components/write/WritingDesk";
import Navbar from "@/components/Navbar";
import { allPosts } from "@/lib/posts";

/**
 * Where Kamrul writes notes. It holds no keys: publishing hands the finished
 * file to GitHub, which only lets the repository's owner save it.
 */
export const metadata: Metadata = {
  title: "Write a note",
  robots: { index: false, follow: false },
};

export default function WritePage() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <WritingDesk
          published={allPosts().map(({ slug, title, summary, date, tags, body, issue }) => ({
            slug,
            title,
            summary,
            date,
            tags,
            body,
            issue,
          }))}
        />
      </main>
    </>
  );
}
