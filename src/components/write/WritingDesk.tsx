"use client";

import {
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  Bold,
  Code,
  Heading2,
  Image as Picture,
  Italic,
  Link as Chain,
  List,
  ListOrdered,
  Quote,
} from "lucide-react";
import Markdown from "@/components/Markdown";
import NoteHead from "@/components/notes/NoteHead";
import { countWords, joinPost, minutesToRead, slugify, type PostFacts } from "@/lib/markdown";
import "./write.css";

const REPO = "https://github.com/mkamrul9/portfolio";
const FOLDER = "src/content/posts";
const DRAFT = "kamrul-note-draft";
/** GitHub turns away addresses much longer than this. */
const LONGEST_LINK = 7000;

type Published = PostFacts & { slug: string; body: string; issue: number };
type Draft = {
  title: string;
  summary: string;
  tags: string;
  date: string;
  body: string;
  /** Set when an already published note is being changed. */
  slug: string;
};

const today = () => {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
};
const blank = (): Draft => ({
  title: "",
  summary: "",
  tags: "",
  date: today(),
  body: "",
  slug: "",
});
const isEmpty = (draft: Draft) => !(draft.title || draft.summary || draft.tags || draft.body);

function savedDraft(): Draft {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(DRAFT) ?? "null");
    if (!saved || typeof saved !== "object") return blank();
    const draft = blank();
    for (const key of Object.keys(draft) as (keyof Draft)[]) {
      const value = (saved as Record<string, unknown>)[key];
      if (typeof value === "string") draft[key] = value;
    }
    return draft;
  } catch {
    return blank();
  }
}

const never = () => () => {};

export default function WritingDesk({ published }: { published: Published[] }) {
  // The draft lives in this browser, so the desk is only laid out here.
  const here = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return here ? (
    <Desk published={published} />
  ) : (
    <p className="desk-wait">Opening your draft…</p>
  );
}

function Desk({ published }: { published: Published[] }) {
  const [draft, setDraft] = useState(savedDraft);
  const [saved, setSaved] = useState(true);
  const [notice, setNotice] = useState("");
  const [side, setSide] = useState<"write" | "preview">("write");
  const page = useRef<HTMLTextAreaElement>(null);
  const shown = useDeferredValue(draft);

  const set = (change: Partial<Draft>) => {
    setDraft((now) => ({ ...now, ...change }));
    setNotice("");
  };

  useEffect(() => {
    const wait = setTimeout(() => {
      try {
        if (isEmpty(draft)) localStorage.removeItem(DRAFT);
        else localStorage.setItem(DRAFT, JSON.stringify(draft));
        setSaved(true);
      } catch {
        setSaved(false);
      }
    }, 300);
    return () => clearTimeout(wait);
  }, [draft]);

  const editing = published.find((post) => post.slug === draft.slug);
  const slug = editing?.slug ?? slugify(draft.title);
  const taken = !editing && (slug === "write" || published.some((post) => post.slug === slug));
  const missing = [
    !draft.title.trim() && "a title",
    !draft.summary.trim() && "a one-line summary",
    !draft.body.trim() && "the note itself",
  ].filter(Boolean) as string[];
  const words = countWords(draft.body);
  const file = () =>
    joinPost(
      {
        title: draft.title,
        summary: draft.summary,
        date: draft.date || today(),
        tags: draft.tags.split(",").filter((tag) => tag.trim()),
      },
      draft.body,
    );

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  function publish() {
    if (missing.length) {
      setNotice(`Still needed: ${missing.join(", ")}.`);
      return;
    }
    if (!slug || taken) {
      setNotice("Another note already has this address. Change the title a little.");
      return;
    }
    const text = file();
    if (editing) {
      window.open(`${REPO}/edit/main/${FOLDER}/${slug}.md`, "_blank", "noopener");
      copy(text).then((done) =>
        setNotice(
          done
            ? "Copied. In GitHub, select everything, paste, and press Commit changes."
            : "Press Copy file, then paste it over everything in GitHub and press Commit changes.",
        ),
      );
      return;
    }
    const address = `${REPO}/new/main/${FOLDER}?filename=${slug}.md`;
    const full = `${address}&value=${encodeURIComponent(text)}`;
    if (full.length < LONGEST_LINK) {
      window.open(full, "_blank", "noopener");
      setNotice("GitHub is open with your note filled in. Press Commit changes there.");
      return;
    }
    window.open(address, "_blank", "noopener");
    copy(text).then((done) =>
      setNotice(
        done
          ? "Copied. Paste it into the empty file in GitHub and press Commit changes."
          : "Press Copy file, then paste it into the empty file in GitHub.",
      ),
    );
  }

  function open(slugToOpen: string) {
    const post = published.find((item) => item.slug === slugToOpen);
    if (
      !isEmpty(draft) &&
      !window.confirm("This replaces the draft you have open. Carry on?")
    )
      return;
    set(
      post
        ? {
            title: post.title,
            summary: post.summary,
            tags: post.tags.join(", "),
            date: post.date,
            body: post.body.trim(),
            slug: post.slug,
          }
        : blank(),
    );
  }

  /* ---------- Marks ---------- */

  /** Types over the selection, so the browser's own undo still works. */
  function put(text: string, from: number, to: number, selectFrom: number, selectTo: number) {
    const area = page.current!;
    area.focus();
    area.setSelectionRange(from, to);
    if (!document.execCommand("insertText", false, text)) {
      area.setRangeText(text, from, to, "end");
      set({ body: area.value });
    }
    area.setSelectionRange(selectFrom, selectTo);
  }
  function around(before: string, after: string, sample: string) {
    const { selectionStart: from, selectionEnd: to, value } = page.current!;
    const picked = value.slice(from, to) || sample;
    put(before + picked + after, from, to, from + before.length, from + before.length + picked.length);
  }
  function lines(mark: (index: number) => string, sample: string) {
    const { selectionStart, selectionEnd, value } = page.current!;
    const from = value.lastIndexOf("\n", selectionStart - 1) + 1;
    const stop = value.indexOf("\n", selectionEnd);
    const to = stop < 0 ? value.length : stop;
    const text = (value.slice(from, to) || sample)
      .split("\n")
      .map((line, i) => mark(i) + line)
      .join("\n");
    put(text, from, to, from + text.length, from + text.length);
  }
  const linkTo = (before: string, sample: string) => {
    const { selectionStart: from, selectionEnd: to, value } = page.current!;
    const label = value.slice(from, to) || sample;
    const text = `${before}${label}](https://)`;
    // Leaves the address ready to be typed.
    put(text, from, to, from + text.length - 1, from + text.length - 1);
  };
  const marks: { name: string; icon: ReactNode; do: () => void }[] = [
    { name: "Heading", icon: <Heading2 size={19} />, do: () => lines(() => "## ", "Heading") },
    { name: "Bold (Ctrl B)", icon: <Bold size={18} />, do: () => around("**", "**", "bold words") },
    { name: "Italic (Ctrl I)", icon: <Italic size={18} />, do: () => around("*", "*", "stressed words") },
    { name: "Link (Ctrl K)", icon: <Chain size={18} />, do: () => linkTo("[", "the words to press") },
    { name: "Picture", icon: <Picture size={18} />, do: () => linkTo("![", "what the picture shows") },
    { name: "List", icon: <List size={19} />, do: () => lines(() => "- ", "First point") },
    { name: "Numbered list", icon: <ListOrdered size={19} />, do: () => lines((i) => `${i + 1}. `, "First step") },
    { name: "Quote", icon: <Quote size={17} />, do: () => lines(() => "> ", "The line to remember") },
    { name: "Code", icon: <Code size={19} />, do: () => around("```\n", "\n```", "code") },
  ];
  function onKey(event: KeyboardEvent) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    const at = ["", "b", "i", "k"].indexOf(event.key.toLowerCase());
    if (at < 1) return;
    event.preventDefault();
    marks[at].do();
  }

  const issue = editing?.issue ?? published.length + 1;
  return (
    <div className="desk" data-side={side}>
      <div className="desk-bar">
        <h1>{editing ? "Change a note" : "Write a note"}</h1>
        <label className="desk-open">
          <span className="sr-only">Open</span>
          <select value={draft.slug} onChange={(event) => open(event.target.value)}>
            <option value="">New note</option>
            {published.map((post) => (
              <option key={post.slug} value={post.slug}>
                {post.title}
              </option>
            ))}
          </select>
        </label>
        <div className="desk-sides" role="group" aria-label="Show">
          {(["write", "preview"] as const).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={side === name}
              onClick={() => setSide(name)}
            >
              {name === "write" ? "Write" : "Preview"}
            </button>
          ))}
        </div>
        <div className="desk-done">
          <button
            type="button"
            className="desk-copy"
            onClick={() =>
              copy(file()).then((done) =>
                setNotice(done ? "The file is copied." : "This browser would not copy it."),
              )
            }
          >
            Copy file
          </button>
          <button type="button" className="button" onClick={publish}>
            Publish
          </button>
        </div>
      </div>
      <p className="desk-notice" role="status">
        {notice ||
          (saved
            ? "Your draft is kept in this browser as you type."
            : "This browser is not keeping the draft. Copy the file before you leave.")}
      </p>
      <div className="desk-halves">
        <form className="desk-write" onSubmit={(event) => event.preventDefault()}>
          <label>
            Title
            <input
              value={draft.title}
              onChange={(event) => set({ title: event.target.value })}
              className="desk-title"
              maxLength={120}
            />
          </label>
          {slug && (
            <p className="desk-address">
              {taken ? "Already used: " : ""}/blog/{slug}
            </p>
          )}
          <label>
            Summary, in one line
            <input
              value={draft.summary}
              onChange={(event) => set({ summary: event.target.value })}
              maxLength={220}
            />
          </label>
          <div className="desk-pair">
            <label>
              Tags, with commas between
              <input
                value={draft.tags}
                onChange={(event) => set({ tags: event.target.value })}
              />
            </label>
            <label>
              Date
              <input
                type="date"
                value={draft.date}
                onChange={(event) => set({ date: event.target.value })}
              />
            </label>
          </div>
          <div className="desk-page">
            <div className="desk-marks" role="group" aria-label="Formatting">
              {marks.map((mark) => (
                <button
                  key={mark.name}
                  type="button"
                  title={mark.name}
                  aria-label={mark.name}
                  onClick={mark.do}
                >
                  {mark.icon}
                </button>
              ))}
              <span>
                {words} {words === 1 ? "word" : "words"}
              </span>
            </div>
            <textarea
              ref={page}
              aria-label="The note"
              value={draft.body}
              onChange={(event) => set({ body: event.target.value })}
              onKeyDown={onKey}
              placeholder="Start with the one thing you want people to remember."
              spellCheck
            />
          </div>
        </form>
        <section className="desk-preview" aria-label="Preview">
          <NoteHead
            as="p"
            title={shown.title || "Your title"}
            summary={shown.summary}
            date={shown.date}
            minutes={minutesToRead(shown.body)}
            issue={issue}
          />
          <div className="article">
            <Markdown source={shown.body || "The note appears here as you type."} />
          </div>
        </section>
      </div>
    </div>
  );
}
