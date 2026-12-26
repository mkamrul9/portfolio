"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { ShotResult, Stage } from "./stage";
import { ballAt, clamp, minuteAt } from "./choreography";

/** Screens per second when the match plays itself. */
const AUTOPLAY_SPEED = 0.3;

export default function MatchStage({
  passMap,
  children,
}: {
  passMap: string;
  children: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const minute = useRef<HTMLSpanElement>(null);
  const mapBall = useRef<SVGCircleElement>(null);
  const mapPath = useRef<SVGPathElement>(null);
  const stopPlay = useRef<() => void>(() => {});
  const startPlay = useRef<() => void>(() => {});
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState({ goals: 0, saves: 0 });
  const [call, setCall] = useState<{ id: number; result: ShotResult } | null>(
    null,
  );

  useEffect(() => {
    const story = root.current!;
    const view = canvas.current!;
    const html = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const chapters = [
      ...story.querySelectorAll<HTMLElement>("[data-chapter]"),
    ].map((el) => ({
      el,
      pin: el.querySelector<HTMLElement>(".chapter-pin")!,
      top: 0,
      height: 1,
    }));
    let stage: Stage | null = null;
    let gone = false;
    let callTimer = 0;
    let time = 0;

    const read = () => {
      const y = -story.getBoundingClientRect().top;
      const screen = window.innerHeight;
      let i = 0;
      while (i < chapters.length - 1 && y >= chapters[i + 1].top) i++;
      time = i + clamp((y - chapters[i].top) / chapters[i].height);
      stage?.setTime(time);

      // Words cross-fade as one chapter's panel slides out under the next.
      for (const c of chapters) {
        const off =
          y < c.top
            ? (c.top - y) / screen
            : Math.max(0, (y - (c.top + c.height - screen)) / screen);
        c.pin.style.opacity = String(clamp(1.15 - off * 2.3));
      }
      if (minute.current) minute.current.textContent = `${minuteAt(time)}′`;
      const b = ballAt(time);
      mapBall.current?.setAttribute("cx", String(b[0] + 52.5));
      mapBall.current?.setAttribute("cy", String(b[2] + 34));
      if (mapPath.current)
        mapPath.current.style.strokeDashoffset = String(1 - clamp(time / 11.05));
      html.toggleAttribute(
        "data-past-match",
        y > story.offsetHeight - screen * 0.12,
      );
    };
    const measure = () => {
      for (const c of chapters) {
        c.top = c.el.offsetTop;
        c.height = c.el.offsetHeight;
      }
      stage?.resize();
      read();
    };

    /* Autoplay: a steady scroll the visitor can interrupt at any time. */
    let raf = 0;
    const pause = () => {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
      setPlaying(false);
    };
    const play = () => {
      if (raf || reduced.matches) return;
      let y = window.scrollY;
      let last = performance.now();
      const lastChapter = chapters[chapters.length - 1];
      const end =
        window.scrollY + story.getBoundingClientRect().top + lastChapter.top;
      const step = (now: number) => {
        y += ((now - last) / 1000) * AUTOPLAY_SPEED * window.innerHeight;
        last = now;
        window.scrollTo({ top: Math.min(y, end + 4), behavior: "instant" });
        if (y >= end) return pause();
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
      setPlaying(true);
    };
    startPlay.current = play;
    stopPlay.current = pause;

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("[data-kickoff]") && !reduced.matches) {
        event.preventDefault();
        play();
      } else if (target.closest("[data-shoot]")) stage?.shoot();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab" && event.key !== "Enter") pause();
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "touch")
        stage?.aimAt(event.clientX, event.clientY);
    };
    const onShoot = (event: MouseEvent) =>
      stage?.shootAt(event.clientX, event.clientY);

    const isNight = () => html.dataset.theme === "dark";
    const themeWatch = new MutationObserver(() => stage?.setNight(isNight()));
    themeWatch.observe(html, { attributeFilter: ["data-theme"] });
    const sizeWatch = new ResizeObserver(measure);
    sizeWatch.observe(story);
    const viewWatch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) stage?.start();
      else stage?.stop();
    });
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("wheel", pause, { passive: true });
    window.addEventListener("touchstart", pause, { passive: true });
    window.addEventListener("keydown", onKey);
    story.addEventListener("click", onClick);
    view.addEventListener("pointermove", onMove);
    view.addEventListener("click", onShoot);
    measure();

    // The words are already on screen; the 3D arrives when it's ready.
    (async () => {
      const font = getComputedStyle(html).getPropertyValue("--font-display");
      const family = `${font.trim()}, Arial, sans-serif`;
      try {
        const [{ createStage }] = await Promise.all([
          import("./stage"),
          document.fonts?.load(`800 40px ${family}`),
        ]);
        if (gone) return;
        stage = createStage(view, {
          font: family,
          night: isNight(),
          reduced: reduced.matches,
          onAim: () => {},
          onResult: (result) => {
            setScore((s) =>
              result === "goal"
                ? { ...s, goals: s.goals + 1 }
                : { ...s, saves: s.saves + 1 },
            );
            setCall({ id: performance.now(), result });
            window.clearTimeout(callTimer);
            callTimer = window.setTimeout(() => setCall(null), 1900);
          },
        });
        measure();
        viewWatch.observe(view);
        story.dataset.ready = "";
      } catch {
        // No WebGL: the story still reads over the painted pitch.
        story.dataset.flat = "";
      }
    })();

    return () => {
      gone = true;
      pause();
      window.clearTimeout(callTimer);
      themeWatch.disconnect();
      sizeWatch.disconnect();
      viewWatch.disconnect();
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", measure);
      window.removeEventListener("wheel", pause);
      window.removeEventListener("touchstart", pause);
      window.removeEventListener("keydown", onKey);
      story.removeEventListener("click", onClick);
      view.removeEventListener("pointermove", onMove);
      view.removeEventListener("click", onShoot);
      html.removeAttribute("data-past-match");
      stage?.dispose();
    };
  }, []);

  return (
    <div className="match" ref={root}>
      <div className="match-view">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="match-shade" aria-hidden="true" />
        {call && (
          <p key={call.id} className="match-call" aria-hidden="true">
            {call.result === "goal" ? "Goal!" : "Saved"}
          </p>
        )}
        <div className="match-hud">
          <svg viewBox="-2 -2 109 72" className="match-map" aria-hidden="true">
            <rect width="105" height="68" />
            <path d="M52.5 0V68M0 13.8H16.5V54.2H0M105 13.8H88.5V54.2H105" />
            <circle cx="52.5" cy="34" r="9.15" />
            <path ref={mapPath} className="match-map-play" d={passMap} pathLength={1} />
            <circle ref={mapBall} className="match-map-ball" cx="52.5" cy="34" r="2.4" />
          </svg>
          <div className="match-board">
            <span className="match-team">KAM</span>
            <span className="match-score">
              {score.goals}–{score.saves}
            </span>
            <span className="match-team away">BUG</span>
            <span className="match-minute" ref={minute}>
              0′
            </span>
            <button
              type="button"
              className="match-play"
              aria-label={playing ? "Pause the match" : "Play the match"}
              onClick={() =>
                playing ? stopPlay.current() : startPlay.current()
              }
            >
              {playing ? (
                <Pause size={14} fill="currentColor" />
              ) : (
                <Play size={14} fill="currentColor" />
              )}
            </button>
          </div>
        </div>
        <p className="sr-only" role="status">
          {call ? (call.result === "goal" ? "Goal!" : "Saved by the keeper.") : ""}
        </p>
      </div>
      <div className="match-chapters">{children}</div>
    </div>
  );
}
