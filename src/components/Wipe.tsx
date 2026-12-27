"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import "./wipe.css";

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** down: over the page. up: off it again. */
function sweep(curtain: HTMLElement, way: "down" | "up") {
  const [ball, ...stripes] = [...curtain.children] as HTMLElement[];
  const move = (el: HTMLElement, frames: string[], duration: number, delay: number) =>
    el
      .animate(
        { transform: frames },
        { duration, delay, easing: "cubic-bezier(.65,0,.2,1)", fill: "both" },
      )
      .finished.catch(() => {});
  const roll = ["translateX(-60vw) rotate(-540deg)", "none", "translateX(60vw) rotate(540deg)"];
  return Promise.all([
    move(ball, way === "down" ? roll.slice(0, 2) : roll.slice(1), 520, way === "down" ? 90 : 0),
    ...stripes.map((stripe, i) =>
      move(
        stripe,
        way === "down"
          ? ["translateY(101%)", "none"]
          : ["none", "translateY(-101%)"],
        430,
        i * 36,
      ),
    ),
  ]);
}

/**
 * Between pages the pitch is mown: stripes of turf cover the old page, the
 * ball rolls across, and they lift off the new one.
 */
export default function Wipe() {
  const router = useRouter();
  const pathname = usePathname();
  const curtain = useRef<HTMLDivElement>(null);
  const covered = useRef(false);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let late: ReturnType<typeof setTimeout>;
    const follow = async (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a");
      if (!link || (link.target && link.target !== "_self")) return;
      if (link.hasAttribute("download") || link.origin !== location.origin) return;
      // Same page, or a file such as the résumé
      if (link.pathname === location.pathname || /\.\w+$/.test(link.pathname)) return;
      if (still.matches) return;
      event.preventDefault();
      if (covered.current || !curtain.current) return;
      covered.current = true;
      document.documentElement.setAttribute("data-curtain", "");
      const to = link.pathname + link.search + link.hash;
      router.prefetch(to);
      await sweep(curtain.current, "down");
      router.push(to);
      late = setTimeout(() => location.assign(to), 9000);
    };
    const arrived = () => clearTimeout(late);
    window.addEventListener("click", follow, true);
    window.addEventListener("wipe-arrived", arrived);
    return () => {
      clearTimeout(late);
      window.removeEventListener("click", follow, true);
      window.removeEventListener("wipe-arrived", arrived);
    };
  }, [router]);

  useEffect(() => {
    if (!covered.current) return;
    window.dispatchEvent(new Event("wipe-arrived"));
    const arrive = async () => {
      // The loading screen may come first; the curtain hides that too.
      for (let i = 0; i < 40 && document.querySelector(".page-loading"); i++) await pause(50);
      // A link to a part of the page: be there before the curtain lifts.
      const part = location.hash && document.getElementById(location.hash.slice(1));
      if (part) part.scrollIntoView({ behavior: "instant", block: "start" });
      const pictures = [
        ...document.querySelectorAll<HTMLImageElement>('main img[loading="eager"]'),
      ].map((picture) => picture.decode().catch(() => {}));
      await Promise.race([Promise.all([pause(140), ...pictures]), pause(1100)]);
      document.documentElement.removeAttribute("data-curtain");
      if (curtain.current) await sweep(curtain.current, "up");
      covered.current = false;
      curtain.current
        ?.getAnimations({ subtree: true })
        .forEach((animation) => animation.cancel());
    };
    arrive();
  }, [pathname]);

  return (
    <div ref={curtain} className="wipe" aria-hidden="true">
      <svg viewBox="-50 -50 100 100">
        <circle r={47} fill="#f8f6ec" />
        <path
          fill="#17200f"
          d="m0-20 19 13.800-7.300 22.400h-23.400L-19-6.200ZM-12-45.500h24L0-34ZM39.600-25.400l7.400 22.900L36-11.700ZM36.500 29.700l-19.400 14.100 5.300-13.600ZM-36.500 29.700l14.100.5 5.300 13.600ZM-39.600-25.400l3.600 13.700-11 9.200Z"
        />
      </svg>
      {Array.from({ length: 8 }, (_, i) => (
        <i key={i} style={{ left: `${i * 12.5}%` }} />
      ))}
    </div>
  );
}
