import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { blogPosts } from "@/data/blogPosts";
import SystemDesignTradeoffs from "@/content/blog/system-design-tradeoffs.mdx";
import RealtimeCollabLessons from "@/content/blog/realtime-collab-lessons.mdx";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const postComponents = {
  "system-design-tradeoffs": SystemDesignTradeoffs,
  "realtime-collab-lessons": RealtimeCollabLessons,
} as const;
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = blogPosts.find((item) => item.slug === slug);
  return post
    ? { title: post.title, description: post.summary }
    : { title: "Note not found" };
}
export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = blogPosts.find((item) => item.slug === slug);
  if (!post) notFound();
  const Content = postComponents[post.slug];
  return (
    <>
      <Navbar />
      <main id="main-content" className="article-page">
        <Link href="/blog" className="text-link">
          <ArrowLeft size={15} /> All notes
        </Link>
        <div className="article-meta">{post.tags.join(" / ")}</div>
        <article className="article-content">
          <Content />
        </article>
        <Link
          href="/#contact"
          className="text-link"
          style={{ marginTop: "35px" }}
        >
          Let’s talk about it <ArrowLeft size={15} />
        </Link>
      </main>
      <Footer />
    </>
  );
}
