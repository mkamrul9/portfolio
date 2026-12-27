"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ChevronsRight, Pause, Play } from "lucide-react";
import { isPhone, needsFilm, rememberFilm } from "./files";
import { openReport } from "./report";
import type { Dot, ShotResult, Stadium, Stage } from "./stage";
import { clamp, minuteAt, type Vec3 } from "./tape";

/** The stadium's code sets off with the page, not once React is awake. */
const stadiumCode = () => import("./stage");
if (typeof window !== "undefined" && !needsFilm()) stadiumCode().catch(() => {});

/** Remembers, for this visit, that this phone needs the lighter stadium. */
const LIGHT_KEY = "match-light";

/**
 * How long autoplay waits once the play has stopped. The words are up from the
 * moment it starts, so most of the reading is done on the way: together that's
 * a comfortable 210 words a minute, and no standing about afterwards.
 */
const readingTime = (words: number) => clamp(words * 250 - 3000, 2200, 7500);

/** At the penalty, autoplay leaves this much longer to take it, in ms. */
const PENALTY_WAIT = 2500;

const CALLS: Record<ShotResult, string> = {
  goal: "Goal!",
  save: "Saved!",
  post: "Woodwork!",
  miss: "Missed!",
};
const TEAM = { hero: "#ffcf3f", blue: "#8ea0ff", red: "#ff7a5c" };

/** The little pitch in the corner, drawn in metres. */
function drawRadar(canvas: HTMLCanvasElement, dots: Dot[], ball: Vec3) {
  const g = canvas.getContext("2d");
  if (!g) return;
  const s = canvas.width / 109;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(s, 0, 0, s, canvas.width / 2, canvas.height / 2);
  g.strokeStyle = "#f8f6ec80";
  g.lineWidth = 0.7;
  g.strokeRect(-52.5, -34, 105, 68);
  g.beginPath();
  g.moveTo(0, -34);
  g.lineTo(0, 34);
  g.moveTo(9.15, 0);
  g.arc(0, 0, 9.15, 0, Math.PI * 2);
  g.stroke();
  g.strokeRect(-52.5, -20.15, 16.5, 40.3);
  g.strokeRect(36, -20.15, 16.5, 40.3);
  const spot = (x: number, z: number, r: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, z, r, 0, Math.PI * 2);
    g.fill();
  };
  for (const d of dots) spot(d.x, d.z, d.team === "hero" ? 2.5 : 1.6, TEAM[d.team]);
  spot(ball[0], ball[2], 1.2, "#ffffff");
}

export default function MatchStage({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useRef<HTMLCanvasElement>(null);
  const radar = useRef<HTMLCanvasElement>(null);
  const wipe = useRef<HTMLDivElement>(null);
  const minute = useRef<HTMLSpanElement>(null);
  const loading = useRef<HTMLParagraphElement>(null);
  const controls = useRef({ play: () => {}, pause: () => {}, next: () => {} });
  const [playing, setPlaying] = useState(false);
  const [last, setLast] = useState(false);
  const [score, setScore] = useState({ goals: 0, stops: 0 });
  const [call, setCall] = useState<{ id: number; result: ShotResult } | null>(
    null,
  );

  useEffect(() => {
    const story = root.current!;
    let view = canvas.current!;
    const field = view.parentElement!;
    const html = document.documentElement;
    // Phones ask for less motion when they're saving battery, too: the match
    // stands still for them until someone presses play.
    let still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const chapters = [
      ...story.querySelectorAll<HTMLElement>("[data-chapter]"),
    ].map((el) => ({
      el,
      pin: el.querySelector<HTMLElement>(".chapter-pin")!,
      top: 0,
      height: 1,
      shown: -1,
      reading: readingTime(el.textContent?.trim().split(/\s+/).length ?? 0),
    }));
    const final = chapters.length - 1;
    const shootButton = story.querySelector<HTMLElement>("[data-shoot]");
    let stage: Stage | null = null;
    let gone = false;
    let callTimer = 0;
    let chapter = 0;

    /* Scrolling turns the pages; the match runs at its own speed behind them. */
    const read = () => {
      const y = -story.getBoundingClientRect().top;
      const screen = window.innerHeight;
      let i = 0;
      while (i < final && y + screen * 0.5 >= chapters[i + 1].top) i++;
      if (i !== chapter) {
        chapter = i;
        setLast(i === final);
        stage?.setChapter(i);
      }
      for (const c of chapters) {
        const off =
          y < c.top
            ? (c.top - y) / screen
            : Math.max(0, (y - (c.top + c.height - screen)) / screen);
        const shown = clamp(1.2 - off * 2.6);
        if (shown === c.shown) continue;
        c.shown = shown;
        c.pin.style.opacity = shown.toFixed(3);
      }
      html.toggleAttribute(
        "data-past-match",
        // The header goes solid before the scoreboard slides under it.
        y > story.offsetHeight - Math.max(screen * 0.12, 150),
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
    const go = (to: number) => {
      const i = clamp(to, 0, final);
      window.scrollTo({
        top: window.scrollY + story.getBoundingClientRect().top + chapters[i].top + 2,
        behavior: still ? "instant" : "smooth",
      });
    };

    /** After the penalty the page goes on, whatever people expect. */
    const leave = () =>
      document
        .getElementById("corners")
        ?.scrollIntoView({ behavior: still ? "instant" : "smooth" });

    /* Autoplay: read, turn the page, repeat, until the visitor takes over. */
    let auto = false;
    let restedAt = 0;
    const pause = () => {
      if (!auto) return;
      auto = false;
      setPlaying(false);
    };
    const play = (to = chapter === final ? 0 : chapter + 1) => {
      if (auto) return;
      still = false;
      stage?.wake();
      auto = true;
      setPlaying(true);
      restedAt = performance.now();
      go(to);
    };
    controls.current = { play: () => play(), pause, next: () => (chapter === final ? leave() : go(chapter + 1)) };
    const turnPage = (now: number, settled: boolean) => {
      if (!settled) restedAt = 0;
      else if (!restedAt) restedAt = now;
      else if (
        now - restedAt >
        chapters[chapter].reading + (chapter === final ? PENALTY_WAIT : 0)
      ) {
        if (chapter === final) {
          pause();
          return leave();
        }
        restedAt = now;
        go(chapter + 1);
      }
    };

    let shownMinute = -1;
    let radarAt = 0;
    let wasSettled = false;
    let wasLoading = false;
    const tick = (time: number, ball: Vec3, dots: () => Dot[]) => {
      const now = performance.now();
      const settled = stage?.settled() ?? false;
      if (settled !== wasSettled) {
        wasSettled = settled;
        story.toggleAttribute("data-settled", settled);
      }
      if (auto) turnPage(now, settled);
      const m = minuteAt(time);
      if (m !== shownMinute && minute.current) {
        shownMinute = m;
        minute.current.textContent = `${m}′`;
      }
      if (now - radarAt > 66 && radar.current?.offsetParent) {
        radarAt = now;
        drawRadar(radar.current, dots(), ball);
      }
      const power = stage?.power() ?? 0;
      if (power > 0 || wasLoading) {
        wasLoading = power > 0;
        shootButton?.style.setProperty("--power", power.toFixed(3));
      }
    };

    /* Input */
    let holding = false;
    const hold = (x?: number, y?: number) => {
      holding = stage?.press(x, y) ?? false;
    };
    const letGo = () => {
      if (holding) stage?.release();
      holding = false;
    };
    const onCancel = () => {
      if (holding) stage?.cancel();
      holding = false;
    };
    const within = (event: Event, selector: string) =>
      event.target instanceof Element && !!event.target.closest(selector);
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      if (within(event, "[data-shoot]")) hold();
      else if (within(event, ".match-canvas")) hold(event.clientX, event.clientY);
    };
    const onMove = (event: PointerEvent) => {
      if (!within(event, ".match-canvas")) return;
      if (event.pointerType !== "touch" || holding)
        stage?.aimAt(event.clientX, event.clientY);
    };
    const onClick = (event: MouseEvent) => {
      if (within(event, "[data-kickoff]")) {
        event.preventDefault();
        delete html.dataset.kickoff;
        play();
      } else if (within(event, "[data-shoot]") && event.detail === 0) {
        // Clicks from assistive tech arrive without a press.
        if (stage && !stage.shoot()) stage.press();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (within(event, "[data-shoot]") && (event.key === " " || event.key === "Enter")) {
        event.preventDefault();
        if (!event.repeat) hold();
        return;
      }
      if (event.key === "Tab" || event.key === "Enter" || event.key === " ") return;
      pause();
      if (html.hasAttribute("data-past-match") || event.altKey || event.metaKey || event.ctrlKey)
        return;
      if (event.key === "ArrowRight") controls.current.next();
      else if (event.key === "ArrowLeft") go(chapter - 1);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (!within(event, "[data-shoot]")) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        letGo();
      }
    };
    const onTouch = (event: TouchEvent) => {
      if (!within(event, ".match-hud, [data-kickoff]")) pause();
    };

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
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("pointerup", letGo);
    window.addEventListener("pointercancel", onCancel);
    story.addEventListener("click", onClick);
    story.addEventListener("pointerdown", onDown);
    field.addEventListener("pointermove", onMove);
    measure();
    // Someone who tapped Kick off before this page was awake gets their match.
    if ("kickoff" in html.dataset) {
      delete html.dataset.kickoff;
      play(1);
    }

    /** Hands the match to whoever draws it from here on, mid-move if need be. */
    const take = (next: Stage) => {
      const from = stage?.time() ?? 0;
      stage?.stop();
      stage = next;
      stage.setNight(isNight());
      stage.setChapter(chapter);
      if (!still) stage.wake();
      if (from > 0) stage.jump(from);
      measure();
      // Observing again reports at once whether it's on screen, and starts it.
      viewWatch.unobserve(field);
      viewWatch.observe(field);
    };
    /* The pen drawing keeps going without the stadium. */
    const made = new Set<Stage>();
    let sketch: Stage | null = null;
    const cover = () => {
      delete story.dataset.ready;
      if (sketch && stage !== sketch) take(sketch);
    };
    const report = openReport(field);
    report.note("page awake");

    const family = `${getComputedStyle(html).getPropertyValue("--font-display").trim()}, Arial, sans-serif`;
    const show = {
      font: family,
      onTick: tick,
      onWipe: () => {
        if (still) return;
        // Covers the screen from 0.26 s to 0.38 s; the cut lands at 0.3 s.
        wipe.current?.animate(
          [
            {
              transform: "translateX(-105%) skewX(-16deg)",
              visibility: "visible",
              easing: "ease-out",
            },
            { transform: "translateX(0) skewX(-16deg)", offset: 0.38 },
            {
              transform: "translateX(0) skewX(-16deg)",
              offset: 0.55,
              easing: "ease-in",
            },
            {
              transform: "translateX(105%) skewX(-16deg)",
              visibility: "visible",
            },
          ],
          { duration: 690 },
        );
      },
      onResult: (result: ShotResult) => {
        setScore((s) =>
          result === "goal"
            ? { ...s, goals: s.goals + 1 }
            : { ...s, stops: s.stops + 1 },
        );
        setCall({ id: performance.now(), result });
        window.clearTimeout(callTimer);
        callTimer = window.setTimeout(() => setCall(null), 2000);
      },
    };
    import("./board")
      .then(({ createBoard }) => {
        if (gone) return;
        sketch = createBoard(board.current!, { ...show, night: isNight(), reduced: still });
        made.add(sketch);
        if (!("ready" in story.dataset) && !("film" in story.dataset)) take(sketch);
      })
      .catch((error) => console.warn("The drawing board got lost:", error));

    const say = (text: string) => {
      if (loading.current) loading.current.textContent = text;
    };
    /** Nothing better is coming: the drawing plays on. */
    const settle = () => {
      say("This device can’t show it in 3D");
      story.dataset.flat = "";
    };

    /* Phones that can't draw the stadium get the match on film, shot in it. */
    const filmable = () => isPhone() && window.innerHeight > window.innerWidth;
    let rolling = false;
    const roll = async (): Promise<void> => {
      if (gone || rolling) return;
      rolling = true;
      say("The match is loading");
      try {
        const { createFilm } = await import("./film");
        const film = await createFilm(field, { ...show, night: isNight(), reduced: still });
        if (gone) return film.dispose();
        made.add(film);
        take(film);
        story.dataset.film = "";
        report.note("the film is on");
      } catch (error) {
        if (gone) return;
        report.note(`film: ${error instanceof Error ? error.message : String(error)}`);
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          // Saving battery or data, it only plays after a tap.
          rolling = false;
          say("Tap for the real match");
          window.addEventListener("pointerup", () => void roll(), { once: true });
        } else settle();
      }
    };

    /*
     * The stadium. A phone can take its graphics away at any moment, for another
     * app or for want of memory, and some can't manage the full version at all.
     * The drawing covers, and the stadium comes back: lighter, if need be.
     */
    let again = 0;
    const raise = async (light: boolean, tries: number): Promise<void> => {
      if (tries > 0) {
        // Graphics that failed on a canvas seldom start on the same one again.
        const fresh = view.cloneNode() as HTMLCanvasElement;
        view.replaceWith(fresh);
        view = fresh;
      }
      const own = view;
      let built: Stadium | null = null;
      let lost = false;
      let over = false;
      let strikes = 0;
      let since = performance.now();
      let rescue = 0;
      const enter = (): void => {
        if (gone || over || lost || !built) return;
        since = performance.now();
        take(built);
        delete story.dataset.flat;
        story.dataset.ready = "";
        report.note(light ? "3D is on, light version" : "3D is on");
      };
      const giveUp = (reason: unknown): void => {
        if (gone || over) return;
        over = true;
        window.clearTimeout(rescue);
        console.warn("The stadium couldn't open:", reason);
        report.note(`3D stopped: ${reason instanceof Error ? reason.message : String(reason)}`);
        cover();
        if (built) {
          made.delete(built);
          built.dispose();
        }
        // Hands the memory back before anyone tries again.
        const context = own.getContext("webgl2");
        context?.getExtension("WEBGL_lose_context")?.loseContext();
        if (filmable() && (tries > 0 || !context)) {
          rememberFilm();
          void roll();
          return;
        }
        if (tries > 1 || !("WebGL2RenderingContext" in window)) return settle();
        try {
          sessionStorage.setItem(LIGHT_KEY, "1");
        } catch {
          // Private windows may not remember anything.
        }
        again = window.setTimeout(() => void raise(true, tries + 1), 1500 + tries * 3000);
      };
      const await3D = (): void => {
        rescue = window.setTimeout(() => {
          // Nothing comes back while the visitor is in another app.
          if (document.hidden) await3D();
          else giveUp("the graphics didn't come back");
        }, 4000);
      };
      own.addEventListener("webglcontextlost", () => {
        if (gone || over) return;
        lost = true;
        report.note(document.hidden ? "graphics lost in the background" : "graphics lost");
        cover();
        // Lost again right after it started: this version is too much for it.
        if (!document.hidden && performance.now() - since < 15000 && ++strikes > 1)
          giveUp("the graphics were lost twice");
        else await3D();
      });
      own.addEventListener("webglcontextrestored", () => {
        if (gone || over) return;
        window.clearTimeout(rescue);
        lost = false;
        report.note("graphics back");
        // The renderer hears of it after us, and has to pick itself up first.
        window.setTimeout(() => void built?.warm().then(enter, giveUp));
      });
      try {
        const [{ createStage }] = await Promise.all([
          stadiumCode(),
          // The letters on the boards can do without it; the match can't wait.
          Promise.race([
            document.fonts?.load(`800 40px ${family}`),
            new Promise((late) => window.setTimeout(late, 4000)),
          ]),
        ]);
        if (gone) return;
        report.note(light ? "building the light 3D" : "building the 3D");
        const next = await createStage(own, {
          ...show,
          light,
          onStep: report.note,
          onShare: (share) => {
            if (!over) say(`The 3D match is loading: ${Math.round(share * 100)}%`);
          },
          // The clock on the wall isn't his until he's out there.
          onTick: (time, ball, dots) => {
            if (built && stage === built) tick(time, ball, dots);
          },
          night: isNight(),
          reduced: still,
        });
        if (gone || over) return next.dispose();
        built = next;
        made.add(next);
        enter();
      } catch (error) {
        giveUp(error);
      }
    };
    let light = false;
    try {
      light = sessionStorage.getItem(LIGHT_KEY) === "1";
    } catch {
      // Then it finds out again.
    }
    // With ?why it tries the stadium again, to tell what happens.
    if (filmable() && needsFilm() && !report.on) void roll();
    else void raise(light, 0);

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
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointerup", letGo);
      window.removeEventListener("pointercancel", onCancel);
      story.removeEventListener("click", onClick);
      story.removeEventListener("pointerdown", onDown);
      field.removeEventListener("pointermove", onMove);
      html.removeAttribute("data-past-match");
      window.clearTimeout(again);
      report.close();
      for (const each of made) each.dispose();
    };
  }, []);

  return (
    <div className="match" ref={root}>
      <div className="match-view">
        <div className="match-poster" aria-hidden="true" />
        <canvas ref={board} className="match-sketch" aria-hidden="true" />
        <canvas ref={canvas} className="match-canvas" aria-hidden="true" />
        <div className="match-shade" aria-hidden="true" />
        <p className="match-loading" ref={loading} aria-hidden="true">
          The 3D match is loading
        </p>
        {call && (
          <p
            key={call.id}
            className={`match-call ${call.result === "goal" ? "is-goal" : ""}`}
            aria-hidden="true"
          >
            {CALLS[call.result]}
          </p>
        )}
        <div className="match-wipe" ref={wipe} aria-hidden="true" />
        <div className="match-hud">
          <canvas
            ref={radar}
            className="match-radar"
            width={436}
            height={288}
            aria-hidden="true"
          />
          <div className={`match-board ${last ? "is-last" : ""}`}>
            <span className="match-team">KAM</span>
            <span className="match-score">
              {score.goals}–{score.stops}
            </span>
            <span className="match-team away">BUG</span>
            <span className="match-minute" ref={minute}>
              0′
            </span>
            <button
              type="button"
              className="match-control match-play"
              aria-label={playing ? "Pause the match" : "Play the match"}
              onClick={() =>
                playing ? controls.current.pause() : controls.current.play()
              }
            >
              {playing ? (
                <Pause size={15} fill="currentColor" />
              ) : (
                <Play size={15} fill="currentColor" />
              )}
              <span aria-hidden="true">{playing ? "Pause" : "Play"}</span>
            </button>
            <button
              type="button"
              className="match-control match-next"
              aria-label={
                last
                  ? "More below: projects, experience, skills and blog"
                  : "Next play"
              }
              onClick={() => {
                controls.current.pause();
                controls.current.next();
              }}
            >
              {last ? (
                <>
                  More below <ArrowDown size={18} aria-hidden="true" />
                </>
              ) : (
                <ChevronsRight size={18} />
              )}
            </button>
          </div>
        </div>
        <p className="sr-only" role="status">
          {call ? CALLS[call.result] : ""}
        </p>
      </div>
      <div className="match-chapters">{children}</div>
    </div>
  );
}
