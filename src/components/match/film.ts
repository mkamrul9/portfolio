import { HOLDS, clamp, lerp, type Vec3 } from "./tape";
import { FILM, type Clip } from "./film-cuts";
import type { ShotResult } from "./penalty";
import type { Dot, Stage } from "./stage";

/**
 * The same match on film, for phones that can't draw the stadium themselves. It
 * was shot in the real one, frame by frame: every play, a few seconds of every
 * pause to go round in, and five penalties to pick from.
 */

const LAST = HOLDS.length - 1;
/** The wipe covers the screen this long after it sets off, in seconds. */
const COVERED = 0.3;
/** The picture's own size; on its side, a phone shows a band of it. */
const WIDE = 544;
const TALL = 800;
const SOURCE = (night: boolean) => `/match/film-${night ? "night" : "day"}.mp4`;

export async function createFilm(
  field: HTMLElement,
  options: {
    night: boolean;
    reduced: boolean;
    onResult: (r: ShotResult) => void;
    onWipe: () => void;
    onTick: (time: number, ball: Vec3, dots: () => Dot[]) => void;
  },
): Promise<Stage> {
  let { night, reduced } = options;
  let list = FILM[night ? "night" : "day"];

  const box = document.createElement("div");
  box.className = "match-film";
  box.setAttribute("aria-hidden", "true");
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  // Older iPhones only go by the attributes.
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.preload = "auto";
  video.disablePictureInPicture = true;
  // The last picture before a cut, fading out over the first one after it.
  const veil = document.createElement("canvas");
  veil.width = WIDE;
  veil.height = TALL;
  box.append(video, veil);
  field.querySelector(".match-canvas")!.before(box);

  let running = false;
  let frame = 0;
  let wanted = 0;
  /** The chapter on screen, and which part of it. */
  let at = 0;
  let part: "play" | "hold" | "shot" = "hold";
  let shot: Clip | null = null;
  let told = false;
  let pressed: number | null = null;
  let side = 0;
  /** The wipe that has already been across. */
  let wiped = -1;
  let cutting = 0;
  let nudged = 0;

  /* ---------- The projector ---------- */

  /** Remembers this picture; between two of them there's none to be had. */
  function keep() {
    if (video.readyState >= 2) veil.getContext("2d")?.drawImage(video, 0, 0, veil.width, veil.height);
  }
  /** Holds it up until the film has found its next one. */
  function freeze() {
    keep();
    veil.style.transition = "none";
    veil.style.opacity = "1";
  }
  function seek(to: number, soft = true) {
    if (soft) freeze();
    else keep();
    wiped = -1;
    video.currentTime = to;
  }
  video.addEventListener("seeked", () => {
    veil.style.transition = "opacity 0.2s";
    veil.style.opacity = "0";
  });

  /** Where the tape would be, for the clock and for whoever takes over. */
  function time() {
    if (part !== "play" || at === 0) return HOLDS[at];
    const [from, to] = list.plays[at];
    return lerp(HOLDS[at - 1], HOLDS[at], clamp((video.currentTime - from) / (to - from)));
  }

  function jump(to: number) {
    const i = HOLDS.findIndex((h) => h >= to - 1e-3);
    at = i < 0 ? LAST : i;
    shot = null;
    if (at === 0 || HOLDS[at] - to < 1e-3) {
      part = "hold";
      seek(list.holds[at][0], false);
      return;
    }
    part = "play";
    const [from, end] = list.plays[at];
    seek(lerp(from, end, (to - HOLDS[at - 1]) / (HOLDS[at] - HOLDS[at - 1])), false);
  }

  /** Straight to another part of the match, behind the wipe. */
  function cut(rest: boolean) {
    if (cutting) return;
    options.onWipe();
    cutting = window.setTimeout(() => {
      cutting = 0;
      const back = wanted <= at;
      at = wanted;
      shot = null;
      part = rest || back || at === 0 ? "hold" : "play";
      const [from, to] = list.plays[at];
      seek(part === "hold" ? list.holds[at][0] : Math.max(from, to - 4), false);
    }, COVERED * 1000);
  }

  function follow() {
    if (cutting || video.seeking) return;
    const now = video.currentTime;
    // The penalty has more to say below: its picture moves up, to keep the ball clear.
    const spot = list.wipes[list.wipes.length - 1] + COVERED;
    box.toggleAttribute("data-spot", at === LAST && (part !== "play" || now >= spot));
    if (reduced) {
      if (at !== wanted || part !== "hold") {
        at = wanted;
        part = "hold";
        seek(list.holds[at][0], false);
      }
      return;
    }
    // Each wipe was filmed as it set off; a film in a hurry needs it sooner.
    for (const w of list.wipes) {
      const cutAt = w + COVERED;
      if (w === wiped || now >= cutAt || now < cutAt - COVERED * video.playbackRate) continue;
      wiped = w;
      options.onWipe();
    }

    if (shot && part === "shot") {
      if (wanted !== at) return cut(false);
      if (!told && now >= shot.call) {
        told = true;
        options.onResult(shot.result);
      }
      if (now < shot.to) return;
      shot = null;
      part = "hold";
      return seek(list.holds[at][0]);
    }

    const [rest, restEnd] = list.holds[at];
    if (part === "play" && now >= list.plays[at][1]) part = "hold";
    const ahead = wanted - at;
    // Hurry along when the reader is already further on.
    const pace = ahead > 0 && part === "play" ? 1.7 : 1;
    if (video.playbackRate !== pace) video.playbackRate = pace;
    if (ahead < 0 || ahead > 2) return cut(false);
    if (part === "play") return;
    if (ahead > 0) {
      at++;
      part = "play";
      seek(list.plays[at][0]);
    } else if (now >= restEnd) seek(rest);
  }

  function loop() {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    // Coming back from another app can leave a film paused.
    const now = performance.now();
    if (!reduced && video.paused && now - nudged > 700) {
      nudged = now;
      video.play().catch(() => {});
    }
    follow();
    options.onTick(time(), [0, 0, 0], () => []);
  }

  /* ---------- The penalty ---------- */

  const ready = () => at === LAST && wanted === LAST && part === "hold" && !cutting;
  const powerNow = () => {
    const m = pressed === null ? 0 : ((performance.now() - pressed) / 850) % 2;
    return m < 1 ? m : 2 - m;
  };
  function shoot(target?: { y: number; z: number } | null, power = 0.62) {
    if (!ready()) return false;
    const way = target ? Math.sign(target.z) : side || (Math.random() < 0.5 ? -1 : 1);
    // Leathering it goes over; a soft one is no trouble for the keeper.
    const luck = Math.random();
    const over = power > 0.9 ? 0.55 : power > 0.75 ? 0.15 : 0.04;
    const stopped = power < 0.3 ? 0.65 : 0.25;
    const result = luck < over ? "miss" : luck < over + stopped ? "save" : "goal";
    const fits = list.shots.filter((s) => s.result === result);
    shot = fits.find((s) => s.side === way) ?? fits[0] ?? list.shots[0];
    part = "shot";
    told = false;
    pressed = null;
    side = 0;
    seek(shot.from);
    return true;
  }

  const film: Stage = {
    setChapter(next: number) {
      wanted = clamp(next, 0, LAST);
    },
    settled: () => part === "hold" && at === wanted && !cutting,
    time,
    jump,
    setNight(next: boolean) {
      if (next === night) return;
      const spot = time();
      night = next;
      list = FILM[night ? "night" : "day"];
      freeze();
      video.src = SOURCE(night);
      video.addEventListener("loadedmetadata", () => jump(spot), { once: true });
      if (running && !reduced) video.play().catch(() => {});
    },
    wake() {
      reduced = false;
    },
    resize() {},
    start() {
      if (running) return;
      running = true;
      if (!reduced) video.play().catch(() => {});
      frame = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      cancelAnimationFrame(frame);
      video.pause();
    },
    aimAt() {},
    power: powerNow,
    press(x?: number, y?: number) {
      const early = at !== LAST || (part === "play" && video.currentTime < list.wipes[list.wipes.length - 1]);
      if (wanted === LAST && early && !cutting) {
        // Impatient: go straight to the penalty.
        cut(true);
        return false;
      }
      if (!ready()) return false;
      side = 0;
      if (x !== undefined && y !== undefined) {
        const r = video.getBoundingClientRect();
        const [left, top, right, bottom] = list.goal;
        const k = Math.max(r.width / WIDE, r.height / TALL);
        const u = (x - r.left - (r.width - WIDE * k) / 2) / (WIDE * k);
        const v = (y - r.top - (r.height - TALL * k) * 0.3) / (TALL * k);
        if (u < left || u > right || v < top || v > bottom) return false;
        side = u < (left + right) / 2 ? -1 : 1;
      }
      pressed = performance.now();
      return true;
    },
    release() {
      if (pressed === null) return;
      shoot(null, performance.now() - pressed < 180 ? 0.62 : powerNow());
    },
    cancel() {
      pressed = null;
    },
    shoot,
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(cutting);
      video.pause();
      video.removeAttribute("src");
      video.load();
      box.remove();
    },
  };

  // iPhones fetch nothing until they're told to play; a refusal shows here too.
  try {
    video.src = SOURCE(night);
    await video.play();
    if (!running) video.pause();
  } catch (error) {
    film.dispose();
    throw error;
  }
  return film;
}
