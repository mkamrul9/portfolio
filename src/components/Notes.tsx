import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { allPosts } from "@/lib/posts";
import NoteCard from "./notes/NoteCard";

export default function Notes() {
  return (
    <section id="blog" className="section">
      <div className="wrap">
        <div className="section-heading">
          <h2>Post-match notes</h2>
          <p className="section-intro">
            What I learned from building these, in writing.
            <br />
            <Link href="/blog" className="quiet-link">
              All notes <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </p>
        </div>
        <div className="notes">
          {allPosts()
            .slice(0, 2)
            .map((post) => (
              <NoteCard key={post.slug} post={post} as="h3" />
            ))}
        </div>
      </div>
    </section>
  );
}
