import type { ReactNode } from "react";
import { longDate } from "@/lib/markdown";
import NoteCover, { coverTone } from "./NoteCover";

/** The top of a note, drawn the same on its page and at the writing desk. */
export default function NoteHead({
  title,
  summary,
  date,
  minutes,
  issue,
  as: Title = "h1",
  children,
}: {
  title: string;
  summary: string;
  date: string;
  minutes: number;
  issue: number;
  as?: "h1" | "p";
  children?: ReactNode;
}) {
  return (
    <header className="note-head" data-tone={coverTone(issue)}>
      <div className="wrap">
        <NoteCover issue={issue} />
        {children}
        <Title className="note-title">{title}</Title>
        {summary && <p className="note-lead">{summary}</p>}
        <p className="note-facts">
          <time dateTime={date}>{longDate(date)}</time>
          <span>{minutes} min read</span>
        </p>
      </div>
    </header>
  );
}
