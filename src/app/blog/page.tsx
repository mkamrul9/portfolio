import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { blogPosts } from "@/data/blogPosts";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
export const metadata: Metadata = {
  title: "Field notes",
  description:
    "Notes on system design, real-time collaboration, and lessons from building software.",
};
export default function BlogPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="wrap blog-page">
        <Link href="/#blog" className="text-link detail-back">
          <ArrowLeft size={15} /> Back to portfolio
        </Link>
        <p className="eyebrow">FIELD NOTES</p>
        <h1>Working notes.</h1>
        <p>Engineering decisions, tradeoffs, and lessons from the build.</p>
        <div className="note-list">
          {blogPosts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="note-row"
            >
              <span className="note-category">{post.tags[0]}</span>
              <div>
                <h2 style={{ fontSize: "21px", letterSpacing: "-.5px" }}>
                  {post.title}
                </h2>
                <p>{post.summary}</p>
              </div>
              <ArrowUpRight size={22} />
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
