"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The crossbar. Whatever hangs from it swings when the page moves or a hand
 * brushes past, then settles like cloth on a hanger.
 */
export default function Rail({ children }: { children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rail.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const shirts = [...root.querySelectorAll<HTMLElement>(".club-shirt")].map(
      (el, i) => ({ el, turn: 0, speed: 0, pull: 44 + i * 9 }),
    );
    let frame = 0;
    let before = 0;
    let seen = false;
    let scroll = window.scrollY;

    const swing = (now: number) => {
      const dt = Math.min(0.033, (now - before) / 1000 || 0.016);
      before = now;
      let moving = false;
      for (const shirt of shirts) {
        shirt.speed += (-shirt.pull * shirt.turn - 1.5 * shirt.speed) * dt;
        shirt.turn += shirt.speed * dt;
        shirt.el.style.setProperty("--swing", `${shirt.turn.toFixed(3)}deg`);
        moving ||= Math.abs(shirt.turn) + Math.abs(shirt.speed) > 0.05;
      }
      frame = moving && seen ? requestAnimationFrame(swing) : 0;
    };
    const push = (shirt: (typeof shirts)[number], by: number) => {
      shirt.speed = Math.max(-46, Math.min(46, shirt.speed + by));
      if (!frame) {
        before = performance.now();
        frame = requestAnimationFrame(swing);
      }
    };
    const onScroll = () => {
      const by = window.scrollY - scroll;
      scroll = window.scrollY;
      if (seen) shirts.forEach((shirt, i) => push(shirt, by * (0.07 + i * 0.015)));
    };
    const onMove = (event: PointerEvent) => {
      const el = (event.target as Element).closest(".club-shirt");
      const shirt = shirts.find((one) => one.el === el);
      if (shirt && event.movementX) push(shirt, event.movementX * -0.9);
    };
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
    });
    watch.observe(root);
    window.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("scroll", onScroll);
      root.removeEventListener("pointermove", onMove);
    };
  }, []);
  return (
    <div ref={rail} className="clubs">
      {children}
    </div>
  );
}
