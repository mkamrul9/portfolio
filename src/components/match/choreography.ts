/**
 * The whole match as pure functions of one number, `t`.
 *
 * t = chapter index + progress through that chapter, so scrolling back rewinds
 * the play exactly. Nothing here touches three.js or the DOM.
 *
 * Pitch space is metres: x runs goal to goal (-52.5…52.5, attacking +x),
 * z runs touchline to touchline (-34…34).
 */
export type Vec2 = [x: number, z: number];
export type Vec3 = [x: number, y: number, z: number];

export const CHAPTER = {
  kickoff: 0,
  academy: 1,
  openSource: 2,
  projects: 3,
  sugarclass: 9,
  hoplon: 10,
  shot: 11,
} as const;
export const CHAPTER_COUNT = 12;
export const DEFENDER_COUNT = 6;
export const PENALTY_SPOT: Vec2 = [41.5, 0];
export const BALL_RADIUS = 0.15;

export const clamp = (v: number, lo = 0, hi = 1) =>
  Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** 0 → 1 → 0 bump centred on `mid`. */
export const bump = (t: number, from: number, mid: number, to: number) =>
  t < mid ? smooth(from, mid, t) : 1 - smooth(mid, to, t);

/** Monotone cubic interpolation (never overshoots a key). */
export function track(keys: number[][]) {
  const n = keys.length;
  const dims = keys[0].length - 1;
  const tangents = keys.map(() => new Array<number>(dims).fill(0));
  for (let d = 1; d <= dims; d++) {
    const slope: number[] = [];
    for (let i = 0; i < n - 1; i++)
      slope.push((keys[i + 1][d] - keys[i][d]) / (keys[i + 1][0] - keys[i][0]));
    for (let i = 1; i < n - 1; i++) {
      const a = slope[i - 1];
      const b = slope[i];
      tangents[i][d - 1] = a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    }
  }
  return (t: number): number[] => {
    if (t <= keys[0][0]) return keys[0].slice(1);
    if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
    let i = 0;
    while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0];
    const k = (t - keys[i][0]) / h;
    const k2 = k * k;
    const k3 = k2 * k;
    return tangents[i].map(
      (m, d) =>
        (2 * k3 - 3 * k2 + 1) * keys[i][d + 1] +
        (k3 - 2 * k2 + k) * h * m +
        (-2 * k3 + 3 * k2) * keys[i + 1][d + 1] +
        (k3 - k2) * h * tangents[i + 1][d],
    );
  };
}

/* ---------- The dribble: a diagonal run past six defenders ---------- */

const RUN_START: Vec2 = [-1.5, -18.8];
const RUN_END: Vec2 = [22, 24];
const RUN_LENGTH = Math.hypot(
  RUN_END[0] - RUN_START[0],
  RUN_END[1] - RUN_START[1],
);
export const RUN_DIR: Vec2 = [
  (RUN_END[0] - RUN_START[0]) / RUN_LENGTH,
  (RUN_END[1] - RUN_START[1]) / RUN_LENGTH,
];
/** Distance along the run + sideways offset → pitch position. */
const onRun = (s: number, side: number): Vec2 => [
  RUN_START[0] + RUN_DIR[0] * s + RUN_DIR[1] * side,
  RUN_START[1] + RUN_DIR[1] * s - RUN_DIR[0] * side,
];
export const defenderTime = (k: number) => CHAPTER.projects + k + 0.15;
const defenderAt = (k: number) => 4.5 + 7.8 * k;
export const defenderSpot = (k: number): Vec2 => onRun(defenderAt(k), 0);

export type Move =
  | "stepover"
  | "roulette"
  | "nutmeg"
  | "onetwo"
  | "knock"
  | "scoop";
export const MOVES: Move[] = [
  "stepover",
  "roulette",
  "nutmeg",
  "onetwo",
  "knock",
  "scoop",
];
/** Which side of defender k the runner goes. */
const SIDE = [1.15, -1.15, 1.25, -1.1, 1.2, -1.2];

/* ---------- Paths ---------- */

export const CONES: Vec2[] = Array.from({ length: 6 }, (_, i) => [
  -41 + i * 3,
  -16,
]);

const heroKeys: number[][] = [
  [0.98, -44, -16],
  [1.03, -43.7, -16],
  ...CONES.map(([x, z], i) => [1.12 + i * 0.11, x, z + (i % 2 ? -1.15 : 1.15)]),
  [1.85, -21, -16.5],
  [2.05, -18.5, -18],
  [2.3, -12, -20.5],
  [2.55, -6, -21.5],
  [2.72, -3, -20.8],
];
for (let k = 0; k < DEFENDER_COUNT; k++) {
  const at = defenderAt(k);
  const tk = defenderTime(k);
  const side = SIDE[k];
  heroKeys.push(
    [tk - 0.32, ...onRun(at - 3.4, 0)],
    [tk - 0.13, ...onRun(at - 1.35, -side * 0.3)],
    [tk, ...onRun(at + 0.05, side)],
    [tk + 0.2, ...onRun(at + 1.9, side * 0.6)],
  );
}
heroKeys.push(
  [8.9, ...RUN_END],
  [9.12, 22.8, 25],
  [9.3, 24.5, 22.5],
  [9.6, 28, 12],
  [9.95, 30.8, 0],
  [10.1, 28.5, -0.9],
  [10.3, 24, -2.4],
  [10.44, 20.3, -3.3],
  [10.56, 18.7, -3.5],
  [10.64, 18.9, -3.3],
  [10.72, 21, -1.6],
  [10.82, 27.5, 0.6],
  [10.96, 39, 1.4],
  [11.02, 39.7, 1.5],
);
const heroTrack = track(heroKeys);
export const heroAt = (t: number) => heroTrack(t) as Vec2;

export const MATE_A: Vec2 = [-12, -10];
export const MATE_B: Vec2 = [-3, -11];
export const MATE_ONE_TWO: Vec2 = onRun(defenderAt(3) + 0.3, 5.2);
export const MATE_LONG: Vec2 = [32, -20];

const thiefTrack = track([
  [9.45, 37, -9],
  [9.97, 31, -4.9],
  [10.2, 26, -3.9],
  [10.42, 20.9, -3.3],
  [10.52, 19.4, -3],
]);
export const thiefAt = (t: number) => thiefTrack(t) as Vec2;

/** Movement direction, falling back to `idle` when standing still. */
export function headingOf(
  at: (t: number) => Vec2,
  t: number,
  idle: Vec2,
): { dir: Vec2; speed: number } {
  const e = 0.012;
  const a = at(t - e);
  const b = at(t + e);
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const x = dx + idle[0] * 0.02;
  const z = dz + idle[1] * 0.02;
  const len = Math.hypot(x, z) || 1;
  return { dir: [x / len, z / len], speed: Math.hypot(dx, dz) / (2 * e) };
}

/** Distance covered by a path up to t: drives stride and ball spin. */
export function odometer(
  at: (t: number) => number[],
  from = 0,
  to = CHAPTER_COUNT,
) {
  const steps = 2400;
  const total = new Float32Array(steps + 1);
  let prev = at(from);
  for (let i = 1; i <= steps; i++) {
    const p = at(from + ((to - from) * i) / steps);
    let sum = 0;
    for (let d = 0; d < p.length; d++) sum += (p[d] - prev[d]) ** 2;
    total[i] = total[i - 1] + Math.sqrt(sum);
    prev = p;
  }
  return (t: number) => {
    const f = clamp((t - from) / (to - from)) * steps;
    const i = Math.min(steps - 1, Math.floor(f));
    return lerp(total[i], total[i + 1], f - i);
  };
}
export const heroDistance = odometer(heroAt, 0.98);
/** Metres per full running cycle (two strides). */
export const STRIDE = 2.6;

/* ---------- Ball ---------- */

const ground = (p: Vec2): Vec3 => [p[0], 0, p[1]];
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [
  lerp(a[0], b[0], k),
  lerp(a[1], b[1], k),
  lerp(a[2], b[2], k),
];

/** Ball at the runner's feet, nudged ahead with every other stride. */
export function dribble(t: number): Vec3 {
  const p = heroAt(t);
  const { dir, speed } = headingOf(heroAt, t, [1, 0]);
  const phase = (heroDistance(t) / STRIDE) * Math.PI * 2;
  const moving = clamp(speed / 12);
  const ahead = 0.5 + moving * (0.16 + 0.16 * Math.sin(phase));
  return [p[0] + dir[0] * ahead, 0, p[1] + dir[1] * ahead];
}

type Flight = {
  t0: number;
  t1: number;
  from: Vec3;
  to: Vec3;
  /** Peak height in metres; 0 rolls along the grass. */
  lift: number;
};
const fly = (f: Flight, t: number): Vec3 => {
  const k = clamp((t - f.t0) / (f.t1 - f.t0));
  // Rolling passes leave the foot fast and slow down; lofted ones don't.
  const travel = f.lift ? k : 1 - (1 - k) ** 1.5;
  const p = mix(f.from, f.to, travel);
  p[1] += f.lift * 4 * k * (1 - k);
  return p;
};

export const KICK_TIME = 0.42;
export const LONG_BALL = { t0: 9.12, t1: 9.6 };
export const TACKLE_TIME = 10.42;

const ballStops: Flight[] = [];
const pass = (t0: number, t1: number, from: Vec3, to: Vec3, lift = 0) =>
  ballStops.push({ t0, t1, from, to, lift });

pass(KICK_TIME, 0.98, [0, 0, 0], dribble(0.98), 9);
const feetA: Vec3 = [MATE_A[0] + 0.1, 0, MATE_A[1] - 0.5];
const feetB: Vec3 = [MATE_B[0] - 0.45, 0, MATE_B[1] - 0.2];
pass(2.05, 2.22, dribble(2.05), feetA);
pass(2.28, 2.42, feetA, feetB);
pass(2.48, 2.7, feetB, dribble(2.7));

// SkillBridge: through the legs.
{
  const s = defenderAt(2);
  const tk = defenderTime(2);
  pass(tk - 0.17, tk + 0.26, dribble(tk - 0.17), ground(onRun(s + 3, 0.6)));
  ballStops[ballStops.length - 1].to = dribble(tk + 0.26);
}
// KanbanSync: a one-two with the other half of the team.
{
  const tk = defenderTime(3);
  const wall = ground([
    MATE_ONE_TWO[0] - RUN_DIR[1] * 0.5,
    MATE_ONE_TWO[1] + RUN_DIR[0] * 0.5,
  ]);
  pass(tk - 0.24, tk - 0.03, dribble(tk - 0.24), wall);
  pass(tk, tk + 0.25, wall, dribble(tk + 0.25));
}
// StreamShare: knock it past one side, run round the other.
{
  const s = defenderAt(4);
  const tk = defenderTime(4);
  const past = ground(onRun(s + 0.4, -1.5));
  pass(tk - 0.2, tk - 0.02, dribble(tk - 0.2), past);
  pass(tk - 0.02, tk + 0.36, past, dribble(tk + 0.36));
}
// ScoopCast: scooped over the top.
{
  const tk = defenderTime(5);
  pass(tk - 0.17, tk + 0.24, dribble(tk - 0.17), dribble(tk + 0.24), 2.7);
}
const strike = dribble(LONG_BALL.t0);
const longFeet: Vec3 = [MATE_LONG[0] - 0.3, 0, MATE_LONG[1] + 0.55];
pass(LONG_BALL.t0, LONG_BALL.t1, strike, [longFeet[0], 1.2, longFeet[2]], 10);
pass(LONG_BALL.t1, 9.68, [longFeet[0], 1.2, longFeet[2]], longFeet);
const thiefBall = (t: number): Vec3 => {
  const p = thiefAt(t);
  const { dir } = headingOf(thiefAt, t, [-1, 0]);
  return [p[0] + dir[0] * 0.55, 0, p[1] + dir[1] * 0.55];
};
pass(9.76, 9.98, longFeet, thiefBall(9.98));
pass(TACKLE_TIME, 10.7, thiefBall(TACKLE_TIME), dribble(10.7), 0.5);
const spot = ground(PENALTY_SPOT);
pass(10.95, 11.04, dribble(10.95), spot);

function ballRaw(t: number): Vec3 {
  if (t < KICK_TIME) return [0, 0, 0];
  if (t >= 11.04) return spot;
  // Between touches the ball rests with whoever received it last.
  let last: Flight | null = null;
  for (const f of ballStops) {
    if (t >= f.t0 && t <= f.t1) return fly(f, t);
    if (t > f.t1) last = f;
  }
  if (t > 2.22 && t < 2.48) return last!.to;
  if (t > 9.6 && t < 9.76) return longFeet;
  if (t > defenderTime(3) - 0.03 && t < defenderTime(3)) return last!.to;
  if (t > 9.98 && t < TACKLE_TIME) return thiefBall(t);
  return dribble(t);
}
export function ballAt(t: number): Vec3 {
  const p = ballRaw(t);
  return [p[0], p[1] + BALL_RADIUS, p[2]];
}

/** Kicks the hero makes, used to swing the right leg on contact. */
export const HERO_KICKS = [
  2.05,
  defenderTime(2) - 0.17,
  defenderTime(3) - 0.24,
  defenderTime(4) - 0.2,
  defenderTime(5) - 0.17,
  LONG_BALL.t0,
];

/* ---------- Camera ---------- */

// t, azimuth°, elevation°, distance, look-at height, focus on ball (0) or hero (1)
const cameraTrack = track([
  [0, 204, 7, 6.6, 1.05, 0],
  [0.36, 196, 7, 6.2, 0.95, 0],
  [0.62, 158, 22, 19, 1, 0],
  [0.98, 84, 15, 11, 1, 0.6],
  [1.3, 66, 13, 10, 0.9, 0.7],
  [1.7, 62, 14, 10.5, 0.9, 0.7],
  [2.0, 96, 25, 15, 0.8, 0.5],
  [2.38, 104, 38, 23, 0.4, 0.2],
  [2.8, 118, 20, 13, 0.8, 0.6],
  [3.15, 138, 10, 8.4, 0.9, 0.7],
  [4.15, 124, 26, 9, 0.8, 0.8],
  [5.15, 92, 8, 8.6, 0.8, 0.5],
  [6.15, 168, 27, 14.5, 0.6, 0.6],
  [7.15, 196, 13, 11.5, 0.8, 0.6],
  [8.15, 136, 6, 8.6, 1.35, 0.6],
  [8.8, 116, 14, 11, 1, 0.6],
  [9.08, 102, 11, 10, 1, 0.6],
  [9.36, 96, 24, 27, 0, 0],
  [9.64, 100, 12, 11, 0.9, 0],
  [9.95, 116, 14, 12, 0.8, 0.2],
  [10.2, 142, 9, 9.5, 0.8, 0.4],
  [10.44, 160, 8, 7.4, 0.55, 0.5],
  [10.7, 178, 13, 10, 0.9, 0.6],
  [11, 180, 9, 9.4, 1.25, 0],
  [12, 180, 9, 9.4, 1.25, 0],
]);
export function cameraAt(t: number) {
  const [az, el, dist, lookY, onHero] = cameraTrack(t);
  // Average the focus over a short window so touches don't shake the frame.
  let x = 0;
  let y = 0;
  let z = 0;
  const taps = 7;
  for (let i = 0; i < taps; i++) {
    const at = t + (i / (taps - 1) - 0.5) * 0.12;
    const b = ballAt(at);
    const h = heroAt(at);
    const k = at < 0.98 ? 0 : onHero;
    x += lerp(b[0], h[0], k);
    y += b[1] * (1 - k);
    z += lerp(b[2], h[1], k);
  }
  const focus: Vec3 = [x / taps, y / taps, z / taps];
  const toGoal = smooth(10.85, 11, t);
  focus[0] += toGoal * 1.6;
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  const position: Vec3 = [
    focus[0] + Math.cos(a) * Math.cos(e) * dist,
    0.25 + focus[1] * 0.75 + Math.sin(e) * dist,
    clamp(focus[2] + Math.sin(a) * Math.cos(e) * dist, -36, 36),
  ];
  const target: Vec3 = [focus[0], focus[1] * 0.85 + lookY, focus[2]];
  return { position, target, distance: dist, azimuth: a };
}

/** Match minute shown on the scoreboard. */
export const minuteAt = (t: number) =>
  Math.min(90, Math.floor((clamp(t, 0, 11) / 11) * 90));

/** One still per chapter, for visitors who prefer reduced motion. */
const STILLS = [0.1, 1.45, 2.36, 3.15, 4.15, 5.12, 6.12, 7.12, 8.17, 9.3, 10.43, 11.2];
export const stillFor = (t: number) =>
  STILLS[clamp(Math.floor(t + 0.35), 0, CHAPTER_COUNT - 1)];
