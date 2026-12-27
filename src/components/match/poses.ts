import { bump, clamp, lerp, smooth, strideAt } from "./tape";

/**
 * Body poses as joint angles in radians. For limbs, positive is forward; for
 * knees and elbows, positive is bent; for ankles, positive lifts the toes.
 */
export type Pose = {
  hipL: number;
  hipR: number;
  splayL: number;
  splayR: number;
  /** Leg turned outwards, as for a side-foot pass. */
  turnL: number;
  turnR: number;
  kneeL: number;
  kneeR: number;
  ankleL: number;
  ankleR: number;
  /** 1 keeps the sole level with the grass whatever the leg does. */
  flatL: number;
  flatR: number;
  armL: number;
  armR: number;
  outL: number;
  outR: number;
  elbowL: number;
  elbowR: number;
  lean: number;
  side: number;
  twist: number;
  hipYaw: number;
  hipTilt: number;
  nod: number;
  look: number;
  /** Whole-body tilt: forward/back and to the side. */
  pitch: number;
  roll: number;
  /** Extra height, for jumps. */
  lift: number;
  /** 0 = on his feet, 1 = hips at `floor` metres (slides, falls, dives). */
  down: number;
  floor: number;
  /** 1 stands on the lowest foot; 0 follows the running gait's own bounce. */
  plant: number;
  phase: number;
  walk: number;
  jog: number;
  sprint: number;
};

const REST: Pose = {
  hipL: 0.1,
  hipR: 0.02,
  splayL: 0.11,
  splayR: 0.13,
  turnL: 0.12,
  turnR: 0.16,
  kneeL: 0.2,
  kneeR: 0.1,
  ankleL: 0,
  ankleR: 0,
  flatL: 1,
  flatR: 1,
  armL: 0.04,
  armR: 0.02,
  outL: 0.15,
  outR: 0.15,
  elbowL: 0.38,
  elbowR: 0.34,
  lean: 0.05,
  side: 0,
  twist: 0,
  hipYaw: 0,
  hipTilt: 0.02,
  nod: 0,
  look: 0,
  pitch: 0,
  roll: 0,
  lift: 0,
  down: 0,
  floor: 0.2,
  plant: 1,
  phase: 0,
  walk: 0,
  jog: 0,
  sprint: 0,
};
export const rest = (): Pose => ({ ...REST });

/** Blend part of a pose on top of another. */
export function blend(pose: Pose, over: Partial<Pose>, k: number): Pose {
  if (k <= 0) return pose;
  for (const key in over) {
    const name = key as keyof Pose;
    pose[name] = lerp(pose[name], over[name]!, k);
  }
  return pose;
}

const LEG_JOINTS = new Set<string>(
  ["hip", "knee", "splay", "ankle", "flat", "turn"].flatMap((j) => [`${j}L`, `${j}R`]),
).add("plant");
/** Like blend, but moving legs keep running: only the upper body takes the stance. */
export function carry(pose: Pose, over: Partial<Pose>, k: number, speed: number): Pose {
  if (k <= 0) return pose;
  const still = 1 - smooth(0.7, 1.7, speed);
  for (const key in over) {
    const name = key as keyof Pose;
    pose[name] = lerp(pose[name], over[name]!, LEG_JOINTS.has(key) ? k * still : k);
  }
  return pose;
}

/* ---------- Gait: one leg's joints through a cycle, from foot strike ---------- */

const rad = Math.PI / 180;
type Gait = {
  hip: number[];
  knee: number[];
  ankle: number[];
  arm: number;
  armMid: number;
  elbow: number;
  yaw: number;
  twist: number;
  tilt: number;
  lean: number;
  /** Share of the cycle each foot spends on the ground, and flight height. */
  duty: number;
  hop: number;
};
export const GAITS: Gait[] = [
  {
    hip: [26, 20, 11, 2, -6, -11, -2, 14, 26, 29],
    knee: [5, 16, 14, 7, 5, 12, 38, 62, 45, 12],
    ankle: [2, -6, 3, 7, 10, 4, -16, -4, 2, 3],
    arm: 17,
    armMid: 2,
    elbow: 22,
    yaw: 5,
    twist: 5,
    tilt: 3,
    lean: 2,
    duty: 0.6,
    hop: 0,
  },
  {
    hip: [32, 26, 14, 2, -8, -4, 12, 30, 40, 38],
    knee: [18, 38, 38, 22, 20, 45, 85, 88, 50, 20],
    ankle: [4, 16, 18, 2, -22, -18, -6, 0, 4, 5],
    arm: 30,
    armMid: -4,
    elbow: 84,
    yaw: 6,
    twist: 9,
    tilt: 3.5,
    lean: 6,
    duty: 0.36,
    hop: 0.04,
  },
  {
    hip: [40, 24, 6, -12, -20, -8, 20, 55, 68, 56],
    knee: [24, 36, 28, 16, 34, 85, 118, 108, 62, 22],
    ankle: [2, 14, 8, -18, -28, -14, -4, 2, 4, 2],
    arm: 52,
    armMid: -2,
    elbow: 92,
    yaw: 8,
    twist: 13,
    tilt: 4,
    lean: 12,
    duty: 0.25,
    hop: 0.065,
  },
];
/** Periodic Catmull-Rom through ten evenly spaced keys. */
function cycle(keys: number[], phase: number) {
  const n = keys.length;
  const f = (phase - Math.floor(phase)) * n;
  const i = Math.floor(f);
  const u = f - i;
  const a = keys[(i + n - 1) % n];
  const b = keys[i % n];
  const c = keys[(i + 1) % n];
  const d = keys[(i + 2) % n];
  return (
    0.5 *
    (2 * b +
      (c - a) * u +
      (2 * a - 5 * b + 4 * c - d) * u * u +
      (3 * b - a - 3 * c + d) * u * u * u)
  );
}

/** How one particular person carries himself. */
export type Style = {
  /** Arm swing, 1 is average. */
  arm: number;
  /** Elbows held away from the body. */
  out: number;
  elbow: number;
  lean: number;
  /** Heel lift behind him, 1 is average. */
  heel: number;
  /** Roll of the shoulders and hips, 1 is average. */
  roll: number;
};
export const PLAIN: Style = { arm: 1, out: 0.03, elbow: 0, lean: 0, heel: 1, roll: 1 };
export function randomStyle(): Style {
  const vary = (by: number) => (Math.random() + Math.random() - 1) * by;
  return {
    arm: 1 + vary(0.28),
    out: 0.05 + vary(0.1),
    elbow: vary(0.35),
    lean: vary(0.07),
    heel: 1 + vary(0.16),
    roll: 1 + vary(0.45),
  };
}

function gaitPose(phase: number, gait: Gait): Partial<Pose> {
  const other = phase + 0.5;
  const swing = Math.cos((phase + 0.08) * Math.PI * 2);
  const stance = Math.cos((phase - 0.15) * Math.PI * 2);
  return {
    hipL: cycle(gait.hip, phase) * rad,
    hipR: cycle(gait.hip, other) * rad,
    kneeL: cycle(gait.knee, phase) * rad,
    kneeR: cycle(gait.knee, other) * rad,
    ankleL: cycle(gait.ankle, phase) * rad,
    ankleR: cycle(gait.ankle, other) * rad,
    flatL: 0,
    flatR: 0,
    splayL: 0.03,
    splayR: 0.03,
    turnL: 0.05,
    turnR: 0.05,
    armL: (gait.armMid - gait.arm * swing) * rad,
    armR: (gait.armMid + gait.arm * swing) * rad,
    outL: (10 + 5 * swing) * rad,
    outR: (10 - 5 * swing) * rad,
    // The arm opens behind him and folds as it comes through.
    elbowL: (gait.elbow - 20 * swing) * rad,
    elbowR: (gait.elbow + 20 * swing) * rad,
    hipYaw: -gait.yaw * swing * rad,
    twist: gait.twist * swing * rad,
    hipTilt: gait.tilt * stance * rad,
    side: -gait.tilt * 0.6 * stance * rad,
    lean: gait.lean * rad,
    nod: -gait.lean * 0.35 * rad,
  };
}

/**
 * Standing, walking, jogging or sprinting, depending on speed in m/s.
 * `way` is the direction he's moving in, measured from the way he's facing
 * (positive to his left), so he can shuffle sideways and backpedal.
 */
export function move(phase: number, speed: number, way = 0, style = PLAIN): Pose {
  const pose = rest();
  const v = Math.abs(speed);
  pose.lean += style.lean;
  pose.outL += style.out;
  pose.outR += style.out;
  // Slower than a walk he just takes steps, one foot at a time.
  const going = smooth(0.8, 1.5, v);
  if (going <= 0) return pose;
  const sprint = smooth(3.4, 7, v);
  const jog = smooth(1.5, 3.1, v) * (1 - sprint);
  const walk = 1 - jog - sprint;
  const mixed: Partial<Pose> = {};
  [walk, jog, sprint].forEach((weight, i) => {
    if (weight <= 0) return;
    const part = gaitPose(phase, GAITS[i]);
    for (const key in part) {
      const name = key as keyof Pose;
      mixed[name] = (mixed[name] ?? 0) + part[name]! * weight;
    }
  });
  mixed.armL! *= style.arm;
  mixed.armR! *= style.arm;
  mixed.outL! += style.out;
  mixed.outR! += style.out;
  mixed.elbowL! += style.elbow;
  mixed.elbowR! += style.elbow;
  mixed.lean! += style.lean;
  mixed.hipTilt! *= style.roll;
  mixed.side! *= style.roll;
  mixed.twist! *= style.roll;
  mixed.kneeL! *= lerp(1, style.heel, smooth(0.8, 1.4, mixed.kneeL!));
  mixed.kneeR! *= lerp(1, style.heel, smooth(0.8, 1.4, mixed.kneeR!));
  if (Math.abs(way) > 0.12) {
    // Legs swing along the way he's travelling, not the way he's facing.
    const ahead = Math.cos(way);
    const across = Math.sin(way);
    const mid = (mixed.hipL! + mixed.hipR!) / 2;
    const l = mixed.hipL! - mid;
    const r = mixed.hipR! - mid;
    mixed.hipL = mid + l * ahead + 0.12 * Math.abs(across);
    mixed.hipR = mid + r * ahead + 0.12 * Math.abs(across);
    mixed.splayL! += Math.max(-0.14, l * across * 0.75) + 0.08 * Math.abs(across);
    mixed.splayR! += Math.max(-0.14, -r * across * 0.75) + 0.08 * Math.abs(across);
    mixed.lean = mixed.lean! * Math.max(0.2, ahead) + 0.12 * (1 - Math.max(0, ahead));
    mixed.outL! += 0.22 * (1 - ahead);
    mixed.outR! += 0.22 * (1 - ahead);
    mixed.hipYaw! *= Math.max(0, ahead);
  }
  blend(pose, mixed, going);
  pose.plant = 1 - smooth(1.2, 1.9, v);
  pose.phase = phase;
  pose.walk = walk;
  pose.jog = jog;
  pose.sprint = sprint;
  return pose;
}
export const phaseStep = (speed: number, dt: number) =>
  (speed / strideAt(Math.abs(speed))) * dt;

export const pureGait = (phase: number, i: number): Pose =>
  blend(rest(), gaitPose(phase, GAITS[i]), 1);

/* ---------- Actions ---------- */

/**
 * Right-footed strike. `u` runs -1 (backswing) → 0 (contact) → 1 (follow-through).
 * `open` turns the foot out for a side-foot pass, negative for the outside of it.
 */
export function kick(pose: Pose, u: number, power = 1, open = 0): Pose {
  if (u <= -1 || u >= 1) return pose;
  const weight = Math.sqrt(bump(u, -1, -0.25, 1.4));
  const back = 1 - smooth(-0.5, 0, u);
  const through = smooth(0, 0.6, u);
  const across = smooth(-0.6, 0.5, u);
  return blend(
    pose,
    {
      hipR: lerp(lerp(0.38, -0.72 * power, back), 0.5 + 0.85 * power, through),
      kneeR: lerp(lerp(0.32, 1.65 * power, back), 0.22, through),
      ankleR: lerp(-0.55, -0.35, through) * (1 - Math.max(0, open)),
      flatR: 0,
      turnR: open * 1.1,
      splayR: 0.16,
      hipL: 0.24 - 0.2 * through,
      kneeL: 0.42 - 0.22 * through,
      flatL: 1,
      hipYaw: lerp(-0.5, 0.42, across) * power,
      twist: lerp(0.28, -0.3, across) * power,
      side: 0.16 * power,
      lean: lerp(-0.05, 0.26, across),
      armL: lerp(-0.5, 0.75, across) * power,
      outL: 0.35 + 0.75 * power,
      elbowL: 0.5,
      armR: lerp(0.35, -0.75, across) * power,
      outR: 0.3 + 0.2 * power,
      elbowR: 0.6,
      nod: 0.22,
      plant: 1,
    },
    clamp(weight),
  );
}

export const SLIDE: Partial<Pose> = {
  pitch: -0.95,
  roll: 0.3,
  hipR: 0.62,
  kneeR: 0.12,
  ankleR: 0.1,
  splayR: 0.32,
  hipL: 1.05,
  kneeL: 2,
  splayL: 0.35,
  flatL: 0,
  flatR: 0,
  lean: 0.55,
  twist: 0.2,
  armL: -0.75,
  outL: 0.95,
  elbowL: 0.35,
  armR: 0.7,
  outR: 0.75,
  elbowR: 0.6,
  nod: 0.35,
  hipYaw: 0,
  down: 1,
  floor: 0.17,
  plant: 1,
};
/** The instant his legs are taken: they go, and the rest of him keeps coming. */
export const TRIPPED: Partial<Pose> = {
  pitch: 0.55,
  hipL: -0.55,
  kneeL: 1.55,
  hipR: -0.15,
  kneeR: 1.05,
  flatL: 0,
  flatR: 0,
  ankleL: -0.4,
  ankleR: -0.4,
  lean: 0.35,
  armL: 1.7,
  armR: 1.25,
  outL: 0.9,
  outR: 1.05,
  elbowL: 0.5,
  elbowR: 0.6,
  nod: -0.3,
  plant: 1,
};
export const TUMBLE: Partial<Pose> = {
  pitch: 1.3,
  roll: 0.15,
  hipL: -0.05,
  kneeL: 0.6,
  hipR: 0.35,
  kneeR: 0.95,
  flatL: 0,
  flatR: 0,
  ankleL: -0.5,
  ankleR: -0.4,
  armL: 2.2,
  armR: 2.45,
  outL: 0.35,
  outR: 0.3,
  elbowL: 0.7,
  elbowR: 0.55,
  lean: 0.1,
  nod: -0.5,
  hipYaw: 0,
  twist: 0,
  down: 1,
  floor: 0.16,
  plant: 1,
};
/** Sitting up on the grass after a fall. */
export const SAT: Partial<Pose> = {
  pitch: -0.25,
  hipL: 1.15,
  kneeL: 1.25,
  hipR: 0.9,
  kneeR: 0.7,
  splayL: 0.2,
  splayR: 0.25,
  flatL: 0,
  flatR: 0,
  lean: 0.35,
  armL: -0.75,
  armR: -0.8,
  outL: 0.35,
  outR: 0.35,
  elbowL: 0.15,
  elbowR: 0.15,
  nod: -0.1,
  down: 1,
  floor: 0.14,
  plant: 1,
};
/** Sitting there holding the shin that took the kick. */
export const HURT: Partial<Pose> = {
  ...SAT,
  pitch: -0.12,
  hipR: 1.45,
  kneeR: 1.75,
  hipL: 0.95,
  kneeL: 0.9,
  lean: 0.72,
  armL: 1.05,
  armR: 0.95,
  outL: 0.05,
  outR: 0.12,
  elbowL: 0.75,
  elbowR: 0.55,
  nod: 0.45,
};
/** Knees soft, weight forward: anybody near the ball. */
export const ALERT: Partial<Pose> = {
  hipL: 0.4,
  hipR: 0.36,
  kneeL: 0.62,
  kneeR: 0.6,
  splayL: 0.2,
  splayR: 0.2,
  lean: 0.3,
  outL: 0.34,
  outR: 0.34,
  elbowL: 0.85,
  elbowR: 0.8,
  nod: -0.08,
};
/** Body between man and ball, arm out to feel for him. */
export const SHIELD: Partial<Pose> = {
  hipL: 0.36,
  kneeL: 0.56,
  splayL: 0.2,
  lean: 0.24,
  hipYaw: 0.12,
  outL: 0.72,
  outR: 0.72,
  armL: 0.05,
  armR: -0.05,
  elbowL: 0.75,
  elbowR: 0.7,
  plant: 1,
};
/** Both arms up at the referee. */
export const APPEAL: Partial<Pose> = {
  outL: 2.2,
  outR: 2.2,
  armL: 0.3,
  armR: 0.3,
  elbowL: 0.35,
  elbowR: 0.35,
  nod: -0.12,
};
export const LUNGE: Partial<Pose> = {
  hipR: 1.05,
  kneeR: 0.4,
  splayR: 0.25,
  hipL: -0.5,
  kneeL: 0.75,
  flatL: 0,
  ankleL: -0.35,
  lean: 0.38,
  twist: 0.25,
  armL: 0.75,
  outL: 0.85,
  armR: -0.6,
  outR: 0.75,
  nod: 0.3,
  plant: 1,
};
/** Side-on, low and on his toes: a defender showing the runner one way. */
export const JOCKEY: Partial<Pose> = {
  hipL: 0.62,
  kneeL: 0.92,
  hipR: 0.3,
  kneeR: 0.85,
  splayL: 0.26,
  splayR: 0.3,
  hipYaw: 0.25,
  twist: 0.12,
  lean: 0.42,
  armL: 0.25,
  armR: -0.1,
  outL: 0.62,
  outR: 0.62,
  elbowL: 0.75,
  elbowR: 0.8,
  nod: -0.12,
  plant: 1,
};
/** Goalkeeper's set position. */
export const READY: Partial<Pose> = {
  hipL: 0.62,
  hipR: 0.62,
  kneeL: 0.95,
  kneeR: 0.95,
  splayL: 0.27,
  splayR: 0.27,
  lean: 0.45,
  armL: 0.45,
  armR: 0.45,
  outL: 0.6,
  outR: 0.6,
  elbowL: 0.75,
  elbowR: 0.75,
  nod: -0.32,
  plant: 1,
};
export const SPREAD: Partial<Pose> = {
  splayL: 0.5,
  splayR: 0.5,
  outL: 0.95,
  outR: 0.95,
  lean: 0.45,
  nod: 0.55,
  plant: 1,
};
export const CHEER: Partial<Pose> = {
  armL: 0.25,
  armR: 0.25,
  outL: 2.35,
  outR: 2.35,
  elbowL: 0.25,
  elbowR: 0.25,
  lean: -0.14,
  nod: -0.28,
};
/** Hands on hips: beaten. */
export const BEATEN: Partial<Pose> = {
  outL: 0.72,
  outR: 0.72,
  armL: -0.32,
  armR: -0.32,
  elbowL: 1.55,
  elbowR: 1.55,
  lean: 0.16,
  nod: 0.3,
};
/** One arm up, asking for the ball. */
export const CALL: Partial<Pose> = {
  armL: 0.35,
  outL: 2.5,
  elbowL: 0.2,
  nod: -0.08,
};
export const CHEST: Partial<Pose> = {
  lean: -0.36,
  outL: 0.95,
  outR: 0.95,
  elbowL: 0.7,
  elbowR: 0.7,
  armL: -0.2,
  armR: -0.2,
  hipL: 0.4,
  hipR: 0.4,
  kneeL: 0.62,
  kneeR: 0.62,
  nod: 0.35,
  plant: 1,
};
