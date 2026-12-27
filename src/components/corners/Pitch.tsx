"use client";

import { useRef, type MouseEvent, type ReactNode } from "react";
import Ball from "../Ball";

const FLIGHT = 460;

/** Its first four children are the corners. Choose one and the ball goes first. */
export default function Pitch({ children }: { children: ReactNode }) {
  const pitch = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLSpanElement>(null);
  const passed = useRef(false);

  const pass = (event: MouseEvent<HTMLDivElement>) => {
    // The second time round it's our own click, once the ball has landed.
    if (passed.current || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>(".corner");
    if (!link || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();

    const all = pitch.current!.getBoundingClientRect();
    const own = link.getBoundingClientRect();
    const x = (own.left > all.left + 8 ? 1 : -1) * (all.width / 2 - 16);
    const y = (own.top > all.top + 8 ? 1 : -1) * (all.height / 2 - 16);
    const el = ball.current!;
    const flight = el.animate(
      [
        { transform: getComputedStyle(el).transform },
        {
          transform: `translate(${x * 0.52}px, ${y * 0.52 - 26}px) rotate(${Math.sign(x) * 380}deg) scale(1.45)`,
        },
        { transform: `translate(${x}px, ${y}px) rotate(${Math.sign(x) * 720}deg)` },
      ],
      { duration: FLIGHT, easing: "cubic-bezier(.3, .2, .5, 1)", fill: "forwards" },
    );
    window.setTimeout(() => {
      passed.current = true;
      link.click();
      passed.current = false;
    }, FLIGHT);
    // Back on the spot for whoever comes back.
    window.setTimeout(() => flight.cancel(), FLIGHT + 1600);
  };

  return (
    <div className="corners-pitch" ref={pitch} onClick={pass}>
      {children}
      <i className="corner-flag" aria-hidden="true" />
      <i className="corner-flag" aria-hidden="true" />
      <i className="corner-flag" aria-hidden="true" />
      <i className="corner-flag" aria-hidden="true" />
      <span className="corners-ball" ref={ball}>
        <Ball id="corners-ball" />
      </span>
    </div>
  );
}
