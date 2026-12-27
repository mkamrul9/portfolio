import {
  BALL_RADIUS,
  CONES,
  CUTS,
  END,
  HOLDS,
  PENALTY_MARK,
  PENALTY_SPOT,
  ballAt,
  bump,
  cameraAt,
  clamp,
  heroAt,
  heroHeading,
  keepAway,
  laneAt,
  lerp,
  smooth,
  type Vec2,
  type Vec3,
} from "./tape";
import { Agent, BLUES, OFFICIAL, REDS, alone, keepApart, readTheGame, type Scene } from "./team";
import { GOAL_HALF, GOAL_LINE, Penalty, RUN_UP, type ShotResult } from "./penalty";
import type { Player } from "./player";
import type { Dot, Stage } from "./stage";

/**
 * The same match, seen from the gantry and drawn with a pen: no 3D, next to
 * nothing to download. It plays from the first tap while the stadium loads, and
 * all the way through on a phone that can't draw the stadium.
 */

type Kit = { shirt: string; trim: string; shorts: string; socks: string; ink: string };
const BLUE: Kit = { shirt: "#2340d9", trim: "#ffcf3f", shorts: "#f4f1e8", socks: "#2340d9", ink: "#fff" };
const RED: Kit = { shirt: "#e4472a", trim: "#1d2029", shorts: "#1d2029", socks: "#e4472a", ink: "#fff" };
const GREEN: Kit = { shirt: "#20c08a", trim: "#14322b", shorts: "#14322b", socks: "#20c08a", ink: "#10241f" };
const ORANGE: Kit = { shirt: "#f08a24", trim: "#2b1a0c", shorts: "#2b1a0c", socks: "#f08a24", ink: "#2b1a0c" };
const BLACK: Kit = { shirt: "#17191f", trim: "#ffcf3f", shorts: "#101218", socks: "#17191f", ink: "#17191f" };
const SKINS = ["#8a5a3c", "#c98f66", "#6f4630", "#e0ac84"];

const PACE = 0.95;
const TRAPS = [2, 3, 4, 5, 6, 7, 8, 10];
const WIPE = 0.3;
/** Seconds between touches when he keeps the ball up. */
const JUGGLE = 0.62;
/** From above, the ground looks a little shorter than it is wide. */
const TILT = 0.84;
const WORDS = ["", "Ishwardi", "Rajshahi", "RUET", "PyTorch", "MSc", "scale", "speed", "secure", "Hong Kong", "1 Dec"];

/** A shirt in a 64 × 64 box, collar at the top. */
const SHIRT = "M23 9 8 16.5 4.5 31l10 2.7V57h35V33.7l10-2.7L56 16.5 41 9c-3.4 5.5-14.6 5.5-18 0Z";

/** Everyone's legs, near enough: how far through a stride, and how fast. */
type Figure = { x: number; z: number; way: number; phase: number; speed: number; kit: Kit; number: string; skin: string; hero?: boolean };

export function createBoard(
  canvas: HTMLCanvasElement,
  options: {
    font: string;
    night: boolean;
    reduced: boolean;
    onResult: (r: ShotResult) => void;
    onWipe: () => void;
    onTick: (time: number, ball: Vec3, dots: () => Dot[]) => void;
  },
): Stage {
  const g = canvas.getContext("2d")!;
  let { night, reduced } = options;
  let width = 0;
  let height = 0;
  let ratio = 1;

  /* ---------- Teams ---------- */

  /** The team only needs somebody to boss about; the drawing is done below. */
  const extra = () =>
    ({
      root: { visible: true },
      aim() {},
      apply() {},
      place() {},
      settle() {},
    }) as unknown as Player;
  const cast = (list: typeof BLUES) =>
    list.map((d) => new Agent(extra(), d.slot, d.jobs, d.number === "1"));
  const blues = cast(BLUES);
  const reds = cast(REDS);
  const official = new Agent(extra(), OFFICIAL.slot, OFFICIAL.jobs);
  const everyone = [...blues, ...reds, official];
  const figures = new Map<Agent, Figure>();
  everyone.forEach((agent, i) => {
    const isBlue = i < blues.length;
    const number = isBlue ? BLUES[i].number : (REDS[i - blues.length]?.number ?? "");
    const kit =
      agent === official ? BLACK : number === "1" ? (isBlue ? ORANGE : GREEN) : isBlue ? BLUE : RED;
    figures.set(agent, { x: 0, z: 0, way: 1, phase: i * 0.37, speed: 0, kit, number, skin: SKINS[i % 4] });
  });
  const me: Figure = { x: 0, z: 0, way: 1, phase: 0, speed: 0, kit: BLUE, number: "9", skin: SKINS[0], hero: true };
  const goalie: Figure = { x: 0, z: 0, way: -1, phase: 0, speed: 0, kit: GREEN, number: "1", skin: SKINS[1] };

  /* ---------- Time ---------- */

  let wanted = 0;
  let head = 0;
  let clock = 0;
  let rate = 0;
  let resting = 0;
  let rested = 0;
  let wipeTo: number | null = null;
  let wipeClock = 0;
  let warned = -1;
  let cutNow = true;

  function advance(dt: number) {
    if (reduced) {
      cutNow ||= head !== HOLDS[wanted];
      head = HOLDS[wanted];
      return;
    }
    if (wipeTo !== null) {
      wipeClock += dt;
      if (wipeClock < WIPE) return;
      head = wipeTo;
      wipeTo = null;
      rate = 0;
      cutNow = true;
      return;
    }
    const goal = HOLDS[wanted];
    const gap = goal - head;
    const keep = gap === 0 && TRAPS.includes(wanted);
    resting = clamp(resting + (keep ? dt * 1.8 : -dt * 4));
    rested = resting > 0 ? rested + dt : 0;
    if (gap === 0 || (resting > 0.02 && !keep)) {
      rate = 0;
      return;
    }
    const ahead = wanted - HOLDS.filter((h) => h <= head + 1e-3).length;
    if (ahead > 2 || ahead < -2) {
      wipeTo = gap > 0 ? Math.max(HOLDS[wanted - 1] + 0.01, goal - 3.6) : goal;
      wipeClock = 0;
      options.onWipe();
      return;
    }
    rate += ((gap > 0 ? (ahead > 0 ? 1.7 : PACE) : -2.4) - rate) * (1 - Math.exp(-dt * 7));
    const next = head + rate * dt;
    for (const cut of CUTS) {
      if (head < cut === goal < cut) continue;
      if (head < cut !== head + rate * WIPE < cut && warned !== cut) {
        options.onWipe();
        warned = cut;
      }
      if (head < cut !== next < cut) {
        cutNow = true;
        warned = -1;
      }
    }
    if ((goal - head) * (goal - next) <= 0) {
      head = goal;
      rate = 0;
    } else head = next;
  }

  /* ---------- Penalty ---------- */

  let shot: Penalty | null = null;
  let pressed: number | null = null;
  let told = false;
  let toldAt = 0;
  const powerNow = () => {
    const m = pressed === null ? 0 : ((clock - pressed) / 0.85) % 2;
    return m < 1 ? m : 2 - m;
  };
  function shoot(target?: { y: number; z: number } | null, power = 0.62) {
    if (head < END || shot) return false;
    const at = target ?? {
      y: 0.3 + Math.random() * 1.8,
      z: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 2.1),
    };
    shot = new Penalty(at, clamp(power, 0.12, 1), goalie.z);
    told = false;
    pressed = null;
    return true;
  }
  function takeIt(dt: number) {
    if (!shot) return;
    const dive = shot.diving();
    const z = lerp(shot.keeperZ, shot.dive.z, dive);
    goalie.z = z;
    shot.update(dt, [
      { at: [GOAL_LINE - 0.35, lerp(1.1, shot.dive.y, dive), z], reach: 0.62, hand: true },
      { at: [GOAL_LINE - 0.35, lerp(1, shot.dive.y * 0.7, dive), lerp(shot.keeperZ, z, 0.7)], reach: 0.5, hand: false },
    ]);
    if (shot.result && !told) {
      told = true;
      toldAt = clock;
      options.onResult(shot.result);
    }
    if (told && clock - toldAt > 2.4) shot = null;
  }

  /* ---------- Drawing ---------- */

  const focus: Vec2 = [0, 0];
  let portrait = true;
  let scale = 13;
  /** Metres to pixels. Up the screen is up the pitch on a phone. */
  const at = (x: number, z: number): Vec2 =>
    portrait
      ? [width * 0.5 + (z - focus[1]) * scale, height * 0.37 - (x - focus[0]) * scale * TILT]
      : [width * 0.68 + (x - focus[0]) * scale, height * 0.52 + (z - focus[1]) * scale * TILT];
  const box = (x1: number, z1: number, x2: number, z2: number) => {
    const [a, b] = at(x1, z1);
    const [c, d] = at(x2, z2);
    g.rect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b));
  };

  function ground() {
    const [dark, light] = night ? ["#17512f", "#1b5c36"] : ["#2f8b3f", "#38984a"];
    g.fillStyle = night ? "#113f26" : "#277a37";
    g.fillRect(0, 0, width, height);
    for (let i = 0; i < 20; i++) {
      g.fillStyle = i % 2 ? dark : light;
      g.beginPath();
      box(-52.5 + i * 5.25, -34, -52.5 + (i + 1) * 5.25 + 0.05, 34);
      g.fill();
    }
    // Advertising boards down both sides.
    for (let i = -9; i < 9; i++)
      for (const side of [-1, 1]) {
        g.fillStyle = i % 2 ? "#2340d9" : "#f4f1e8";
        g.beginPath();
        box(i * 6, side * 37, i * 6 + 6, side * 38.1);
        g.fill();
      }
    g.strokeStyle = "#f8f6ecd9";
    g.lineWidth = Math.max(1.5, scale * 0.13);
    g.beginPath();
    box(-52.5, -34, 52.5, 34);
    box(0, -34, 0, 34);
    for (const s of [-1, 1]) {
      box(s * 52.5, -20.15, s * 36, 20.15);
      box(s * 52.5, -9.16, s * 47, 9.16);
    }
    g.stroke();
    const ring = (x: number, r: number) => {
      const [cx, cy] = at(x, 0);
      g.beginPath();
      g.ellipse(cx, cy, r * scale, r * scale * TILT, 0, 0, Math.PI * 2);
    };
    ring(0, 9.15);
    g.stroke();
    g.fillStyle = "#f8f6ec";
    for (const x of [0, PENALTY_SPOT[0], -PENALTY_SPOT[0]]) {
      ring(x, 0.22);
      g.fill();
    }
    // The goals, nets and all.
    for (const s of [-1, 1]) {
      g.fillStyle = "#f8f6ec2e";
      g.beginPath();
      box(s * GOAL_LINE, -GOAL_HALF, s * (GOAL_LINE + 2.2), GOAL_HALF);
      g.fill();
      g.strokeStyle = "#f8f6ec70";
      g.lineWidth = 1;
      g.beginPath();
      for (let z = -GOAL_HALF; z <= GOAL_HALF + 0.01; z += 0.61) box(s * GOAL_LINE, z, s * (GOAL_LINE + 2.2), z);
      for (let d = 0.55; d <= 2.2; d += 0.55) box(s * (GOAL_LINE + d), -GOAL_HALF, s * (GOAL_LINE + d), GOAL_HALF);
      g.stroke();
      g.strokeStyle = "#fff";
      g.lineWidth = Math.max(3, scale * 0.3);
      g.beginPath();
      box(s * GOAL_LINE, -GOAL_HALF, s * GOAL_LINE, GOAL_HALF);
      g.stroke();
    }
  }

  /** The place names, on the grass just below where he stops. */
  function words() {
    g.textAlign = "center";
    g.textBaseline = "middle";
    WORDS.forEach((word, i) => {
      const shown = word && smooth(HOLDS[i] - 2.4, HOLDS[i] - 1.2, head) * (1 - smooth(HOLDS[i] + 0.6, HOLDS[i] + 1.6, head));
      if (!shown) return;
      const [hx, hz] = heroAt(HOLDS[i]);
      const [x, y] = at(hx, hz);
      let size = scale * (portrait ? 3.8 : 2.8);
      g.font = `800 ${size}px ${options.font}`;
      const room = (portrait ? width * 0.86 : width * 0.42) / g.measureText(word).width;
      if (room < 1) g.font = `800 ${(size *= room)}px ${options.font}`;
      g.fillStyle = `rgba(248,246,236,${0.8 * shown})`;
      g.fillText(word, x, y + Math.max(size * 0.75, height * 0.085));
    });
  }

  const shirtPath = new Path2D(SHIRT);
  /** One player, about 2.6 m tall so you can tell who's who from up here. */
  function draw(f: Figure) {
    const [x, y] = at(f.x, f.z);
    const size = (portrait ? clamp(width * 0.15, 46, 76) : clamp(width * 0.052, 50, 84)) * (f.hero ? 1.22 : 1);
    if (x < -size || x > width + size || y < -size || y > height + size * 2) return;
    const run = clamp(f.speed / 5);
    const swing = Math.sin(f.phase * Math.PI * 2);
    const hop = Math.abs(Math.cos(f.phase * Math.PI * 2)) * run * size * 0.07;
    g.fillStyle = "#00000042";
    g.beginPath();
    g.ellipse(x, y, size * 0.3, size * 0.11, 0, 0, Math.PI * 2);
    g.fill();
    if (f.hero) {
      g.strokeStyle = "#ffcf3f";
      g.lineWidth = Math.max(2, size * 0.055);
      g.beginPath();
      g.ellipse(x, y, size * 0.42, size * 0.17, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.save();
    g.translate(x, y - hop);
    g.rotate(f.way * run * 0.1);
    g.lineCap = "round";
    // Legs: sock and boot, one forward, one back.
    for (const s of [-1, 1]) {
      const reach = s * swing * run * size * 0.2;
      const lift = Math.max(0, s * swing) * run * size * 0.1;
      const hip = s * size * 0.085;
      g.strokeStyle = f.skin;
      g.lineWidth = size * 0.1;
      g.beginPath();
      g.moveTo(hip, -size * 0.36);
      g.lineTo(hip + reach * 0.5, -size * 0.19);
      g.stroke();
      g.strokeStyle = f.kit.socks;
      g.beginPath();
      g.moveTo(hip + reach * 0.5, -size * 0.18);
      g.lineTo(hip + reach, -size * 0.04 - lift);
      g.stroke();
      g.fillStyle = f.hero ? "#ffcf3f" : "#f4f1e8";
      g.beginPath();
      g.ellipse(hip + reach + f.way * size * 0.03, -size * 0.02 - lift, size * 0.085, size * 0.05, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = f.kit.shorts;
    g.fillRect(-size * 0.17, -size * 0.45, size * 0.34, size * 0.17);
    // Shirt and number
    const k = (size * 0.74) / 64;
    g.save();
    g.translate(-32 * k, -size * 1.02);
    g.scale(k, k);
    g.fillStyle = f.skin;
    g.fillRect(6, 29, 7, 11);
    g.fillRect(51, 29, 7, 11);
    g.fillStyle = f.kit.shirt;
    g.fill(shirtPath);
    g.strokeStyle = f.kit.trim;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(23, 9);
    g.bezierCurveTo(26.4, 14.5, 37.6, 14.5, 41, 9);
    g.stroke();
    g.fillStyle = f.kit.ink;
    g.font = `800 25px ${options.font}`;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.fillText(f.number, 32, 45);
    g.restore();
    // Head, from behind: all hair and ears.
    g.fillStyle = f.skin;
    g.beginPath();
    g.arc(0, -size * 1.03, size * 0.125, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#1c1512";
    g.beginPath();
    g.arc(0, -size * 1.055, size * 0.128, Math.PI * 0.94, Math.PI * 2.06);
    g.fill();
    g.restore();
    if (f.hero) {
      const top = y - size * 1.36 + Math.sin(clock * 3) * 2;
      g.fillStyle = "#ffcf3f";
      g.beginPath();
      g.moveTo(x - size * 0.13, top - size * 0.15);
      g.lineTo(x + size * 0.13, top - size * 0.15);
      g.lineTo(x, top);
      g.fill();
    }
  }

  const trail: { x: number; z: number; y: number; t: number }[] = [];
  function drawBall(b: readonly number[]) {
    const [x, y] = at(b[0], b[2]);
    const up = Math.max(0, b[1] - BALL_RADIUS) * scale * 0.8;
    const r = (portrait ? clamp(width * 0.019, 7, 10) : 9) * (1 + b[1] * 0.04);
    g.fillStyle = "#0000004d";
    g.beginPath();
    g.ellipse(x, y + 1, r, r * 0.45, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff";
    g.strokeStyle = "#17200f";
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(x, y - r * 0.8 - up, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#17200f";
    g.beginPath();
    g.arc(x + Math.sin(clock * 9) * r * 0.25, y - r * 0.8 - up + Math.cos(clock * 9) * r * 0.25, r * 0.36, 0, Math.PI * 2);
    g.fill();
  }

  const moveTo = (f: Figure, x: number, z: number, dt: number) => {
    const [dx, dz] = [x - f.x, z - f.z];
    const speed = dt > 0 && !cutNow ? Math.min(9, Math.hypot(dx, dz) / dt) : 0;
    f.speed += (speed - f.speed) * (cutNow ? 1 : 1 - Math.exp(-dt * 10));
    f.phase += (f.speed * dt) / 3;
    const across = portrait ? dz : dx;
    if (Math.abs(across) > 0.004) f.way = Math.sign(across);
    [f.x, f.z] = [x, z];
  };

  function render(dt: number) {
    clock += dt;
    const before = head;
    advance(dt);
    const t = head;
    const hero = heroAt(t);
    const heading = heroHeading(t);
    const b = ballAt(t);
    const beside = (ahead: number, right: number): Vec3 => [
      hero[0] + Math.sin(heading) * ahead - Math.cos(heading) * right,
      BALL_RADIUS,
      hero[1] + Math.cos(heading) * ahead + Math.sin(heading) * right,
    ];
    const bait = beside(0.44, 0.08);
    if (resting > 0) {
      const { ahead, right } = keepAway(rested);
      const spot = beside(ahead, right);
      b[0] = lerp(b[0], spot[0], resting);
      b[2] = lerp(b[2], spot[2], resting);
    }
    // At the training pitch he keeps it up while you read.
    if (wanted === 1 && t === HOLDS[1] && !reduced) {
      const u = (clock % JUGGLE) / JUGGLE;
      b[1] = 0.35 + 3.2 * u * (1 - u);
    }

    const empty = alone(t);
    if (!empty) {
      const next = CUTS.find((cut) => cut > t) ?? END;
      const soon = Math.min(t + 0.95, next - 0.02);
      const eye = cameraAt(t).position;
      const then = cameraAt(soon).position;
      const scene: Scene = {
        t,
        dt: Math.min(0.1, Math.max(dt, t - before)),
        clock,
        ball: b,
        hero,
        heading,
        ankles: [0, 1].map(() => ({ x: hero[0], y: 0.1, z: hero[1] })),
        resting,
        rested,
        bait,
        lane: resting > 0 ? [[b[0], b[2]]] : laneAt(t),
        eye: [eye[0], eye[2]],
        soon: { eye: [then[0], then[2]], hero: heroAt(soon) },
        settle: cutNow,
        sees: () => true,
      };
      readTheGame(blues, reds, scene);
      for (const agent of everyone) agent.update(scene);
      keepApart(everyone, scene);
      for (const agent of everyone) moveTo(figures.get(agent)!, agent.x, agent.z, dt);
    }

    /* The penalty */
    const last = t >= CUTS[2];
    if (!last) shot = null;
    let mine: Vec2 = hero;
    if (last) {
      goalie.x = GOAL_LINE - 0.35;
      if (!shot) goalie.z = Math.sin(clock * 1.3) * 0.7;
      takeIt(dt);
      if (shot) {
        const u = smooth(0, RUN_UP, shot.time);
        mine = [
          lerp(PENALTY_MARK[0], PENALTY_SPOT[0] - 0.35, u),
          lerp(PENALTY_MARK[1], PENALTY_SPOT[1] - 0.2, u),
        ];
      }
    }
    const ball: readonly number[] = shot ? shot.ball : b;
    moveTo(me, mine[0], mine[1], dt);

    /* Camera: it follows the ball and him, a beat behind. */
    const aim: Vec2 = last
      ? [portrait ? 45.5 : 44, 0]
      : [lerp(ball[0], mine[0], 0.55), lerp(ball[2], mine[1], 0.55)];
    const k = cutNow ? 1 : 1 - Math.exp(-dt * 3.4);
    focus[0] += (aim[0] - focus[0]) * k;
    focus[1] += (aim[1] - focus[1]) * k;
    if (cutNow) trail.length = 0;
    trail.push({ x: ball[0], z: ball[2], y: ball[1], t: clock });
    while (trail.length && clock - trail[0].t > 0.7) trail.shift();

    canvas.style.opacity = t > 0.02 || shot ? "1" : "0";
    if (width) {
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      const close = 1 + 0.22 * bump(t, CUTS[0] - 0.01, (CUTS[0] + CUTS[1]) / 2, CUTS[1] + 0.01);
      scale = (portrait ? width / (last ? 21 : 22) : width / 42) * close;
      ground();
      words();
      if (t >= CUTS[0] && t < CUTS[1])
        for (const [cx, cz] of CONES) {
          const [x, y] = at(cx, cz);
          g.fillStyle = "#ff7a1f";
          g.beginPath();
          g.moveTo(x - 9, y);
          g.lineTo(x + 9, y);
          g.lineTo(x, y - 24);
          g.fill();
        }
      g.lineCap = "round";
      for (let i = 1; i < trail.length; i++) {
        const [from, to] = [trail[i - 1], trail[i]];
        const [x1, y1] = at(from.x, from.z);
        const [x2, y2] = at(to.x, to.z);
        g.strokeStyle = `rgba(255,207,63,${(0.75 * i) / trail.length})`;
        g.lineWidth = (6 * i) / trail.length;
        g.beginPath();
        g.moveTo(x1, y1 - Math.max(0, from.y - 0.1) * scale * 0.8);
        g.lineTo(x2, y2 - Math.max(0, to.y - 0.1) * scale * 0.8);
        g.stroke();
      }
      const cast: Figure[] = [me];
      if (last) cast.push(goalie);
      else if (!empty)
        for (const [agent, figure] of figures) if (agent.player.root.visible) cast.push(figure);
      const depth = (f: Figure) => at(f.x, f.z)[1];
      for (const f of cast.sort((p, q) => depth(p) - depth(q))) draw(f);
      drawBall(ball);
    }
    cutNow = false;

    options.onTick(t, [ball[0], ball[1], ball[2]], () => [
      ...(empty
        ? []
        : everyone
            .filter((a) => a !== official)
            .map((a): Dot => ({ x: a.x, z: a.z, team: blues.includes(a) ? "blue" : "red" }))),
      { x: mine[0], z: mine[1], team: "hero" },
    ]);
  }

  let running = false;
  let frame = 0;
  let past = 0;
  function loop(now: number) {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.1, Math.max(0, (now - past) / 1000));
    past = now;
    render(dt);
  }

  return {
    setChapter(next: number) {
      wanted = clamp(next, 0, HOLDS.length - 1);
    },
    settled: () => wipeTo === null && head === HOLDS[wanted],
    time: () => head,
    jump(to: number) {
      head = clamp(to, 0, END);
      wipeTo = null;
      cutNow = true;
    },
    setNight(next: boolean) {
      night = next;
    },
    wake() {
      reduced = false;
    },
    resize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || (w === width && h === height)) return;
      [width, height] = [w, h];
      portrait = w / h < 0.95;
      ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * ratio;
      canvas.height = h * ratio;
    },
    start() {
      if (running) return;
      running = true;
      past = performance.now();
      frame = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      cancelAnimationFrame(frame);
    },
    // From up here you can't pick a corner: he picks one himself.
    aimAt() {},
    power: powerNow,
    press() {
      if (wanted === HOLDS.length - 1 && head < CUTS[2] && wipeTo === null) {
        wipeTo = CUTS[2] + 0.01;
        wipeClock = 0;
        options.onWipe();
        return false;
      }
      if (head < END || shot) return false;
      pressed = clock;
      return true;
    },
    release() {
      if (pressed === null) return;
      shoot(null, clock - pressed < 0.18 ? 0.62 : powerNow());
    },
    cancel() {
      pressed = null;
    },
    shoot,
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
    },
  };
}
