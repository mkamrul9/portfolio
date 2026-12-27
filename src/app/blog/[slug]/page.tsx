import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Footer from "@/components/Footer";
import Markdown from "@/components/Markdown";
import Navbar from "@/components/Navbar";
import NoteHead from "@/components/notes/NoteHead";
import { allPosts } from "@/lib/posts";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return allPosts().map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = allPosts().find((item) => item.slug === slug);
  return post
    ? {
        title: post.title,
        description: post.summary,
        openGraph: {
          title: post.title,
          description: post.summary,
          type: "article",
          publishedTime: post.date,
        },
      }
    : { title: "Note not found" };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const posts = allPosts();
  const index = posts.findIndex((item) => item.slug === slug);
  const post = posts[index];
  if (!post) notFound();
  const next = posts[(index + 1) % posts.length];
  return (
    <>
      <Navbar />
      <main id="main-content">
        <NoteHead {...post}>
          <Link href="/blog" className="quiet-link">
            <ArrowLeft size={16} aria-hidden="true" /> All notes
          </Link>
        </NoteHead>
        <div className="article">
          <article>
            <Markdown source={post.body} />
          </article>
          <div className="article-end">
            <Link href="/#contact" className="button">
              Talk to me about it <ArrowRight size={18} aria-hidden="true" />
            </Link>
            {next.slug !== post.slug && (
              <Link href={`/blog/${next.slug}`} className="quiet-link">
                Read “{next.title}”
              </Link>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
