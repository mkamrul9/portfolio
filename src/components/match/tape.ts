/**
 * The match on a clock: where the runner and the ball are at every second.
 *
 * Pure functions of match time, in real units: metres, seconds, 9.81 m/s².
 * The page never scrubs this directly. Scrolling picks a chapter and the
 * stage plays the tape, at match speed, to that chapter's hold.
 *
 * x runs goal to goal (-52.5…52.5, attacking +x), z touchline to touchline.
 */
export type Vec2 = [x: number, z: number];
export const LEFT = 0;
export const RIGHT = 1;
export type Side = typeof LEFT | typeof RIGHT;
export type Vec3 = [x: number, y: number, z: number];

export const CHAPTER_COUNT = 12;
export const DEFENDER_COUNT = 6;
export const PENALTY_SPOT: Vec2 = [41.5, 0];
export const BALL_RADIUS = 0.11;
export const GRAVITY = 9.81;

/** Match time at which each chapter comes to rest. */
export const HOLDS = [
  0, 7.3, 13.2, 16.6, 20, 23.4, 26.8, 30.2, 33.6, 38.4, 45.6, 52.4,
];
/** Edits in the broadcast: kick-off → training pitch → match → penalty. */
export const CUTS = [1.7, 7.6, 51.9];
export const END = HOLDS[CHAPTER_COUNT - 1];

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
export const wrapAngle = (a: number) =>
  a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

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

/** Start and end of the shot (between two cuts) that contains t. */
function shotAround(t: number): [number, number] {
  let from = 0;
  for (const cut of CUTS) {
    if (t < cut) return [from, cut];
    from = cut;
  }
  return [from, END + 60];
}

/* ---------- The run: sixty metres past six defenders ---------- */

const RUN_START: Vec2 = [-6, -26];
export const RUN_DIR: Vec2 = [0.6, 0.8];
/** Metres along the run, and metres to the runner's left. */
const onRun = (s: number, left: number): Vec2 => [
  RUN_START[0] + RUN_DIR[0] * s + RUN_DIR[1] * left,
  RUN_START[1] + RUN_DIR[1] * s - RUN_DIR[0] * left,
];
const defenderAlong = (k: number) => 5.2 + 10 * k;
/** Every duel starts from the previous chapter's hold. */
const duelStart = (k: number) => HOLDS[2 + k];
/** The moment the runner goes past defender k. */
export const defenderTime = (k: number) => duelStart(k) + 1.72;
/** Which side he goes: +1 is his left. */
export const SIDE = [1, -1, 1, -1, 1, -1];
/** The nutmeg needs the defender's legs on the ball's line. */
const LANE = [0, 0, -0.42, 0, 0, 0];
export const defenderSpot = (k: number): Vec2 =>
  onRun(defenderAlong(k), LANE[k]);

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

/* ---------- Where the runner goes ---------- */

export const CONES: Vec2[] = Array.from({ length: 6 }, (_, i) => [
  -36 + i * 1.9,
  -15,
]);

const kickoffTrack = track([
  [0, 0.6, 0.05],
  [1.2, 0.6, 0.05],
  [1.7, -0.3, -0.2],
]);
const trainingTrack = track([
  [1.7, -39.6, -15.2],
  ...CONES.map(([x, z], i) => [2.5 + i * 0.66, x, z + (i % 2 ? -0.8 : 0.8)]),
  [6.3, -24.4, -15.1],
  [6.9, -23.4, -15.2],
]);

const matchKeys: number[][] = [
  [7.6, -36, -21.5],
  [8.3, -33.5, -21.8],
  [9.1, -28.6, -22.8],
  [10.2, -20.6, -25],
  [11, -14.8, -26.6],
  [11.6, -11, -27.2],
  [12.3, -7.7, -27.1],
  [13, ...RUN_START],
];
for (let k = 0; k < DEFENDER_COUNT; k++) {
  const b = duelStart(k);
  const d = defenderAlong(k);
  const side = SIDE[k];
  matchKeys.push(
    [b, ...onRun(d - 5.2, 0)],
    [b + 0.35, ...onRun(d - 4.6, 0)],
    [b + 0.95, ...onRun(d - 2, -0.1 * side)],
    [b + 1.35, ...onRun(d - 0.75, -0.45 * side)],
    [b + 1.72, ...onRun(d + 0.35, 1.15 * side)],
    [b + 2.1, ...onRun(d + 2.4, 0.8 * side)],
    [b + 2.55, ...onRun(d + 4, 0.25 * side)],
    [b + 3.1, ...onRun(d + 4.8, 0)],
  );
}
matchKeys.push(
  // Two steps, and the ball goes to the far wing.
  [33.6, ...onRun(60, 0)],
  [34.1, 30.2, 23.2],
  [34.7, 30.9, 21.9],
  [35.3, 31, 20.4],
  [36.6, 31, 12.5],
  [38, 31, 3.6],
  [38.4, 31, 2.4],
  [38.9, 31, 2],
  // Lost it. Sprint back, slide, get up with the ball.
  [39.7, 30.4, 0.4],
  [40.3, 27.6, -1.1],
  [41.4, 20.4, -1.35],
  [42.2, 15.7, -2.25],
  [42.6, 13.86, -3.66],
  [43, 12.9, -4.4],
  [43.4, 12.55, -4.7],
  [43.9, 12.3, -4.8],
  [44.5, 11, -5],
  [45, 9.9, -4.7],
  [45.45, 9.8, -4.35],
  [45.6, 9.8, -4.35],
  // The counter-attack, into the box, and down.
  [46.2, 11.5, -4.1],
  [47.2, 18.3, -2.4],
  [49.2, 32.6, 0.6],
  [50.4, 40, 1.2],
  [50.9, 41.9, 1.4],
  [51.4, 42.3, 1.45],
);
const matchTrack = track(matchKeys);
/** A right-footer waits behind the ball and to its left. */
export const PENALTY_MARK: Vec2 = [38.5, -1.35];

export function heroAt(t: number): Vec2 {
  if (t < CUTS[0]) return kickoffTrack(t) as Vec2;
  if (t < CUTS[1]) return trainingTrack(t) as Vec2;
  if (t < CUTS[2]) return matchTrack(t) as Vec2;
  return PENALTY_MARK;
}

export const MATE_KICKOFF: Vec2 = [-8.5, -2.5];
export const MATE_A: Vec2 = [-26, -12];
export const MATE_B: Vec2 = [-14.5, -14];
export const MATE_WALL: Vec2 = onRun(defenderAlong(3) + 0.9, 5.8);
export const MATE_LONG: Vec2 = [36, -20];

const thiefTrack = track([
  [37.6, 41.4, -12.4],
  [38.9, 37.5, -9.5],
  [39.7, 32.9, -7.2],
  [41, 25.2, -6.2],
  [42.6, 13.9, -4.6],
  [43.1, 12.5, -5.7],
  [43.6, 12.2, -6.2],
]);
export const thiefAt = (t: number) => thiefTrack(t) as Vec2;
const tripperTrack = track([
  [47.8, 47, 7],
  [49.6, 42.6, 4.2],
  [50.4, 40.8, 2.1],
  [51, 40.4, 1.6],
]);
export const tripperAt = (t: number) => tripperTrack(t) as Vec2;

/** Velocity in m/s, never measured across a cut. */
export function velocityOf(at: (t: number) => Vec2, t: number): Vec2 {
  t = Math.max(0, t);
  const [from, to] = shotAround(t);
  const a = Math.max(from, t - 0.03);
  const b = Math.min(to - 1e-4, t + 0.03);
  const p = at(a);
  const q = at(b);
  return [(q[0] - p[0]) / (b - a), (q[1] - p[1]) / (b - a)];
}

/** Metres covered by one full running cycle (two steps) at a given speed. */
export const strideAt = (speed: number) => 0.78 + 0.46 * speed;

const heading = (x: number, z: number) => Math.atan2(x, z);
const RUN_HEADING = heading(...RUN_DIR);
/** Where he looks when he isn't moving. */
function restHeading(t: number) {
  if (t < CUTS[0]) return heading(-1, -0.05);
  if (t < CUTS[1]) return heading(1, 0.1);
  if (t < 34.5) return RUN_HEADING;
  if (t < 39) return heading(5, -22);
  if (t < 44.6) return heading(-1, 0);
  if (t < CUTS[2]) return heading(1, 0);
  return heading(PENALTY_SPOT[0] - PENALTY_MARK[0], -PENALTY_MARK[1]);
}

/* Heading and stride phase, integrated once so they stay continuous. */
const RATE = 100;
const SAMPLES = Math.ceil(END * RATE) + 2;
const headings = new Float32Array(SAMPLES);
const phases = new Float32Array(SAMPLES);
{
  let h = restHeading(0);
  let phase = 0;
  let shot = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const t = i / RATE;
    const [vx, vz] = velocityOf(heroAt, t);
    const speed = Math.hypot(vx, vz);
    const wanted = speed > 0.6 ? heading(vx, vz) : restHeading(t);
    const from = shotAround(t)[0];
    if (from !== shot) {
      shot = from;
      h = wanted;
    }
    h += wrapAngle(wanted - h) * (1 - Math.exp(-(speed > 0.6 ? 13 : 5) / RATE));
    phase += speed / strideAt(speed) / RATE;
    headings[i] = h;
    phases[i] = phase;
  }
}
function sample(table: Float32Array, t: number) {
  const f = clamp(t * RATE, 0, SAMPLES - 1.001);
  const i = Math.floor(f);
  const a = table[i];
  const b = table[i + 1];
  // Don't blend across a cut, where the heading jumps.
  return Math.abs(b - a) > 0.6 ? a : lerp(a, b, f - i);
}
export const heroHeading = (t: number) => sample(headings, t);
/** Running cycles so far: whole numbers are left-foot strikes. */
export const heroPhase = (t: number) => sample(phases, t);

/* ---------- Ball ---------- */

/** Just ahead of the runner's right boot. */
function atFeet(t: number): Vec3 {
  const [x, z] = heroAt(t);
  const h = heroHeading(t);
  const v = velocityOf(heroAt, t);
  const ahead = 0.42 + 0.03 * Math.hypot(v[0], v[1]);
  const fx = Math.sin(h);
  const fz = Math.cos(h);
  return [x + fx * ahead - fz * 0.07, 0, z + fz * ahead + fx * 0.07];
}
const inFrontOf = (who: Vec2, towards: readonly number[], gap = 0.45): Vec3 => {
  const dx = towards[0] - who[0];
  const dz = towards[towards.length - 1] - who[1];
  const len = Math.hypot(dx, dz) || 1;
  return [who[0] + (dx / len) * gap, 0, who[1] + (dz / len) * gap];
};
const thiefFeet = (t: number): Vec3 => {
  const p = thiefAt(t);
  const v = velocityOf(thiefAt, t);
  return inFrontOf(p, [p[0] + v[0], p[1] + v[1]], 0.6);
};

type Segment = {
  t0: number;
  t1: number;
  a: Vec3;
  b: Vec3;
  /** Rolling: how much faster it leaves than arrives. */
  drag: number;
  air: boolean;
  /** Bends the roll, like the outside of the boot does. */
  via?: Vec2;
};
const segments: Segment[] = [];
/** Every touch of the dribble, and the foot that takes it (0 left, 1 right). */
export const TOUCHES: { t: number; side: 0 | 1 }[] = [];
{
  let now = 0;
  let pos: Vec3 = [0, 0, 0];
  const push = (t1: number, b: Vec3, drag: number, air = false, via?: Vec2) => {
    segments.push({ t0: now, t1, a: pos, b, drag, air, via });
    now = t1;
    pos = b;
  };
  const wait = (t1: number) => push(t1, pos, 0);
  const roll = (t1: number, b: Vec3, drag = 0.35, via?: Vec2) =>
    push(t1, b, drag, false, via);
  const fly = (t1: number, b: Vec3) => push(t1, b, 0, true);
  const cut = (t: number, b: Vec3) => {
    wait(t);
    pos = b;
  };
  /** Dribble: a touch each time the right foot (or either) swings through. */
  const carry = (t1: number, either = false) => {
    const turns = either ? 2 : 1;
    const beat = (t: number) => Math.floor((heroPhase(t) - 0.42) * turns);
    let last = beat(now);
    for (let t = now + 0.02; t < t1 - 0.12; t += 0.01) {
      const b = beat(t);
      if (b === last) continue;
      last = b;
      if (t - now > 0.14) {
        roll(t, atFeet(t), 0.45);
        TOUCHES.push({ t, side: b % turns === 0 ? 1 : 0 });
      }
    }
    roll(t1, atFeet(t1), 0.45);
  };

  wait(0.55);
  roll(1.6, inFrontOf(MATE_KICKOFF, [0, 0]));
  cut(CUTS[0], atFeet(CUTS[0]));
  carry(6.9, true);
  cut(CUTS[1], atFeet(CUTS[1]));

  // Three passes.
  carry(8.3);
  roll(9.25, inFrontOf(MATE_A, atFeet(8.3)));
  wait(9.45);
  roll(10.35, inFrontOf(MATE_B, MATE_A));
  wait(10.55);
  roll(11.6, atFeet(11.6));
  carry(13);
  wait(HOLDS[2]);

  // Six duels.
  for (let k = 0; k < DEFENDER_COUNT; k++) {
    const b = duelStart(k);
    const d = defenderAlong(k);
    if (MOVES[k] === "nutmeg") {
      carry(b + 1.3);
      roll(b + 2.3, atFeet(b + 2.3), 0.5);
    } else if (MOVES[k] === "onetwo") {
      carry(b + 1.15);
      roll(b + 1.6, inFrontOf(MATE_WALL, atFeet(b + 1.15)), 0.3);
      wait(b + 1.66);
      roll(b + 2.3, atFeet(b + 2.3), 0.3);
    } else if (MOVES[k] === "knock") {
      carry(b + 1.25);
      roll(b + 2.35, atFeet(b + 2.35), 0.5, onRun(d + 0.5, -2.6 * SIDE[k]));
    } else if (MOVES[k] === "scoop") {
      carry(b + 1.3);
      fly(b + 1.95, atFeet(b + 1.95));
    }
    carry(b + 3.1);
    wait(HOLDS[3 + k]);
  }

  // The switch: 42 metres in 2.3 seconds, killed on the chest.
  carry(34.8);
  const chest = inFrontOf(MATE_LONG, heroAt(34.8), 0.24);
  fly(37.1, [chest[0], 1.24, chest[2]]);
  const down = inFrontOf(MATE_LONG, heroAt(34.8), 0.5);
  fly(37.58, down);
  fly(37.84, [down[0], 0, down[2] + 0.12]);
  wait(38.9);

  // Intercepted, carried away, won back.
  roll(39.7, thiefFeet(39.7), 0.2);
  for (let t = 40.12; t < 42.5; t += 0.42) roll(t, thiefFeet(t), 0.4);
  roll(42.6, thiefFeet(42.6), 0.4);
  roll(43.7, atFeet(45.5), 0.85);
  wait(HOLDS[10]);
  // He gets there first; the tackle gets there second.
  carry(50.1);
  roll(51.7, [45.7, 0, 0.1], 0.8);
  cut(CUTS[2], [PENALTY_SPOT[0], 0, PENALTY_SPOT[1]]);
  wait(END + 60);
}

export function ballAt(t: number): Vec3 {
  let lo = 0;
  let hi = segments.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (t < segments[mid].t1) hi = mid;
    else lo = mid + 1;
  }
  const s = segments[lo];
  const span = s.t1 - s.t0;
  const u = clamp((t - s.t0) / span);
  if (s.air)
    return [
      lerp(s.a[0], s.b[0], u),
      BALL_RADIUS +
        lerp(s.a[1], s.b[1], u) +
        0.5 * GRAVITY * span * span * u * (1 - u),
      lerp(s.a[2], s.b[2], u),
    ];
  const k = u + s.drag * u * (1 - u);
  if (s.via) {
    const i = 1 - k;
    return [
      i * i * s.a[0] + 2 * i * k * s.via[0] + k * k * s.b[0],
      BALL_RADIUS,
      i * i * s.a[2] + 2 * i * k * s.via[1] + k * k * s.b[2],
    ];
  }
  return [lerp(s.a[0], s.b[0], k), BALL_RADIUS, lerp(s.a[2], s.b[2], k)];
}

/** Seconds between one point of `laneAt` and the next. */
export const LANE_STEP = 0.15;
/**
 * The grass the ball is about to roll over, starting where it is now. Null
 * wherever it's above everyone's knees.
 */
export function laneAt(t: number): (Vec2 | null)[] {
  const last = shotAround(t)[1] - 0.01;
  return Array.from({ length: 7 }, (_, i) => {
    const [x, y, z] = ballAt(Math.min(last, t + i * LANE_STEP));
    return y < 0.9 ? [x, z] : null;
  });
}

/** Everything the runner strikes, for swinging the right leg on contact. */
export const HERO_KICKS: { t: number; power: number; open: number }[] = [
  { t: 0.55, power: 0.55, open: 0.8 },
  { t: 8.3, power: 0.75, open: 0.7 },
  { t: duelStart(2) + 1.3, power: 0.5, open: 0.2 },
  { t: duelStart(3) + 1.15, power: 0.6, open: -0.3 },
  { t: duelStart(4) + 1.25, power: 0.6, open: -0.5 },
  { t: duelStart(5) + 1.3, power: 0.5, open: 0 },
  { t: 34.8, power: 1.15, open: 0.1 },
];
export const MATE_KICKS = { a: 9.45, b: 10.55, wall: duelStart(3) + 1.66, long: 38.9 };
export const CHEST_TIME = 37.1;
export const TACKLE_TIME = 42.6;
export const TRIP_TIME = 50.4;

/** Who has the ball, and where he is. */
export function carrierAt(t: number): { team: "blue" | "red"; at: Vec2 } {
  if (t >= 8.3 && t < 9.45) return { team: "blue", at: MATE_A };
  if (t >= 9.45 && t < 10.7) return { team: "blue", at: MATE_B };
  if (t >= 35.2 && t < 39.3) return { team: "blue", at: MATE_LONG };
  if (t >= 39.3 && t < TACKLE_TIME) return { team: "red", at: thiefAt(t) };
  return { team: "blue", at: heroAt(t) };
}

/* ---------- While you read ---------- */

/** Seconds between one attempt to nick the ball and the next. */
export const DUEL_BEAT = 4.4;
/** When in the beat the defender shows a boot, and gets nothing for it. */
export const POKE = 1.85;
/**
 * Play doesn't stop because you're reading. He keeps the ball under his studs
 * and drags it out of reach each time someone goes for it. Metres ahead of him
 * and to his right, `s` seconds after he stopped.
 */
export function keepAway(s: number): { ahead: number; right: number; busy: number } {
  const u = s % DUEL_BEAT;
  const other = Math.floor(s / DUEL_BEAT) % 2 === 1;
  const drag = smooth(POKE - 0.36, POKE - 0.08, u) * (1 - smooth(POKE + 0.3, POKE + 0.75, u));
  const push = smooth(POKE + 0.12, POKE + 0.6, u) * (1 - smooth(DUEL_BEAT - 0.75, DUEL_BEAT, u));
  const roll = 0.03 * Math.sin(u * 2.4) * (1 - drag);
  return {
    ahead: 0.44 - 0.27 * drag - 0.04 * push + roll,
    right: 0.08 + (other ? 0.17 : -0.19) * push,
    busy: drag,
  };
}

/* ---------- Camera ---------- */

// t, azimuth°, elevation°, distance, look-at height, focus on ball (0) or runner (1)
const duelCamera: [move: number[], hold: number[]][] = [
  [[142, 9, 9, 0.9, 0.8], [120, 8, 7.6, 0.98, 0.9]],
  [[112, 24, 10, 0.8, 0.9], [100, 12, 8.2, 0.95, 0.9]],
  [[66, 6, 8.2, 0.85, 0.7], [80, 8, 7.8, 0.95, 0.9]],
  [[158, 26, 14.5, 0.7, 0.6], [150, 13, 9.6, 0.9, 0.9]],
  [[190, 12, 10.5, 0.85, 0.8], [164, 9, 8.2, 0.95, 0.9]],
  [[122, 6, 8.4, 0.95, 0.8], [104, 8, 8, 0.98, 0.9]],
];
const cameraShots = [
  track([
    [0, 203, 4.5, 5.4, 1.02, 0.75],
    [0.6, 201, 6, 6, 0.98, 0.5],
    [1.7, 188, 9, 10, 0.9, 0.2],
  ]),
  track([
    [1.7, 44, 11, 9, 0.9, 1],
    [4.2, 60, 9, 8, 0.9, 1],
    [6.9, 66, 6, 5.8, 1, 1],
    [7.6, 66, 6, 5.8, 1, 1],
  ]),
  track([
    [7.6, 96, 20, 17, 0.7, 0.6],
    [10, 92, 27, 21, 0.4, 0.35],
    [11.8, 104, 16, 13, 0.8, 0.7],
    [13.2, 114, 9, 8, 0.96, 0.9],
    ...duelCamera.flatMap(([move, hold], k) => [
      [defenderTime(k) - 0.1, ...move],
      [duelStart(k) + 3.25, ...hold],
    ]),
    [34.6, 98, 9, 9.2, 1, 0.6],
    [36, 97, 17, 27, 0, 0],
    [37.2, 101, 10, 12, 0.9, 0],
    [38.5, 113, 8, 9.2, 0.98, 0],
    [39.8, 112, 13, 14, 0.8, 0],
    [41.3, 128, 9, 11, 0.8, 0.35],
    [42.5, 118, 6, 6.2, 0.45, 0.5],
    [43.7, 104, 7, 6.8, 0.7, 0.75],
    [45.6, 38, 5, 5.8, 1.02, 1],
    [46.8, 70, 9, 9, 0.95, 0.85],
    [48.6, 150, 12, 12, 0.9, 0.8],
    [50.3, 126, 7, 6.6, 0.6, 0.85],
    [51.9, 122, 9, 7, 0.55, 0.85],
  ]),
];
const PENALTY_CAMERA = [180, 8.5, 12, 1.25, 0];

export function cameraAt(t: number) {
  const shot = CUTS.filter((cut) => t >= cut).length;
  const [az, el, dist, lookY, onHero] =
    shot === 3 ? PENALTY_CAMERA : cameraShots[shot](t);
  const b = ballAt(t);
  const h = heroAt(t);
  const focus: Vec3 = [
    lerp(b[0], h[0], onHero) + (shot === 3 ? 1.6 : 0),
    b[1] * (1 - onHero),
    lerp(b[2], h[1], onHero),
  ];
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  const position: Vec3 = [
    focus[0] + Math.cos(a) * Math.cos(e) * dist,
    Math.max(0.4, 0.4 + focus[1] * 0.75 + Math.sin(e) * dist),
    clamp(focus[2] + Math.sin(a) * Math.cos(e) * dist, -36.5, 36.5),
  ];
  const target: Vec3 = [focus[0], focus[1] * 0.85 + lookY, focus[2]];
  return { position, target, distance: dist };
}

/** Match minute shown on the scoreboard. */
export const minuteAt = (t: number) =>
  Math.min(90, Math.floor((clamp(t, 0, END) / END) * 90));

/** One still per chapter, for visitors who prefer reduced motion. */
export const STILLS = [
  0,
  4.5,
  9.05,
  defenderTime(0) - 0.35,
  defenderTime(1) - 0.05,
  defenderTime(2) - 0.05,
  defenderTime(3) - 0.2,
  defenderTime(4),
  defenderTime(5) - 0.05,
  35.3,
  42.62,
  END,
];
