import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CONES, CUTS } from "./tape";

const CHALK = 0xf6f4ec;
const HALF_X = 52.5;
const HALF_Z = 34;
export const GOAL_HALF = 3.66;
export const GOAL_HEIGHT = 2.44;

export function canvasTexture(
  width: number,
  height: number,
  draw: (g: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  draw(c.getContext("2d")!);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function pitch(group: THREE.Group) {
  const flat = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => {
    g.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.y = y;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  // Mown stripes, lightly cross-cut, with blades running along the cut.
  const grass = canvasTexture(1024, 1024, (g) => {
    const tones = [
      ["#3d8f46", "#378740"],
      ["#2f7a39", "#2a7234"],
    ];
    for (let x = 0; x < 2; x++)
      for (let y = 0; y < 2; y++) {
        g.fillStyle = tones[x][y];
        g.fillRect(x * 512, y * 512, 512, 512);
      }
    const blades = ["#d9f08a12", "#0b2b1218", "#8fd16a14", "#04200c16"];
    for (let i = 0; i < 34000; i++) {
      g.fillStyle = blades[i & 3];
      g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 4 + Math.random() * 8);
    }
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const r = 40 + Math.random() * 90;
      const patch = g.createRadialGradient(x, y, 0, x, y, r);
      patch.addColorStop(0, i % 2 ? "#c8d67012" : "#0a2a1014");
      patch.addColorStop(1, "#00000000");
      g.fillStyle = patch;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  grass.anisotropy = 16;
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  grass.repeat.set(150 / 10.5, 110 / 10.5);
  // Line a stripe edge up with the halfway line.
  grass.offset.x = -75 / 10.5;
  flat(
    new THREE.PlaneGeometry(150, 110),
    new THREE.MeshLambertMaterial({ map: grass }),
    0,
  );

  const lines: THREE.BufferGeometry[] = [];
  const w = 0.12;
  const bar = (x: number, z: number, lx: number, lz: number) =>
    lines.push(new THREE.PlaneGeometry(lx, lz).translate(x, -z, 0));
  const arc = (x: number, z: number, r: number, from = 0, len = Math.PI * 2) =>
    lines.push(
      new THREE.RingGeometry(r - w / 2, r + w / 2, 96, 1, from, len).translate(x, -z, 0),
    );
  bar(0, 0, w, HALF_Z * 2);
  for (const s of [-1, 1]) {
    bar(s * HALF_X, 0, w, HALF_Z * 2 + w);
    bar(0, s * HALF_Z, HALF_X * 2, w);
    for (const [depth, half] of [
      [16.5, 20.16],
      [5.5, 9.16],
    ]) {
      bar(s * (HALF_X - depth), 0, w, half * 2 + w);
      bar(s * (HALF_X - depth / 2), half, depth, w);
      bar(s * (HALF_X - depth / 2), -half, depth, w);
    }
    lines.push(new THREE.CircleGeometry(0.16, 24).translate(s * 41.5, 0, 0));
    const a = Math.acos(5.5 / 9.15);
    arc(s * 41.5, 0, 9.15, s > 0 ? Math.PI - a : -a, a * 2);
  }
  arc(0, 0, 9.15);
  lines.push(new THREE.CircleGeometry(0.16, 24));
  flat(mergeGeometries(lines)!, new THREE.MeshLambertMaterial({ color: CHALK }), 0.012);
}

/** Pitch lettering that only shows during its own part of the story. */
export type Paint = { mesh: THREE.Mesh; from: number; to: number };
/** Words painted on the grass, readable from a camera at `azimuth`. */
function pitchPaint(
  group: THREE.Group,
  font: string,
  text: string,
  x: number,
  z: number,
  width: number,
  azimuth: number,
  from: number,
  to: number,
): Paint {
  const map = canvasTexture(1024, 256, (g) => {
    g.fillStyle = "#f6f4ec";
    g.textAlign = "center";
    g.textBaseline = "middle";
    let size = 230;
    do g.font = `800 ${(size -= 6)}px ${font}`;
    while (g.measureText(text).width > 1000);
    g.fillText(text, 512, 138);
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width / 4).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ map, transparent: true, opacity: 0.88, depthWrite: false }),
  );
  mesh.position.set(x, 0.016, z);
  mesh.rotation.y = Math.PI / 2 - (azimuth * Math.PI) / 180;
  mesh.receiveShadow = true;
  group.add(mesh);
  return { mesh, from, to };
}

export type Goal = { net: THREE.Mesh };
function goal(group: THREE.Group, side: 1 | -1): Goal {
  const g = new THREE.Group();
  g.position.x = side * HALF_X;
  if (side < 0) g.rotation.y = Math.PI;
  const white = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const post = (len: number) => new THREE.CylinderGeometry(0.06, 0.06, len, 12);
  for (const z of [-GOAL_HALF, GOAL_HALF]) {
    const m = new THREE.Mesh(post(GOAL_HEIGHT), white);
    m.position.set(0, GOAL_HEIGHT / 2, z);
    m.castShadow = true;
    g.add(m);
  }
  const bar = new THREE.Mesh(post(GOAL_HALF * 2 + 0.12), white);
  bar.rotation.x = Math.PI / 2;
  bar.position.y = GOAL_HEIGHT;
  bar.castShadow = true;
  g.add(bar);

  const mesh = canvasTexture(64, 64, (c) => {
    c.strokeStyle = "#ffffff";
    c.lineWidth = 5;
    c.strokeRect(0, 0, 64, 64);
  });
  mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping;
  const netMaterial = (u: number, v: number) => {
    const map = mesh.clone();
    map.repeat.set(u, v);
    return new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  };
  const depth = 2;
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(GOAL_HALF * 2, GOAL_HEIGHT, 24, 10),
    netMaterial(36, 12),
  );
  net.rotation.y = -Math.PI / 2;
  net.position.set(depth, GOAL_HEIGHT / 2, 0);
  g.add(net);
  const roof = new THREE.Mesh(
    new THREE.PlaneGeometry(depth, GOAL_HALF * 2).rotateX(-Math.PI / 2),
    netMaterial(10, 36),
  );
  roof.position.set(depth / 2, GOAL_HEIGHT, 0);
  g.add(roof);
  for (const z of [-GOAL_HALF, GOAL_HALF]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(depth, GOAL_HEIGHT), netMaterial(10, 12));
    m.position.set(depth / 2, GOAL_HEIGHT / 2, z);
    g.add(m);
  }
  group.add(g);
  return { net };
}

/** Pitchside hoardings double as the skills list. */
const HOARDINGS = [
  "TypeScript",
  "Next.js",
  "NestJS",
  "Node.js",
  "Python",
  "FastAPI",
  "RabbitMQ",
  "PostgreSQL",
];
function hoardings(group: THREE.Group, font: string) {
  const map = canvasTexture(4096, 128, (g) => {
    const cell = 4096 / HOARDINGS.length;
    HOARDINGS.forEach((word, i) => {
      g.fillStyle = i % 2 ? "#f6f4ec" : "#2743d8";
      g.fillRect(i * cell, 0, cell, 128);
      g.fillStyle = i % 2 ? "#2743d8" : "#f6f4ec";
      g.font = `800 76px ${font}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(word, (i + 0.5) * cell, 68, cell - 40);
    });
  });
  map.wrapS = THREE.RepeatWrapping;
  const side = (length: number, x: number, z: number, turn: number) => {
    const m = map.clone();
    m.repeat.x = Math.round(length / 38);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(length, 1.1),
      new THREE.MeshLambertMaterial({ map: m, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: 0.25 }),
    );
    face.position.set(x, 0.58, z);
    face.rotation.y = turn;
    group.add(face);
  };
  side(114, 0, -38.5, 0);
  side(114, 0, 38.5, Math.PI);
  side(77, 57, 0, -Math.PI / 2);
  side(77, -57, 0, Math.PI / 2);
}

const ROWS = 13;
const RISE = 0.78;
const TREAD = 1.05;
/** Seat pitch: larger numbers mean fewer spectators. */
function stands(group: THREE.Group, spacing: number) {
  const concrete = new THREE.MeshLambertMaterial({ color: 0x8d9aa8 });
  const roofing = new THREE.MeshLambertMaterial({ color: 0xe9ebe6, side: THREE.DoubleSide });
  const seats: { x: number; y: number; z: number; turn: number }[] = [];
  const stand = (length: number, x: number, z: number, turn: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    const steps: THREE.BufferGeometry[] = [];
    for (let r = 0; r < ROWS; r++) {
      const h = 1.1 + r * RISE;
      steps.push(new THREE.BoxGeometry(length, h, TREAD).translate(0, h / 2, -r * TREAD));
    }
    g.add(new THREE.Mesh(mergeGeometries(steps)!, concrete));
    const deep = ROWS * TREAD;
    const top = 1.1 + ROWS * RISE;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(length, top + 6, 0.5), concrete);
    wall.position.set(0, (top + 6) / 2, -deep);
    g.add(wall);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 2, 0.4, deep), roofing);
    roof.position.set(0, top + 6.2, -deep / 2);
    roof.rotation.x = -0.1;
    g.add(roof);
    group.add(g);
    g.updateMatrixWorld();
    const p = new THREE.Vector3();
    for (let r = 0; r < ROWS; r++)
      for (let s = -length / 2 + 0.6; s < length / 2; s += spacing) {
        if (Math.random() < 0.07) continue;
        p.set(s + (Math.random() - 0.5) * 0.15, 1.1 + r * RISE, -r * TREAD + 0.1);
        p.applyMatrix4(g.matrixWorld);
        seats.push({ x: p.x, y: p.y, z: p.z, turn });
      }
  };
  stand(112, 0, -42, 0);
  stand(112, 0, 42, Math.PI);
  stand(74, 61, 0, -Math.PI / 2);
  stand(74, -61, 0, Math.PI / 2);

  const uniforms = { uTime: { value: 0 }, uJoy: { value: 0 } };
  const material = new THREE.MeshLambertMaterial({ map: fans(), alphaTest: 0.5 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec2 cell;\nuniform float uTime;\nuniform float uJoy;",
      )
      .replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\nvMapUv = vMapUv * vec2(.125, .5) + cell;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vec3 seat = instanceMatrix[3].xyz;
         float r = fract(sin(dot(seat.xz, vec2(12.9898,78.233))) * 43758.5);
         float hop = abs(sin(uTime * (1.6 + r * 1.4 + uJoy * 4.) + r * 6.28));
         transformed.y += hop * (.03 + uJoy * .42);`,
      );
  };
  // Two triangles per supporter: a full ground for the price of a few players.
  const seat = new THREE.PlaneGeometry(0.66, 0.99).translate(0, 0.44, 0);
  const cells = new Float32Array(seats.length * 2);
  for (let i = 0; i < seats.length; i++) {
    cells[i * 2] = Math.floor(Math.random() * 8) / 8;
    cells[i * 2 + 1] = Math.random() < 0.5 ? 0 : 0.5;
  }
  seat.setAttribute("cell", new THREE.InstancedBufferAttribute(cells, 2));
  const crowd = new THREE.InstancedMesh(seat, material, seats.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  const at = new THREE.Vector3();
  seats.forEach((s, i) => {
    q.setFromAxisAngle(up, s.turn);
    crowd.setMatrixAt(i, m.compose(at.set(s.x, s.y, s.z), q, one));
  });
  crowd.frustumCulled = false;
  group.add(crowd);
  return uniforms;
}

/** Sixteen supporters, drawn once and shared by every seat. */
function fans() {
  const skins = ["#f0c6a2", "#c98f66", "#9a6240", "#6b4229"];
  const hairs = ["#1b1512", "#3a2416", "#7a5530", "#14110f"];
  const shirts = ["#2a45d6", "#f1efe6", "#2a45d6", "#1b2f9e", "#f1efe6", "#ffcf3f", "#3d5af0", "#23283a"];
  return canvasTexture(1024, 384, (g) => {
    for (let i = 0; i < 16; i++) {
      const x = (i % 8) * 128 + 64;
      const y = Math.floor(i / 8) * 192;
      const shirt = shirts[(i * 3 + (i >> 3)) % shirts.length];
      const skin = skins[(i * 7) % 4];
      g.save();
      g.beginPath();
      g.rect(x - 63, y + 1, 126, 190);
      g.clip();
      const armsUp = i % 5 === 0;
      g.lineCap = "round";
      g.lineWidth = 20;
      g.strokeStyle = skin;
      if (armsUp) {
        g.beginPath();
        g.moveTo(x - 36, y + 100);
        g.lineTo(x - 48, y + 26);
        g.moveTo(x + 36, y + 100);
        g.lineTo(x + 48, y + 26);
        g.stroke();
      }
      g.fillStyle = shirt;
      g.beginPath();
      g.roundRect(x - 47, y + 80, 94, 130, 30);
      g.fill();
      g.fillStyle = "#00000026";
      g.fillRect(x - 47, y + 150, 94, 50);
      g.fillStyle = skin;
      g.fillRect(x - 11, y + 66, 22, 24);
      g.beginPath();
      g.ellipse(x, y + 48, 22, 27, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = hairs[(i * 5) % 4];
      g.beginPath();
      g.ellipse(x, y + 38, 24, 22, 0, Math.PI, Math.PI * 2);
      g.fill();
      if (i % 4 === 1) {
        g.fillStyle = "#2a45d6";
        g.fillRect(x - 30, y + 76, 60, 13);
        g.fillStyle = "#f1efe6";
        g.fillRect(x - 10, y + 76, 20, 13);
      }
      g.restore();
    }
  });
}

function floodlights(group: THREE.Group) {
  const steel = new THREE.MeshLambertMaterial({ color: 0x5b6673 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const halo = new THREE.SpriteMaterial({
    map: canvasTexture(128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, "#ffffffcc");
      r.addColorStop(0.25, "#dbe6ff55");
      r.addColorStop(1, "#dbe6ff00");
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    }),
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });
  for (const x of [-66, 66])
    for (const z of [-47, 47]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 32, 8), steel);
      mast.position.set(x, 16, z);
      const head = new THREE.Group();
      head.position.set(x, 33, z);
      head.lookAt(0, 0, 0);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(9, 5, 0.5), steel));
      for (let i = 0; i < 12; i++) {
        const l = new THREE.Mesh(new THREE.CircleGeometry(0.75, 16), lamp);
        l.position.set(((i % 4) - 1.5) * 2.1, (Math.floor(i / 4) - 1) * 1.55, 0.3);
        head.add(l);
      }
      const glow = new THREE.Sprite(halo);
      glow.position.set(x * 0.98, 33, z * 0.98);
      glow.scale.setScalar(34);
      group.add(mast, head, glow);
    }
  return { lamp, halo };
}

function cones(parent: THREE.Group) {
  const group = new THREE.Group();
  parent.add(group);
  const profile = [
    [0.2, 0],
    [0.2, 0.03],
    [0.13, 0.04],
    [0.035, 0.36],
    [0, 0.36],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(profile, 18);
  const m = new THREE.MeshLambertMaterial({ color: 0xff7a1a });
  for (const [x, z] of CONES) {
    const cone = new THREE.Mesh(g, m);
    cone.position.set(x, 0, z);
    cone.scale.setScalar(1.2);
    cone.castShadow = true;
    group.add(cone);
  }
  return group;
}

export function buildStadium(font: string, spacing: number) {
  const group = new THREE.Group();
  pitch(group);
  goal(group, -1);
  const target = goal(group, 1);
  hoardings(group, font);
  const crowd = stands(group, spacing);
  const lights = floodlights(group);
  const training = cones(group);
  // Sized and placed so the whole word is on screen when he stops, on a phone too.
  const paint = [
    pitchPaint(group, font, "Ishwardi", -30, -18.8, 7, 62, CUTS[0], 7.1),
    pitchPaint(group, font, "Pabna", -26, -8.8, 4.6, 92, 9, 13.4),
    pitchPaint(group, font, "Padma", -14.5, -10.8, 4.6, 94, 10.1, 13.4),
    pitchPaint(group, font, "Rajshahi", -7.21, -23.95, 2.24, 114, 11.4, 14.2),
    pitchPaint(group, font, "RUET", -1.33, -16.15, 3.23, 119, 15.2, 17.4),
    pitchPaint(group, font, "PyTorch", 5.42, -7.82, 2.37, 98, 18.6, 20.8),
    pitchPaint(group, font, "MSc", 12.01, 0.52, 3.6, 83, 22, 24.2),
    pitchPaint(group, font, "scale", 15.27, 7.22, 3.79, 151, 25.4, 27.6),
    pitchPaint(group, font, "speed", 21.55, 14.57, 3.11, 161, 28.8, 31),
    pitchPaint(group, font, "secure", 29.17, 24.41, 2.84, 103, 32.2, 34.2),
    pitchPaint(group, font, "Hong Kong", 36, -15.4, 9, 101, 35.8, 38.2),
    pitchPaint(group, font, "1 Dec", 10.64, -3.34, 2.53, 38, 43.8, 46.6),
  ];
  // Nothing here moves except the net, the crowd's shader and the paint.
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    o.matrixAutoUpdate = false;
  });
  return { group, crowd, lights, paint, training, net: target.net };
}

/** Classic 32-panel ball, drawn as a Voronoi of the panel centres. */
export function ballTexture() {
  const phi = (1 + Math.sqrt(5)) / 2;
  const pent: THREE.Vector3[] = [];
  const hex: THREE.Vector3[] = [];
  for (const a of [-1, 1])
    for (const b of [-phi, phi])
      pent.push(
        new THREE.Vector3(0, a, b),
        new THREE.Vector3(a, b, 0),
        new THREE.Vector3(b, 0, a),
      );
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      for (const c of [-1, 1]) hex.push(new THREE.Vector3(a, b, c));
      hex.push(
        new THREE.Vector3(0, a / phi, b * phi),
        new THREE.Vector3(a / phi, b * phi, 0),
        new THREE.Vector3(a * phi, 0, b / phi),
      );
    }
  [...pent, ...hex].forEach((v) => v.normalize());
  const W = 512;
  const H = 256;
  return canvasTexture(W, H, (g) => {
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const u = (x / W) * Math.PI * 2;
        const v = (y / H) * Math.PI;
        const px = -Math.cos(u) * Math.sin(v);
        const py = Math.cos(v);
        const pz = Math.sin(u) * Math.sin(v);
        let best = -1;
        let second = -1;
        let dark = false;
        const test = (list: THREE.Vector3[], shrink: number, isPent: boolean) => {
          for (const c of list) {
            const d = c.x * px + c.y * py + c.z * pz - shrink;
            if (d > best) {
              second = best;
              best = d;
              dark = isPent;
            } else if (d > second) second = d;
          }
        };
        test(pent, 0.012, true);
        test(hex, 0, false);
        const i = (y * W + x) * 4;
        const seam = best - second < 0.014;
        const tone = dark ? 28 : seam ? 120 : 250;
        img.data[i] = tone;
        img.data[i + 1] = tone;
        img.data[i + 2] = tone + (dark ? 12 : 0);
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });
}
