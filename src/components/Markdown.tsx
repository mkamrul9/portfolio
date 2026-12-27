import { Fragment, type ReactNode } from "react";
import { parseMarkdown, type Block, type Inline } from "@/lib/markdown";

function inline(parts: Inline[]): ReactNode {
  return parts.map((part, i) => {
    if (typeof part === "string") return <Fragment key={i}>{part}</Fragment>;
    switch (part.type) {
      case "code":
        return <code key={i}>{part.text}</code>;
      case "image":
        // Pictures in notes can live anywhere on the web, at any size.
        // eslint-disable-next-line @next/next/no-img-element
        return <img key={i} src={part.src} alt={part.alt} loading="lazy" />;
      case "link": {
        const away = /^https?:/i.test(part.href);
        return (
          <a
            key={i}
            href={part.href}
            {...(away && { target: "_blank", rel: "noopener noreferrer" })}
          >
            {inline(part.children)}
          </a>
        );
      }
      default: {
        const Tag = part.type;
        return <Tag key={i}>{inline(part.children)}</Tag>;
      }
    }
  });
}

function draw(blocks: Block[]): ReactNode {
  return blocks.map((block, i) => {
    switch (block.type) {
      case "heading": {
        const Tag = block.level === 2 ? "h2" : "h3";
        return <Tag key={i}>{inline(block.children)}</Tag>;
      }
      case "paragraph":
        return <p key={i}>{inline(block.children)}</p>;
      case "list": {
        const Tag = block.ordered ? "ol" : "ul";
        return (
          <Tag key={i}>
            {block.items.map((item, k) => (
              <li key={k}>{inline(item)}</li>
            ))}
          </Tag>
        );
      }
      case "quote":
        return <blockquote key={i}>{draw(block.blocks)}</blockquote>;
      case "code":
        return (
          <pre key={i} tabIndex={0}>
            <code>{block.text}</code>
          </pre>
        );
      case "rule":
        return <hr key={i} />;
    }
  });
}

export default function Markdown({ source }: { source: string }) {
  return <div className="article-content">{draw(parseMarkdown(source))}</div>;
}
