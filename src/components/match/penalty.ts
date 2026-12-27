import {
  BALL_RADIUS,
  GRAVITY,
  PENALTY_SPOT,
  clamp,
  lerp,
  smooth,
  type Vec3,
} from "./tape";

/**
 * The penalty. Nothing about the result is decided in advance: the ball is a
 * projectile, the keeper has a reaction time and a reach, and the frame of
 * the goal is solid.
 */
export type ShotResult = "goal" | "save" | "post" | "miss";
export const GOAL_LINE = 52.5;
export const GOAL_HALF = 3.66;
export const GOAL_HEIGHT = 2.44;
const NET_DEPTH = 2;
const POST = 0.06;

export const RUN_UP = 0.95;
const STEP = 1 / 240;

export type Dive = {
  /** Seconds after the strike before he moves. */
  react: number;
  /** Where his hands are heading: across the goal and up. */
  z: number;
  y: number;
};

/** Somewhere the ball can hit the keeper. */
export type Contact = { at: Vec3; reach: number; hand: boolean };

export class Penalty {
  readonly ball: Vec3 = [PENALTY_SPOT[0], BALL_RADIUS, PENALTY_SPOT[1]];
  readonly spin: Vec3 = [0, 0, 0];
  dive: Dive = { react: 0.2, z: 0, y: 1 };
  result: ShotResult | null = null;
  /** Seconds since the runner set off; the strike is at RUN_UP. */
  time = 0;
  /** Where and when the ball met the net. */
  net: { y: number; z: number; at: number; force: number } | null = null;
  aimZ: number;
  private v: Vec3 = [0, 0, 0];
  private bend = 0;
  private struck = false;
  private touched = false;
  private hitFrame = false;

  constructor(
    target: { y: number; z: number },
    readonly power: number,
    readonly keeperZ: number,
  ) {
    this.aimZ = target.z;
    const speed = lerp(15, 31, power);
    // Leathering it costs accuracy, mostly upwards.
    const wild = clamp((power - 0.74) / 0.26);
    const off = () => (Math.random() + Math.random() - 1) * (0.1 + 0.55 * wild);
    const z = target.z + off();
    const y = Math.max(BALL_RADIUS, target.y + off() * 0.6 + wild * Math.random() * 0.75);
    const flight = (GOAL_LINE - PENALTY_SPOT[0]) / speed;
    this.bend = -Math.sign(target.z || 1) * 3.6 * (1 - power * 0.5);
    this.v = [
      speed,
      (y - BALL_RADIUS) / flight + 0.5 * GRAVITY * flight,
      z / flight - 0.5 * this.bend * flight,
    ];
    // He reads most of them. Reading it isn't the same as reaching it.
    const reads = Math.random() < 0.62;
    const central = Math.abs(target.z) < 0.8;
    const guess = reads
      ? z + (Math.random() - 0.5) * 0.5
      : central
        ? (Math.random() < 0.5 ? -1 : 1) * 2.2
        : -Math.sign(target.z) * (1.6 + Math.random());
    this.dive = {
      react: 0.13 + Math.random() * 0.12,
      z: clamp(guess, -3.3, 3.3),
      y: clamp(reads ? y : 0.9, 0.25, 2.3),
    };
  }

  /** How far through his dive the keeper is, 0…1. */
  diving() {
    const s = this.time - RUN_UP - this.dive.react;
    const far = Math.abs(this.dive.z - this.keeperZ);
    return smooth(0, 0.3 + far * 0.055, s);
  }

  /** `keeper` is wherever his gloves, arms and body are right now. */
  update(dt: number, keeper: Contact[]) {
    this.time += dt;
    if (this.time < RUN_UP) return;
    if (!this.struck) this.struck = true;
    let left = Math.min(dt, this.time - RUN_UP);
    while (left > 0) {
      const h = Math.min(STEP, left);
      left -= h;
      this.step(h, keeper);
    }
  }

  get live() {
    return this.struck;
  }

  private step(h: number, keeper: Contact[]) {
    const { ball, v, spin } = this;
    v[1] -= GRAVITY * h;
    if (!this.touched) v[2] += this.bend * h;
    for (let i = 0; i < 3; i++) ball[i] += v[i] * h;
    spin[0] += (v[2] * h) / BALL_RADIUS;
    spin[2] -= (v[0] * h) / BALL_RADIUS;

    // Grass: bounce, then roll out.
    if (ball[1] < BALL_RADIUS) {
      ball[1] = BALL_RADIUS;
      if (v[1] < -0.6) {
        v[1] *= -0.52;
        v[0] *= 0.86;
        v[2] *= 0.86;
      } else {
        v[1] = 0;
        const roll = Math.hypot(v[0], v[2]);
        const slow = roll > 0 ? Math.max(0, 1 - (2.2 * h) / roll) : 0;
        v[0] *= slow;
        v[2] *= slow;
      }
    }

    // Keeper: gloves first, then the rest of him.
    if (!this.touched && ball[0] > 49.5 && ball[0] < GOAL_LINE) {
      const touch = keeper.find(
        ({ at, reach }) =>
          Math.hypot(ball[0] - at[0], ball[1] - at[1], ball[2] - at[2]) <
          reach + BALL_RADIUS,
      );
      if (touch) {
        this.touched = true;
        // Pushed away, wide of the post.
        const side = Math.sign(ball[2]) || 1;
        v[0] = -Math.abs(v[0]) * (touch.hand ? 0.2 : 0.3);
        v[1] = touch.hand ? Math.abs(v[1]) * 0.3 + 1.6 : 1;
        v[2] = side * (2.5 + Math.random() * 3);
        this.finish("save");
      }
    }

    this.frame();

    const inside =
      ball[0] > GOAL_LINE + BALL_RADIUS &&
      Math.abs(ball[2]) < GOAL_HALF &&
      ball[1] < GOAL_HEIGHT;
    if (inside && ball[0] < GOAL_LINE + NET_DEPTH + 1) {
      if (!this.result) this.finish("goal");
      const push = (axis: 0 | 1 | 2, limit: number) => {
        const over = (ball[axis] - limit) * Math.sign(limit);
        if (over <= 0) return;
        ball[axis] = limit;
        if (!this.net)
          this.net = {
            y: ball[1],
            z: ball[2],
            at: this.time,
            force: clamp(Math.abs(v[axis]) / 26, 0.2, 1),
          };
        v[axis] *= -0.08;
        for (let i = 0; i < 3; i++) if (i !== axis) v[i] *= 0.45;
      };
      push(0, GOAL_LINE + NET_DEPTH - BALL_RADIUS);
      push(1, GOAL_HEIGHT - BALL_RADIUS);
      push(2, (GOAL_HALF - BALL_RADIUS) * (Math.sign(ball[2]) || 1));
    } else if (!this.result && ball[0] > GOAL_LINE + 0.4) {
      this.finish(this.hitFrame ? "post" : "miss");
    }
    // Hoardings behind the goal.
    if (ball[0] > 56.7) {
      ball[0] = 56.7;
      v[0] *= -0.35;
    }
    // Off the frame and back into play, or saved and dead.
    if (!this.result && (v[0] < 0 || this.time > RUN_UP + 2.4))
      this.finish(this.hitFrame ? "post" : "miss");
  }

  /** Two posts and a bar, all round. */
  private frame() {
    const { ball, v } = this;
    const bounce = (nx: number, ny: number, nz: number, depth: number) => {
      const into = v[0] * nx + v[1] * ny + v[2] * nz;
      ball[0] += nx * depth;
      ball[1] += ny * depth;
      ball[2] += nz * depth;
      if (into >= 0) return;
      v[0] -= 1.62 * into * nx;
      v[1] -= 1.62 * into * ny;
      v[2] -= 1.62 * into * nz;
      this.hitFrame = true;
      this.touched = true;
    };
    const near = POST + BALL_RADIUS;
    if (ball[1] < GOAL_HEIGHT + POST)
      for (const z of [-GOAL_HALF - POST, GOAL_HALF + POST]) {
        const dx = ball[0] - GOAL_LINE;
        const dz = ball[2] - z;
        const d = Math.hypot(dx, dz);
        if (d < near && d > 0) bounce(dx / d, 0, dz / d, near - d);
      }
    if (Math.abs(ball[2]) < GOAL_HALF + POST) {
      const dx = ball[0] - GOAL_LINE;
      const dy = ball[1] - (GOAL_HEIGHT + POST);
      const d = Math.hypot(dx, dy);
      if (d < near && d > 0) bounce(dx / d, dy / d, 0, near - d);
    }
  }

  private finish(result: ShotResult) {
    this.result = result;
  }
}
