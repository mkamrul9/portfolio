import * as THREE from "three";
import { bump, clamp, lerp, smooth } from "./choreography";

/**
 * A small articulated footballer. Angles are radians; for limbs, positive
 * means "forward", for knees and elbows positive means "bent".
 */
export type Pose = {
  hipL: number;
  hipR: number;
  kneeL: number;
  kneeR: number;
  splayL: number;
  splayR: number;
  armL: number;
  armR: number;
  outL: number;
  outR: number;
  elbowL: number;
  elbowR: number;
  lean: number;
  twist: number;
  nod: number;
  /** Whole-body tilt: back/forward and side to side. */
  pitch: number;
  roll: number;
  /** Extra height above wherever the feet touch the grass. */
  lift: number;
  /** 0 = stand on feet, 1 = pelvis at `floor` height (slides, falls, dives). */
  down: number;
  floor: number;
};

const REST: Pose = {
  hipL: 0.06,
  hipR: 0.02,
  kneeL: 0.12,
  kneeR: 0.08,
  splayL: 0.1,
  splayR: 0.1,
  armL: 0.05,
  armR: 0.05,
  outL: 0.2,
  outR: 0.2,
  elbowL: 0.35,
  elbowR: 0.35,
  lean: 0.05,
  twist: 0,
  nod: 0,
  pitch: 0,
  roll: 0,
  lift: 0,
  down: 0,
  floor: 0.3,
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

export function run(phase: number, effort: number): Pose {
  const pose = rest();
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return blend(
    pose,
    {
      hipL: 0.22 + s * 0.85,
      hipR: 0.22 - s * 0.85,
      kneeL: 0.3 + 1.25 * Math.max(0, c) ** 1.3,
      kneeR: 0.3 + 1.25 * Math.max(0, -c) ** 1.3,
      splayL: 0.05,
      splayR: 0.05,
      armL: -s * 0.95,
      armR: s * 0.95,
      outL: 0.22,
      outR: 0.22,
      elbowL: 1.35,
      elbowR: 1.35,
      lean: 0.24,
      twist: s * 0.18,
      nod: -0.12,
      lift: 0.05 * Math.abs(c),
    },
    clamp(effort),
  );
}

/** Right-footed strike. `u` runs -1 (wind-up) → 0 (contact) → 1 (follow-through). */
export function kick(pose: Pose, u: number, power = 1): Pose {
  if (u <= -1 || u >= 1) return pose;
  const weight = bump(u, -1, 0, 1) ** 0.5;
  const windup = 1 - smooth(-0.55, 0, u);
  const follow = smooth(0, 0.55, u);
  return blend(
    pose,
    {
      hipR: lerp(lerp(0.35, -0.95 * power, windup), 1.35 * power, follow),
      kneeR: lerp(lerp(0.15, 1.5 * power, windup), 0.25, follow),
      hipL: 0.12,
      kneeL: 0.35,
      armL: lerp(-0.5, 0.9, smooth(-0.5, 0.5, u)),
      outL: 0.95 * power,
      armR: lerp(0.4, -0.7, smooth(-0.5, 0.5, u)),
      outR: 0.5,
      lean: lerp(-0.12, 0.2, follow),
      twist: lerp(-0.35, 0.35, smooth(-0.6, 0.5, u)) * power,
    },
    weight,
  );
}

export const SLIDE: Partial<Pose> = {
  pitch: -1.15,
  hipR: 0.42,
  kneeR: 0.05,
  hipL: 0.75,
  kneeL: 1.75,
  lean: 0.45,
  armL: -0.9,
  outL: 0.9,
  elbowL: 0.2,
  armR: 0.7,
  outR: 0.8,
  elbowR: 0.4,
  nod: 0.3,
  down: 1,
  floor: 0.24,
};
export const TUMBLE: Partial<Pose> = {
  pitch: 1.25,
  hipL: -0.2,
  kneeL: 0.7,
  hipR: 0.3,
  kneeR: 0.9,
  armL: 2.4,
  armR: 2.6,
  outL: 0.4,
  outR: 0.4,
  elbowL: 0.3,
  elbowR: 0.3,
  lean: 0,
  nod: -0.4,
  down: 1,
  floor: 0.28,
};
export const LUNGE: Partial<Pose> = {
  hipR: 1.05,
  kneeR: 0.35,
  hipL: -0.55,
  kneeL: 0.75,
  lean: 0.35,
  armL: 0.8,
  outL: 0.9,
  armR: -0.6,
  outR: 0.9,
};
export const CROUCH: Partial<Pose> = {
  hipL: 0.6,
  hipR: 0.6,
  kneeL: 0.95,
  kneeR: 0.95,
  splayL: 0.3,
  splayR: 0.3,
  outL: 0.75,
  outR: 0.75,
  elbowL: 0.7,
  elbowR: 0.7,
  lean: 0.4,
  nod: -0.3,
};
export const SPREAD: Partial<Pose> = {
  splayL: 0.52,
  splayR: 0.52,
  outL: 1,
  outR: 1,
  lean: 0.3,
  nod: 0.45,
};
export const CHEER: Partial<Pose> = {
  armL: 0.2,
  armR: 0.2,
  outL: 2.5,
  outR: 2.5,
  elbowL: 0.25,
  elbowR: 0.25,
  lean: -0.12,
  nod: -0.3,
};
/** Hands on hips: beaten. */
export const BEATEN: Partial<Pose> = {
  outL: 0.75,
  outR: 0.75,
  armL: -0.25,
  armR: -0.25,
  elbowL: 1.5,
  elbowR: 1.5,
  lean: 0.18,
  nod: 0.35,
};

const THIGH = 0.43;
const SHIN = 0.43;
const FOOT = 0.07;

export type Kit = {
  shirt: number;
  shorts: number;
  socks: number;
  trim: number;
  skin: number;
  hair: number;
  beard?: boolean;
  number?: string;
  name?: string;
  gloves?: boolean;
};

const geo = {
  torso: new THREE.CylinderGeometry(0.235, 0.18, 0.5, 14, 1),
  shoulders: new THREE.SphereGeometry(0.235, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  shorts: new THREE.CylinderGeometry(0.185, 0.215, 0.24, 14),
  shortLeg: new THREE.CylinderGeometry(0.105, 0.125, 0.25, 10),
  thigh: new THREE.CapsuleGeometry(0.078, THIGH - 0.1, 3, 10),
  shin: new THREE.CapsuleGeometry(0.066, SHIN - 0.12, 3, 10),
  boot: new THREE.BoxGeometry(0.11, 0.09, 0.27),
  sleeve: new THREE.CylinderGeometry(0.066, 0.082, 0.2, 10),
  upperArm: new THREE.CapsuleGeometry(0.05, 0.2, 3, 8),
  foreArm: new THREE.CapsuleGeometry(0.044, 0.2, 3, 8),
  hand: new THREE.SphereGeometry(0.056, 8, 6),
  neck: new THREE.CylinderGeometry(0.06, 0.07, 0.12, 8),
  head: new THREE.SphereGeometry(0.15, 18, 14),
  hair: new THREE.SphereGeometry(0.163, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.46),
  quiff: new THREE.SphereGeometry(0.1, 12, 8),
  beard: new THREE.SphereGeometry(0.146, 16, 8, 0, Math.PI, Math.PI * 0.67, Math.PI * 0.31),
  moustache: new THREE.CapsuleGeometry(0.013, 0.07, 3, 8).rotateZ(Math.PI / 2),
  mouth: new THREE.CapsuleGeometry(0.008, 0.045, 3, 8).rotateZ(Math.PI / 2),
  nose: new THREE.SphereGeometry(0.022, 6, 5),
  eye: new THREE.SphereGeometry(0.015, 6, 5),
  print: new THREE.PlaneGeometry(0.36, 0.42),
};
const materials = new Map<number, THREE.MeshLambertMaterial>();
const paint = (color: number) => {
  let m = materials.get(color);
  if (!m) materials.set(color, (m = new THREE.MeshLambertMaterial({ color })));
  return m;
};

function shirtPrint(kit: Kit, font: string) {
  const c = document.createElement("canvas");
  c.width = 220;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = `#${kit.trim.toString(16).padStart(6, "0")}`;
  g.textAlign = "center";
  if (kit.name) {
    g.font = `800 36px ${font}`;
    g.fillText(kit.name, 110, 44, 200);
  }
  g.font = `800 200px ${font}`;
  g.fillText(kit.number!, 110, 216);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map, transparent: true, alphaTest: 0.2 });
}

export class Player {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private chest = new THREE.Group();
  private head = new THREE.Group();
  private hips: THREE.Group[] = [];
  private knees: THREE.Group[] = [];
  private arms: THREE.Group[] = [];
  private elbows: THREE.Group[] = [];
  private printMaterial?: THREE.MeshLambertMaterial;

  constructor(kit: Kit, font: string) {
    const add = (
      parent: THREE.Object3D,
      g: THREE.BufferGeometry,
      color: number,
      x: number,
      y: number,
      z: number,
    ) => {
      const mesh = new THREE.Mesh(g, paint(color));
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    this.root.add(this.body);
    add(this.body, geo.shorts, kit.shorts, 0, 0.03, 0).scale.z = 0.72;
    this.chest.position.y = 0.1;
    this.body.add(this.chest);
    add(this.chest, geo.torso, kit.shirt, 0, 0.25, 0).scale.z = 0.66;
    add(this.chest, geo.shoulders, kit.shirt, 0, 0.49, 0).scale.set(1, 0.36, 0.66);
    add(this.chest, geo.neck, kit.skin, 0, 0.6, 0);
    if (kit.number) {
      this.printMaterial = shirtPrint(kit, font);
      const back = new THREE.Mesh(geo.print, this.printMaterial);
      back.position.set(0, 0.29, -0.163);
      back.rotation.set(0.07, Math.PI, 0);
      this.chest.add(back);
    }

    this.head.position.y = 0.76;
    this.chest.add(this.head);
    add(this.head, geo.head, kit.skin, 0, 0, 0).scale.set(0.94, 1.08, 1);
    const hair = add(this.head, geo.hair, kit.hair, 0, 0.025, -0.022);
    hair.rotation.x = -0.32;
    add(this.head, geo.nose, kit.skin, 0, -0.012, 0.152);
    add(this.head, geo.eye, 0x1b1512, -0.052, 0.02, 0.136);
    add(this.head, geo.eye, 0x1b1512, 0.052, 0.02, 0.136);
    if (kit.beard) {
      const quiff = add(this.head, geo.quiff, kit.hair, 0.02, 0.135, 0.05);
      quiff.scale.set(1.25, 0.62, 1);
      quiff.rotation.z = -0.2;
      // Half-sphere faces +z: chin and jaw only, with the mouth left clear.
      const stubble = 0x2c1d15;
      add(this.head, geo.beard, stubble, 0, 0, 0.01).scale.set(1.01, 1.16, 1.03);
      add(this.head, geo.moustache, stubble, 0, -0.045, 0.142);
      add(this.head, geo.mouth, 0x8a4a3c, 0, -0.071, 0.135);
    }

    for (const side of [1, -1]) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.1, -0.03, 0);
      const knee = new THREE.Group();
      knee.position.y = -THIGH;
      hip.add(knee);
      add(hip, geo.thigh, kit.skin, 0, -THIGH / 2, 0);
      add(hip, geo.shortLeg, kit.shorts, 0, -0.1, 0);
      add(knee, geo.shin, kit.socks, 0, -SHIN / 2 + 0.02, 0);
      add(knee, geo.boot, 0xf6f4ec, 0, -SHIN - 0.02, 0.055);
      this.body.add(hip);
      this.hips.push(hip);
      this.knees.push(knee);

      const arm = new THREE.Group();
      arm.position.set(side * 0.25, 0.5, 0);
      const elbow = new THREE.Group();
      elbow.position.y = -0.28;
      arm.add(elbow);
      add(arm, geo.upperArm, kit.skin, 0, -0.14, 0);
      add(arm, geo.sleeve, kit.shirt, 0, -0.08, 0);
      add(elbow, geo.foreArm, kit.gloves ? kit.shirt : kit.skin, 0, -0.12, 0);
      add(elbow, geo.hand, kit.gloves ? 0xf6f4ec : kit.skin, 0, -0.27, 0).scale.setScalar(
        kit.gloves ? 1.6 : 1,
      );
      this.chest.add(arm);
      this.arms.push(arm);
      this.elbows.push(elbow);
    }
    this.apply(rest());
  }

  place(x: number, z: number, dirX: number, dirZ: number, spin = 0) {
    this.root.position.set(x, 0, z);
    this.root.rotation.y = Math.atan2(dirX, dirZ) + spin;
  }

  apply(p: Pose) {
    const [hl, hr] = this.hips;
    hl.rotation.set(-p.hipL, 0, p.splayL);
    hr.rotation.set(-p.hipR, 0, -p.splayR);
    this.knees[0].rotation.x = p.kneeL;
    this.knees[1].rotation.x = p.kneeR;
    this.arms[0].rotation.set(-p.armL, 0, p.outL);
    this.arms[1].rotation.set(-p.armR, 0, -p.outR);
    this.elbows[0].rotation.x = -p.elbowL;
    this.elbows[1].rotation.x = -p.elbowR;
    this.chest.rotation.set(p.lean, p.twist, 0);
    this.head.rotation.set(p.nod - p.lean * 0.6, -p.twist * 0.8, 0);
    this.body.rotation.set(p.pitch, 0, p.roll);
    // Plant whichever foot is lowest on the grass.
    const reach = (hip: number, knee: number, splay: number) =>
      (THIGH * Math.cos(hip) + SHIN * Math.cos(hip - knee)) * Math.cos(splay);
    const standing =
      Math.max(
        reach(p.hipL, p.kneeL, p.splayL),
        reach(p.hipR, p.kneeR, p.splayR),
      ) +
      FOOT +
      0.03;
    this.body.position.y = lerp(standing, p.floor, p.down) + p.lift;
  }

  dispose() {
    this.printMaterial?.map?.dispose();
    this.printMaterial?.dispose();
  }
}
