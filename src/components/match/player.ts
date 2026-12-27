import * as THREE from "three";
import { LEFT, RIGHT, clamp, lerp, smooth, wrapAngle, type Side } from "./tape";
import { GAITS, pureGait, rest, type Pose } from "./poses";
import type { Model } from "./squad";

const enum B {
  Hips,
  Spine,
  Chest,
  Neck,
  Head,
  ShoulderL,
  ArmL,
  ForeL,
  HandL,
  ShoulderR,
  ArmR,
  ForeR,
  HandR,
  ThighL,
  ShinL,
  FootL,
  ToeL,
  ThighR,
  ShinR,
  FootR,
  ToeR,
}
const BONES = 21;

/** Matrices are written straight into the bone texture, with no bone objects to update. */
class FlatSkeleton extends THREE.Skeleton {
  update() {
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}

/** A soft dark patch on the grass, for machines that can't afford live shadows. */
export function blob(radius: number) {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  if (g) {
    const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    r.addColorStop(0, "#04140899");
    r.addColorStop(0.45, "#04140866");
    r.addColorStop(1, "#04140800");
    g.fillStyle = r;
    g.fillRect(0, 0, size, size);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.position.y = 0.02;
  mesh.visible = false;
  return mesh;
}

const DOWN = new THREE.Vector3(0, -1, 0);
const HINGE = new THREE.Vector3(-1, 0, 0);

/** Rotation that takes a limb's rest direction (and hinge) to hanging straight down. */
function straighten(dir: THREE.Vector3, hinge?: THREE.Vector3) {
  if (!hinge) return new THREE.Quaternion().setFromUnitVectors(dir, DOWN);
  const basis = (d: THREE.Vector3, h: THREE.Vector3) =>
    new THREE.Matrix4().makeBasis(d, h, new THREE.Vector3().crossVectors(d, h));
  return new THREE.Quaternion().setFromRotationMatrix(
    basis(DOWN, HINGE).multiply(basis(dir, hinge).transpose()),
  );
}

type Fit = {
  align: (THREE.Quaternion | null)[];
  offset: THREE.Vector3[];
  heights: number[][];
};
const fits = new WeakMap<Model, Fit>();
const STEPS = 16;

// Scratch shared by every player: a pose is solved and written out in one go.
const Q = Array.from({ length: BONES }, () => new THREE.Quaternion());
const P = Array.from({ length: BONES }, () => new THREE.Vector3());
const euler = new THREE.Euler();
const local = new THREE.Quaternion();
const limb = new THREE.Quaternion();
const lower = new THREE.Quaternion();
const body = new THREE.Quaternion();
const point = new THREE.Vector3();
const matrix = new THREE.Matrix4();

/** Left leg, right leg. */
const LEGS = [
  [B.ThighL, B.ShinL, B.FootL, B.ToeL],
  [B.ThighR, B.ShinR, B.FootR, B.ToeR],
] as const;
export { LEFT, RIGHT, type Side };

/** A foot on the grass stays where it was put until it's time to lift it. */
type Footing = {
  on: boolean;
  x: number;
  z: number;
  yaw: number;
  /** Progress of a step, or -1 while the foot is down. */
  step: number;
  fromX: number;
  fromZ: number;
  fromYaw: number;
};
type Grip = { x: number; y: number; z: number; w: number };

/**
 * The upper body has weight: arms, spine and head chase their pose on springs,
 * so they start late, swing through and settle. [stiffness in Hz, damping]
 */
const SPRINGS: [keyof Pose, number, number][] = [
  ["armL", 5, 0.6],
  ["armR", 5, 0.6],
  ["outL", 3.6, 0.62],
  ["outR", 3.6, 0.62],
  ["elbowL", 4.6, 0.6],
  ["elbowR", 4.6, 0.6],
  ["lean", 3.6, 0.75],
  ["side", 3.6, 0.7],
  ["twist", 5, 0.7],
  ["nod", 3, 0.85],
  ["look", 2.6, 0.9],
];

const dir = new THREE.Vector3();
const pole = new THREE.Vector3();
const goal = new THREE.Vector3();
const bent = new THREE.Vector3();
const was = new THREE.Vector3();
const swing = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * What players are made of. The plain recipe leaves out the faint shine, and in
 * return a phone's graphics chip has it ready in a fraction of the time.
 */
export function matter(
  plain: boolean,
  roughness: number,
  look: {
    map?: THREE.Texture | null;
    color?: number;
    side?: THREE.Side;
    bumpMap?: THREE.Texture | null;
    bumpScale?: number;
    alphaTest?: number;
    alphaToCoverage?: boolean;
  },
): THREE.Material {
  return plain
    ? new THREE.MeshLambertMaterial(look)
    : new THREE.MeshStandardMaterial({ ...look, roughness });
}

/** Light passes a little way into skin: shadows on it are soft-edged and warm. */
function warmSkin(material: THREE.Material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
       #if NUM_DIR_LIGHTS > 0
         float facing = dot(normal, directionalLights[0].direction);
         float wrapped = max(0., (facing + .5) / 1.5) - max(0., facing);
         reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb
           * RECIPROCAL_PI * wrapped * vec3(.95, .6, .48);
       #endif`,
    );
  };
}

const turn = (x: number, y: number, z: number, order: THREE.EulerOrder = "YXZ") =>
  local.setFromEuler(euler.set(x, y, z, order));

export class Player {
  readonly root = new THREE.Group();
  readonly handL = new THREE.Vector3();
  readonly handR = new THREE.Vector3();
  readonly chest = new THREE.Vector3();
  readonly hips = new THREE.Vector3();
  private skeleton: FlatSkeleton;
  private fit: Fit;
  private gloves: THREE.Mesh[] = [];
  private patch = blob(0.62);
  private lowL = 0;
  private lowR = 0;
  /** Where his ankles are in the world, for anyone who wants to hit them. */
  readonly ankles = [new THREE.Vector3(), new THREE.Vector3()];
  private feet: Footing[] = [LEFT, RIGHT].map(() => ({
    on: false,
    x: 0,
    z: 0,
    yaw: 0,
    step: -1,
    fromX: 0,
    fromZ: 0,
    fromYaw: 0,
  }));
  private grips: Grip[] = [
    { x: 0, y: 0, z: 0, w: 0 },
    { x: 0, y: 0, z: 0, w: 0 },
  ];
  private springs = SPRINGS.map(() => ({ at: 0, v: 0 }));
  private loose = true;
  private lastX = 0;
  private lastZ = 0;

  constructor(
    private model: Model,
    private kit: THREE.Texture,
    look: { skin?: number; gloves?: boolean; relief?: THREE.Texture; plain?: boolean } = {},
  ) {
    this.skeleton = new FlatSkeleton(
      Array.from({ length: BONES }, () => new THREE.Bone()),
    );
    this.skeleton.computeBoneTexture();
    const plain = !!look.plain;
    const skin = matter(plain, 0.58, { map: model.skinMap, color: look.skin ?? 0xffffff });
    warmSkin(skin);
    const cloth = matter(plain, 0.82, {
      map: kit,
      side: THREE.DoubleSide,
      // The folds painted on the cloth also catch the light.
      bumpMap: look.relief ?? null,
      bumpScale: 0.05,
    });
    const hair = matter(plain, 0.7, {
      map: model.hairMap,
      side: THREE.DoubleSide,
      alphaTest: 0.45,
      alphaToCoverage: true,
    });
    const add = (g: THREE.BufferGeometry, m: THREE.Material, shadow: boolean) => {
      const mesh = new THREE.SkinnedMesh(g, m);
      mesh.bindMode = THREE.DetachedBindMode;
      mesh.bind(this.skeleton, new THREE.Matrix4());
      mesh.frustumCulled = false;
      mesh.castShadow = shadow;
      mesh.receiveShadow = shadow;
      this.root.add(mesh);
    };
    add(model.skin, skin, true);
    add(model.kit, cloth, true);
    add(model.hair, hair, false);
    if (look.gloves) {
      const shape = new THREE.SphereGeometry(0.082, 12, 9).scale(0.85, 0.9, 1.15);
      const paint = matter(plain, 0.7, { color: 0xf4f4ee });
      for (let i = 0; i < 2; i++) {
        const glove = new THREE.Mesh(shape, paint);
        glove.castShadow = true;
        this.gloves.push(glove);
        this.root.add(glove);
      }
    }
    this.root.add(this.patch);
    this.fit = fits.get(model) ?? this.measure();
    this.apply(rest());
  }

  /** Limb directions and the bounce of each gait, worked out once per body. */
  private measure(): Fit {
    const { joints, parents } = this.model;
    const dir = (a: B, b: B) =>
      new THREE.Vector3().subVectors(joints[b], joints[a]).normalize();
    const align: (THREE.Quaternion | null)[] = Array(BONES).fill(null);
    for (const [arm, fore, hand] of [
      [B.ArmL, B.ForeL, B.HandL],
      [B.ArmR, B.ForeR, B.HandR],
    ]) {
      const upper = dir(arm, fore);
      const under = dir(fore, hand);
      const hinge = new THREE.Vector3().crossVectors(upper, under).normalize();
      align[arm] = straighten(upper, hinge);
      align[fore] = straighten(under, hinge);
    }
    for (const [thigh, shin, foot] of [
      [B.ThighL, B.ShinL, B.FootL],
      [B.ThighR, B.ShinR, B.FootR],
    ]) {
      align[thigh] = straighten(dir(thigh, shin));
      align[shin] = straighten(dir(shin, foot));
    }
    const fit: Fit = {
      align,
      offset: joints.map((j, i) =>
        parents[i] < 0
          ? new THREE.Vector3()
          : new THREE.Vector3().subVectors(j, joints[parents[i]]),
      ),
      heights: [],
    };
    this.fit = fit;
    // While a foot is down the hips ride over it; in between they fly.
    fit.heights = GAITS.map((gait, g) => {
      const stance = (phase: number) => {
        this.solve(pureGait(phase, g));
        return -Math.min(this.lowL, this.lowR);
      };
      const strike = stance(0);
      const push = stance(Math.min(0.5, gait.duty));
      return Array.from({ length: STEPS }, (_, i) => {
        const p = (i / STEPS) * 0.5;
        if (p <= gait.duty) return stance(p);
        const u = (p - gait.duty) / (0.5 - gait.duty);
        return lerp(push, strike, u) + gait.hop * 4 * u * (1 - u);
      });
    });
    fits.set(this.model, fit);
    return fit;
  }

  /** Swaps his live shadow for a painted one. */
  shade(painted: boolean) {
    this.patch.visible = painted;
  }

  place(x: number, z: number, heading: number) {
    this.root.position.set(x, 0, z);
    this.root.rotation.y = heading;
  }

  private follow(bone: B) {
    const parent = this.model.parents[bone];
    P[bone].copy(this.fit.offset[bone]).applyQuaternion(Q[parent]).add(P[parent]);
  }

  /** Joint rotations and positions with the hips at the origin. */
  private solve(p: Pose) {
    const { align } = this.fit;
    body.setFromEuler(euler.set(p.pitch, 0, p.roll, "XYZ"));
    P[B.Hips].set(0, 0, 0);
    Q[B.Hips].copy(body).multiply(turn(p.lean * 0.2, p.hipYaw, p.hipTilt));
    Q[B.Spine]
      .copy(body)
      .multiply(turn(p.lean * 0.6, (p.hipYaw + p.twist) / 2, p.side * 0.5));
    Q[B.Chest].copy(body).multiply(turn(p.lean, p.twist, p.side));
    Q[B.Neck]
      .copy(body)
      .multiply(
        turn(p.lean * 0.6 + p.nod * 0.4, p.twist * 0.5 + p.look * 0.5, p.side * 0.4),
      );
    Q[B.Head].copy(body).multiply(turn(p.lean * 0.2 + p.nod, p.look, p.side * 0.1));
    for (let b = B.Spine; b <= B.Head; b++) this.follow(b);

    for (const s of [1, -1]) {
      const left = s === 1;
      const shoulder = left ? B.ShoulderL : B.ShoulderR;
      const out = left ? p.outL : p.outR;
      Q[shoulder]
        .copy(Q[B.Chest])
        .multiply(turn(0, 0, s * 0.24 * Math.max(0, out - 0.9)));
      this.follow(shoulder);
      const arm = shoulder + 1;
      this.follow(arm);
      limb.copy(Q[B.Chest]).multiply(turn(-(left ? p.armL : p.armR), 0, s * out, "XYZ"));
      Q[arm].copy(limb).multiply(align[arm]!);
      const fore = arm + 1;
      this.follow(fore);
      limb.multiply(turn(-(left ? p.elbowL : p.elbowR), -s * 0.28, 0));
      Q[fore].copy(limb).multiply(align[fore]!);
      this.follow(fore + 1);
      Q[fore + 1].copy(Q[fore]);

      const thigh = left ? B.ThighL : B.ThighR;
      const hip = left ? p.hipL : p.hipR;
      const knee = left ? p.kneeL : p.kneeR;
      this.follow(thigh);
      limb
        .copy(Q[B.Hips])
        .multiply(turn(-hip, 0, s * (left ? p.splayL : p.splayR), "XYZ"))
        .multiply(turn(0, s * (left ? p.turnL : p.turnR), 0));
      Q[thigh].copy(limb).multiply(align[thigh]!);
      const shin = thigh + 1;
      this.follow(shin);
      lower.copy(limb).multiply(turn(knee, 0, 0));
      Q[shin].copy(lower).multiply(align[shin]!);
      const foot = shin + 1;
      this.follow(foot);
      const level = clamp(knee - hip + p.lean * 0.2, -0.9, 0.7);
      const ankle = lerp(left ? p.ankleL : p.ankleR, level, left ? p.flatL : p.flatR);
      Q[foot].copy(lower).multiply(turn(-ankle, 0, 0));
      const toe = foot + 1;
      this.follow(toe);
      Q[toe].copy(Q[foot]).multiply(turn(Math.min(0, ankle) * 0.7, 0, 0));

      // Lowest point of the boot: heel, ball or toe.
      const ankleHeight = this.model.joints[foot].y;
      const toeHeight = this.model.joints[toe].y;
      const heel = point.set(0, -ankleHeight, -0.055).applyQuaternion(Q[foot]).y + P[foot].y;
      const ball = point.set(0, -toeHeight, 0).applyQuaternion(Q[toe]).y + P[toe].y;
      const tip = point.set(0, -toeHeight, 0.075).applyQuaternion(Q[toe]).y + P[toe].y;
      const low = Math.min(heel, ball, tip);
      if (left) this.lowL = low;
      else this.lowR = low;
    }
  }

  /** Puts an ankle at a point in the world for this frame, as far as he can reach. */
  aim(side: Side, x: number, y: number, z: number, w: number) {
    const grip = this.grips[side];
    if (w <= grip.w) return;
    grip.x = x;
    grip.y = y;
    grip.z = z;
    grip.w = clamp(w);
  }

  /** After a cut he starts fresh: no steps or swings carried over. */
  settle() {
    this.loose = true;
    for (const foot of this.feet) foot.on = false;
  }

  /** Lets the upper body follow its pose instead of snapping to it. */
  private soften(p: Pose, dt: number) {
    const snap = this.loose || dt <= 0;
    const steps = Math.ceil(dt / 0.017);
    const h = dt / Math.max(1, steps);
    SPRINGS.forEach(([key, hertz, damping], i) => {
      const s = this.springs[i];
      if (snap) {
        s.at = p[key];
        s.v = 0;
        return;
      }
      const w = hertz * Math.PI * 2;
      for (let n = 0; n < steps; n++) {
        s.v += ((p[key] - s.at) * w * w - 2 * damping * w * s.v) * h;
        s.at += s.v * h;
      }
      p[key] = s.at;
    });
  }

  /**
   * Keeps feet honest. Standing or shuffling he only moves a foot by stepping;
   * running, the foot that's down stays exactly where it struck. Returns how far
   * the hips sink to let both feet reach.
   */
  private ground(p: Pose, height: number, dt: number) {
    const { x: rx, z: rz } = this.root.position;
    const yaw = this.root.rotation.y;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const known = dt > 0 && !this.loose;
    const vx = known ? (rx - this.lastX) / dt : 0;
    const vz = known ? (rz - this.lastZ) / dt : 0;
    const speed = Math.hypot(vx, vz);
    this.lastX = rx;
    this.lastZ = rz;
    const airborne = p.down > 0.03 || p.lift > 0.02;
    const standing = p.plant > 0.5 && speed < 2.2;
    // Kicking on the run: the pose knows best where his feet are.
    const striding = p.plant <= 0.5;
    const duty = p.walk * 0.6 + p.jog * 0.38 + p.sprint * 0.3;
    const wants = LEGS.map(([, , foot]) => {
      const a = P[foot];
      return [rx + a.x * cos + a.z * sin, rz - a.x * sin + a.z * cos];
    });
    const off = this.feet.map((f, s) =>
      Math.max(
        Math.hypot(wants[s][0] - f.x, wants[s][1] - f.z),
        Math.abs(wrapAngle(yaw - f.yaw)) * 0.3,
      ),
    );
    let sink = 0;
    const reach = [0, 0];
    const turned = [0, 0];
    this.feet.forEach((f, s) => {
      const [wx, wz] = wants[s];
      const grip = this.grips[s];
      let hold = 0;
      let raise = 0;
      if (airborne || (!standing && !striding)) {
        f.on = false;
      } else if (!f.on || off[s] > 0.7) {
        f.on = standing || (p.phase + s * 0.5) % 1 < duty;
        f.x = wx;
        f.z = wz;
        f.yaw = yaw;
        f.step = -1;
        hold = f.on ? 1 : 0;
      } else if (standing) {
        const other = this.feet[1 - s];
        if (f.step < 0) {
          const due = off[s] > 0.12 && off[s] >= off[1 - s];
          if (due && other.step < 0 && grip.w < 0.3) {
            f.step = 0;
            f.fromX = f.x;
            f.fromZ = f.z;
            f.fromYaw = f.yaw;
          }
        }
        if (f.step >= 0) {
          f.step += dt / (0.27 - 0.03 * speed);
          const k = smooth(0, 1, f.step);
          f.x = lerp(f.fromX, wx + vx * 0.11, k);
          f.z = lerp(f.fromZ, wz + vz * 0.11, k);
          f.yaw = f.fromYaw + wrapAngle(yaw - f.fromYaw) * k;
          raise = Math.sin(Math.PI * clamp(f.step)) * (0.035 + 0.12 * Math.min(0.5, off[s]));
          if (f.step >= 1) f.step = -1;
        }
        hold = 1;
      } else {
        const phase = p.phase + s * 0.5;
        const u = phase - Math.floor(phase);
        f.step = -1;
        if (u < duty)
          hold = (1 - smooth(duty * 0.6, duty, u)) * (1 - smooth(0.2, 0.4, off[s]));
        else f.on = false;
      }

      // Into his own frame, then towards whatever he's kicking or treading on.
      const local = this.targets[s].copy(P[LEGS[s][2]]);
      const y = local.y;
      if (hold > 0) {
        const dx = f.x - rx;
        const dz = f.z - rz;
        point.set(dx * cos - dz * sin, y + raise, dx * sin + dz * cos);
        local.lerp(point, hold);
        turned[s] = clamp(wrapAngle(f.yaw - yaw), -0.7, 0.7) * hold * (1 - grip.w);
      }
      if (grip.w > 0) {
        const dx = grip.x - rx;
        const dz = grip.z - rz;
        point.set(dx * cos - dz * sin, grip.y - height, dx * sin + dz * cos);
        local.lerp(point, grip.w);
        // Wherever it ends up, that's where the foot comes down.
        f.on = false;
      }
      reach[s] = Math.max(hold, grip.w);
      if (reach[s] > 0 && !airborne) {
        const hip = P[LEGS[s][0]];
        const flat = Math.hypot(local.x - hip.x, local.z - hip.z);
        const leg = this.legLength() * 0.995;
        const drop = hip.y - local.y - Math.sqrt(Math.max(0, leg * leg - flat * flat));
        sink = Math.max(sink, Math.min(0.13, drop * reach[s]));
      }
      grip.w = 0;
    });
    for (const s of [LEFT, RIGHT] as const) {
      if (reach[s] <= 0 && sink <= 0) continue;
      // Feet stay on the grass while the hips come down.
      this.targets[s].y += sink;
      this.bend(s, this.targets[s]);
      if (turned[s]) {
        swing.setFromAxisAngle(UP, turned[s]);
        const [, , foot, toe] = LEGS[s];
        Q[foot].premultiply(swing);
        Q[toe].premultiply(swing);
      }
      this.follow(LEGS[s][3]);
    }
    this.ankles.forEach((ankle, s) => {
      const a = P[LEGS[s][2]];
      ankle.set(rx + a.x * cos + a.z * sin, a.y + height - sink, rz - a.x * sin + a.z * cos);
    });
    return sink;
  }

  private targets = [new THREE.Vector3(), new THREE.Vector3()];
  private legLength() {
    return this.fit.offset[B.ShinL].length() + this.fit.offset[B.FootL].length();
  }

  /** Bends hip and knee so the ankle lands on `to`, keeping the knee's direction. */
  private bend(side: Side, to: THREE.Vector3) {
    const [thigh, shin, foot] = LEGS[side];
    const hip = P[thigh];
    const upper = this.fit.offset[shin].length();
    const under = this.fit.offset[foot].length();
    dir.subVectors(to, hip);
    const d = clamp(dir.length(), Math.abs(upper - under) + 0.05, (upper + under) * 0.999);
    dir.normalize();
    pole.set(0, 0, 0.03).applyQuaternion(Q[B.Hips]).add(P[shin]).sub(hip);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const along = (upper * upper + d * d - under * under) / (2 * d);
    const out = Math.sqrt(Math.max(0, upper * upper - along * along));
    bent.copy(hip).addScaledVector(dir, along).addScaledVector(pole, out);
    goal.copy(hip).addScaledVector(dir, d);
    was.subVectors(P[shin], hip).normalize();
    point.subVectors(bent, hip).normalize();
    Q[thigh].premultiply(swing.setFromUnitVectors(was, point));
    was.subVectors(P[foot], P[shin]).normalize();
    point.subVectors(goal, bent).normalize();
    Q[shin].premultiply(swing.setFromUnitVectors(was, point));
    P[shin].copy(bent);
    P[foot].copy(goal);
  }

  /** `stiff` skips the springs, for a keeper whose hands must be where he puts them. */
  apply(p: Pose, dt = 0, stiff = false) {
    this.soften(p, stiff ? 0 : dt);
    this.solve(p);
    const standing = -Math.min(this.lowL, this.lowR);
    let bounce = standing;
    if (p.plant < 1) {
      const f = (p.phase * 2 - Math.floor(p.phase * 2)) * STEPS;
      const i = Math.floor(f);
      const at = (g: number) =>
        lerp(
          this.fit.heights[g][i % STEPS],
          this.fit.heights[g][(i + 1) % STEPS],
          f - i,
        );
      bounce = p.walk * at(0) + p.jog * at(1) + p.sprint * at(2);
    }
    let height =
      lerp(lerp(bounce, standing, clamp(p.plant)), p.floor, p.down) + p.lift;
    height -= this.ground(p, height, dt);
    this.loose = false;

    const out = this.skeleton.boneMatrices as Float32Array;
    const { joints } = this.model;
    for (let b = 0; b < BONES; b++) {
      point.copy(joints[b]).applyQuaternion(Q[b]);
      matrix.makeRotationFromQuaternion(Q[b]);
      matrix.setPosition(
        P[b].x - point.x,
        P[b].y - point.y + height,
        P[b].z - point.z,
      );
      matrix.toArray(out, b * 16);
    }
    const reach = (hand: B, side: number, to: THREE.Vector3) => {
      to.set(side * 0.045, -0.05, 0.08).applyQuaternion(Q[hand]).add(P[hand]);
      to.y += height;
    };
    reach(B.HandL, 1, this.handL);
    reach(B.HandR, -1, this.handR);
    this.chest.set(0, 0.16, 0).applyQuaternion(Q[B.Chest]).add(P[B.Chest]);
    this.chest.y += height;
    this.hips.set(0, height, 0);
    if (this.gloves.length) {
      this.gloves[0].position.copy(this.handL);
      this.gloves[0].quaternion.copy(Q[B.HandL]);
      this.gloves[1].position.copy(this.handR);
      this.gloves[1].quaternion.copy(Q[B.HandR]);
    }
  }

  dispose() {
    this.skeleton.dispose();
    this.kit.dispose();
  }
}
