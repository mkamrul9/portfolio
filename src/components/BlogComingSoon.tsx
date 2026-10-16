import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { blogPosts } from "@/data/blogPosts";
export default function BlogComingSoon() {
  return (
    <section id="blog" className="section wrap notes-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">05 / THE BLOG</p>
          <h2>
            Working notes<span className="accent-period">.</span>
          </h2>
        </div>
        <Link href="/blog" className="text-link">
          All posts <ArrowUpRight size={16} />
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
            <ArrowUpRight size={20} />
          </Link>
        ))}
      </div>
    </section>
  );
}
