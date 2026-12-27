import {
  CHEST_TIME,
  CUTS,
  DEFENDER_COUNT,
  MATE_A,
  MATE_B,
  MATE_KICKOFF,
  MATE_KICKS,
  MATE_LONG,
  MATE_WALL,
  MOVES,
  RUN_DIR,
  TACKLE_TIME,
  TRIP_TIME,
  bump,
  clamp,
  defenderSpot,
  defenderTime,
  lerp,
  smooth,
  thiefAt,
  tripperAt,
  wrapAngle,
  type Vec2,
} from "./tape";
import {
  BEATEN,
  CHEST,
  JOCKEY,
  LUNGE,
  SAT,
  SLIDE,
  SPREAD,
  TUMBLE,
  blend,
  kick,
  move,
  phaseStep,
  type Pose,
} from "./poses";
import type { Player } from "./player";

/**
 * Twenty-one other footballers. Each holds a place in his team's shape, which
 * slides with the ball, until the match tape gives him something to do.
 */
type Job = {
  from: number;
  to: number;
  at: (t: number) => Vec2;
  act?: (pose: Pose, t: number, clock: number) => void;
};
type Slot = (bx: number, bz: number, t: number) => Vec2;

const TOP_SPEED = 8;
const ACCELERATION = 9;
/** No one without a part in the play comes this close to the runner. */
const ROOM = 3.4;

/**
 * Steps out of the camera's way: anyone between the lens and the runner moves
 * sideways until he no longer covers him.
 */
function clearView(x: number, z: number, eye: Vec2, hero: Vec2): Vec2 | null {
  const lx = hero[0] - eye[0];
  const lz = hero[1] - eye[1];
  const length = Math.hypot(lx, lz) || 1;
  const ux = lx / length;
  const uz = lz / length;
  const depth = (x - eye[0]) * ux + (z - eye[1]) * uz;
  if (depth < -1.5 || depth > length + 0.4) return null;
  const side = (x - eye[0]) * -uz + (z - eye[1]) * ux;
  // The nearer the lens, the more of the picture he fills.
  const room = Math.max(1.7, 3.6 - Math.max(0, depth) * 0.25);
  if (Math.abs(side) >= room) return null;
  const by = (side < 0 ? -room : room) - side;
  return [x - uz * by, z + ux * by];
}

export class Agent {
  x = 0;
  z = 0;
  private vx = 0;
  private vz = 0;
  private heading = 0;
  private phase = Math.random();
  private seed = Math.random() * 40;

  constructor(
    readonly player: Player,
    private slot: Slot,
    private jobs: Job[] = [],
  ) {}

  update(
    t: number,
    dt: number,
    clock: number,
    ball: readonly number[],
    hero: Vec2,
    settle: boolean,
    sees: (x: number, z: number) => boolean,
    eye: Vec2,
  ) {
    let hurry = false;
    const job = this.jobs.find((j) => t >= j.from && t < j.to);
    let [tx, tz] = job ? job.at(t) : this.slot(ball[0], ball[2], t);
    if (!job) {
      // Give the runner room when the shape would put someone on his toes.
      const ox = tx - hero[0];
      const oz = tz - hero[1];
      const gap = Math.hypot(ox, oz);
      if (gap < ROOM) {
        tx = hero[0] + (gap > 0.1 ? ox / gap : 1) * ROOM;
        tz = hero[1] + (gap > 0.1 ? oz / gap : 0) * ROOM;
      }
      const clear = clearView(tx, tz, eye, hero);
      if (clear) [tx, tz] = clear;
      hurry =
        Math.hypot(this.x - hero[0], this.z - hero[1]) < ROOM - 0.6 ||
        !!clearView(this.x, this.z, eye, hero);
    }
    const dx = tx - this.x;
    const dz = tz - this.z;
    const away = Math.hypot(dx, dz);
    if (settle || dt <= 0) {
      this.x = tx;
      this.z = tz;
      this.vx = this.vz = 0;
    } else if (job && away < 0.7) {
      // On the tape: follow it exactly.
      this.vx = lerp(this.vx, dx / dt, 0.4);
      this.vz = lerp(this.vz, dz / dt, 0.4);
      this.x = tx;
      this.z = tz;
    } else {
      const lazy = job ? 0.02 : 0.45;
      const want = away < lazy ? 0 : Math.min(TOP_SPEED, away * (job || hurry ? 2.4 : 1.1));
      const ax = (away ? dx / away : 0) * want - this.vx;
      const az = (away ? dz / away : 0) * want - this.vz;
      const step = Math.min(1, (ACCELERATION * dt) / (Math.hypot(ax, az) || 1));
      this.vx += ax * step;
      this.vz += az * step;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
    }

    const speed = Math.min(9, Math.hypot(this.vx, this.vz));
    const toBall = Math.atan2(ball[0] - this.x, ball[2] - this.z);
    // Below a jog he keeps his eyes, and his hips, on the ball.
    const wanted = speed > 2.6 ? Math.atan2(this.vx, this.vz) : toBall;
    const turn = wrapAngle(wanted - this.heading);
    this.heading += settle ? turn : turn * (1 - Math.exp(-dt * 7));
    const forward =
      this.vx * Math.sin(this.heading) + this.vz * Math.cos(this.heading);
    this.phase += phaseStep(forward < -0.2 ? -speed : speed, dt);
    // A body right in front of the lens would black out the picture.
    this.player.root.visible =
      sees(this.x, this.z) && Math.hypot(this.x - eye[0], this.z - eye[1]) > 2.4;
    if (!this.player.root.visible) return;

    const pose = move(this.phase, speed);
    if (speed < 1.1) {
      const s = Math.sin(clock * 1.6 + this.seed);
      pose.lean += s * 0.02;
      pose.armL += s * 0.04;
      pose.armR -= s * 0.03;
      pose.hipTilt += Math.sin(clock * 0.5 + this.seed) * 0.04;
    }
    pose.look = clamp(wrapAngle(toBall - this.heading), -1.1, 1.1) * 0.8;
    job?.act?.(pose, t, clock);
    this.player.place(this.x, this.z, this.heading);
    this.player.apply(pose);
  }
}

/* ---------- Shapes ---------- */

const blue =
  (x0: number, pull: number, z0: number): Slot =>
  (bx, bz, t) => {
    const x = clamp(x0 + bx * pull, -50, 46);
    const z = clamp(z0 * 0.85 + bz * 0.3, -32, 32);
    // Everyone starts in his own half.
    return t < CUTS[0] ? [Math.min(x, -1.4), z] : [x, z];
  };
const red =
  (x0: number, pull: number, z0: number): Slot =>
  (bx, bz, t) => {
    const x = clamp(x0 + bx * pull, -44, 50);
    const z = clamp(z0 * 0.85 + bz * 0.34, -32, 32);
    if (t >= CUTS[0]) return [x, z];
    const out = Math.hypot(x, z);
    return out < 10 ? [Math.max(2, (x / out) * 10), (z / out) * 10] : [Math.max(2, x), z];
  };

const strikes =
  (at: number, power = 0.7, open = 0.7) =>
  (pose: Pose, t: number) => {
    kick(pose, (t - at) / 0.3, power, open);
  };

/** Shirt number → place in the shape, and his part in the story. */
export const BLUES: { number: string; slot: Slot; jobs: Job[] }[] = [
  { number: "1", slot: (bx) => [clamp(-48 + bx * 0.12, -51, -40), 0], jobs: [] },
  { number: "2", slot: blue(-13, 0.55, 22), jobs: [] },
  { number: "3", slot: blue(-13, 0.55, -22), jobs: [] },
  { number: "4", slot: blue(-21, 0.5, 8), jobs: [] },
  { number: "5", slot: blue(-21, 0.5, -8), jobs: [] },
  { number: "6", slot: blue(-8, 0.6, 4), jobs: [] },
  {
    number: "8",
    slot: blue(-1, 0.62, -12),
    jobs: [
      { from: 0, to: CUTS[0], at: () => MATE_KICKOFF },
      { from: CUTS[1] - 0.2, to: 11.6, at: () => MATE_A, act: strikes(MATE_KICKS.a) },
    ],
  },
  {
    number: "10",
    slot: blue(8, 0.55, 5),
    jobs: [{ from: CUTS[1] - 0.2, to: 12.4, at: () => MATE_B, act: strikes(MATE_KICKS.b) }],
  },
  {
    number: "7",
    slot: blue(12, 0.5, 26),
    jobs: [
      {
        from: MATE_KICKS.wall - 6,
        to: MATE_KICKS.wall + 1.2,
        at: () => MATE_WALL,
        act: strikes(MATE_KICKS.wall, 0.55),
      },
    ],
  },
  {
    number: "11",
    slot: blue(15, 0.5, -26),
    jobs: [
      {
        from: 28,
        to: 40.4,
        at: () => MATE_LONG,
        act: (pose, t) => {
          blend(pose, CHEST, bump(t, CHEST_TIME - 0.35, CHEST_TIME, CHEST_TIME + 0.35));
          kick(pose, (t - MATE_KICKS.long) / 0.3, 0.75, 0.6);
        },
      },
    ],
  },
];

/** The six project defenders, numbered in project order. */
const duels = Array.from({ length: DEFENDER_COUNT }, (_, k): Job => {
  const when = defenderTime(k);
  const [x, z] = defenderSpot(k);
  return {
    from: when - 7,
    to: when + 3.6,
    at: (t) => {
      // He backs off, gets turned, then chases a lost cause.
      const back = -1.7 * (1 - smooth(when - 1.6, when - 0.35, t));
      const chase = MOVES[k] === "scoop" ? 0 : 2.4 * smooth(when + 0.75, when + 2, t);
      const s = back + chase;
      return [x + RUN_DIR[0] * s, z + RUN_DIR[1] * s];
    },
    act: (pose, t, clock) => {
      const u = t - when;
      const set = smooth(-2.6, -1.6, u) * (1 - smooth(0.25, 0.6, u));
      blend(pose, JOCKEY, set * 0.9);
      // Quick little steps while he waits for the feint.
      const step = Math.sin(clock * 11) * 0.12 * set;
      pose.hipL += step;
      pose.hipR -= step;
      const caught = bump(u, -0.45, -0.02, 0.6);
      if (MOVES[k] === "nutmeg")
        blend(pose, SPREAD, smooth(-0.75, -0.4, u) * (1 - smooth(0.15, 0.7, u)));
      else if (MOVES[k] === "stepover") {
        pose.hipYaw += 0.5 * caught;
        pose.side += 0.35 * caught;
        blend(pose, LUNGE, caught * 0.75);
      } else if (MOVES[k] === "scoop") {
        blend(pose, SLIDE, smooth(-0.5, -0.15, u) * (1 - smooth(0.7, 1.1, u)));
        blend(pose, SAT, smooth(0.75, 1.15, u));
      } else blend(pose, LUNGE, caught);
      if (MOVES[k] !== "scoop") blend(pose, BEATEN, smooth(2.1, 2.7, u));
    },
  };
});
const redSlots: Slot[] = [
  red(24, 0.42, -9),
  red(27, 0.42, 3),
  red(27, 0.42, -4),
  red(25, 0.42, 22),
  red(26, 0.42, 9),
  red(25, 0.42, -22),
];

export const REDS: { number: string; slot: Slot; jobs: Job[] }[] = [
  ...redSlots.map((slot, k) => ({ number: String(k + 2), slot, jobs: [duels[k]] })),
  {
    // He steals the ball at Sugarclass's end and gets caught by Hoplon's.
    number: "10",
    slot: red(13, 0.5, -10),
    jobs: [
      {
        from: 34,
        to: 49,
        at: thiefAt,
        act: (pose, t) => {
          const hit = TACKLE_TIME + 0.02;
          blend(pose, TUMBLE, smooth(hit, hit + 0.38, t) * (1 - smooth(hit + 1.1, hit + 1.6, t)));
          pose.lift += 0.28 * bump(t, hit, hit + 0.16, hit + 0.36);
          blend(pose, SAT, smooth(hit + 1.1, hit + 1.7, t));
        },
      },
    ],
  },
  {
    number: "8",
    slot: red(15, 0.5, 11),
    jobs: [
      {
        from: 46.4,
        to: CUTS[2],
        at: tripperAt,
        act: (pose, t) => blend(pose, SLIDE, smooth(TRIP_TIME - 0.45, TRIP_TIME - 0.1, t)),
      },
    ],
  },
  { number: "9", slot: red(5, 0.6, -3), jobs: [] },
  { number: "11", slot: red(8, 0.55, -24), jobs: [] },
];

/** Training is just him and the cones; penalties clear the box. */
export const alone = (t: number) =>
  (t >= CUTS[0] && t < CUTS[1]) || t >= CUTS[2];
