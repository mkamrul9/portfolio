import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { blogPosts } from "@/data/blogPosts";

export default function BlogComingSoon() {
  return (
    <section id="blog" className="section">
      <div className="wrap">
        <div className="section-heading">
          <h2>Post-match notes</h2>
          <Link href="/blog" className="quiet-link">
            All posts <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="note-list">
          {blogPosts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="note-row"
            >
              <span className="note-category">{post.tags[0]}</span>
              <h3>{post.title}</h3>
              <ArrowUpRight size={26} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
