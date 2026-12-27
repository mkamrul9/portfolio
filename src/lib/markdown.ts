/**
 * The bit of Markdown the notes use, turned into plain data. The published
 * page and the writing page's preview both draw from it, so they always agree.
 */
export type Inline =
  | string
  | { type: "strong" | "em" | "del"; children: Inline[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string; children: Inline[] }
  | { type: "image"; src: string; alt: string };
export type Block =
  | { type: "heading"; level: 2 | 3; children: Inline[] }
  | { type: "paragraph"; children: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  | { type: "quote"; blocks: Block[] }
  | { type: "code"; language: string; text: string }
  | { type: "rule" };

/** Only addresses that can't run anything. */
export const safeUrl = (url: string) =>
  /^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(url) ? url : null;

const TOKEN =
  /`([^`]+)`|!\[([^\]]*)\]\(([^\s)]+)\)|\[((?:[^\[\]]|\[[^\]]*\])+)\]\(([^\s)]+)\)|\*\*(?=\S)([\s\S]*?\S)\*\*|~~(?=\S)([\s\S]*?\S)~~|\*(?=[^\s*])([^*]*[^\s*])\*|(?<![\w])_(?=\S)([^_]*\S)_(?![\w])/;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  while (rest) {
    const m = TOKEN.exec(rest);
    if (!m) break;
    if (m.index) out.push(rest.slice(0, m.index));
    const [all, code, alt, src, label, href, strong, del, star, under] = m;
    if (code !== undefined) out.push({ type: "code", text: code });
    else if (src !== undefined)
      out.push(safeUrl(src) ? { type: "image", src, alt } : all);
    else if (href !== undefined)
      out.push(
        safeUrl(href) ? { type: "link", href, children: parseInline(label) } : all,
      );
    else if (strong !== undefined)
      out.push({ type: "strong", children: parseInline(strong) });
    else if (del !== undefined) out.push({ type: "del", children: parseInline(del) });
    else out.push({ type: "em", children: parseInline(star ?? under) });
    rest = rest.slice(m.index + all.length);
  }
  if (rest) out.push(rest);
  return out;
}

const BULLET = /^\s{0,3}[-*+]\s+/;
const NUMBER = /^\s{0,3}\d{1,3}[.)]\s+/;
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const FENCE = /^\s{0,3}```+\s*([\w+#.-]*)\s*$/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const starts = (line: string) =>
  [RULE, FENCE, HEADING, BULLET, NUMBER].some((r) => r.test(line)) ||
  /^\s{0,3}>/.test(line);

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = FENCE.exec(line);
    if (fence) {
      const body: string[] = [];
      while (++i < lines.length && !/^\s{0,3}```+\s*$/.test(lines[i])) body.push(lines[i]);
      i++;
      blocks.push({ type: "code", language: fence[1], text: body.join("\n") });
      continue;
    }
    if (RULE.test(line)) {
      blocks.push({ type: "rule" });
      i++;
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      // The title is the page's only top heading.
      const level = heading[1].length > 2 ? 3 : 2;
      blocks.push({ type: "heading", level, children: parseInline(heading[2]) });
      i++;
      continue;
    }
    if (/^\s{0,3}>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^\s{0,3}>/.test(lines[i]))
        body.push(lines[i++].replace(/^\s{0,3}>\s?/, ""));
      blocks.push({ type: "quote", blocks: parseMarkdown(body.join("\n")) });
      continue;
    }
    const mark = BULLET.test(line) ? BULLET : NUMBER.test(line) ? NUMBER : null;
    if (mark) {
      const items: string[] = [];
      while (i < lines.length) {
        if (mark.test(lines[i]) && !RULE.test(lines[i]))
          items.push(lines[i++].replace(mark, ""));
        else if (lines[i].trim() && !starts(lines[i]))
          items[items.length - 1] += ` ${lines[i++].trim()}`;
        else if (!lines[i].trim() && mark.test(lines[i + 1] ?? "")) i++;
        else break;
      }
      blocks.push({
        type: "list",
        ordered: mark === NUMBER,
        items: items.map(parseInline),
      });
      continue;
    }
    const body = [line.trim()];
    while (++i < lines.length && lines[i].trim() && !starts(lines[i]))
      body.push(lines[i].trim());
    blocks.push({ type: "paragraph", children: parseInline(body.join(" ")) });
  }
  return blocks;
}

/* ---------- The facts at the top of a post's file ---------- */

export type PostFacts = {
  title: string;
  summary: string;
  date: string;
  tags: string[];
};

export function splitPost(file: string): { facts: PostFacts; body: string } {
  const text = file.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  const found = new Map<string, string>();
  for (const line of m?.[1].split("\n") ?? []) {
    const at = line.indexOf(":");
    if (at > 0) found.set(line.slice(0, at).trim(), line.slice(at + 1).trim());
  }
  return {
    facts: {
      title: found.get("title") ?? "",
      summary: found.get("summary") ?? "",
      date: found.get("date") ?? "",
      tags: (found.get("tags") ?? "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    },
    body: m ? text.slice(m[0].length) : text,
  };
}

export function joinPost({ title, summary, date, tags }: PostFacts, body: string) {
  const line = (text: string) => text.replace(/\s+/g, " ").trim();
  return [
    "---",
    `title: ${line(title)}`,
    `summary: ${line(summary)}`,
    `date: ${date}`,
    `tags: ${tags.map(line).join(", ")}`,
    "---",
    "",
    `${body.trim()}\n`,
  ].join("\n");
}

export const slugify = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/, "");

export const countWords = (text: string) => text.match(/[\p{L}\p{N}’'-]+/gu)?.length ?? 0;
export const minutesToRead = (text: string) => Math.max(1, Math.round(countWords(text) / 200));
export const longDate = (date: string) => {
  const day = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(day.getTime())
    ? ""
    : day.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
};
