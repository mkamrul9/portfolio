import {
  CHEST_TIME,
  CUTS,
  LEFT,
  RIGHT,
  type Side,
  DEFENDER_COUNT,
  DUEL_BEAT,
  LANE_STEP,
  MATE_A,
  MATE_B,
  MATE_KICKOFF,
  MATE_KICKS,
  MATE_LONG,
  MATE_WALL,
  MOVES,
  POKE,
  RUN_DIR,
  SIDE,
  TACKLE_TIME,
  TRIP_TIME,
  ballAt,
  bump,
  carrierAt,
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
  ALERT,
  CALL,
  CHEST,
  JOCKEY,
  LUNGE,
  SAT,
  SHIELD,
  SLIDE,
  SPREAD,
  TRIPPED,
  TUMBLE,
  blend,
  carry,
  kick,
  move,
  phaseStep,
  randomStyle,
  type Pose,
} from "./poses";
import type { Player } from "./player";

/** What everyone on the pitch can see this frame. */
export type Scene = {
  t: number;
  dt: number;
  clock: number;
  ball: readonly number[];
  hero: Vec2;
  heading: number;
  /** The runner's ankles, for the one who catches them. */
  ankles: readonly { x: number; y: number; z: number }[];
  /** 0…1: how far the play has come to rest, and for how many seconds. */
  resting: number;
  rested: number;
  /** Where the ball sat before he dragged it away. */
  bait: readonly number[];
  /** Where it's going: now, and every LANE_STEP seconds after. */
  lane: readonly (Vec2 | null)[];
  eye: Vec2;
  /** Where lens and runner will be in a moment, so nobody walks into shot. */
  soon: { eye: Vec2; hero: Vec2 };
  settle: boolean;
  sees: (x: number, z: number) => boolean;
};
/**
 * Twenty-one other footballers. Each holds a place in his team's shape, which
 * slides with the ball, until the match tape or the run of play needs him.
 */
type Job = {
  from: number;
  to: number;
  at: (t: number, scene: Scene) => Vec2;
  act?: (pose: Pose, scene: Scene, me: Agent) => void;
};
type Slot = (bx: number, bz: number, t: number) => Vec2;
/** Something to do right now: close the ball down, cover, offer a pass. */
type Order = {
  kind: "press" | "cover" | "support";
  at: Vec2;
  /** Which way round him the presser goes. */
  angle?: number;
};

const JOG = 6.2;
const TOP_SPEED = 8.4;
const ACCELERATION = 8;
/** No one without a part in the play comes this close to the runner. */
const ROOM = 3.4;
/** A feint stops this far short of the ball. */
const SHORT = 0.52;
/** From the ankle to the part of the boot that meets the ball. */
export const BOOT = 0.21;

/**
 * Steps out of the camera's way: anyone between the lens and the runner moves
 * sideways until he no longer covers him.
 */
function clearView(
  x: number,
  z: number,
  eye: Vec2,
  hero: Vec2,
  least = 1.7,
  most = 3.6,
): Vec2 | null {
  const lx = hero[0] - eye[0];
  const lz = hero[1] - eye[1];
  const length = Math.hypot(lx, lz) || 1;
  const ux = lx / length;
  const uz = lz / length;
  const depth = (x - eye[0]) * ux + (z - eye[1]) * uz;
  if (depth < -1.5 || depth > length + (least > 1 ? 0.4 : -0.35)) return null;
  const side = (x - eye[0]) * -uz + (z - eye[1]) * ux;
  // The nearer the lens, the more of the picture he fills.
  const room = Math.max(least, most - Math.max(0, depth) * 0.25);
  if (Math.abs(side) >= room) return null;
  const by = (side < 0 ? -room : room) - side;
  return [x - uz * by, z + ux * by];
}

/** Nobody without a part in the play gets this close to the ball. */
const CLEAR = 1.15;

/**
 * A footballer never trots over a loose ball. Anyone about to meet it without
 * playing it steps off its line; returns how far, and which way.
 */
function offTheBall(me: Agent, lane: Scene["lane"]): Vec2 | null {
  for (let i = 0; i < lane.length; i++) {
    const at = lane[i];
    if (!at) continue;
    const s = i * LANE_STEP;
    const dx = me.x + me.vx * s - at[0];
    const dz = me.z + me.vz * s - at[1];
    if (Math.hypot(dx, dz) > CLEAR) continue;
    // Square to the way it's rolling; straight back from one that's still.
    const next = lane[i + 1] ?? at;
    const prev = lane[i - 1] ?? at;
    let ux = -(next[1] - prev[1]);
    let uz = next[0] - prev[0];
    let length = Math.hypot(ux, uz);
    if (length < 0.12) {
      [ux, uz] = [me.x - at[0], me.z - at[1]];
      length = Math.hypot(ux, uz) || 1;
    }
    ux /= length;
    uz /= length;
    const side = dx * ux + dz * uz < 0 ? -1 : 1;
    const by = CLEAR + 0.5 - Math.abs(dx * ux + dz * uz);
    return [ux * side * by, uz * side * by];
  }
  return null;
}

/** Keeps the place he's heading for off the ball's line as well. */
function besideLane(x: number, z: number, lane: Scene["lane"]): Vec2 {
  for (const at of lane) {
    if (!at) continue;
    const d = Math.hypot(x - at[0], z - at[1]);
    if (d >= CLEAR) continue;
    const k = CLEAR / (d || 1);
    [x, z] = d > 0.01 ? [at[0] + (x - at[0]) * k, at[1] + (z - at[1]) * k] : [x + CLEAR, z];
  }
  return [x, z];
}

export class Agent {
  x = 0;
  z = 0;
  speed = 0;
  order: Order | null = null;
  readonly seed = Math.random() * 40;
  vx = 0;
  vz = 0;
  private heading = 0;
  private phase = Math.random();
  private style = randomStyle();
  private lunge = 0;

  constructor(
    readonly player: Player,
    private slot: Slot,
    private jobs: Job[] = [],
    readonly keeper = false,
  ) {}

  private job(t: number) {
    return this.jobs.find((j) => t >= j.from && t < j.to);
  }
  busy(t: number) {
    return !!this.job(t);
  }

  /** Boot to a spot on the grass, or as near as his leg goes. */
  stab(side: Side, x: number, y: number, z: number, w: number) {
    const dx = x - this.x;
    const dz = z - this.z;
    const d = Math.hypot(dx, dz) || 1;
    this.player.aim(side, x - (dx / d) * BOOT, y, z - (dz / d) * BOOT, w);
  }

  /** Nudged out of somebody else's space. */
  shove(dx: number, dz: number) {
    this.x += dx;
    this.z += dz;
  }

  update(scene: Scene) {
    const { t, dt, clock, ball, hero, eye, settle } = scene;
    const job = this.job(t);
    const order = job || this.keeper ? null : this.order;
    let hurry = false;
    let tx: number;
    let tz: number;
    if (job) [tx, tz] = job.at(t, scene);
    else if (order) {
      [tx, tz] = order.at;
      hurry = order.kind === "press";
      const [least, most] = order.kind === "press" ? [0.75, 1.4] : [1.9, 4.4];
      for (const view of [scene.soon, scene]) {
        const clear = clearView(tx, tz, view.eye, view.hero, least, most);
        if (!clear) continue;
        [tx, tz] = clear;
        hurry = true;
      }
    } else {
      [tx, tz] = this.slot(ball[0], ball[2], t);
      // Nobody holds his position to the centimetre.
      if (!this.keeper && t > CUTS[0]) {
        tx += Math.sin(clock * 0.31 + this.seed) * 1.5;
        tz += Math.cos(clock * 0.26 + this.seed * 1.7) * 1.5;
      }
      // Give the runner room when the shape would put someone on his toes.
      const ox = tx - hero[0];
      const oz = tz - hero[1];
      const gap = Math.hypot(ox, oz);
      if (gap < ROOM) {
        tx = hero[0] + (gap > 0.1 ? ox / gap : 1) * ROOM;
        tz = hero[1] + (gap > 0.1 ? oz / gap : 0) * ROOM;
      }
      const { soon } = scene;
      for (const view of [soon, scene]) {
        const clear = clearView(tx, tz, view.eye, view.hero, 1.9, 4.4);
        if (clear) [tx, tz] = clear;
      }
      hurry =
        Math.hypot(this.x - hero[0], this.z - hero[1]) < ROOM - 0.6 ||
        !!clearView(this.x, this.z, eye, hero) ||
        !!clearView(this.x, this.z, soon.eye, soon.hero);
    }

    /* The feint: he shapes to go in, sees the ball leave, thinks better of it. */
    const beat = scene.rested % DUEL_BEAT;
    const stabbing =
      order?.kind === "press" && scene.resting > 0.5
        ? bump(beat, POKE - 0.42, POKE, POKE + 0.62)
        : 0;
    this.lunge = settle ? stabbing : lerp(this.lunge, stabbing, 1 - Math.exp(-dt * 22));
    if (this.lunge > 0.01) {
      const bx = scene.bait[0] - tx;
      const bz = scene.bait[2] - tz;
      const reach = Math.max(0, Math.hypot(bx, bz) - SHORT - 0.7);
      const d = Math.hypot(bx, bz) || 1;
      tx += (bx / d) * reach * this.lunge;
      tz += (bz / d) * reach * this.lunge;
    }

    if (!job) {
      [tx, tz] = besideLane(tx, tz, scene.lane);
      const step = settle ? null : offTheBall(this, scene.lane);
      if (step) {
        [tx, tz] = [this.x + step[0], this.z + step[1]];
        hurry = true;
      }
    }

    const dx = tx - this.x;
    const dz = tz - this.z;
    const away = Math.hypot(dx, dz);
    if (settle || dt <= 0) {
      this.x = tx;
      this.z = tz;
      this.vx = this.vz = 0;
      this.player.settle();
    } else if (job && away < 0.7) {
      // On the tape: follow it exactly.
      const follow = 1 - Math.exp(-dt * 16);
      this.vx = lerp(this.vx, dx / dt, follow);
      this.vz = lerp(this.vz, dz / dt, follow);
      this.x = tx;
      this.z = tz;
    } else {
      const lazy = job ? 0.02 : hurry ? 0.08 : 0.5;
      const top = job || hurry ? TOP_SPEED : JOG;
      const eager = job ? 2.4 : hurry ? 3 : order ? 1.4 : 0.9;
      const want = away < lazy ? 0 : Math.min(top, away * eager);
      const ax = (away ? dx / away : 0) * want - this.vx;
      const az = (away ? dz / away : 0) * want - this.vz;
      const step = Math.min(1, ((hurry ? 13 : ACCELERATION) * dt) / (Math.hypot(ax, az) || 1));
      this.vx += ax * step;
      this.vz += az * step;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
    }

    const speed = Math.min(9, Math.hypot(this.vx, this.vz));
    this.speed = speed;
    const toBall = Math.atan2(ball[0] - this.x, ball[2] - this.z);
    const near = Math.hypot(ball[0] - this.x, ball[2] - this.z);
    // Close to the ball he squares up to it, shuffling; further off he runs
    // the way he's going and only his head follows it.
    const watching = near < 7 ? speed < 4.4 : speed < 2.4;
    const wanted = watching ? toBall : Math.atan2(this.vx, this.vz);
    const swing = wrapAngle(wanted - this.heading);
    const before = this.heading;
    this.heading += settle ? swing : swing * (1 - Math.exp(-dt * (near < 7 ? 8 : 5)));
    const way = speed > 0.5 ? wrapAngle(Math.atan2(this.vx, this.vz) - this.heading) : 0;
    this.phase += phaseStep(speed, dt);
    // A body right in front of the lens would black out the picture.
    const toLens = Math.hypot(this.x - eye[0], this.z - eye[1]);
    this.player.root.visible =
      scene.sees(this.x, this.z) &&
      // Up close, an arm can still swing in from somebody out of the picture.
      toLens > (job ? 2.4 : 3.8) &&
      (!!job || toLens > 5 || !clearView(this.x, this.z, eye, hero, 0.8, 1.5));
    if (!this.player.root.visible) {
      this.player.settle();
      return;
    }

    const pose = move(this.phase, speed, way, this.style);
    // Leaning into turns, like anyone changing direction at pace.
    if (dt > 0 && !settle)
      pose.roll -= clamp((speed * wrapAngle(this.heading - before)) / dt / 45, -0.24, 0.24);
    const calm = 1 - smooth(0.6, 2.2, speed);
    if (calm > 0) {
      const breath = Math.sin(clock * 1.7 + this.seed);
      const shift = Math.sin(clock * 0.47 + this.seed * 3);
      pose.lean += breath * 0.018 * calm;
      pose.armL += breath * 0.03 * calm;
      pose.armR -= breath * 0.025 * calm;
      pose.hipTilt += shift * 0.06 * calm;
      pose.side -= shift * 0.04 * calm;
      pose.kneeL += Math.max(0, shift) * 0.16 * calm;
      pose.kneeR += Math.max(0, -shift) * 0.16 * calm;
    }
    if (!this.keeper)
      carry(pose, ALERT, (0.25 + 0.75 * (1 - smooth(8, 20, near))) * (1 - smooth(2, 4, speed)), speed);
    pose.look = clamp(wrapAngle(toBall - this.heading), -1.15, 1.15) * 0.85;
    if (order) this.play(pose, order, scene, speed);
    job?.act?.(pose, scene, this);
    this.player.place(this.x, this.z, this.heading);
    this.player.apply(pose, settle ? 0 : dt);
  }

  private play(pose: Pose, order: Order, scene: Scene, speed: number) {
    if (order.kind === "press") {
      carry(pose, JOCKEY, (1 - smooth(3, 5, speed)) * 0.85, speed);
      if (this.lunge > 0.01) {
        blend(pose, LUNGE, this.lunge * 0.9);
        const dx = this.x - scene.bait[0];
        const dz = this.z - scene.bait[2];
        const k = SHORT / (Math.hypot(dx, dz) || 1);
        const [x, z] = [scene.bait[0] + dx * k, scene.bait[2] + dz * k];
        this.stab(RIGHT, x, 0.12, z, smooth(0.35, 0.95, this.lunge));
      }
    } else if (order.kind === "support") {
      // Every few seconds: "here, if you need me".
      const u = (scene.clock + this.seed) % 7.5;
      blend(pose, CALL, bump(u, 0.6, 1.2, 2.6) * 0.9);
    } else carry(pose, JOCKEY, (1 - smooth(2, 4, speed)) * 0.5, speed);
  }
}

/* ---------- Reading the game ---------- */

const turned = (angle: number): Vec2 => [Math.sin(angle), Math.cos(angle)];

/**
 * Decides, every frame, who leaves the shape: the nearest opponent goes to the
 * man on the ball, the next two cover behind, and two team-mates show for it.
 */
export function readTheGame(blues: Agent[], reds: Agent[], scene: Scene) {
  const { t, hero, eye } = scene;
  const all = [...blues, ...reds];
  const had = new Map(all.map((a) => [a, a.order]));
  for (const a of all) a.order = null;
  if (t < CUTS[1] || t >= CUTS[2]) return;
  // The whistle's about to go: from here everyone leaves him some air.
  if (t > TRIP_TIME - 0.5) return;
  const { team, at } = carrierAt(t);
  const onHero = at[0] === hero[0] && at[1] === hero[1];
  const [hunters, friends] = team === "blue" ? [reds, blues] : [blues, reds];
  const far = (a: Agent) => Math.hypot(a.x - at[0], a.z - at[1]);
  const pick = (from: Agent[], kind: Order["kind"], count: number) =>
    from
      .filter((a) => !a.keeper && !a.order && !a.busy(t))
      // Whoever's already on it stays on it.
      .map((a) => ({ a, d: far(a) - (had.get(a)?.kind === kind ? 3 : 0) }))
      .sort((p, q) => p.d - q.d)
      .slice(0, count)
      .map(({ a }) => a);

  // Which way the man on the ball is going.
  const now = carrierAt(t - 0.12).at;
  const vx = (at[0] - now[0]) / 0.12;
  const vz = (at[1] - now[1]) / 0.12;
  const pace = Math.min(9, Math.hypot(vx, vz));
  const facing = onHero
    ? scene.heading
    : pace > 1 && pace < 9
      ? Math.atan2(vx, vz)
      : Math.atan2(scene.ball[0] - at[0], scene.ball[2] - at[1]);
  const [fx, fz] = turned(facing);
  const goalwards = team === "blue" ? 1 : -1;

  // Across the picture, so that both of them can be seen.
  const lx = at[0] - eye[0];
  const lz = at[1] - eye[1];
  const length = Math.hypot(lx, lz) || 1;
  const rightward = (x: number, z: number) => (x * -lz + z * lx) / length;
  const across = (x: number, z: number) => Math.abs(rightward(x, z));
  const towards = (x: number, z: number) => (x * lx + z * lz) / length;

  const [presser] = pick(hunters, "press", 1);
  if (presser) {
    const dx = presser.x - at[0];
    const dz = presser.z - at[1];
    const ahead = dx * fx + dz * fz;
    const left = dx * fz - dz * fx;
    const old = had.get(presser);
    let angle = old?.angle ?? 0;
    if (pace > 2.2) {
      // On the move: chase his shoulder, or back off in front of him.
      const side = left < 0 ? -1 : 1;
      const [f, l] = ahead > 1 ? [2.6, 1.35 * side] : [-0.9, 0.85 * side];
      presser.order = {
        kind: "press",
        at: [at[0] + fx * f + fz * l, at[1] + fz * f - fx * l],
      };
    } else {
      // Standing him up: from the side the camera sees best, and stick to it.
      const score = (a: number) => {
        const [x, z] = turned(facing + a);
        const walk = Math.hypot(dx - x * 1.45, dz - z * 1.45);
        const kept = old?.angle === a ? 0.8 : 0;
        return across(x, z) * 1.3 +
          // The words are on the left; the duel belongs on the right.
          rightward(x, z) * 0.8 +
          Math.min(0, towards(x, z) + 0.2) - walk * 0.3 + kept;
      };
      angle = [0.55, -0.55, 0.95, -0.95, 1.35, -1.35].reduce((best, a) =>
        score(a) > score(best) ? a : best,
      );
      const [x, z] = turned(facing + angle);
      // He shuffles round a little, looking for the gap.
      const sway = Math.sin(scene.clock * 1.15 + presser.seed) * 0.22;
      const r = onHero ? 1.62 : 1.9;
      presser.order = {
        kind: "press",
        at: [at[0] + x * r + z * sway, at[1] + z * r - x * sway],
        angle,
      };
    }
  }
  pick(hunters, "cover", 2).forEach((a, i) => {
    const side = a.z > at[1] ? 1 : -1;
    a.order = {
      kind: "cover",
      at: [
        at[0] + goalwards * (5 + i * 4) + Math.sin(scene.clock * 0.6 + a.seed) * 0.7,
        clamp(at[1] + side * (4.6 + i * 2.4) + Math.cos(scene.clock * 0.5 + a.seed), -32, 32),
      ],
    };
  });
  pick(friends, "support", 2).forEach((a, i) => {
    const side = a.z > at[1] ? 1 : -1;
    // Checks towards him, spins away, checks again.
    const show = Math.sin(scene.clock * 0.55 + a.seed);
    a.order = {
      kind: "support",
      at: [
        at[0] + goalwards * (1.5 + i * 5) + show * 1.8,
        clamp(at[1] + side * (7.5 + i * 1.5 + show * 1.6), -32, 32),
      ],
    };
  });
}

/** Two bodies can't share the same grass. */
export function keepApart(agents: Agent[], scene: Scene) {
  if (scene.settle || scene.dt <= 0) return;
  const least = 0.72;
  const ease = 1 - Math.exp(-scene.dt * 12);
  const [now, soon] = scene.lane;
  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    const free = !a.busy(scene.t);
    if (free) {
      const dx = a.x - scene.hero[0];
      const dz = a.z - scene.hero[1];
      const d = Math.hypot(dx, dz);
      if (d < least && d > 0.01)
        a.shove((dx / d) * (least - d) * ease, (dz / d) * (least - d) * ease);
      // The last word: whatever he was doing, he goes round the ball.
      if (now) {
        const [ux, uz] = soon ? [now[1] - soon[1], soon[0] - now[0]] : [0, 0];
        const [bx, bz] = [a.x - now[0], a.z - now[1]];
        const gap = Math.hypot(bx, bz);
        if (gap < 0.8) {
          const rolls = Math.hypot(ux, uz);
          const side = bx * ux + bz * uz < 0 ? -1 : 1;
          const [px, pz] =
            rolls > 0.1
              ? [(ux / rolls) * side, (uz / rolls) * side]
              : [bx / (gap || 1), bz / (gap || 1)];
          const by = (0.8 - gap) * (1 - Math.exp(-scene.dt * 20));
          a.shove(px * by, pz * by);
        }
      }
    }
    for (let j = i + 1; j < agents.length; j++) {
      const b = agents[j];
      const dx = a.x - b.x;
      const dz = a.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d >= least || d < 0.01) continue;
      const other = !b.busy(scene.t);
      const push = ((least - d) * ease) / (free && other ? 2 : 1) / d;
      if (free) a.shove(dx * push, dz * push);
      if (other) b.shove(-dx * push, -dz * push);
    }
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

/** Waits for it on his toes, traps it, plays it: boot on the ball each time. */
const strikes =
  (at: number, power = 0.7, open = 0.7) =>
  (pose: Pose, { t }: Scene, me: Agent) => {
    carry(pose, ALERT, 0.7, me.speed);
    kick(pose, (t - at) / 0.3, power, open);
    const [x, , z] = ballAt(at);
    me.stab(RIGHT, x, 0.13, z, bump(t, at - 0.24, at - 0.02, at + 0.09));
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
      { from: 0, to: CUTS[0], at: () => MATE_KICKOFF, act: strikes(1.95) },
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
        act: (pose, { t, ball, clock }, me) => {
          carry(pose, ALERT, 0.6, me.speed);
          blend(pose, CHEST, bump(t, CHEST_TIME - 0.35, CHEST_TIME, CHEST_TIME + 0.35));
          // Studs on it, body between it and his man, looking for Hong Kong.
          const kept = smooth(37.86, 38.1, t) * (1 - smooth(38.55, 38.7, t));
          blend(pose, SHIELD, kept);
          pose.look = lerp(pose.look, Math.sin(clock * 0.9) * 0.8, kept);
          me.player.aim(RIGHT, me.x + (ball[0] - me.x) * 0.9, 0.29, me.z + (ball[2] - me.z) * 0.9, kept);
          kick(pose, (t - MATE_KICKS.long) / 0.3, 0.75, 0.6);
          me.stab(RIGHT, ball[0], 0.13, ball[2], bump(t, 38.72, 38.88, 38.98));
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
    from: when - 4.6,
    // Once he's beaten he turns and chases: from then on he's anyone's marker.
    to: when + (MOVES[k] === "scoop" ? 2.5 : 0.8),
    at: (t, { clock, resting }) => {
      // He backs off, shuffling across to show him one way, and gets turned.
      const back = -1.7 * (1 - smooth(when - 1.6, when - 0.35, t));
      // Sent the wrong way: by the time the ball goes past, he's leaning off it.
      const sold = MOVES[k] === "nutmeg" || MOVES[k] === "scoop" ? 0 : 0.5;
      const show =
        Math.sin(clock * 1.3 + k) * 0.42 * resting +
        SIDE[k] * sold * bump(t, when - 0.75, when - 0.2, when + 0.7);
      return [
        x + RUN_DIR[0] * back - RUN_DIR[1] * show,
        z + RUN_DIR[1] * back + RUN_DIR[0] * show,
      ];
    },
    act: (pose, { t }, me) => {
      const u = t - when;
      const set = smooth(-2.6, -1.6, u) * (1 - smooth(0.25, 0.6, u));
      carry(pose, JOCKEY, set * 0.9, me.speed);
      // He goes for it, properly. The ball has just left.
      const [bx, , bz] = ballAt(when - 0.2);
      const goes = MOVES[k] === "scoop" ? bump(u, -0.42, -0.12, 0.4) : bump(u, -0.34, -0.06, 0.34);
      if (MOVES[k] !== "nutmeg") me.stab(RIGHT, bx, 0.12, bz, goes * 0.95);
      const caught = bump(u, -0.45, -0.02, 0.6);
      if (MOVES[k] === "nutmeg")
        blend(pose, SPREAD, smooth(-0.75, -0.4, u) * (1 - smooth(0.15, 0.7, u)));
      else if (MOVES[k] === "stepover") {
        pose.hipYaw += 0.5 * caught;
        pose.side += 0.35 * caught;
        blend(pose, LUNGE, caught * 0.75);
      } else if (MOVES[k] === "scoop") {
        blend(pose, SLIDE, smooth(-0.5, -0.15, u) * (1 - smooth(0.7, 1.1, u)));
        blend(pose, SAT, smooth(0.75, 1.15, u) * (1 - smooth(1.85, 2.45, u)));
      } else blend(pose, LUNGE, caught);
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
        act: (pose, { t }) => {
          // The ball goes first, then he goes over the leg that took it.
          const hit = TACKLE_TIME - 0.03;
          blend(pose, TRIPPED, bump(t, hit, hit + 0.09, hit + 0.42) * 0.9);
          blend(pose, TUMBLE, smooth(hit + 0.08, hit + 0.45, t) * (1 - smooth(hit + 1.1, hit + 1.6, t)));
          pose.lift += 0.24 * bump(t, hit, hit + 0.18, hit + 0.4);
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
        act: (pose, { t, ankles }, me) => {
          blend(pose, SLIDE, smooth(TRIP_TIME - 0.45, TRIP_TIME - 0.1, t));
          // Late. He gets the shin, not the ball.
          const near = (a: { x: number; z: number }) => Math.hypot(a.x - me.x, a.z - me.z);
          const leg = near(ankles[LEFT]) < near(ankles[RIGHT]) ? ankles[LEFT] : ankles[RIGHT];
          const hit = smooth(TRIP_TIME - 0.2, TRIP_TIME - 0.02, t) * (1 - smooth(TRIP_TIME + 0.06, TRIP_TIME + 0.3, t));
          me.stab(RIGHT, leg.x, Math.max(0.14, leg.y + 0.06), leg.z, hit);
          blend(pose, SAT, smooth(TRIP_TIME + 0.75, TRIP_TIME + 1.2, t));
        },
      },
    ],
  },
  { number: "9", slot: red(5, 0.6, -3), jobs: [] },
  { number: "11", slot: red(8, 0.55, -24), jobs: [] },
];

/** The referee keeps up with play, and he saw that. */
export const OFFICIAL: { slot: Slot; jobs: Job[] } = {
  slot: (bx, bz) => [clamp(bx - 8, -44, 40), clamp(bz * 0.55 + 8, -26, 26)],
  jobs: [
    {
      from: TRIP_TIME + 0.15,
      to: CUTS[2],
      at: (t) => {
        const [x, z] = tripperAt(TRIP_TIME);
        const run = smooth(TRIP_TIME, CUTS[2], t);
        return [x - 6.5 + run * 2, z + 5 - run * 1.2];
      },
      act: (pose, { t }) =>
        blend(
          pose,
          { armR: 1.5, outR: 0.1, elbowR: 0.05, lean: 0.02, nod: 0 },
          smooth(TRIP_TIME + 0.35, TRIP_TIME + 0.75, t),
        ),
    },
  ],
};

/** Training is just him and the cones; penalties clear the box. */
export const alone = (t: number) =>
  (t >= CUTS[0] && t < CUTS[1]) || t >= CUTS[2];
