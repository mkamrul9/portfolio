import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import NoteCard from "@/components/notes/NoteCard";
import { allPosts } from "@/lib/posts";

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
          <div className="notes is-shelf">
            {allPosts().map((post) => (
              <NoteCard key={post.slug} post={post} />
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
