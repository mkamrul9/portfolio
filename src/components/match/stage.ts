import * as THREE from "three";
import {
  BALL_RADIUS,
  CUTS,
  END,
  GRAVITY,
  HERO_KICKS,
  HOLDS,
  PENALTY_MARK,
  PENALTY_SPOT,
  STILLS,
  TACKLE_TIME,
  TOUCHES,
  TRIP_TIME,
  ballAt,
  bump,
  cameraAt,
  clamp,
  defenderTime,
  heroAt,
  heroHeading,
  heroPhase,
  keepAway,
  laneAt,
  lerp,
  smooth,
  velocityOf,
  wrapAngle,
  type Vec2,
  type Vec3,
} from "./tape";
import {
  ALERT,
  BEATEN,
  CALL,
  CHEER,
  HURT,
  READY,
  SHIELD,
  SLIDE,
  TRIPPED,
  TUMBLE,
  blend,
  kick,
  move,
  rest,
  type Pose,
} from "./poses";
import { isPhone } from "./files";
import { LEFT, Player, RIGHT, blob, matter } from "./player";
import { kitTexture, loadSquad, type KitDesign, type ModelName } from "./squad";
import {
  Agent,
  BLUES,
  BOOT,
  OFFICIAL,
  REDS,
  alone,
  keepApart,
  readTheGame,
  type Scene,
} from "./team";
import {
  GOAL_HALF,
  GOAL_HEIGHT,
  GOAL_LINE,
  Penalty,
  RUN_UP,
  type ShotResult,
} from "./penalty";
import { ballTexture, buildStadium } from "./stadium";

export type { ShotResult };
export type Dot = { x: number; z: number; team: "hero" | "blue" | "red" };

const HOME: KitDesign = {
  shirt: "#2340d9",
  pattern: "#1b33b4",
  style: "sash",
  shorts: "#f4f1e8",
  socks: "#2340d9",
  trim: "#ffcf3f",
  boots: "#f4f1e8",
  ink: "#ffffff",
};
const AWAY: KitDesign = {
  shirt: "#e4472a",
  pattern: "#c93a20",
  style: "stripes",
  shorts: "#1d2029",
  socks: "#e4472a",
  trim: "#1d2029",
  boots: "#d9dadd",
  ink: "#ffffff",
};
const KEEPER: KitDesign = {
  shirt: "#20c08a",
  pattern: "#17a274",
  style: "stripes",
  shorts: "#14322b",
  socks: "#20c08a",
  trim: "#14322b",
  boots: "#f4f1e8",
  ink: "#10241f",
};

const BLACK: KitDesign = {
  shirt: "#17191f",
  pattern: "#17191f",
  style: "plain",
  shorts: "#101218",
  socks: "#17191f",
  trim: "#ffcf3f",
  boots: "#0c0d11",
  ink: "#17191f",
};

const HOME_KEEPER: KitDesign = {
  ...KEEPER,
  shirt: "#f08a24",
  pattern: "#d97613",
  shorts: "#2b1a0c",
  socks: "#f08a24",
  trim: "#2b1a0c",
};

/** Bodies and skin tones dealt out to the squad, so no two neighbours match. */
const LOOKS: [ModelName, number][] = [
  ["a", 0xffffff],
  ["c", 0xf3e2d6],
  ["b", 0xffffff],
  ["a", 0xffe2cc],
  ["c", 0xd8b498],
  ["b", 0xecd2bf],
  ["c", 0xffffff],
  ["a", 0xe6cfc2],
];

/** How the ball's rest is spent: a sole on top of it, waiting. */
const TRAP: Partial<Pose> = {
  hipR: 1.14,
  kneeR: 1.28,
  splayR: 0.05,
  turnR: 0.1,
  flatR: 1,
  hipL: 0.03,
  kneeL: 0.1,
  lean: 0.1,
  hipTilt: 0.05,
  outL: 0.3,
  outR: 0.24,
  elbowL: 0.7,
  elbowR: 0.55,
};
const KICK_OFF: Partial<Pose> = {
  ...TRAP,
  hipR: 1.15,
  kneeR: 1.07,
  outL: 0.7,
  armL: -0.3,
  elbowL: 1.55,
};

/** The match runs a touch under real speed, so it can be followed. */
const PACE = 0.95;
const HOLD_TRAPS = [2, 3, 4, 5, 6, 7, 8, 10];
/** Seconds between touches when he keeps the ball up. */
const JUGGLE = 0.62;
const WIPE = 0.3;

export type Stadium = Awaited<ReturnType<typeof createStage>>;
/** What the drawn match can do as well. */
export type Stage = Omit<Stadium, "warm">;

export async function createStage(
  canvas: HTMLCanvasElement,
  options: {
    font: string;
    night: boolean;
    reduced: boolean;
    onResult: (r: ShotResult) => void;
    onWipe: () => void;
    onTick: (time: number, ball: Vec3, dots: () => Dot[]) => void;
    /** For graphics that gave up on the full version. */
    light: boolean;
    onStep: (step: string) => void;
    /** 0…1 on the way to the first picture. */
    onShare: (share: number) => void;
  },
) {
  const { font, light, onStep, onShare } = options;
  let { reduced } = options;
  // Downloads while the graphics card starts up and the ground is built.
  const small = isPhone();
  const arriving = loadSquad(small, (share) => onShare(share * 0.7));
  arriving.catch(() => {});
  const modest = small || light || (navigator.hardwareConcurrency || 8) <= 4;
  // On a phone's screen live shadows and a sheen on the skin cost far more than
  // they show: preparing them can keep its graphics chip busy for many seconds.
  const plain = small || light;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !light,
    powerPreference: light ? "default" : "high-performance",
  });
  // Feathered hair edges let a little of the page through: make it dark, not green.
  canvas.style.background = "#14100e";
  // Reading the shader logs holds up a first visit by about a second.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.matrixAutoUpdate = false;
  const fog = new THREE.Fog(0xffffff, 60, 190);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400);

  /* Sky and light. The site's theme decides whether it's a day or night game. */
  const sky = {
    top: { value: new THREE.Color() },
    low: { value: new THREE.Color() },
  };
  scene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(300, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: sky,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader:
          "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
        fragmentShader:
          "uniform vec3 top; uniform vec3 low; varying float h; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(0., .42, h)),1.); \n#include <colorspace_fragment>\n }",
      }),
    ),
  );
  const ambient = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  // A soft light from behind picks the players out from the grass.
  const rim = new THREE.DirectionalLight();
  sun.castShadow = !plain;
  sun.shadow.mapSize.setScalar(modest ? 1024 : 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  sun.shadow.camera.far = 100;
  scene.add(ambient, sun, sun.target, rim, rim.target);
  const sunOffset = new THREE.Vector3();
  const rimOffset = new THREE.Vector3();

  const stadium = buildStadium(font, modest ? 1.15 : 0.78);
  scene.add(stadium.group);

  function setNight(night: boolean) {
    sky.top.value.set(night ? 0x060b1c : 0x3f8fd0);
    sky.low.value.set(night ? 0x1c3160 : 0xd6ebee);
    fog.color.set(night ? 0x16264c : 0xc6e0e6);
    ambient.color.set(night ? 0xa9bcff : 0xe6f3ff);
    ambient.groundColor.set(night ? 0x24405a : 0x7aa066);
    ambient.intensity = night ? 1.2 : 1.6;
    sun.color.set(night ? 0xf0f5ff : 0xfff0d2);
    sun.intensity = night ? 2.2 : 2.9;
    sunOffset.set(night ? -12 : -24, night ? 40 : 27, night ? 16 : 17);
    rim.color.set(night ? 0x9db8ff : 0xffffff);
    rim.intensity = night ? 1.1 : 0.6;
    rimOffset.set(20, 14, -18);
    stadium.lights.lamp.color.set(night ? 0xffffff : 0xc9d3da);
    stadium.lights.halo.opacity = night ? 1 : 0;
  }
  setNight(options.night);
  // The graphics chip prepares its programs while the players are on their way.
  renderer.compile(scene, camera);
  onStep("stadium built");

  /* ---------- Players ---------- */

  const squad = await arriving;
  onStep("players arrived");
  const people: Player[] = [];
  const pause = () => new Promise<void>((done) => window.setTimeout(done));
  const cast = async (
    model: ModelName,
    design: KitDesign,
    number: string,
    look: { skin?: number; gloves?: boolean; name?: string; sharp?: boolean } = {},
  ) => {
    const kit = kitTexture(squad, font, design, number, look.name, look.sharp && !small ? 1024 : 512);
    const player = new Player(squad.models[model], kit, {
      ...look,
      relief: modest ? undefined : squad.relief,
      plain,
    });
    people.push(player);
    scene.add(player.root);
    onShare(0.7 + (people.length / (BLUES.length + REDS.length + 3)) * 0.2);
    // Dressing two teams takes a moment; let the page breathe in between.
    await pause();
    return player;
  };
  const hero = await cast("hero", { ...HOME, boots: "#ffcf3f" }, "9", {
    name: "KAMRUL",
    sharp: true,
  });
  renderer.compile(scene, camera);
  const agents: { agent: Agent; team: "blue" | "red" | "official" }[] = [];
  let dealt = 0;
  for (const [team, list, design] of [
    ["blue", BLUES, HOME],
    ["red", REDS, AWAY],
  ] as const)
    for (const { number, slot, jobs } of list) {
      const [model, skin] = LOOKS[dealt++ % LOOKS.length];
      const isKeeper = number === "1";
      const player = await cast(model, isKeeper ? HOME_KEEPER : design, number, {
        skin,
        gloves: isKeeper,
      });
      agents.push({ agent: new Agent(player, slot, jobs, isKeeper), team });
    }
  const official = await cast("b", BLACK, "", { skin: 0xe2c4ae });
  agents.push({ agent: new Agent(official, OFFICIAL.slot, OFFICIAL.jobs), team: "official" });
  const everyone = agents.map(({ agent }) => agent);
  const blues = agents.filter((a) => a.team === "blue").map((a) => a.agent);
  const reds = agents.filter((a) => a.team === "red").map((a) => a.agent);
  const keeper = await cast("b", KEEPER, "1", { gloves: true });

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_RADIUS, 32, 20),
    matter(plain, 0.45, { map: ballTexture() }),
  );
  ball.castShadow = true;
  const ballPatch = blob(0.17);
  scene.add(ball, ballPatch);

  /** Painted shadows under everyone instead of live ones. */
  function paintShadows() {
    sun.castShadow = false;
    ballPatch.visible = true;
    for (const p of people) p.shade(true);
  }

  /* A marker over the player you're following, as in any football game. */
  const marker = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.17, 4).rotateX(Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xffcf3f }),
  );
  scene.add(marker);

  /* Aim, power and confetti for the penalty */
  const reticle = new THREE.Group();
  const flat = (color: number, opacity: number) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.3, 40), flat(0xffffff, 1));
  const charge = new THREE.Mesh(new THREE.CircleGeometry(0.24, 32), flat(0xffcf3f, 0.85));
  ring.renderOrder = 6;
  charge.renderOrder = 5;
  reticle.add(ring, charge);
  reticle.rotation.y = -Math.PI / 2;
  reticle.visible = false;
  scene.add(reticle);

  const BITS = 220;
  const confetti = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.16, 0.09),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    BITS,
  );
  confetti.visible = false;
  confetti.frustumCulled = false;
  const bits = Array.from({ length: BITS }, (_, i) => {
    confetti.setColorAt(
      i,
      new THREE.Color([0x2340d9, 0xffffff, 0xffcf3f, 0x7f95ff][i % 4]),
    );
    return {
      vx: -3 - Math.random() * 7,
      vy: 5 + Math.random() * 6,
      vz: (Math.random() - 0.5) * 9,
      side: Math.random() < 0.5 ? -1 : 1,
      spin: Math.random() * 9,
    };
  });
  scene.add(confetti);

  /* ---------- State ---------- */

  let wanted = 0;
  let head = 0;
  let rate = 0;
  let clock = 0;
  let joy = 0;
  let juggling = 0;
  /** While you read: how settled the play is, and for how many seconds. */
  let resting = 0;
  let rested = 0;
  let wipeTo: number | null = null;
  let wipeClock = 0;
  let warnedCut = -1;
  let cutNow = true;
  let shot: Penalty | null = null;
  let scoredAt = 0;
  let aim: { y: number; z: number } | null = null;
  let pressed: number | null = null;
  let width = 1;
  let height = 1;
  let portrait = false;
  let frame = 0;
  let running = false;
  let last = 0;

  /* ---------- Playhead ---------- */

  const DUEL = [0, 1, 2, 3, 4, 5].map(defenderTime);
  /** Moments worth a second look, and how much they slow down. */
  const SLOW: [at: number, by: number][] = [
    ...DUEL.slice(0, 5).map((at): [number, number] => [at - 0.05, 0.2]),
    [DUEL[5] - 0.05, 0.38],
    [TACKLE_TIME, 0.42],
    [TRIP_TIME, 0.4],
  ];

  /** Moves the tape towards the chapter the visitor is reading. */
  function advance(dt: number) {
    if (reduced) {
      if (head !== STILLS[wanted]) {
        head = STILLS[wanted];
        cutNow = true;
      }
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
    const keepUp = wanted === 1 && gap === 0;
    juggling = clamp(juggling + (keepUp ? dt * 1.6 : -dt * 4));
    const keepBall = gap === 0 && HOLD_TRAPS.includes(wanted);
    resting = clamp(resting + (keepBall ? dt * 1.8 : -dt * 4));
    rested = resting > 0 ? rested + dt : 0;
    if (
      gap === 0 ||
      (juggling > 0.02 && !keepUp) ||
      (resting > 0.02 && !keepBall)
    ) {
      rate = 0;
      return;
    }
    const playing = HOLDS.filter((h) => h <= head + 1e-3).length;
    const ahead = wanted - playing;
    if (ahead > 2 || ahead < -2) {
      // Too far to run: cut to the action, like a broadcast would.
      wipeTo = gap > 0 ? Math.max(HOLDS[wanted - 1] + 0.01, goal - 3.6) : goal;
      wipeClock = 0;
      options.onWipe();
      return;
    }
    let pace = gap > 0 ? (ahead > 0 ? 1.7 : PACE) : -2.4;
    if (pace === PACE) {
      // A breath of slow motion each time boots go in; more for the big ones.
      for (const [at, by] of SLOW)
        pace -= by * bump(head, at - 0.5, at, at + 0.6);
    }
    rate += (pace - rate) * (1 - Math.exp(-dt * 7));
    const next = head + rate * dt;
    for (const cut of CUTS) {
      if (head < cut === goal < cut) continue;
      const soon = head + rate * WIPE;
      if (head < cut !== soon < cut) {
        if (warnedCut !== cut) options.onWipe();
        warnedCut = cut;
      }
      if (head < cut !== next < cut) {
        cutNow = true;
        warnedCut = -1;
      }
    }
    if ((goal - head) * (goal - next) <= 0) {
      head = goal;
      rate = 0;
    } else head = next;
  }

  /* ---------- Posing ---------- */

  /** Sole on top of a still ball: the ankle sits this high. */
  const STUDS = 0.29;
  /** 0 → 1 → 0 around the instant a boot meets the ball. */
  const contact = (u: number, before = 0.13, after = 0.08) =>
    u < 0 ? smooth(-before, -0.01, u) : 1 - smooth(0.01, after, u);

  function poseHero(t: number, b: Vec3, dt: number) {
    const [x, z] = heroAt(t);
    const v = velocityOf(heroAt, t);
    const speed = Math.hypot(v[0], v[1]);
    let heading = heroHeading(t);
    const pose = move(heroPhase(t), speed);

    // Lean into turns and accelerations.
    const yaw = wrapAngle(heroHeading(t + 0.05) - heroHeading(t - 0.05)) / 0.1;
    if (Math.abs(yaw) < 9) pose.roll -= clamp(speed * yaw * 0.02, -0.28, 0.28);
    const before = velocityOf(heroAt, t - 0.08);
    const after = velocityOf(heroAt, t + 0.08);
    const push = (Math.hypot(...after) - Math.hypot(...before)) / 0.16;
    pose.lean += clamp(push * 0.018, -0.12, 0.16);

    if (speed < 1) {
      const s = Math.sin(clock * 1.6);
      const calm = 1 - smooth(0.3, 1, speed);
      pose.lean += s * 0.018 * calm;
      pose.armL += s * 0.04 * calm;
      pose.armR += s * 0.03 * calm;
      pose.look += Math.sin(clock * 0.55) * 0.3 * calm;
      pose.nod += 0.05 * calm;
    } else if (t > CUTS[0]) pose.nod += 0.14;

    if (t >= CUTS[2]) blend(pose, ALERT, 0.45);

    // Sole on the ball at every hold where he has it.
    const start = 1 - smooth(0.02, 0.28, t);
    blend(pose, KICK_OFF, start);
    let studs = start;
    for (const i of HOLD_TRAPS) {
      const h = HOLDS[i];
      const k = smooth(h - 0.3, h - 0.02, t) * (1 - smooth(h + 0.02, h + 0.3, t));
      blend(pose, TRAP, k);
      studs = Math.max(studs, k);
    }
    if (resting > 0) {
      // Somebody's always trying to nick it: low, side-on, eyes up, arms out.
      const { right, busy } = keepAway(rested);
      blend(pose, SHIELD, resting * 0.9);
      pose.lean += 0.12 * busy * resting;
      pose.side += (right - 0.08) * 0.7 * resting;
      pose.twist += 0.3 * busy * resting;
      pose.nod += (0.22 * busy + 0.06) * resting;
      pose.look += Math.sin(rested * 0.9) * 0.45 * (1 - busy) * resting;
    }

    // Step-over: both feet circle the ball before the burst.
    const over = t - DUEL[0];
    const wind = smooth(-1.15, -0.95, over) * (1 - smooth(-0.4, -0.2, over));
    if (wind > 0) {
      const w = Math.sin(((over + 1.15) / 0.95) * Math.PI * 4);
      const l = Math.max(0, w);
      const r = Math.max(0, -w);
      blend(
        pose,
        {
          hipL: 0.35 + 0.5 * l,
          hipR: 0.35 + 0.5 * r,
          kneeL: 0.55 + 0.2 * l,
          kneeR: 0.55 + 0.2 * r,
          splayL: 0.12 + 0.55 * l,
          splayR: 0.12 + 0.55 * r,
          twist: w * 0.35,
          side: -w * 0.12,
          lean: 0.36,
          outL: 0.75,
          outR: 0.75,
          elbowL: 0.7,
          elbowR: 0.7,
          plant: 1,
        },
        wind * 0.85,
      );
    }
    // Roulette: a full turn over the ball.
    const spin = t - DUEL[1];
    if (Math.abs(spin) < 0.6) {
      heading += smooth(-0.5, 0.32, spin) * Math.PI * 2;
      blend(
        pose,
        { outL: 1.05, outR: 1.05, elbowL: 0.5, elbowR: 0.5, lean: 0.16, side: 0.12 },
        bump(spin, -0.5, -0.05, 0.4),
      );
    }
    // Scoop: up and over the sliding defender.
    const hop = bump(t, DUEL[5] - 0.42, DUEL[5] + 0.02, DUEL[5] + 0.42);
    if (hop > 0) {
      blend(
        pose,
        { hipL: 1.05, kneeL: 1.5, hipR: 0.5, kneeR: 1.25, outL: 0.9, outR: 0.9, plant: 1 },
        hop * 0.85,
      );
      pose.lift += 0.36 * hop;
    }
    for (const k of HERO_KICKS) kick(pose, (t - k.t) / 0.3, k.power, k.open);

    // Calling for it, then the tackle, then the counter that ends in a trip.
    blend(pose, CALL, bump(t, 37.7, 38.4, 39.4));
    blend(
      pose,
      SLIDE,
      smooth(TACKLE_TIME - 0.45, TACKLE_TIME - 0.1, t) *
        (1 - smooth(TACKLE_TIME + 0.7, TACKLE_TIME + 1.25, t)),
    );
    if (t > TRIP_TIME && t < CUTS[2]) {
      // Shin kicked away: legs first, then the rest of him, then the grass.
      blend(pose, TRIPPED, bump(t, TRIP_TIME, TRIP_TIME + 0.12, TRIP_TIME + 0.45));
      blend(pose, TUMBLE, smooth(TRIP_TIME + 0.08, TRIP_TIME + 0.46, t));
      pose.lift += 0.24 * bump(t, TRIP_TIME, TRIP_TIME + 0.2, TRIP_TIME + 0.44);
      blend(pose, HURT, smooth(TRIP_TIME + 0.95, TRIP_TIME + 1.4, t));
    }

    // Keepy-uppies while you read about the training pitch.
    if (juggling > 0) {
      const beat = clock / JUGGLE;
      const near = beat - Math.round(beat);
      const right = Math.round(beat) % 2 === 0;
      const touch = Math.exp(-((near / 0.2) ** 2));
      const up = 0.28 + 0.5 * touch;
      blend(
        pose,
        {
          hipR: right ? up : 0.06,
          kneeR: right ? up + 0.12 : 0.14,
          hipL: right ? 0.06 : up,
          kneeL: right ? 0.14 : up + 0.12,
          flatL: 1,
          flatR: 1,
          lean: 0.12,
          nod: 0.38,
          look: 0,
          outL: 0.55,
          outR: 0.55,
          elbowL: 0.8,
          elbowR: 0.8,
        },
        juggling,
      );
    }
    hero.place(x, z, heading);

    /* His boots go to the ball, not near it. */
    const fx = Math.sin(heading);
    const fz = Math.cos(heading);
    const meet = (side: 0 | 1, at: Vec3, w: number, y = 0.13, back = BOOT) =>
      hero.aim(side, at[0] - fx * back, at[1] - BALL_RADIUS + y, at[2] - fz * back, w);
    if (studs > 0) meet(RIGHT, [b[0], BALL_RADIUS, b[2]], studs, STUDS, 0.05);
    for (const touch of TOUCHES) {
      const u = t - touch.t;
      if (u > -0.13 && u < 0.08) meet(touch.side, ballAt(touch.t), contact(u) * 0.95);
    }
    for (const k of HERO_KICKS) {
      const u = t - k.t;
      if (u > -0.13 && u < 0.08) meet(RIGHT, ballAt(k.t), contact(u));
    }
    if (Math.abs(t - TACKLE_TIME) < 0.3)
      meet(RIGHT, ballAt(TACKLE_TIME), contact(t - TACKLE_TIME, 0.24, 0.26), 0.12, 0.17);
    if (juggling > 0) {
      const beat = clock / JUGGLE;
      const near = beat - Math.round(beat);
      const side = Math.round(beat) % 2 === 0 ? RIGHT : LEFT;
      meet(side, [b[0], 0.34, b[2]], Math.exp(-((near / 0.13) ** 2)) * juggling, 0, 0.15);
    }
    hero.apply(pose, dt);
  }

  const middle = new THREE.Vector3();
  function poseKeeper(t: number, dt: number) {
    keeper.root.visible =
      t >= CUTS[2] || (!alone(t) && (cutNow || sees(GOAL_LINE, 0)));
    if (!keeper.root.visible) return;
    const pose = blend(rest(), READY, 0.8 + 0.2 * Math.sin(clock * 5) ** 2);
    pose.hipTilt += Math.sin(clock * 2.5) * 0.06;
    let z = Math.sin(clock * 0.9) * 0.3;
    if (shot) {
      z = shot.keeperZ;
      const k = shot.diving();
      const far = shot.dive.z - z;
      const side = Math.sign(far) || 1;
      const since = shot.time - RUN_UP - shot.dive.react;
      const up = 1 - smooth(2, 2.7, since);
      // Tilt so that arms at full stretch end up where he thinks it's going.
      const lateral = Math.min(Math.abs(far), 1.06);
      const flying = smooth(0.3, 0.75, lateral);
      const hips = clamp(shot.dive.y - Math.sqrt(1.12 ** 2 - lateral ** 2), 0.28, 1.2);
      const tilt = Math.atan2(lateral, shot.dive.y - hips);
      const fall = smooth(0.45, 0.8, since);
      // Straight at him, he stays up and gets his hands behind it.
      const high = clamp((shot.dive.y - 0.35) / 1.9);
      const bend = lerp(1.1, 0.12, high);
      blend(
        pose,
        {
          hipL: bend,
          hipR: bend,
          kneeL: bend * 1.55,
          kneeR: bend * 1.55,
          lean: lerp(0.6, 0, high),
          armL: lerp(0.75, 2.7, high),
          armR: lerp(0.75, 2.7, high),
          outL: 0.1,
          outR: 0.1,
          elbowL: 0.15,
          elbowR: 0.15,
        },
        k * up * (1 - flying),
      );
      blend(
        pose,
        {
          roll: -side * lerp(tilt, 1.45, fall),
          hipL: side > 0 ? 0.35 : 0.1,
          hipR: side > 0 ? 0.1 : 0.35,
          kneeL: side > 0 ? 0.8 : 0.25,
          kneeR: side > 0 ? 0.25 : 0.8,
          splayL: 0.15,
          splayR: 0.15,
          flatL: 0,
          flatR: 0,
          ankleL: -0.5,
          ankleR: -0.5,
          outL: 2.85,
          outR: 2.85,
          armL: 0.25,
          armR: 0.25,
          elbowL: 0.08,
          elbowR: 0.08,
          lean: 0,
          nod: 0,
          down: 1,
          floor: lerp(hips, 0.17, fall),
        },
        k * up * flying,
      );
      z += Math.max(0, Math.abs(far) - 1.12 * Math.sin(tilt) * flying) * side * k * up;
    }
    keeper.place(GOAL_LINE - 0.35, z, -Math.PI / 2);
    keeper.apply(pose, dt, !!shot);
    if (!shot) return;

    // Give the ball his actual gloves, arms and body to hit.
    const place = (v: THREE.Vector3): Vec3 => [
      keeper.root.position.x - v.z,
      v.y,
      keeper.root.position.z + v.x,
    ];
    const arm = (hand: THREE.Vector3) =>
      place(middle.copy(hand).add(keeper.chest).multiplyScalar(0.5));
    const was = shot.result;
    shot.update(dt, [
      { at: place(keeper.handL), reach: 0.16, hand: true },
      { at: place(keeper.handR), reach: 0.16, hand: true },
      { at: arm(keeper.handL), reach: 0.12, hand: true },
      { at: arm(keeper.handR), reach: 0.12, hand: true },
      { at: place(keeper.chest), reach: 0.26, hand: false },
      { at: place(keeper.hips), reach: 0.2, hand: false },
    ]);
    if (shot.result && !was) {
      scoredAt = clock;
      options.onResult(shot.result);
    }
  }

  /** The runner's side of the penalty: run-up, strike, reaction. */
  /** Lens and runner a moment from now, within the same shot. */
  function lookAhead(t: number, by: number): Scene["soon"] {
    const next = CUTS.find((cut) => cut > t) ?? END;
    const at = Math.min(t + by, next - 0.02);
    const { position } = cameraAt(at);
    return { eye: [position[0], position[2]], hero: heroAt(at) };
  }

  function poseTaker(dt: number) {
    if (!shot) return;
    const s = shot.time;
    const u = clamp(s / RUN_UP);
    const along = 0.45 * u * u * (3 - 2 * u) + 0.55 * u ** 1.5;
    // Standing foot beside the ball, right foot through it.
    const to = [PENALTY_SPOT[0] - 0.4, -0.16];
    const dir = [to[0] - PENALTY_MARK[0], to[1] - PENALTY_MARK[1]];
    const run = Math.hypot(dir[0], dir[1]);
    const past = 0.8 * smooth(0, 0.6, s - RUN_UP);
    const x = PENALTY_MARK[0] + dir[0] * along + (dir[0] / run) * past;
    const z = PENALTY_MARK[1] + dir[1] * along + (dir[1] / run) * past;
    const speed = u < 1 ? 5.2 * smooth(0, 0.35, u) : 5.2 * (1 - smooth(0, 0.5, s - RUN_UP));
    const pose = move((run * along) / 2.6 + 0.02, speed);
    kick(pose, (s - RUN_UP) / 0.34, 0.7 + 0.5 * shot.power, 0.15);
    let heading = Math.atan2(dir[0], dir[1]);
    const square = Math.atan2(GOAL_LINE - PENALTY_SPOT[0], shot.aimZ);
    heading += wrapAngle(square - heading) * smooth(RUN_UP - 0.3, RUN_UP + 0.1, s);
    if (shot.result) {
      const after = smooth(0.15, 0.6, clock - scoredAt);
      if (shot.result === "goal") {
        // He turns to you to celebrate.
        blend(pose, CHEER, after);
        pose.lift += 0.32 * after * Math.abs(Math.sin(clock * 5.5));
        heading += wrapAngle(-Math.PI / 2 - heading) * after;
      } else blend(pose, { ...BEATEN, nod: 0.55 }, after);
      if (clock - scoredAt > 3) {
        shot = null;
        cutNow = true;
        return;
      }
    }
    hero.place(x, z, heading);
    hero.aim(
      RIGHT,
      PENALTY_SPOT[0] - Math.sin(heading) * BOOT,
      0.13,
      PENALTY_SPOT[1] - Math.cos(heading) * BOOT,
      contact(s - RUN_UP),
    );
    hero.apply(pose, dt);
  }

  const net = stadium.net.geometry.getAttribute("position") as THREE.BufferAttribute;
  let netMoving = false;
  function ripple() {
    const hit = shot?.net ?? null;
    const s = hit && shot ? shot.time - hit.at : -1;
    const live = s >= 0;
    if (!live && !netMoving) return;
    netMoving = live;
    for (let i = 0; i < net.count; i++) {
      let push = 0;
      if (live && hit) {
        // The net plane is turned -90°, so its local x runs along +z.
        const d = Math.hypot(net.getX(i) - hit.z, net.getY(i) + GOAL_HEIGHT / 2 - hit.y);
        push =
          -0.8 * hit.force * Math.exp(-d * 0.9) * Math.exp(-s * 2.6) * Math.cos(s * 13 - d * 2);
      }
      net.setZ(i, push);
    }
    net.needsUpdate = true;
  }

  const dummy = new THREE.Object3D();
  function celebrate() {
    const s = shot?.result === "goal" ? clock - scoredAt : -1;
    confetti.visible = s > 0;
    if (s <= 0) return;
    bits.forEach((b, i) => {
      const drag = 1 - Math.exp(-s * 1.3);
      dummy.position.set(
        51 + (b.vx * drag) / 1.3,
        Math.max(0.03, 1 + b.vy * drag - 1.7 * s * s),
        b.side * 5.2 + (b.vz * drag) / 1.3,
      );
      const still = dummy.position.y <= 0.03;
      dummy.rotation.set(still ? Math.PI / 2 : b.spin + s * 7, still ? 0 : b.spin * s, 0);
      dummy.updateMatrix();
      confetti.setMatrixAt(i, dummy.matrix);
    });
    confetti.instanceMatrix.needsUpdate = true;
  }

  /* ---------- Frame ---------- */

  const frustum = new THREE.Frustum();
  const lens = new THREE.Matrix4();
  const bubble = new THREE.Sphere(new THREE.Vector3(), 2.6);
  const sees = (x: number, z: number) => {
    bubble.center.set(x, 1, z);
    return frustum.intersectsSphere(bubble);
  };

  // The camera is a real one on a real operator: it follows, it doesn't snap.
  const eye = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const eyeSpeed = new THREE.Vector3();
  const lookSpeed = new THREE.Vector3();
  const goalEye = new THREE.Vector3();
  const goalLook = new THREE.Vector3();
  const pull = new THREE.Vector3();
  // A spring trails a moving target, so aim a little ahead of it.
  const eyeLead = new THREE.Vector3();
  const lookLead = new THREE.Vector3();
  const wasEye = new THREE.Vector3();
  const wasLook = new THREE.Vector3();
  function lead(ahead: THREE.Vector3, to: THREE.Vector3, was: THREE.Vector3, w: number, dt: number) {
    if (dt <= 0) return;
    pull.copy(to).sub(was).multiplyScalar(1.4 / (w * dt));
    was.copy(to);
    ahead.lerp(pull.clampLength(0, 3), 1 - Math.exp(-dt * 6));
    to.add(ahead);
  }
  function follow(at: THREE.Vector3, speed: THREE.Vector3, to: THREE.Vector3, w: number, dt: number) {
    // Critically damped spring, exact for any frame length.
    const decay = Math.exp(-w * dt);
    at.sub(to);
    pull.copy(at).multiplyScalar(w).add(speed).multiplyScalar(dt);
    speed.addScaledVector(pull, -w).multiplyScalar(decay);
    at.add(pull).multiplyScalar(decay).add(to);
  }

  const lastBall = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const spinBy = new THREE.Quaternion();
  let shadowReach = 0;

  function render(dt: number) {
    clock += dt;
    const from = head;
    advance(dt);
    const t = head;
    if (t < CUTS[2] && shot) shot = null;

    /* Ball */
    const b = ballAt(t);
    if (juggling > 0) {
      const tau = clock - Math.floor(clock / JUGGLE) * JUGGLE;
      const y = 0.34 + 0.5 * GRAVITY * tau * (JUGGLE - tau);
      b[1] = lerp(b[1], y, smooth(0, 1, juggling));
    }
    const runner = heroAt(t);
    const heading = heroHeading(t);
    /** A point ahead of the runner and to his right. */
    const besideHim = (ahead: number, right: number): Vec3 => [
      runner[0] + Math.sin(heading) * ahead - Math.cos(heading) * right,
      BALL_RADIUS,
      runner[1] + Math.cos(heading) * ahead + Math.sin(heading) * right,
    ];
    const bait = besideHim(0.44, 0.08);
    if (resting > 0) {
      const { ahead, right } = keepAway(rested);
      const spot = besideHim(ahead, right);
      const k = smooth(0, 1, resting);
      b[0] = lerp(b[0], spot[0], k);
      b[2] = lerp(b[2], spot[2], k);
    }

    /* Everyone else */
    const crowdStep = Math.min(0.1, Math.max(dt, Math.abs(t - from)));
    const empty = alone(t);
    const cam = cameraAt(t);
    const lensAt: Vec2 = cutNow
      ? [cam.position[0], cam.position[2]]
      : [camera.position.x, camera.position.z];
    lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(lens);
    if (cutNow) {
      hero.settle();
      keeper.settle();
    }
    // Him first: the others react to where his feet are.
    if (shot) poseTaker(dt);
    else poseHero(t, b, dt);
    if (empty) for (const agent of everyone) agent.player.root.visible = false;
    else {
      const scene: Scene = {
        t,
        dt: crowdStep,
        clock,
        ball: b,
        hero: runner,
        heading,
        ankles: hero.ankles,
        resting,
        rested,
        bait,
        lane: resting > 0 ? [[b[0], b[2]]] : laneAt(t),
        eye: lensAt,
        soon: lookAhead(t, 0.95),
        settle: cutNow,
        sees: cutNow ? () => true : sees,
      };
      readTheGame(blues, reds, scene);
      for (const agent of everyone) agent.update(scene);
      keepApart(everyone, scene);
    }
    poseKeeper(t, dt);
    const live = shot?.live ? shot.ball : b;
    ball.position.set(live[0], live[1], live[2]);
    ballPatch.position.set(live[0], 0.025, live[2]);
    axis.copy(ball.position).sub(lastBall);
    const rolled = Math.hypot(axis.x, axis.z);
    if (!cutNow && rolled > 1e-5 && rolled < 2) {
      axis.set(axis.z / rolled, 0, -axis.x / rolled);
      ball.quaternion.premultiply(spinBy.setFromAxisAngle(axis, rolled / BALL_RADIUS));
    }
    lastBall.copy(ball.position);
    ripple();
    celebrate();

    stadium.training.visible = t >= CUTS[0] && t < CUTS[1];
    for (const { mesh, from: a, to } of stadium.paint) {
      const shown = smooth(a, a + 0.5, t) * (1 - smooth(to - 0.5, to, t));
      mesh.visible = shown > 0;
      (mesh.material as THREE.MeshLambertMaterial).opacity = shown * 0.88;
    }
    joy = lerp(joy, shot?.result === "goal" ? 1 : 0, 1 - Math.exp(-dt * 4));
    stadium.crowd.uTime.value = reduced ? 0 : clock;
    stadium.crowd.uJoy.value = joy;

    marker.visible = t > CUTS[1] + 0.2 && t < CUTS[2];
    marker.position.set(hero.root.position.x, 2.2 + Math.sin(clock * 3) * 0.03, hero.root.position.z);
    marker.rotation.y = clock * 1.6;

    const ready = t >= END && !shot;
    reticle.visible = ready && !!aim;
    if (aim) reticle.position.set(GOAL_LINE - 0.1, aim.y, aim.z);
    const power = pressed === null ? 0 : powerNow();
    charge.scale.setScalar(Math.max(0.001, power));
    (charge.material as THREE.MeshBasicMaterial).color.set(power > 0.8 ? 0xff5a36 : 0xffcf3f);
    canvas.style.cursor = reticle.visible ? "crosshair" : "";

    /* Camera */
    goalEye.set(...cam.position);
    goalLook.set(...cam.target);
    if (cutNow) {
      eye.copy(goalEye);
      lookAt.copy(goalLook);
      eyeSpeed.set(0, 0, 0);
      lookSpeed.set(0, 0, 0);
      eyeLead.set(0, 0, 0);
      lookLead.set(0, 0, 0);
      wasEye.copy(goalEye);
      wasLook.copy(goalLook);
    } else {
      lead(eyeLead, goalEye, wasEye, 5.5, dt);
      lead(lookLead, goalLook, wasLook, 8, dt);
      follow(eye, eyeSpeed, goalEye, 5.5, dt);
      follow(lookAt, lookSpeed, goalLook, 8, dt);
    }
    // Waiting for you, it drifts a little instead of freezing.
    const drift = reduced || t >= CUTS[2] ? 0 : 1;
    camera.position.copy(eye).sub(lookAt);
    camera.position.multiplyScalar(portrait ? 1.12 : 1);
    camera.position.applyAxisAngle(camera.up, Math.sin(clock * 0.23) * 0.06 * drift);
    camera.position.add(lookAt);
    camera.position.y = Math.max(0.35, camera.position.y);
    camera.lookAt(lookAt);

    // Leave room for the words: play sits right on wide screens, high on phones.
    const words = portrait ? 0 : 0.17 - 0.03 * smooth(CUTS[2] - 0.1, CUTS[2], t);
    camera.setViewOffset(width, height, -width * words, portrait ? height * 0.2 : 0, width, height);

    // Shadows cover what's on screen, moving in whole steps so edges don't crawl.
    const reach = Math.ceil(clamp(cam.distance * 1.05, 11, 26) / 5) * 5;
    sun.target.position.set(Math.round(lookAt.x), 0, Math.round(lookAt.z));
    sun.position.copy(sun.target.position).add(sunOffset);
    rim.target.position.copy(sun.target.position);
    rim.position.copy(sun.target.position).add(rimOffset);
    for (const o of [sun, sun.target, rim, rim.target]) o.updateMatrixWorld();
    if (reach !== shadowReach) {
      shadowReach = reach;
      const c = sun.shadow.camera;
      c.left = c.bottom = -reach;
      c.right = c.top = reach;
      c.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
    cutNow = false;
    options.onTick(t, live, dots);
  }

  const dots = (): Dot[] => [
    ...agents
      .filter(() => !alone(head))
      .flatMap(({ agent, team }): Dot[] =>
        team === "official" ? [] : [{ x: agent.x, z: agent.z, team }],
      ),
    { x: hero.root.position.x, z: hero.root.position.z, team: "hero" },
  ];

  /*
   * Slow machines lose the live shadows first, then some sharpness: never so
   * much that the picture turns to mush.
   */
  let quality = light ? 0.85 : 1;
  let spent = 0;
  let sampled = 0;
  let settling = 90;
  let tuned = false;
  function applyQuality() {
    const cap = Math.min(window.devicePixelRatio, modest ? 1.35 : 1.6);
    renderer.setPixelRatio(cap * quality);
    renderer.setSize(width, height, false);
  }
  function adapt(elapsed: number) {
    // Long gaps are a hidden tab, not a slow one.
    if (tuned || elapsed > 400) return;
    // Nor are the first moments, while the page itself is still loading.
    if (settling-- > 0) return;
    spent += elapsed;
    if (++sampled < 45) return;
    const mean = spent / sampled;
    spent = sampled = 0;
    if (mean < 21) return;
    if (sun.castShadow) {
      paintShadows();
      return;
    }
    quality = Math.max(0.62, quality * 0.8);
    tuned = quality === 0.62;
    applyQuality();
  }

  function loop(now: number) {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    const elapsed = now - last;
    last = now;
    adapt(elapsed);
    // Down to 10 frames a second the match still runs at match speed.
    render(Math.min(0.1, Math.max(0, elapsed / 1000)));
  }

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    if (w === width && h === height) return;
    width = w;
    height = h;
    portrait = width / height < 0.95;
    applyQuality();
    camera.aspect = width / height;
    camera.fov = portrait ? 46 : 32;
    camera.updateProjectionMatrix();
  }

  // No graphics card at all (it's switched off, or a virtual machine): start light.
  const gl = renderer.getContext();
  const chip = gl.getExtension("WEBGL_debug_renderer_info");
  const card = chip ? String(gl.getParameter(chip.UNMASKED_RENDERER_WEBGL)) : "";
  if (/swiftshader|llvmpipe|basic render|software/i.test(card)) {
    quality = 0.8;
    paintShadows();
  } else if (plain) paintShadows();
  onStep(`players dressed, drawn by ${card || "an unnamed chip"}`);

  /**
   * Everything reaches the GPU now, so nothing hitches when it first appears.
   * Needed again when a phone took its graphics away and gave them back.
   */
  async function warm(): Promise<void> {
    resize();
    for (const { mesh } of stadium.paint) mesh.visible = true;
    confetti.visible = true;
    reticle.visible = true;
    // Some drivers never report back: after a while, just draw.
    await Promise.race([
      renderer.compileAsync(scene, camera),
      new Promise((late) => window.setTimeout(late, 6000)),
    ]);
    scene.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.Material | undefined;
      const map = (material as THREE.MeshLambertMaterial | undefined)?.map;
      if (map) renderer.initTexture(map);
    });
    render(0);
    if (gl.isContextLost()) return;
    // A program the chip turned down would leave a hole in the picture.
    const refused = (renderer.info.programs ?? []).filter(
      ({ program }) => !gl.getProgramParameter(program as WebGLProgram, gl.LINK_STATUS),
    );
    if (refused.length)
      throw new Error(`The graphics chip refused ${refused.length} programs`);
  }
  await warm();
  onStep(`${renderer.info.programs?.length ?? 0} programs, ${renderer.info.render.triangles} triangles`);

  /* ---------- Penalty input ---------- */

  const ray = new THREE.Raycaster();
  const goalPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), -GOAL_LINE);
  const hit = new THREE.Vector3();
  function pointAt(clientX: number, clientY: number) {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((clientX - box.left) / box.width) * 2 - 1,
        1 - ((clientY - box.top) / box.height) * 2,
      ),
      camera,
    );
    if (head < END || !ray.ray.intersectPlane(goalPlane, hit)) return null;
    if (Math.abs(hit.z) > GOAL_HALF + 0.8 || hit.y > GOAL_HEIGHT + 0.7 || hit.y < -0.5)
      return null;
    return {
      y: clamp(hit.y, 0.15, GOAL_HEIGHT - 0.12),
      z: clamp(hit.z, -GOAL_HALF + 0.15, GOAL_HALF - 0.15),
    };
  }
  /** Rises to full, then falls again if you hold on too long. */
  function powerNow() {
    const s = pressed === null ? 0 : (clock - pressed) / 0.85;
    const m = s % 2;
    return m < 1 ? m : 2 - m;
  }
  function shoot(target?: { y: number; z: number } | null, power = 0.62) {
    if (head < END || shot) return false;
    const at = target ??
      aim ?? {
        y: 0.3 + Math.random() * 1.8,
        z: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 2.1),
      };
    shot = new Penalty(at, clamp(power, 0.12, 1), keeper.root.position.z);
    aim = null;
    pressed = null;
    return true;
  }

  return {
    /** Which part of the story is being read. */
    setChapter(next: number) {
      wanted = clamp(next, 0, HOLDS.length - 1);
    },
    /** True once the play has reached this chapter's hold. */
    settled: () => wipeTo === null && head === HOLDS[wanted],
    /** Where the tape is, and picking it up from somewhere else. */
    time: () => head,
    jump(to: number) {
      head = clamp(to, 0, END);
      wipeTo = null;
      cutNow = true;
    },
    setNight,
    /** From stills to a moving match, once somebody has asked to watch it. */
    wake() {
      if (!reduced) return;
      reduced = false;
      head = HOLDS[wanted];
      cutNow = true;
    },
    resize,
    warm,
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      cancelAnimationFrame(frame);
    },
    aimAt(x: number, y: number) {
      if (!shot) aim = pointAt(x, y);
    },
    /** 0…1 while a shot is being loaded. */
    power: () => powerNow(),
    /** Press to start the power, let go to shoot. */
    press(x?: number, y?: number) {
      if (wanted === HOLDS.length - 1 && head < CUTS[2] && wipeTo === null) {
        // Impatient: go straight to the penalty.
        wipeTo = CUTS[2] + 0.01;
        wipeClock = 0;
        options.onWipe();
        return false;
      }
      if (head < END || shot) return false;
      if (x !== undefined && y !== undefined) {
        aim = pointAt(x, y);
        if (!aim) return false;
      } else
        aim ??= {
          y: 0.3 + Math.random() * 1.8,
          z: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 2.1),
        };
      pressed = clock;
      return true;
    },
    release() {
      if (pressed === null) return;
      // A quick tap is a normal shot, not a pass to the keeper.
      const power = clock - pressed < 0.18 ? 0.62 : powerNow();
      shoot(aim, power);
    },
    cancel() {
      pressed = null;
    },
    shoot,
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      people.forEach((p) => p.dispose());
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        for (const m of [mesh.material].flat()) {
          (m as THREE.MeshLambertMaterial).map?.dispose();
          m.dispose();
        }
        mesh.geometry.dispose();
      });
      renderer.dispose();
    },
  };
}
