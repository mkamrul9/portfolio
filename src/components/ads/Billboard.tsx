"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { SkipForward } from "lucide-react";
import { followPointer } from "./drift";

type Tab = { name: string; light: string; ink: string; plate: string };

const TURN = 760;
const EASE = "cubic-bezier(.65,0,.25,1)";
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * A billboard with turning slats, the kind that stood behind every goal. It
 * stays put while you scroll; each project's advert is on the next side of the
 * slats. Without motion (or script) the adverts are simply stacked.
 */
export default function Billboard({
  tabs,
  children,
}: {
  tabs: Tab[];
  children: ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const jump = useRef<(index: number) => void>(() => {});

  useEffect(() => {
    const root = track.current!;
    const stage = root.querySelector<HTMLElement>(".ads-stage")!;
    const slats = root.querySelector<HTMLElement>(".ads-slats")!;
    const ads = [...root.querySelectorAll<HTMLElement>("[data-ad]")];
    const cells = [...root.querySelectorAll<HTMLElement>(".ads-strip button")];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (still.matches) return;

    let alive = true;
    let shown = -1;
    let wanted = 0;
    let turning = false;

    /** Pictures load one advert ahead, not all at once. */
    const ready = (i: number) => {
      for (const k of [i - 1, i, i + 1]) ads[k]?.setAttribute("data-near", "");
      const plate = new window.Image();
      plate.src = tabs[i].plate;
      const pictures = [plate, ...ads[i].querySelectorAll("img")];
      return Promise.race([
        Promise.all(pictures.map((picture) => picture.decode().catch(() => {}))),
        pause(900),
      ]);
    };
    const mark = (i: number) =>
      cells.forEach((cell, k) => cell.toggleAttribute("data-on", k === i));

    /** One side of a slat: its strip of the whole picture. */
    function face(plate: string, k: number, width: number, side: number) {
      const el = document.createElement("div");
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      const scale = Math.max(W / 1600, H / 1000);
      const [w, h] = [1600 * scale, 1000 * scale];
      el.style.cssText =
        `background:url(${plate}) ${(W - w) / 2 - k * width}px ${(H - h) / 2}px/${w}px ${h}px;` +
        `transform:rotateY(${side * 90}deg) translateZ(${width / 2}px)`;
      const shade = document.createElement("i");
      el.append(shade);
      return { el, shade };
    }

    async function turnTo(i: number) {
      turning = true;
      const from = shown;
      const dir = i > from ? 1 : -1;
      await Promise.all([ready(i), pause(0)]);
      if (!alive) return;
      ads[from].removeAttribute("data-on");
      mark(i);
      await pause(190);
      if (!alive) return;

      const count = stage.clientWidth > 900 ? 12 : 7;
      const width = Math.ceil(stage.clientWidth / count);
      const turns: Animation[] = [];
      slats.replaceChildren(
        ...Array.from({ length: count }, (_, k) => {
          const slat = document.createElement("div");
          slat.className = "slat";
          slat.style.cssText = `left:${k * width}px;width:${width}px`;
          const prism = document.createElement("div");
          const front = face(tabs[from].plate, k, width, 0);
          const side = face(tabs[i].plate, k, width, dir);
          prism.append(front.el, side.el);
          slat.append(prism);
          const at = (deg: number) => `translateZ(${-width / 2}px) rotateY(${deg}deg)`;
          const timing: KeyframeAnimationOptions = {
            duration: TURN,
            delay: (dir > 0 ? k : count - 1 - k) * (480 / count),
            easing: EASE,
            fill: "both",
          };
          turns.push(
            prism.animate({ transform: [at(0), at(-90 * dir)] }, timing),
            front.shade.animate({ opacity: [0, 0.72] }, timing),
            side.shade.animate({ opacity: [0.72, 0] }, timing),
          );
          return slat;
        }),
      );
      stage.setAttribute("data-turning", "");
      ads[from].removeAttribute("data-lit");
      await pause(TURN * 0.8);
      if (!alive) return;
      ads[i].setAttribute("data-on", "");
      await Promise.all(turns.map((turn) => turn.finished.catch(() => {})));
      if (!alive) return;
      ads[i].setAttribute("data-lit", "");
      stage.removeAttribute("data-turning");
      slats.replaceChildren();
      shown = i;
      turning = false;
      if (wanted !== shown) turnTo(wanted);
    }

    let queued = false;
    function read() {
      queued = false;
      const box = root.getBoundingClientRect();
      const pin = parseFloat(getComputedStyle(stage).top) || 0;
      const room = box.height - stage.offsetHeight;
      const along = Math.min(0.9999, Math.max(0, (pin - box.top) / room)) * ads.length;
      wanted = Math.floor(along);
      stage.style.setProperty("--along", (along - wanted).toFixed(3));
      // Lit before it comes into view; the pieces walk on once it has.
      if (shown < 0 && box.top < innerHeight * 2.5) {
        shown = wanted;
        ready(shown);
        mark(shown);
        ads[shown].setAttribute("data-lit", "");
      }
      const near = box.top < innerHeight * 0.72 && box.bottom > innerHeight * 0.3;
      stage.toggleAttribute("data-away", !near);
      if (!near || turning) return;
      if (wanted !== shown) turnTo(wanted);
      else ads[shown].setAttribute("data-on", "");
    }
    const queue = () => {
      if (!queued) requestAnimationFrame(read);
      queued = true;
    };

    jump.current = (i) => {
      const box = root.getBoundingClientRect();
      const pin = parseFloat(getComputedStyle(stage).top) || 0;
      const room = box.height - stage.offsetHeight;
      window.scrollTo({
        top: scrollY + box.top - pin + ((i + 0.35) / ads.length) * room,
        behavior: "smooth",
      });
    };

    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    const letGo = followPointer(stage);
    return () => {
      alive = false;
      letGo();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      slats.replaceChildren();
      stage.removeAttribute("data-turning");
      for (const ad of ads)
        for (const name of ["data-on", "data-lit", "data-near"]) ad.removeAttribute(name);
    };
  }, [tabs]);

  return (
    <div
      ref={track}
      className="ads-track"
      style={{ "--count": tabs.length } as CSSProperties}
    >
      <div className="ads-stage">
        <div className="ads-slats" aria-hidden="true" />
        {children}
        <div className="ads-strip" role="group" aria-label="Choose a project">
          {tabs.map((tab, i) => (
            <button
              key={tab.name}
              type="button"
              onClick={() => jump.current(i)}
              style={
                { "--light": tab.light, "--on-light": tab.ink } as CSSProperties
              }
            >
              <span>{tab.name}</span>
            </button>
          ))}
        </div>
        <a className="ads-skip" href="#experience">
          Skip ads <SkipForward size={16} fill="currentColor" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
