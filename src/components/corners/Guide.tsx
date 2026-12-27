"use client";

import { useEffect, useState } from "react";
import { ArrowDown } from "lucide-react";
import "./guide.css";

const stops = [
  { id: "projects", name: "Projects" },
  { id: "experience", name: "Experience" },
  { id: "skills", name: "Skills" },
  { id: "blog", name: "Blog" },
  { id: "get-in-touch", name: "Contact" },
];
/** The adverts fill the screen and have a way out of their own. */
const FIRST = 1;
const LAST = stops.length - 1;

/**
 * After the match its scoreboard becomes a signpost: a little pitch showing
 * which corner this is (and the way back to all four), and what comes next.
 */
export default function Guide() {
  const [at, setAt] = useState(-1);

  useEffect(() => {
    let queued = false;
    const read = () => {
      queued = false;
      let now = -1;
      stops.forEach(({ id }, i) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        // The last stop has its own buttons to press: be gone before it arrives.
        const line = window.innerHeight * (i === LAST ? 0.92 : 0.6);
        if (top !== undefined && top <= line) now = i;
      });
      setAt(now);
    };
    const queue = () => {
      if (!queued) requestAnimationFrame(read);
      queued = true;
    };
    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  const on = at >= FIRST && at < LAST;
  const next = stops[on ? at + 1 : LAST];
  return (
    <nav className="guide" aria-label="Where to next" data-on={on ? "" : undefined} inert={!on}>
      <a href="#corners" className="guide-map" aria-label="Back to all sections">
        <svg viewBox="0 0 34 26" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              className={i === at ? "is-here" : undefined}
              x={i % 2 ? 17 : 1}
              y={i > 1 ? 13 : 1}
              width="16"
              height="12"
            />
          ))}
          <circle cx="17" cy="13" r="4" />
        </svg>
      </a>
      <a href={`#${next.id}`} className="guide-next">
        <span>
          <small>Next:</small> {next.name}
        </span>
        <ArrowDown size={18} aria-hidden="true" />
      </a>
    </nav>
  );
}
