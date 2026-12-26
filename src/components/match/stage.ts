import * as THREE from "three";
import {
  BALL_RADIUS,
  DEFENDER_COUNT,
  HERO_KICKS,
  KICK_TIME,
  LONG_BALL,
  MATE_A,
  MATE_B,
  MATE_LONG,
  MATE_ONE_TWO,
  MOVES,
  PENALTY_SPOT,
  RUN_DIR,
  STRIDE,
  TACKLE_TIME,
  ballAt,
  bump,
  cameraAt,
  clamp,
  defenderSpot,
  defenderTime,
  headingOf,
  heroAt,
  heroDistance,
  lerp,
  odometer,
  smooth,
  stillFor,
  thiefAt,
  type Vec2,
} from "./choreography";
import {
  BEATEN,
  CHEER,
  CROUCH,
  LUNGE,
  Player,
  SLIDE,
  SPREAD,
  TUMBLE,
  blend,
  kick,
  rest,
  run,
  type Kit,
  type Pose,
} from "./player";
import { GOAL_HALF, GOAL_HEIGHT, ballTexture, buildStadium } from "./stadium";

export type ShotResult = "goal" | "save";
type Shot = {
  start: number;
  y: number;
  z: number;
  diveY: number;
  diveZ: number;
  result: ShotResult;
  announced: boolean;
};

const BLUE: Kit = {
  shirt: 0x2743d8,
  shorts: 0xf6f4ec,
  socks: 0x2743d8,
  trim: 0xf6f4ec,
  skin: 0x9c6543,
  hair: 0x17120f,
};
const NINE: Kit = { ...BLUE, skin: 0xb57a52, beard: true, number: "9", name: "KAMRUL" };
const RED: Kit = {
  shirt: 0xf0532d,
  shorts: 0x23262f,
  socks: 0xf0532d,
  trim: 0xf6f4ec,
  skin: 0xc68d63,
  hair: 0x3a2417,
};
const KEEPER: Kit = {
  shirt: 0xf2c230,
  shorts: 0x23262f,
  socks: 0xf2c230,
  trim: 0x23262f,
  skin: 0x8a5637,
  hair: 0x17120f,
  gloves: true,
};

const RUNUP = 0.42;
const FLIGHT = 0.5;
const SHOT_LENGTH = 3.4;

export type Stage = ReturnType<typeof createStage>;

export function createStage(
  canvas: HTMLCanvasElement,
  options: {
    font: string;
    night: boolean;
    reduced: boolean;
    onResult: (r: ShotResult) => void;
    onAim: (aiming: boolean) => void;
  },
) {
  const { font, reduced } = options;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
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
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  scene.add(ambient, sun, sun.target);
  const sunOffset = new THREE.Vector3();

  const stadium = buildStadium(font, small ? 1.35 : 0.85);
  scene.add(stadium.group);

  function setNight(night: boolean) {
    sky.top.value.set(night ? 0x070d24 : 0x3f8fd0);
    sky.low.value.set(night ? 0x22386b : 0xcfe8ee);
    fog.color.set(night ? 0x1a2c57 : 0xbfdde6);
    ambient.color.set(night ? 0xa9bcff : 0xe6f3ff);
    ambient.groundColor.set(night ? 0x24405a : 0x6d9a62);
    ambient.intensity = night ? 1.25 : 1.7;
    sun.color.set(night ? 0xf0f5ff : 0xfff0d2);
    sun.intensity = night ? 2.1 : 2.9;
    sunOffset.set(night ? -12 : -24, night ? 40 : 27, night ? 16 : 17);
    stadium.lights.lamp.color.set(night ? 0xffffff : 0xc9d3da);
    stadium.lights.halo.opacity = night ? 1 : 0;
  }
  setNight(options.night);

  /* Players */
  const people: Player[] = [];
  const cast = (kit: Kit) => {
    const p = new Player(kit, font);
    people.push(p);
    scene.add(p.root);
    return p;
  };
  const hero = cast(NINE);
  const opener = cast(NINE);
  const mateA = cast({ ...BLUE, number: "8", skin: 0xe0b08c, hair: 0x6b4423 });
  const mateB = cast({ ...BLUE, number: "10", skin: 0x6b432b });
  const mateWall = cast({ ...BLUE, number: "7", skin: 0xc68d63 });
  const mateLong = cast({ ...BLUE, number: "11", skin: 0xe6bd98 });
  const skins = [0xc68d63, 0x6b432b, 0xe0b08c, 0x9c6543, 0xc68d63, 0x7d4f33];
  const defenders = Array.from({ length: DEFENDER_COUNT }, (_, i) =>
    cast({ ...RED, number: String(i + 1), skin: skins[i], hair: i % 2 ? 0x17120f : 0x4a2f1c }),
  );
  const thief = cast({ ...RED, number: "13", skin: 0xe0b08c, hair: 0x8a5a2b });
  const keeper = cast(KEEPER);
  const thiefDistance = odometer((t) => thiefAt(t), 9.4, 10.6);

  /* Ball and the chalk trail it leaves */
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_RADIUS, 32, 20),
    new THREE.MeshLambertMaterial({ map: ballTexture() }),
  );
  ball.castShadow = true;
  scene.add(ball);
  const ballDistance = odometer(ballAt);

  const SAMPLES = 3600;
  const trailPos = new Float32Array(SAMPLES * 6);
  const trailT = new Float32Array(SAMPLES * 2);
  const trailIndex: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = (i / (SAMPLES - 1)) * 11.05;
    const p = ballAt(t);
    const q = ballAt(t + 0.004);
    const o = ballAt(t - 0.004);
    let nx = -(q[2] - o[2]);
    let nz = q[0] - o[0];
    const len = Math.hypot(nx, nz) || 1;
    nx = (nx / len) * 0.045;
    nz = (nz / len) * 0.045;
    trailPos.set([p[0] + nx, 0.02, p[2] + nz, p[0] - nx, 0.02, p[2] - nz], i * 6);
    trailT.set([t, t], i * 2);
    if (i) {
      const a = (i - 1) * 2;
      trailIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute("position", new THREE.BufferAttribute(trailPos, 3));
  trailGeometry.setAttribute("at", new THREE.BufferAttribute(trailT, 1));
  trailGeometry.setIndex(trailIndex);
  const trailTime = { value: 0 };
  const trail = new THREE.Mesh(
    trailGeometry,
    new THREE.ShaderMaterial({
      uniforms: { now: trailTime },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader:
        "attribute float at; varying float v; void main(){ v = at; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader:
        "uniform float now; varying float v; void main(){ float age = now - v; if (age < 0. || age > .9) discard; gl_FragColor = vec4(1., 1., 1., .75 * (1. - age / .9)); }",
    }),
  );
  trail.frustumCulled = false;
  scene.add(trail);

  /* Aim marker and confetti for the penalty */
  const reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.2, 0.27, 40),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false }),
  );
  reticle.rotation.y = -Math.PI / 2;
  reticle.visible = false;
  reticle.renderOrder = 5;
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
      new THREE.Color([0x2743d8, 0xffffff, 0xf2c230, 0x7f95ff][i % 4]),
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

  /* State */
  let wanted = 0;
  let t = 0;
  let clock = 0;
  let joy = 0;
  let shot: Shot | null = null;
  let aim: { y: number; z: number } | null = null;
  let width = 1;
  let height = 1;
  let portrait = false;
  let frame = 0;
  let running = false;
  let last = 0;

  /* ---------- Posing ---------- */

  const facing = (from: Vec2, to: readonly number[]): Vec2 => {
    const x = to[0] - from[0];
    const z = to[to.length - 1] - from[1];
    const len = Math.hypot(x, z) || 1;
    return [x / len, z / len];
  };
  const breathe = (pose: Pose, seed: number) => {
    const s = Math.sin(clock * 1.7 + seed);
    pose.lean += s * 0.018;
    pose.armL += s * 0.03;
    pose.armR += s * 0.03;
    return pose;
  };

  function poseHero(at: number) {
    const p = heroAt(at);
    const { dir, speed } = headingOf(heroAt, at, [1, 0]);
    const phase = (heroDistance(at) / STRIDE) * Math.PI * 2;
    const pose = run(phase, speed / 14);
    if (speed < 6) breathe(pose, 0);
    let spin = 0;
    // The step-over: both feet circle the ball before the burst.
    const over = at - defenderTime(0);
    const wind = bump(over, -0.3, -0.18, -0.04);
    if (wind > 0) {
      const w = Math.sin(((over + 0.3) / 0.26) * Math.PI * 4);
      blend(
        pose,
        {
          splayL: 0.15 + 0.6 * Math.max(0, w),
          splayR: 0.15 + 0.6 * Math.max(0, -w),
          hipL: 0.3 + 0.35 * Math.max(0, w),
          hipR: 0.3 + 0.35 * Math.max(0, -w),
          twist: w * 0.4,
          lean: 0.42,
          outL: 0.7,
          outR: 0.7,
        },
        wind,
      );
    }
    // The roulette: a full turn over the ball.
    const turn = at - defenderTime(1);
    if (Math.abs(turn) < 0.2) {
      spin = smooth(-0.17, 0.15, turn) * Math.PI * 2;
      blend(pose, { outL: 1.15, outR: 1.15, lean: 0.12, kneeL: 0.6 }, bump(turn, -0.17, 0, 0.17));
    }
    for (const k of HERO_KICKS)
      kick(pose, (at - k) / 0.09, k === LONG_BALL.t0 ? 1.1 : 0.7);
    // The tackle, then back on his feet.
    const slide = smooth(TACKLE_TIME - 0.075, TACKLE_TIME - 0.02, at) *
      (1 - smooth(TACKLE_TIME + 0.12, TACKLE_TIME + 0.21, at));
    blend(pose, SLIDE, slide);
    // The academy version of him is a few years shorter.
    hero.root.scale.setScalar(lerp(0.74, 1, smooth(1.02, 2, at)));
    hero.root.visible = at > 0.55;
    hero.place(p[0], p[1], dir[0], dir[1], spin);
    hero.apply(pose);
  }

  function poseOpener(at: number) {
    opener.root.visible = at < 1.2;
    if (!opener.root.visible) return;
    opener.place(0.56, 0.12, -1, 0);
    const pose = breathe(rest(), 1);
    kick(pose, (at - KICK_TIME) / 0.13, 0.9);
    if (at > KICK_TIME + 0.15) blend(pose, { nod: -0.25 }, 1);
    opener.apply(pose);
  }

  function poseMates(at: number, ballPos: readonly number[]) {
    const stand = (
      who: Player,
      spot: Vec2,
      from: number,
      to: number,
      strike: number,
      seed: number,
      extra?: (pose: Pose) => void,
    ) => {
      who.root.visible = at > from && at < to;
      if (!who.root.visible) return;
      const look = facing(spot, ballPos);
      who.place(spot[0], spot[1], look[0], look[1]);
      const pose = breathe(rest(), seed);
      blend(pose, CROUCH, 0.35 * bump(at, strike - 0.4, strike - 0.12, strike));
      kick(pose, (at - strike) / 0.09, 0.75);
      extra?.(pose);
      who.apply(pose);
    };
    stand(mateA, MATE_A, 1.2, 4, 2.28, 2);
    stand(mateB, MATE_B, 1.2, 4, 2.48, 3);
    const wall = defenderTime(3) - 0.015;
    stand(mateWall, MATE_ONE_TWO, 5, 8, wall, 4);
    stand(mateLong, MATE_LONG, 8.4, 11.4, 9.76, 5, (pose) => {
      // Chest the long ball down.
      const c = bump(at, LONG_BALL.t1 - 0.1, LONG_BALL.t1, LONG_BALL.t1 + 0.1);
      blend(pose, { lean: -0.42, outL: 1.1, outR: 1.1, kneeL: 0.5, kneeR: 0.5, hipL: 0.3, hipR: 0.3 }, c);
    });
  }

  function poseDefenders(at: number, ballPos: readonly number[]) {
    defenders.forEach((who, k) => {
      const tk = defenderTime(k);
      const u = at - tk;
      who.root.visible = u > -2.2 && u < 1.7;
      if (!who.root.visible) return;
      const home = defenderSpot(k);
      // He backs off, gets turned, then can only watch.
      const back = (1 - smooth(-0.9, -0.12, u)) * -1.6;
      const x = home[0] + RUN_DIR[0] * back;
      const z = home[1] + RUN_DIR[1] * back;
      const look = facing([x, z], u < 0.02 ? [home[0] - RUN_DIR[0] * 6, home[1] - RUN_DIR[1] * 6] : ballPos);
      const turned = smooth(0.1, 0.4, u);
      const dx = lerp(-RUN_DIR[0], look[0], turned);
      const dz = lerp(-RUN_DIR[1], look[1], turned);
      who.place(x, z, dx || 0.01, dz || 0.01);
      const pose = breathe(blend(rest(), CROUCH, 1 - turned), k + 7);
      const caught = bump(u, -0.16, 0.02, 0.36);
      const move = MOVES[k];
      if (move === "nutmeg") blend(pose, SPREAD, smooth(-0.2, -0.06, u) * (1 - smooth(0.2, 0.45, u)));
      else if (move === "stepover") {
        // Sent to the floor by the feint.
        const fall = smooth(-0.1, 0.12, u) * (1 - smooth(0.6, 0.85, u));
        blend(pose, { ...SLIDE, pitch: -0.75, floor: 0.2 }, fall);
      } else if (move === "scoop") {
        blend(pose, { ...CHEER, outL: 2.8, outR: 2.8, nod: -0.7, hipL: 0, hipR: 0, kneeL: 0.2, kneeR: 0.2 }, caught);
        pose.lift = 0.42 * bump(u, -0.12, 0.02, 0.16);
      } else blend(pose, LUNGE, caught);
      blend(pose, BEATEN, smooth(0.5, 0.85, u));
      who.apply(pose);
    });
  }

  function poseThief(at: number) {
    thief.root.visible = at > 9.3 && at < 11.3;
    if (!thief.root.visible) return;
    const p = thiefAt(at);
    const { dir, speed } = headingOf(thiefAt, at, [-1, 0.1]);
    const pose = run((thiefDistance(at) / STRIDE) * Math.PI * 2, speed / 14);
    blend(pose, TUMBLE, smooth(TACKLE_TIME, TACKLE_TIME + 0.07, at) * (1 - smooth(10.72, 10.85, at)));
    pose.lift += 0.35 * bump(at, TACKLE_TIME - 0.01, TACKLE_TIME + 0.035, TACKLE_TIME + 0.09);
    blend(pose, BEATEN, smooth(10.8, 10.9, at));
    thief.place(p[0], p[1], dir[0], dir[1]);
    thief.apply(pose);
  }

  function poseKeeper(at: number) {
    keeper.root.visible = at > 9.8;
    if (!keeper.root.visible) return;
    const sway = shot ? 0 : Math.sin(clock * 1.9) * 0.45;
    keeper.place(51.9, sway, -1, 0);
    const pose = blend(rest(), CROUCH, 0.75 + 0.25 * Math.sin(clock * 3.8) ** 2);
    if (shot) {
      const s = clock - shot.start - RUNUP;
      const k = smooth(0.06, 0.42, s);
      const hold = 1 - smooth(1.9, 2.5, s);
      const reach = Math.sign(shot.diveZ);
      const far = clamp(Math.abs(shot.diveZ) / GOAL_HALF);
      const w = k * hold;
      blend(
        pose,
        {
          roll: -reach * 1.32 * far,
          hipL: 0.15,
          hipR: 0.25,
          kneeL: 0.5,
          kneeR: 0.3,
          outL: 2.75,
          outR: 2.75,
          armL: 0.3,
          armR: 0.3,
          elbowL: 0.05,
          elbowR: 0.05,
          lean: 0,
          nod: 0,
          down: 1,
          // Up through the air, then down on the turf.
          floor: lerp(0.95, Math.max(0.55, shot.diveY * 0.85), far) * (1 - smooth(0.5, 0.85, s)) +
            0.28 * smooth(0.5, 0.85, s),
        },
        w,
      );
      keeper.root.position.z = lerp(0, shot.diveZ - reach * 1.15 * far, w);
    }
    keeper.apply(pose);
  }

  function playShot(ballPos: THREE.Vector3) {
    if (!shot) return;
    const s = clock - shot.start;
    // Run-up and strike.
    const approach = smooth(0, RUNUP, s);
    const home: Vec2 = [39.7, 1.5];
    const plant: Vec2 = [PENALTY_SPOT[0] - 0.35, 0.2];
    const x = lerp(home[0], plant[0], approach);
    const z = lerp(home[1], plant[1], approach);
    const pose = run(approach * Math.PI * 2.5, 0.9 * bump(s, 0, RUNUP * 0.5, RUNUP));
    kick(pose, (s - RUNUP) / 0.32, 1.15);
    const after = smooth(RUNUP + FLIGHT, RUNUP + FLIGHT + 0.25, s) * (1 - smooth(3, SHOT_LENGTH, s));
    if (shot.result === "goal") {
      blend(pose, CHEER, after);
      pose.lift += 0.4 * after * Math.abs(Math.sin(clock * 6));
    } else blend(pose, { ...BEATEN, nod: 0.6 }, after);
    const back = smooth(3, SHOT_LENGTH, s);
    // He turns to the camera to celebrate.
    const turn = after * Math.PI * (shot.result === "goal" ? 1 : 0);
    hero.place(lerp(x, home[0], back), lerp(z, home[1], back), 1, -0.12, turn);
    hero.apply(pose);

    const f = (s - RUNUP) / FLIGHT;
    if (f <= 0) return;
    const end = shot.result === "goal" ? 53.9 : 51.5;
    const k = Math.min(1, f);
    const curl = Math.sin(k * Math.PI) * -Math.sign(shot.z || 1) * 0.55;
    ballPos.set(
      lerp(PENALTY_SPOT[0], end, k),
      lerp(BALL_RADIUS, shot.y, k) + Math.sin(k * Math.PI) * 0.35,
      lerp(0, shot.z, k) + curl,
    );
    if (f > 1) {
      const d = (f - 1) * FLIGHT;
      const bounce = Math.abs(Math.cos(d * 6)) * Math.exp(-d * 2.4);
      if (shot.result === "goal") ballPos.y = BALL_RADIUS + (shot.y - BALL_RADIUS) * (d < 0.26 ? Math.cos(d * 6) : bounce * 0.4);
      else {
        ballPos.x -= 4.5 * (1 - Math.exp(-d * 1.6));
        ballPos.z += Math.sign(shot.z || 1) * 3.4 * (1 - Math.exp(-d * 1.6));
        ballPos.y = BALL_RADIUS + (shot.y - BALL_RADIUS + 0.25) * bounce;
      }
      if (!shot.announced) {
        shot.announced = true;
        options.onResult(shot.result);
      }
    }
    if (s > SHOT_LENGTH) shot = null;
  }

  const net = stadium.net.geometry.getAttribute("position") as THREE.BufferAttribute;
  let netMoving = false;
  function ripple() {
    const s = shot && shot.result === "goal" ? clock - shot.start - RUNUP - FLIGHT * 0.9 : -1;
    const live = s > 0;
    if (!live && !netMoving) return;
    netMoving = live;
    for (let i = 0; i < net.count; i++) {
      let push = 0;
      if (live && shot) {
        // The net plane is turned -90°, so its local x runs along +z.
        const d = Math.hypot(net.getX(i) - shot.z, net.getY(i) + GOAL_HEIGHT / 2 - shot.y);
        push = -0.75 * Math.exp(-d * 0.9) * Math.exp(-s * 2.6) * Math.cos(s * 13 - d * 2);
      }
      net.setZ(i, push);
    }
    net.needsUpdate = true;
  }

  const dummy = new THREE.Object3D();
  function celebrate() {
    const s = shot && shot.result === "goal" ? clock - shot.start - RUNUP - FLIGHT : -1;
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

  const spinAxis = new THREE.Vector3(0, 0, -1);
  const eye = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  function render(dt: number) {
    clock += dt;
    if (reduced) t = stillFor(wanted);
    else if (Math.abs(wanted - t) > 1.6) t = wanted - Math.sign(wanted - t) * 0.35;
    else t += (wanted - t) * (1 - Math.exp(-dt * 8));
    if (t < 10.9 && shot) shot = null;

    const b = ballAt(t);
    ball.position.set(b[0], b[1], b[2]);
    const next = ballAt(t + 0.01);
    const vx = next[0] - b[0];
    const vz = next[2] - b[2];
    if (vx * vx + vz * vz > 1e-5) spinAxis.set(vz, 0, -vx).normalize();
    ball.quaternion.setFromAxisAngle(spinAxis, ballDistance(t) / BALL_RADIUS);

    poseHero(t);
    poseOpener(t);
    poseMates(t, b);
    poseDefenders(t, b);
    poseThief(t);
    poseKeeper(t);
    playShot(ball.position);
    ripple();
    celebrate();
    trailTime.value = t;
    for (const { mesh, from, to } of stadium.paint) {
      const shown = smooth(from, from + 0.12, t) * (1 - smooth(to - 0.12, to, t));
      mesh.visible = shown > 0;
      (mesh.material as THREE.MeshLambertMaterial).opacity = shown * 0.88;
    }

    joy = lerp(joy, shot?.announced && shot.result === "goal" ? 1 : 0, 1 - Math.exp(-dt * 4));
    stadium.crowd.uTime.value = reduced ? 0 : clock;
    stadium.crowd.uJoy.value = joy;

    const ready = t > 10.9 && !shot;
    reticle.visible = ready && !!aim;
    if (aim) reticle.position.set(52.4, aim.y, aim.z);
    canvas.style.cursor = reticle.visible ? "crosshair" : "";

    // Paused mid-move, the camera keeps drifting around the frozen play.
    const cam = cameraAt(t);
    const drift = reduced ? 0 : 1 - smooth(10.8, 11, t);
    const sway = Math.sin(clock * 0.23) * 0.07 * drift;
    const reach = portrait ? 1.12 : 1;
    eye.set(...cam.position);
    lookAt.set(...cam.target);
    eye.sub(lookAt).multiplyScalar(reach);
    eye.applyAxisAngle(camera.up, sway).add(lookAt);
    eye.y = Math.max(0.35, eye.y);
    camera.position.copy(eye);
    camera.lookAt(lookAt);

    // Leave room for the words: play sits right on wide screens, high on phones.
    const words = portrait ? 0 : 0.17 - 0.03 * smooth(10.8, 11, t);
    camera.setViewOffset(width, height, -width * words, portrait ? height * 0.2 : 0, width, height);

    const focus = lookAt;
    const spread = clamp(cam.distance * 0.95, 13, 30);
    sun.target.position.set(focus.x, 0, focus.z);
    sun.position.copy(sun.target.position).add(sunOffset);
    const sc = sun.shadow.camera;
    if (sc.right !== spread) {
      sc.left = sc.bottom = -spread;
      sc.right = sc.top = spread;
      sc.far = 100;
      sc.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
  }

  // Slow machines get fewer pixels, then no shadows, instead of a slideshow.
  let quality = 1;
  let slow = 0;
  let sampled = 0;
  function applyQuality() {
    const cap = Math.min(window.devicePixelRatio, small ? 1.5 : 1.75);
    renderer.setPixelRatio(cap * quality);
    renderer.setSize(width, height, false);
  }
  function adapt(elapsed: number) {
    // Long gaps are a hidden tab, not a slow one.
    if (quality <= 0.5 || elapsed > 400) return;
    sampled++;
    if (elapsed > 30) slow++;
    if (sampled < 45) return;
    if (slow > 30) {
      quality = Math.max(0.5, quality * 0.72);
      if (quality <= 0.52) sun.castShadow = false;
      applyQuality();
    }
    sampled = slow = 0;
  }

  function loop(now: number) {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    const elapsed = now - last;
    last = now;
    adapt(elapsed);
    render(Math.min(0.1, elapsed / 1000));
  }

  const ray = new THREE.Raycaster();
  const goalPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), -52.5);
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
    if (t < 10.9 || !ray.ray.intersectPlane(goalPlane, hit)) return null;
    if (Math.abs(hit.z) > GOAL_HALF + 0.7 || hit.y > GOAL_HEIGHT + 0.6 || hit.y < -0.4) return null;
    return {
      y: clamp(hit.y, 0.25, GOAL_HEIGHT - 0.2),
      z: clamp(hit.z, -GOAL_HALF + 0.25, GOAL_HALF - 0.25),
    };
  }

  function shoot(target?: { y: number; z: number } | null) {
    if (t < 10.9 || shot) return false;
    const at = target ?? {
      y: 0.35 + Math.random() * 1.7,
      z: (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 2.3),
    };
    const readIt = Math.random() < 0.45;
    const side = at.z >= 0 ? 1 : -1;
    // Right in the corner beats him even when he guesses correctly.
    const corner = Math.abs(at.z) > 2.9 || (at.y > 1.85 && Math.abs(at.z) > 1.8);
    const central = Math.abs(at.z) < 0.7;
    const saved = readIt && (!corner || Math.random() < 0.25);
    shot = {
      start: clock,
      y: at.y,
      z: at.z,
      diveZ: saved ? at.z || 0.1 : readIt ? side * 2 : central ? side * 2.6 : -side * 2.6,
      diveY: saved ? at.y : 0.9,
      result: saved ? "save" : "goal",
      announced: false,
    };
    aim = null;
    return true;
  }

  return {
    setTime(next: number) {
      wanted = next;
    },
    setNight,
    resize() {
      width = canvas.clientWidth || 1;
      height = canvas.clientHeight || 1;
      portrait = width / height < 0.95;
      applyQuality();
      camera.aspect = width / height;
      camera.fov = portrait ? 46 : 32;
      camera.updateProjectionMatrix();
    },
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
      const before = !!aim;
      aim = pointAt(x, y);
      if (before !== !!aim) options.onAim(!!aim);
    },
    shootAt(x: number, y: number) {
      const target = pointAt(x, y);
      return target ? shoot(target) : false;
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
