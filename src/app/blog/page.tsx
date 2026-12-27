import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { blogPosts } from "@/data/blogPosts";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
export const metadata: Metadata = {
  title: "Post-match notes",
  description:
    "Notes on system design, real-time collaboration, and lessons from building software.",
};
export default function BlogPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="pitch">
        <div className="wrap inner-page">
          <Link href="/#blog" className="quiet-link">
            <ArrowLeft size={16} aria-hidden="true" /> Back to the match
          </Link>
          <h1>Post-match notes</h1>
          <p className="page-lead">
            Engineering decisions, tradeoffs, and lessons from the build.
          </p>
          <div className="note-list">
            {blogPosts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="note-row"
              >
                <span className="note-category">{post.tags[0]}</span>
                <div>
                  <h2>{post.title}</h2>
                  <p>{post.summary}</p>
                </div>
                <ArrowUpRight size={26} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
