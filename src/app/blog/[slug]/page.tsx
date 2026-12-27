import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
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
      <main id="main-content" className="pitch">
        <div className="wrap inner-page article">
          <Link href="/blog" className="quiet-link">
            <ArrowLeft size={16} aria-hidden="true" /> All notes
          </Link>
          <p className="article-meta">{post.tags.join(", ")}</p>
          <article className="article-content">
            <Content />
          </article>
          <p className="article-end">
            <Link href="/#contact" className="button">
              Talk to me about it <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
