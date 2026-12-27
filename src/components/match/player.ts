import * as THREE from "three";
import { clamp, lerp } from "./tape";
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

const turn = (x: number, y: number, z: number, order: THREE.EulerOrder = "YXZ") =>
  local.setFromEuler(euler.set(x, y, z, order));

export class Player {
  readonly root = new THREE.Group();
  readonly skin: THREE.MeshStandardMaterial;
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

  constructor(
    private model: Model,
    private kit: THREE.Texture,
    look: { skin?: number; gloves?: boolean } = {},
  ) {
    this.skeleton = new FlatSkeleton(
      Array.from({ length: BONES }, () => new THREE.Bone()),
    );
    this.skeleton.computeBoneTexture();
    this.skin = new THREE.MeshStandardMaterial({
      map: model.skinMap,
      color: look.skin ?? 0xffffff,
      roughness: 0.62,
    });
    const cloth = new THREE.MeshStandardMaterial({
      map: kit,
      roughness: 0.82,
      side: THREE.DoubleSide,
    });
    const hair = new THREE.MeshStandardMaterial({
      map: model.hairMap,
      roughness: 0.7,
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
    add(model.skin, this.skin, true);
    add(model.kit, cloth, true);
    add(model.hair, hair, false);
    if (look.gloves) {
      const shape = new THREE.SphereGeometry(0.082, 12, 9).scale(0.85, 0.9, 1.15);
      const paint = new THREE.MeshStandardMaterial({ color: 0xf4f4ee, roughness: 0.7 });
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

  apply(p: Pose) {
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
    const height =
      lerp(lerp(bounce, standing, clamp(p.plant)), p.floor, p.down) + p.lift;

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
