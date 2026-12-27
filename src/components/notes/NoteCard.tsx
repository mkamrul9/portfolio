import Link from "next/link";
import type { Post } from "@/lib/posts";
import { longDate } from "@/lib/markdown";
import NoteCover, { coverTone } from "./NoteCover";

/** A post as the cover of a matchday programme. */
export default function NoteCard({ post, as: Title = "h2" }: { post: Post; as?: "h2" | "h3" }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="note"
      data-tone={coverTone(post.issue)}
    >
      <NoteCover issue={post.issue} />
      <Title>{post.title}</Title>
      <p>{post.summary}</p>
      <span className="note-facts">
        <span>{longDate(post.date)}</span>
        <span>{post.minutes} min read</span>
      </span>
    </Link>
  );
}
